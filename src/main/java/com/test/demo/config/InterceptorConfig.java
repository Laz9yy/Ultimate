package com.test.demo.config;

import com.test.demo.interceptor.AdminModeInterceptor;
import com.test.demo.interceptor.LoginCheckInterceptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * 配置interceptor的作用路径
 */
@Configuration
public class InterceptorConfig implements WebMvcConfigurer {
    @Autowired
    private LoginCheckInterceptor loginCheckInterceptor;
    @Autowired
    private AdminModeInterceptor adminModeInterceptor;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        // 买家/商家/骑手：JWT 登录校验（管理员模式整体走另一套，故排除 /admin/**）
        registry.addInterceptor(loginCheckInterceptor)
                .addPathPatterns("/**")
                .excludePathPatterns(
                        "/login",
                        "/ui",
                        "/ui/**",
                        "/error",
                        "/favicon.ico",
                        "/register/**",
                        "/admin/**"
                );

        // 管理员模式：只校验独立的 adminToken，登录接口放行
        registry.addInterceptor(adminModeInterceptor)
                .addPathPatterns("/admin/**")
                .excludePathPatterns("/admin/login");
    }
}
