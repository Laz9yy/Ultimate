package com.test.demo.interceptor;

import com.alibaba.fastjson.JSONObject;
import com.test.demo.pojo.Result;
import com.test.demo.utils.JwtUtils;
import io.jsonwebtoken.Claims;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.servlet.HandlerInterceptor;

@Slf4j
@Component
public class LoginCheckInterceptor implements HandlerInterceptor {
    @Autowired
    private JwtUtils jwtUtils;
    @Override
    public boolean preHandle(HttpServletRequest req, HttpServletResponse resp, Object handler) throws Exception {
        //获取请求头的jwt令牌
        String jwt=req.getHeader("token");
        if(!StringUtils.hasLength(jwt)){
            log.info("请求头为空 返回未登录");
            writeResult(resp, HttpServletResponse.SC_UNAUTHORIZED, Result.unauthorized());
            return false;
        }
        //利用jwt令牌存在则进行校验 调用之前的工具类进行校验 通过捕获异常来辨别是否合法
        Claims claims;
        try {
            claims = jwtUtils.parseJWT(jwt);
        }catch (Exception e){
            log.info("解析失败 返回未登录的错误信息");
            writeResult(resp, HttpServletResponse.SC_UNAUTHORIZED, Result.unauthorized());
            return false;
        }
        // 角色校验：骑手端只给骑手（管理员模式走 AdminModeInterceptor，不在这里校验）
        String uri = req.getRequestURI();
        if (uri.startsWith("/rider/") && !hasRole(claims, 3)) {
            log.info("非骑手访问骑手接口：{}", uri);
            writeResult(resp, HttpServletResponse.SC_FORBIDDEN, Result.forbidden("无权限：请使用骑手账号登录"));
            return false;
        }
        //解析成功 直接放行
        log.info("令牌合法");
        return true;
    }

    private boolean hasRole(Claims claims, int expectedRole) {
        Object roleId = claims.get("roleId");
        if (roleId == null) {
            return false;
        }
        try {
            return Integer.parseInt(String.valueOf(roleId)) == expectedRole;
        } catch (NumberFormatException e) {
            return false;
        }
    }

    private void writeResult(HttpServletResponse resp, int status, Result<?> result) throws Exception {
        resp.setStatus(status);
        resp.setContentType("application/json;charset=utf-8");
        resp.getWriter().write(JSONObject.toJSONString(result));
    }

}
