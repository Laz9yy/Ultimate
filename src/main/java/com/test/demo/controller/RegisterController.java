package com.test.demo.controller;

import com.test.demo.pojo.MerchantExpand;
import com.test.demo.pojo.Result;
import com.test.demo.pojo.User;
import com.test.demo.service.MerchantService;
import com.test.demo.service.UserService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@RestController
public class RegisterController {
    @Autowired
    UserService userService;
    @Autowired
    MerchantService merchantService;


    @PostMapping("/register")
    public Result register(@RequestBody User user){
        log.info("成功传入注册信息{}",user);
        Integer roleId = user.getRoleId();
        // 只允许自助注册买家(1)、商家(2)、骑手(3)，管理员账号由数据库预置
        if(roleId == null || roleId < 1 || roleId > 3){
            return Result.error("只能注册买家、商家或骑手账号");
        }
        userService.insertUser(user);
        return Result.success("注册成功!");
    }

    @PostMapping("/register/insertMerchantExpand")
    public Result insertMerchantExpand(@RequestBody MerchantExpand merchantExpand){
        log.info("数据传入成功{}",merchantExpand);
        return merchantService.insertMerchantExpand(merchantExpand)?Result.success("信息添加成功"):Result.error("数据传输错误");
    }
}
