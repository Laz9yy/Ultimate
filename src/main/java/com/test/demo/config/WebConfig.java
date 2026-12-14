package com.test.demo.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Paths;

/**
 * 将项目根目录下的 ui 目录作为前端静态资源目录，
 * 浏览器通过 /ui/ 访问，保持前后端同源。
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {
    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String htmlLocation= Paths.get("ui").toAbsolutePath().normalize().toUri().toString();
        if(!htmlLocation.endsWith("/")){
             htmlLocation+="/";
        }
        registry.addResourceHandler("/ui/**")
                .addResourceLocations(htmlLocation,"classpath:/static/ui/");
    }
}
