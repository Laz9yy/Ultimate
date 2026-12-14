package com.test.demo.controller;

import com.test.demo.pojo.Result;
import com.test.demo.service.FavoriteService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/favorite")
public class FavoriteController {

    @Autowired
    private FavoriteService favoriteService;

    /** 收藏/取消收藏 */
    @PostMapping("/toggle")
    public Result toggle(Integer userId, Integer dishId, Integer merchantId) {
        if (userId == null || dishId == null) {
            return Result.error("缺少用户或菜品参数");
        }
        boolean favorited = favoriteService.toggle(userId, dishId, merchantId);
        return Result.success(favorited);
    }

    /** 当前用户收藏的菜品 id 列表（用于列表页点亮爱心） */
    @GetMapping("/ids")
    public Result ids(Integer userId) {
        return Result.success(favoriteService.favoriteDishIds(userId));
    }

    /** 我的收藏菜品列表 */
    @GetMapping("/list")
    public Result list(Integer userId) {
        return Result.success(favoriteService.list(userId));
    }
}
