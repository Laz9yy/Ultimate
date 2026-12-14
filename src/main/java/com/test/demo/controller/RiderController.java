package com.test.demo.controller;

import com.test.demo.pojo.DishOrder;
import com.test.demo.pojo.Result;
import com.test.demo.service.RiderService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * 骑手端接口：订单大厅、我的配送单、接单/送达、收入统计
 */
@Slf4j
@RestController
@RequestMapping("/rider")
public class RiderController {

    @Autowired
    private RiderService riderService;

    /** 订单大厅：已支付、还没人接的外卖订单 */
    @GetMapping("/hall")
    public Result hall() {
        List<DishOrder> orders = riderService.getHallOrders();
        log.info("订单大厅返回 {} 单", orders.size());
        return Result.success(orders);
    }

    /** 我的在途配送单（按楼号从小到大排好顺序） */
    @GetMapping("/orders")
    public Result myOrders(Integer riderId) {
        return Result.success(riderService.getActiveOrders(riderId));
    }

    /** 我的历史配送单 */
    @GetMapping("/history")
    public Result history(Integer riderId, @RequestParam(defaultValue = "20") Integer limit) {
        return Result.success(riderService.getHistory(riderId, limit));
    }

    /** 我的配送统计：在途单数 / 今日完成 / 今日收入 / 钱包 */
    @GetMapping("/stat")
    public Result stat(Integer riderId) {
        return Result.success(riderService.getStat(riderId));
    }

    /** 抢单 */
    @PostMapping("/take")
    public Result take(Integer orderId, Integer riderId) {
        String error = riderService.takeOrder(orderId, riderId);
        return error == null ? Result.success("接单成功，记得按楼号顺序配送") : Result.error(error);
    }

    /** 开始配送 */
    @PostMapping("/start")
    public Result start(Integer orderId, Integer riderId) {
        String error = riderService.startDelivery(orderId, riderId);
        return error == null ? Result.success("已开始配送") : Result.error(error);
    }

    /** 送达：订单完成，骑手拿到 2.5 元酬劳 */
    @PostMapping("/complete")
    public Result complete(Integer orderId, Integer riderId) {
        String error = riderService.completeDelivery(orderId, riderId);
        return error == null ? Result.success("已送达，酬劳 2.50 元已入账") : Result.error(error);
    }
}
