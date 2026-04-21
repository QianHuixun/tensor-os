import { NextRequest, NextResponse } from "next/server"
import { exec } from "child_process"
import { promisify } from "util"
import * as fs from "fs/promises"
import * as path from "path"
import * as os from "os"
import type { ExecResult, ExecError } from "@/src/lib/types/api"

const execAsync = promisify(exec)

const createTimeoutPromise = <T,>(timeoutMs: number, message: string) =>
    new Promise<T>((_, reject) => {
        setTimeout(() => reject(new Error(message)), timeoutMs)
    })

const GITEA_TOKEN = process.env.NEXT_PUBLIC_GITEA_TOKEN || null
/**
 * 获取服务器端的 Gitea token（从环境变量）
 * 注意：在服务器端，getToken() 无法访问 localStorage，所以直接从环境变量读取
 */
function getServerToken(): string | null {
    // 在服务器端，直接从环境变量读取
    return GITEA_TOKEN 
}

/**
 * 在 URL 中嵌入 token（用于 git push 认证）
 */
function addTokenToUrl(url: string, token: string | null): string {
    if (!token) {
        return url
    }
    
    try {
        const urlObj = new URL(url)
        // 在 URL 中嵌入 token: https://token@host/path
        urlObj.username = token
        return urlObj.toString()
    } catch {
        // 如果 URL 解析失败，尝试简单替换
        return url.replace(/^(https?:\/\/)/, `$1${token}@`)
    }
}

