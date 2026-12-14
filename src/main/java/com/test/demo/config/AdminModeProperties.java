package com.test.demo.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

/**
 * 管理员模式（食堂负责人）配置。
 * 账号密码来自配置文件 / 环境变量，不写入 user 表，也不占用 role_id。
 */
@Data
@Component
@ConfigurationProperties(prefix = "admin-mode")
public class AdminModeProperties {
    private String username = "canteen";
    private String password = "canteen@2026";
    /** 会话有效期（分钟），每次请求滑动续期 */
    private int sessionMinutes = 120;
    /** 同一 IP 连续登录失败多少次后锁定 */
    private int maxLoginFailures = 5;
    /** 锁定时长（分钟） */
    private int lockMinutes = 10;
}
