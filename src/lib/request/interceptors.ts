import { api } from "./axios";
import { getToken } from "../../services/auth";
import { getRequestErrorMessage } from "@/src/lib/utils/request-error-message";

// 在请求拦截器中动态设置 token
api.interceptors.request.use((config) => {
    const token = getToken()
    if (token) {
        config.headers.Authorization = `token ${token}`
    }
    return config
})

// 响应拦截器：处理错误
api.interceptors.response.use(
    (response) => {
        if (typeof window !== "undefined") {
            console.log("✅ [Axios 响应] 成功:", response.config.url);
        }
        return response;
    },
    (error) => {
        const friendlyMessage = getRequestErrorMessage(error, "请求失败，请稍后重试");
        if (error && typeof error === "object") {
            (error as { message?: string }).message = friendlyMessage;
        }

        // 统一处理错误
        if (typeof window !== "undefined") {
            console.error("❌ [Axios 错误] 请求失败:", {
                url: error.config?.url,
                method: error.config?.method,
                baseURL: error.config?.baseURL,
                status: error.response?.status,
                statusText: error.response?.statusText,
                message: friendlyMessage,
                code: error.code,
            });
            
            // 如果是网络错误，提供更详细的提示
            if (error.code === "ERR_NETWORK" || friendlyMessage.includes("网络异常")) {
                console.error("🔍 网络错误可能的原因：");
                console.error("1. Gitea 服务器地址配置错误或无法访问");
                console.error("2. CORS 跨域问题（需要 Gitea 服务器允许跨域）");
                console.error("3. 网络连接问题");
                console.error("4. Gitea 服务器未运行或地址错误");
                console.error("5. 检查 .env.local 中的 NEXT_PUBLIC_GITEA_API_URL 是否正确");
            }
        }
        
        if (error.response) {
            console.error("API Error:", error.response.status, error.response.data, friendlyMessage);
        }
        
        return Promise.reject(error);
    }
);
