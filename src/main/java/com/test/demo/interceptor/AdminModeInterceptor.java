package com.test.demo.interceptor;

import com.alibaba.fastjson.JSONObject;
import com.test.demo.pojo.Result;
import com.test.demo.utils.AdminSessionStore;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * 管理员模式专用拦截器。
 * <p>
 * 只挂在 /admin/** 上（登录接口除外），校验请求头 {@code adminToken}，
 * 与 JWT 登录拦截器互不干扰：普通用户/骑手的 token 进不了管理端，
 * 管理端的 adminToken 也换不到骑手接口的访问权。
 */
@Slf4j
@Component
public class AdminModeInterceptor implements HandlerInterceptor {

    private final AdminSessionStore sessionStore;

    public AdminModeInterceptor(AdminSessionStore sessionStore) {
        this.sessionStore = sessionStore;
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
        String token = request.getHeader("adminToken");
        String username = sessionStore.validate(token);
        if (username == null) {
            log.info("管理员模式未登录或会话过期：{}", request.getRequestURI());
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json;charset=utf-8");
            response.getWriter().write(JSONObject.toJSONString(Result.unauthorized()));
            return false;
        }
        request.setAttribute("adminUser", username);
        return true;
    }
}
