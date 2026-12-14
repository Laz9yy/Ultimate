package com.test.demo.controller;

import com.test.demo.pojo.LoginResult;
import com.test.demo.pojo.Result;
import com.test.demo.pojo.User;
import com.test.demo.service.impl.UserServiceImpl;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@RestController
public class LoginController {
    @Autowired
    private UserServiceImpl userServiceimpl;
    @PostMapping("/login")
    public Result login(@RequestBody User user) {
        log.info("数据接收成功{}",user);
        User checkUser = userServiceimpl.login(user);
        if(checkUser!=null){
            log.info("查询到登录信息 登录成功！");
            LoginResult loginResult = new LoginResult();
            loginResult.setToken(userServiceimpl.jwtDistribute(checkUser));
            loginResult.setRoleId(checkUser.getRoleId());
            loginResult.setUserId(checkUser.getId());
            return Result.success(loginResult);
        }else {
            log.info("未查询到账号信息");
            return Result.error("登录失败");
        }
    }
    

}
