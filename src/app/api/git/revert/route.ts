import { NextRequest, NextResponse } from "next/server"
import { exec } from "child_process"
import { promisify } from "util"
import * as fs from "fs/promises"
import * as path from "path"
import * as os from "os"

const execAsync = promisify(exec)
import type { ExecError } from "@/src/lib/types/api"

/**
 * 获取服务器端的 Gitea token（从环境变量）
 */
function getServerToken(): string | null {
    return process.env.NEXT_PUBLIC_GITEA_TOKEN || null
}

/**
 * 在 URL 中嵌入 token（用于 git 操作认证）
 */
function addTokenToUrl(url: string, token: string | null): string {
    if (!token) {
        return url
    }
    
    try {
        const urlObj = new URL(url)
        urlObj.username = token
        return urlObj.toString()
    } catch {
        return url.replace(/^(https?:\/\/)/, `$1${token}@`)
    }
}

/**
 * 执行 git revert 操作：回退到指定的 commit
 * 
 * 流程：
 * 1. Clone Gitea 仓库
 * 2. git revert 到目标 commit（删除目标 commit 及之后的所有 commit）
 * 3. git push 到 Gitea
 */
export async function POST(request: NextRequest) {
    try {
        const body = await request.json()
        const { giteaRepoUrl, owner, repo, targetCommitHash } = body

        if (!giteaRepoUrl || !owner || !repo || !targetCommitHash) {
            return NextResponse.json(
                { error: "缺少必要参数: giteaRepoUrl, owner, repo, targetCommitHash" },
                { status: 400 }
            )
        }

        // 创建临时目录用于 git 操作
        const tempDir = path.join(os.tmpdir(), `git-revert-${Date.now()}-${Math.random().toString(36).substring(7)}`)
        
        try {
            // 确保临时目录存在
            await fs.mkdir(tempDir, { recursive: true })

            // 1. Clone Gitea 仓库
            const token = getServerToken()
            const giteaRepoUrlWithToken = addTokenToUrl(giteaRepoUrl, token)
            
            console.log(`正在 clone Gitea 仓库: ${giteaRepoUrl.replace(/\/\/.*@/, "//***@")}`)
            await execAsync(`git clone ${giteaRepoUrlWithToken} source-repo`, { cwd: tempDir })
            console.log("✓ Git clone 成功")

            const repoDir = path.join(tempDir, "source-repo")

            // 2. 配置 git 用户信息
            try {
                await execAsync('git config user.name "Tensor OS"', { cwd: repoDir })
                await execAsync('git config user.email "tensor-os@example.com"', { cwd: repoDir })
            } catch {
                // 忽略配置错误
            }

            // 3. 获取当前分支名称
            let currentBranch = "main"
            try {
                const branchResult = await execAsync("git branch --show-current", { cwd: repoDir })
                currentBranch = branchResult.stdout.trim() || "main"
            } catch {
                currentBranch = "main"
            }

            // 4. 重置到目标 commit（这会删除目标 commit 之后的所有 commit）
            console.log(`正在重置到 commit: ${targetCommitHash.substring(0, 7)}`)
            await execAsync(`git reset --hard ${targetCommitHash}`, { cwd: repoDir })
            console.log("✓ Git reset 成功")

            // 5. 强制推送到 Gitea（覆盖远程分支）
            console.log(`正在强制推送到 Gitea (分支: ${currentBranch})`)
            const pushResult = await execAsync(
                `git push ${giteaRepoUrlWithToken} ${currentBranch} --force`,
                { 
                    cwd: repoDir,
                    maxBuffer: 10 * 1024 * 1024, // 10MB buffer
                }
            )
            console.log("✓ Git push 成功")
            if (pushResult.stdout) {
                console.log(pushResult.stdout)
            }

            // 6. 获取回退后的 commit hash
            let commitHash: string | null = null
            try {
                const commitResult = await execAsync("git rev-parse HEAD", { cwd: repoDir })
                commitHash = commitResult.stdout.trim()
                console.log(`✓ 获取回退后的 commit hash: ${commitHash}`)
            } catch (commitError) {
                console.warn("获取 commit hash 失败:", commitError)
            }

            // 清理临时目录
            await fs.rm(tempDir, { recursive: true, force: true })

            return NextResponse.json({
                success: true,
                message: "Git revert 成功",
                branch: currentBranch,
                commitHash: commitHash, // 返回回退后的 commit hash
            })
        } catch (error: unknown) {
            // 清理临时目录（即使出错）
            try {
                await fs.rm(tempDir, { recursive: true, force: true })
            } catch {
                // 忽略清理错误
            }

            console.error("Git revert 操作失败:", error)
            const execError = error as ExecError
            return NextResponse.json(
                {
                    error: "Git revert 操作失败",
                    message: execError.message || String(error),
                    stdout: execError.stdout,
                    stderr: execError.stderr,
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
