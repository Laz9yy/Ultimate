package com.test.demo.controller;

import com.test.demo.config.AdminModeProperties;
import com.test.demo.pojo.DispatchRecord;
import com.test.demo.pojo.Result;
import com.test.demo.service.DispatchService;
import com.test.demo.service.OrderPreviewService;
import com.test.demo.service.RiderService;
import com.test.demo.utils.AdminSessionStore;
import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 管理员模式（食堂负责人）接口。
 * <p>
 * 不走 user 表、不占 role_id，登录凭据来自配置文件；会话用独立的 adminToken 请求头，
 * 由 {@code AdminModeInterceptor} 只对 /admin/** 校验，和买家/骑手/商家的 JWT 体系互不影响。
 */
@Slf4j
@RestController
@RequestMapping("/admin")
public class AdminController {

    private final AdminModeProperties properties;
    private final AdminSessionStore sessionStore;
    private final RiderService riderService;
    private final DispatchService dispatchService;
    private final OrderPreviewService orderPreviewService;

    public AdminController(AdminModeProperties properties,
                           AdminSessionStore sessionStore,
                           RiderService riderService,
                           DispatchService dispatchService,
                           OrderPreviewService orderPreviewService) {
        this.properties = properties;
        this.sessionStore = sessionStore;
        this.riderService = riderService;
        this.dispatchService = dispatchService;
        this.orderPreviewService = orderPreviewService;
    }

    /**
     * 管理员模式登录：用配置文件里的固定凭据换取独立的 adminToken
     */
    @PostMapping("/login")
    public Result login(@RequestBody Map<String, String> body, HttpServletRequest request) {
        String ip = clientIp(request);
        if (sessionStore.locked(ip)) {
            int seconds = sessionStore.remainingLockSeconds(ip);
            return Result.error("登录失败次数过多，请 " + Math.max(1, seconds / 60 + 1) + " 分钟后再试");
        }
        String username = body.getOrDefault("username", "").trim();
        String password = body.getOrDefault("password", "");
        if (!secureEquals(username, properties.getUsername()) || !secureEquals(password, properties.getPassword())) {
            sessionStore.recordFailure(ip);
            log.info("管理员模式登录失败，ip={}", ip);
            return Result.error("管理员账号或密码错误");
        }
        sessionStore.clearFailures(ip);
        String token = sessionStore.create(properties.getUsername());
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("adminToken", token);
        data.put("username", properties.getUsername());
        data.put("expireAt", sessionStore.expiresAt(token));
        log.info("管理员模式登录成功，ip={}", ip);
        return Result.success(data);
    }

    /** 退出管理员模式：服务端立刻吊销本次会话 */
    @PostMapping("/logout")
    public Result logout(@RequestHeader(value = "adminToken", required = false) String adminToken) {
        sessionStore.invalidate(adminToken);
        return Result.success("已退出管理员模式");
    }

    /** 发单看板：待派单订单 + 骑手负载 */
    @GetMapping("/overview")
    public Result overview() {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("pendingOrders", riderService.getHallOrders());
        data.put("riders", riderService.getAllRiderStats());
        data.put("records", dispatchService.recent(10));
        return Result.success(data);
    }

    /** 查看某个订单的菜品明细（发单前确认订单内容用） */
    @GetMapping("/orderDishes")
    public Result orderDishes(Integer orderId) {
        return Result.success(orderPreviewService.getOrderPreview(orderId));
    }

    /** 发单记录列表 */
    @GetMapping("/records")
    public Result records(@RequestParam(defaultValue = "50") Integer limit) {
        return Result.success(dispatchService.recent(limit));
    }

    /**
     * 发单给骑手：成功返回「已发送」，失败返回原因，两种情况都会留一条发送记录
     */
    @PostMapping("/dispatch")
    public Result dispatch(Integer orderId, Integer riderId,
                           @RequestAttribute(value = "adminUser", required = false) String adminUser) {
        if (orderId == null || riderId == null) {
            return Result.error("请选择订单和骑手");
        }
        DispatchRecord record = dispatchService.dispatch(orderId, riderId, adminUser);
        if (record.getStatus() != null && record.getStatus() == DispatchRecord.STATUS_SENT) {
            return Result.success("发单成功，等待 " + record.getRiderName() + " 确认接收");
        }
        return Result.error(record.getReason() == null ? "发单失败" : record.getReason());
    }

    private String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    private boolean secureEquals(String actual, String expected) {
        if (actual == null || expected == null) {
            return false;
        }
        return MessageDigest.isEqual(actual.getBytes(StandardCharsets.UTF_8),
                expected.getBytes(StandardCharsets.UTF_8));
    }
}
