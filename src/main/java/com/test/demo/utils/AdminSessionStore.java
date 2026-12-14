package com.test.demo.utils;

import com.test.demo.config.AdminModeProperties;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 管理员模式的会话存储。
 * <p>
 * 和买家/商家/骑手的 JWT 完全分开：这里发的是随机不透明令牌（Opaque Token），
 * 只存在服务端内存里，可以随时吊销，令牌本身不携带任何用户身份信息。
 * 客户端只在 {@code adminToken} 请求头里带上它，不占用 JWT 的 {@code token} 头。
 */
@Component
public class AdminSessionStore {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String HEX = "0123456789abcdef";

    private final AdminModeProperties properties;
    private final Map<String, Session> sessions = new ConcurrentHashMap<>();
    private final Map<String, LoginFailure> failures = new ConcurrentHashMap<>();

    public AdminSessionStore(AdminModeProperties properties) {
        this.properties = properties;
    }

    /** 创建会话，返回随机令牌 */
    public String create(String username) {
        cleanupExpired();
        String token = randomToken();
        LocalDateTime now = LocalDateTime.now();
        sessions.put(token, new Session(username, now, now.plusMinutes(properties.getSessionMinutes())));
        return token;
    }

    /** 校验令牌：过期或不存在返回 null，否则返回管理员名并滑动续期 */
    public String validate(String token) {
        if (token == null || token.isBlank()) {
            return null;
        }
        Session session = sessions.get(token);
        if (session == null) {
            return null;
        }
        LocalDateTime now = LocalDateTime.now();
        if (session.expiresAt.isBefore(now)) {
            sessions.remove(token);
            return null;
        }
        session.expiresAt = now.plusMinutes(properties.getSessionMinutes());
        return session.username;
    }

    /** 会话到期时间，用于前端提示 */
    public LocalDateTime expiresAt(String token) {
        Session session = token == null ? null : sessions.get(token);
        return session == null ? null : session.expiresAt;
    }

    /** 退出登录 / 主动吊销 */
    public void invalidate(String token) {
        if (token != null) {
            sessions.remove(token);
        }
    }

    public boolean locked(String ip) {
        LoginFailure failure = failures.get(ip);
        if (failure == null) {
            return false;
        }
        if (failure.firstAt.plusMinutes(properties.getLockMinutes()).isBefore(LocalDateTime.now())) {
            failures.remove(ip);
            return false;
        }
        return failure.count >= properties.getMaxLoginFailures();
    }

    public void recordFailure(String ip) {
        failures.compute(ip, (key, old) -> {
            LocalDateTime now = LocalDateTime.now();
            if (old == null || old.firstAt.plusMinutes(properties.getLockMinutes()).isBefore(now)) {
                LoginFailure fresh = new LoginFailure();
                fresh.firstAt = now;
                fresh.count = 1;
                return fresh;
            }
            old.count += 1;
            return old;
        });
    }

    public void clearFailures(String ip) {
        failures.remove(ip);
    }

    public int remainingLockSeconds(String ip) {
        LoginFailure failure = failures.get(ip);
        if (failure == null) {
            return 0;
        }
        LocalDateTime unlockAt = failure.firstAt.plusMinutes(properties.getLockMinutes());
        long seconds = java.time.Duration.between(LocalDateTime.now(), unlockAt).getSeconds();
        return (int) Math.max(seconds, 0);
    }

    private void cleanupExpired() {
        LocalDateTime now = LocalDateTime.now();
        sessions.entrySet().removeIf(entry -> entry.getValue().expiresAt.isBefore(now));
    }

    private String randomToken() {
        StringBuilder builder = new StringBuilder(48);
        for (int i = 0; i < 48; i++) {
            builder.append(HEX.charAt(RANDOM.nextInt(HEX.length())));
        }
        return builder.toString();
    }

    private static class Session {
        private final String username;
        @SuppressWarnings("unused")
        private final LocalDateTime createdAt;
        private volatile LocalDateTime expiresAt;

        private Session(String username, LocalDateTime createdAt, LocalDateTime expiresAt) {
            this.username = username;
            this.createdAt = createdAt;
            this.expiresAt = expiresAt;
        }
    }

    private static class LoginFailure {
        private int count;
        private LocalDateTime firstAt;
    }
}