/**
 * 执行 git 操作：clone/pull -> remote add -> push
 * 
 * 流程：
 * 1. 如果本地已有仓库，执行 git pull；否则执行 git clone
 * 2. git remote add gitea <gitea_repo_url>（如果不存在）
 * 3. git push gitea main
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { sourceGitUrl, giteaRepoUrl, owner, repo } = body

        if (!sourceGitUrl || !giteaRepoUrl || !owner || !repo) {
            return NextResponse.json(
                { error: "缺少必要参数: sourceGitUrl, giteaRepoUrl, owner, repo" },
                { status: 400 }
            )
        }

        // 创建临时目录用于 git 操作
        const tempDir = path.join(os.tmpdir(), `git-${Date.now()}-${Math.random().toString(36).substring(7)}`)
        
        try {
            // 确保临时目录存在
            await fs.mkdir(tempDir, { recursive: true })

            // 1. Clone 或 Pull 源仓库
            const repoDir = path.join(tempDir, "source-repo")
            let needClone = true

            try {
                // 检查是否已经存在仓库
                await fs.access(repoDir)
                // 如果目录存在，尝试 pull
                try {
                    await execAsync("git pull", { cwd: repoDir })
                    console.log("✓ Git pull 成功")
                    needClone = false
                } catch {
                    // Pull 失败，删除目录并重新 clone
                    await fs.rm(repoDir, { recursive: true, force: true })
                }
            } catch {
                // 目录不存在，需要 clone
            }

            if (needClone) {
                console.log(`正在 clone 仓库: ${sourceGitUrl}`)
                // 设置超时时间（5分钟）
                const clonePromise = execAsync(`git clone ${sourceGitUrl} source-repo`, { 
                    cwd: tempDir,
                    maxBuffer: 10 * 1024 * 1024, // 10MB buffer
                })
                
                const timeoutPromise = createTimeoutPromise<ExecResult>(
                    5 * 60 * 1000,
                    "Git clone 超时（5分钟）"
                )
                
                await Promise.race([clonePromise, timeoutPromise])
                console.log("✓ Git clone 成功")
            }

            // 2. 添加 Gitea remote（如果不存在）
            // 获取 token 并添加到 URL 中
            const token = getServerToken()
            const giteaRepoUrlWithToken = addTokenToUrl(giteaRepoUrl, token)
            
            const remotes = await execAsync("git remote", { cwd: repoDir })
            const remoteList = remotes.stdout.trim().split("\n").filter(Boolean)

            if (!remoteList.includes("gitea")) {
                console.log(`正在添加 Gitea remote: ${giteaRepoUrl.replace(/\/\/.*@/, "//***@")}`) // 隐藏 token
                await execAsync(`git remote add gitea ${giteaRepoUrlWithToken}`, { cwd: repoDir })
                console.log("✓ Git remote add 成功")
            } else {
                // 如果已存在，更新 URL
                await execAsync(`git remote set-url gitea ${giteaRepoUrlWithToken}`, { cwd: repoDir })
                console.log("✓ Git remote URL 已更新")
            }

            // 3. 获取当前分支名称（可能是 main 或 master）
            let currentBranch = "main"
            try {
                const branchResult = await execAsync("git branch --show-current", { cwd: repoDir })
                currentBranch = branchResult.stdout.trim() || "main"
            } catch {
                // 如果获取失败，尝试 main 或 master
                try {
                    await execAsync("git checkout -b main 2>/dev/null || git checkout -b master", { cwd: repoDir })
                    currentBranch = "main"
                } catch {
                    currentBranch = "main"
                }
            }

            // 4. Push 到 Gitea
            console.log(`正在 push 到 Gitea (分支: ${currentBranch})`)
            
            // 配置 git 用户信息（如果需要）
            try {
                await execAsync('git config user.name "Tensor OS"', { cwd: repoDir })
                await execAsync('git config user.email "tensor-os@example.com"', { cwd: repoDir })
            } catch {
                // 忽略配置错误
            }

            // 执行 push（使用 --force 以确保推送成功，但可以根据需要调整）
            console.log(`执行命令: git push gitea ${currentBranch}:main --force`)
            
            const pushPromise = execAsync(
                `git push gitea ${currentBranch}:main --force`,
                { 
                    cwd: repoDir,
                    maxBuffer: 10 * 1024 * 1024, // 10MB buffer
                }
            )
            
            // 设置超时时间（5分钟）
            const timeoutPromise = createTimeoutPromise<ExecResult>(
                5 * 60 * 1000,
                "Git push 超时（5分钟）"
            )
            
            const pushResult = await Promise.race([pushPromise, timeoutPromise])
            console.log("✓ Git push 成功")
            if (pushResult.stdout) {
                console.log(pushResult.stdout)
            }

            // 5. 获取最新的 commit hash（用于版本快照）
            let commitHash: string | null = null
            try {
                const commitResult = await execAsync("git rev-parse HEAD", { cwd: repoDir })
                commitHash = commitResult.stdout.trim()
                console.log(`✓ 获取 commit hash 成功: ${commitHash}`)
            } catch (commitError) {
                console.warn("获取 commit hash 失败:", commitError)
                // 如果获取失败，尝试从远程获取
                try {
                    const remoteCommitResult = await execAsync("git ls-remote gitea HEAD", { cwd: repoDir })
                    commitHash = remoteCommitResult.stdout.trim().split(/\s+/)[0] || null
                    if (commitHash) {
                        console.log(`✓ 从远程获取 commit hash 成功: ${commitHash}`)
                    }
                } catch (remoteError) {
                    console.warn("从远程获取 commit hash 也失败:", remoteError)
                }
            }

            // 清理临时目录
            await fs.rm(tempDir, { recursive: true, force: true })

            return NextResponse.json({
                success: true,
                message: "Git push 成功",
                branch: currentBranch,
                commitHash: commitHash, // 返回 commit hash
            })
        } catch (error: unknown) {
            // 清理临时目录（即使出错）
            try {
                await fs.rm(tempDir, { recursive: true, force: true })
            } catch {
                // 忽略清理错误
            }

            console.error("Git 操作失败:", error)
            const execError = error as ExecError
            console.error("错误详情:", {
                message: execError.message,
                stdout: execError.stdout,
                stderr: execError.stderr,
                code: execError.code,
            })
            
            // 提供更详细的错误信息
            let errorMessage = execError.message || String(error)
            if (execError.stderr) {
                errorMessage += `\n错误输出: ${execError.stderr}`
            }
            if (execError.stdout) {
                errorMessage += `\n标准输出: ${execError.stdout}`
            }
            
            return NextResponse.json(
                {
                    error: "Git 操作失败",
                    message: errorMessage,
                    stdout: execError.stdout,
                    stderr: execError.stderr,
                    code: execError.code,
                },
                { status: 500 }
            )
        }
    } catch (error: unknown) {
        console.error("处理请求失败:", error)
        const errorMessage = error instanceof Error ? error.message : String(error)
        return NextResponse.json(
            { error: "处理请求失败", message: errorMessage },
            { status: 500 }
        )
    }
}
