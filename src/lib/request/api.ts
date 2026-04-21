import axios from "axios";
import { getBaseUrl } from "@/src/lib/urls/urls";
import { getRequestErrorMessage } from "@/src/lib/utils/request-error-message";

/**
 * 通用的 API axios 实例
 * 用于应用内部的 API 调用（非 Gitea API）
 */
export const apiClient = axios.create({
    baseURL: typeof window !== "undefined" ? window.location.origin : getBaseUrl(),
    timeout: 300000, // 60秒超时
    headers: {
        "Content-Type": "application/json",
    },
});

// 请求拦截器：添加通用配置
apiClient.interceptors.request.use(
    (config) => {
        // 可以在这里添加通用请求头、token 等
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// 响应拦截器：统一错误处理
apiClient.interceptors.response.use(
    (response) => {
        return response;
    },
    (error) => {
        const friendlyMessage = getRequestErrorMessage(error, "请求失败，请稍后重试");
        if (error && typeof error === "object") {
            (error as { message?: string }).message = friendlyMessage;
        }

        // 统一错误处理
        if (error.response) {
            // 服务器返回了错误状态码
            console.error("API 请求失败:", {
                status: error.response.status,
                statusText: error.response.statusText,
                data: error.response.data,
                url: error.config?.url,
                message: friendlyMessage,
            });
        } else if (error.request) {
            // 请求已发出但没有收到响应
            console.error("API 请求无响应:", {
                request: error.request,
                message: friendlyMessage,
            });
        } else {
            // 其他错误
            console.error("API 请求错误:", friendlyMessage);
        }
        return Promise.reject(error);
    }
);
