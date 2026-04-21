import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "../db/db"; // your drizzle instance

/**
 * 获取应用的 base URL
 * 用于 Better Auth 的 origin 验证
 */
function getAppBaseUrl(): string {
    // 服务端环境：使用环境变量或默认值
    const envBaseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';
    return envBaseUrl;
}

export const auth = betterAuth({
    database: drizzleAdapter(db, {
        provider: "pg", // or "mysql", "sqlite"
    }),
    
    // 配置 base URL
    baseURL: getAppBaseUrl(),
    
    // 配置可信的 origin 列表
    // Better Auth 会验证请求的 origin，防止 CSRF 攻击
    trustedOrigins: [
        getAppBaseUrl(),
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        // 开发环境：允许常见的 localhost 端口
        // 注意：如果端口经常变化，可能需要动态添加
        ...(process.env.NODE_ENV === 'development' ? [
            'http://localhost:60496', // 当前报错的端口
            'http://127.0.0.1:60496',
            // 可以添加更多开发端口，或从环境变量读取
            ...(process.env.DEV_PORT ? [`http://localhost:${process.env.DEV_PORT}`] : []),
        ] : []),
    ],
    
    emailAndPassword: { 
        enabled: true, 
        requireEmailVerification: false,
    }, 

    session: {
        cookieCache: {
            enabled: true,
            maxAge: 5 * 60 // Cache duration in seconds (5 minutes)
        },
        expiresIn: 60 * 60 * 24 * 7, // 7 days
        updateAge: 60 * 60 * 24, // 1 day update session
        freshAge: 0, // Disable freshness check
    },

});