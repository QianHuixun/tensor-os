import axios from "axios";
import { getGiteaEndpoint } from "@/src/lib/urls/urls";
import { getToken } from "@/src/services/auth";

// 获取 Gitea API 地址（延迟到实际使用时获取，而不是模块加载时）
let giteaEndpointCache: string | null = null;

function getGiteaEndpointValue(): string {
    if (giteaEndpointCache === null) {
        giteaEndpointCache = getGiteaEndpoint();
    }
    return giteaEndpointCache;
}

// 创建 Gitea API 实例
// 注意：baseURL 会在请求拦截器中动态设置，因为环境变量可能在运行时才可用
export const api = axios.create({
    baseURL: "", // 初始为空，在拦截器中设置
    timeout: 60000, // 增加到60秒，文件上传可能需要更长时间
    headers: {
        "Content-Type": "application/json",
    }
})

// 请求拦截器：动态设置 baseURL 和 Authorization
api.interceptors.request.use((config) => {
    const endpoint = getGiteaEndpointValue();
    
    // 调试日志
    if (typeof window !== "undefined") {
        console.log("🌐 [Axios 拦截器] 请求配置:", {
            endpoint: endpoint || "(未配置)",
            url: config.url,
            fullUrl: endpoint ? `${endpoint}${config.url}` : config.url,
        });
    }
    
    if (endpoint) {
        config.baseURL = endpoint;
    } else {
        console.error("❌ Gitea API 地址未配置，请求将失败！");
    }
    
    // 设置 Authorization token
    const token = getToken();
    if (token) {
        config.headers.Authorization = `token ${token}`;
        if (typeof window !== "undefined") {
            console.log("✅ Token 已设置:", token.substring(0, 8) + "...");
        }
    } else {
        console.error("❌ Gitea Access Token 未配置，请求将失败！");
    }
    
    return config;
});

// 在开发环境下检查配置
if (typeof window !== "undefined") {
    const endpoint = getGiteaEndpointValue();
    if (!endpoint) {
        console.warn(
            "⚠️ Gitea API 地址未配置！\n" +
            "请在 .env.local 文件中添加：\n" +
            "NEXT_PUBLIC_GITEA_API_URL=https://your-gitea-server.com"
        );
    } else {
        console.log("✅ Gitea API 地址已配置:", endpoint);
    }
}