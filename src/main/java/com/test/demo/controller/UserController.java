package com.test.demo.controller;

import com.test.demo.pojo.Result;
import com.test.demo.pojo.User;
import com.test.demo.service.DishSearchService;
import com.test.demo.service.UserService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@Slf4j
@RestController
public class UserController {
    @Autowired
    private UserService userService;
    @Autowired
    private DishSearchService dishSearchService;

    /** 菜品搜索：支持菜名与标签，兼容“减脂少油”“清淡早餐”等口语化描述 */
    @GetMapping("/mainUserPage/searchDishes")
    public Result searchDishes(String keyword,
                               @RequestParam(defaultValue = "1") Integer page,
                               @RequestParam(defaultValue = "10") Integer rows) {
        return Result.success(dishSearchService.search(keyword, page, rows));
    }

    /** 热销菜品榜 */
    @GetMapping("/mainUserPage/hotDishes")
    public Result hotDishes(@RequestParam(defaultValue = "6") Integer limit) {
        return Result.success(dishSearchService.hot(limit));
    }

    @GetMapping("/mainUserPage")
    public Result selectMerchant(@RequestParam(defaultValue = "1") Integer page,
                                 @RequestParam(defaultValue = "10") Integer rows,
                                 Short merchantRole,
                                 String merchantName
                                 ) {
        log.info("查询参数传入成功{},{},{},{}",page,rows,merchantRole,merchantName);
        return Result.success(userService.selectMerchantByCondition(page,rows,merchantRole,merchantName));
    }

    @GetMapping("/walletAdd")
    public Result walletAdd(Integer userId, BigDecimal walletAdd){
        log.info("数据传入成功{},{}",userId,walletAdd);
        BigDecimal newWallet=userService.walletAdd(userId,walletAdd);
        return newWallet!=null?Result.success(newWallet):Result.error("充值错误");
    }

    @PostMapping("/userChange")
    public Result userChange(@RequestBody User user){
        log.info("数据传入成功{}",user);
        userService.changeUser(user);
        return Result.success("修改成功!");
    }

    @GetMapping("/walletCheck")
    public Result walletCheck(Integer userId){
        return  Result.success(userService.walletCheck(userId));
    }

    @GetMapping("/userInfo")
    public Result userInfo(Integer userId){
        return Result.success(userService.getUserInfo(userId));
    }
}
