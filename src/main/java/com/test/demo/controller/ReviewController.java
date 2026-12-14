package com.test.demo.controller;

import com.test.demo.pojo.Result;
import com.test.demo.service.ReviewService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/review")
public class ReviewController {

    @Autowired
    private ReviewService reviewService;

    /** 买家提交评价 */
    @PostMapping("/add")
    public Result add(Integer orderId, Integer userId, Integer rating, String content) {
        String error = reviewService.add(orderId, userId, rating, content);
        return error == null ? Result.success("评价成功，感谢反馈") : Result.error(error);
    }

    /** 查询某个订单的评价 */
    @GetMapping("/order")
    public Result byOrder(Integer orderId) {
        return Result.success(reviewService.getByOrder(orderId));
    }

    /** 商家端评价列表 */
    @GetMapping("/merchant")
    public Result merchantReviews(Integer merchantId, @RequestParam(defaultValue = "50") Integer limit) {
        return Result.success(reviewService.listByMerchant(merchantId, limit));
    }

    /** 店铺评价概览（平均分 + 最近评价），用于店铺页展示 */
    @GetMapping("/shop")
    public Result shop(Integer merchantId, @RequestParam(defaultValue = "3") Integer limit) {
        return Result.success(reviewService.shopSummary(merchantId, limit));
    }

    /** 商家回复评价 */
    @PostMapping("/reply")
    public Result reply(Integer reviewId, Integer merchantId, String reply) {
        String error = reviewService.reply(reviewId, merchantId, reply);
        return error == null ? Result.success("回复成功") : Result.error(error);
    }
}
