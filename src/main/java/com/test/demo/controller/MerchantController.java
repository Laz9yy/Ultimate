package com.test.demo.controller;

import com.test.demo.pojo.Dish;
import com.test.demo.pojo.MerchantExpand;
import com.test.demo.pojo.Result;
import com.test.demo.service.MerchantService;
import com.test.demo.service.OrderPreviewService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/mainMerchantPage")
public class MerchantController {
    @Autowired
    private MerchantService merchantService;
    @Autowired
    private OrderPreviewService orderPreviewService;

    @GetMapping
    public Result selectByMerchantId(Integer merchantId,
                                     @RequestParam(defaultValue = "1") Integer page ,
                                     @RequestParam(defaultValue = "10")Integer rows){
        log.info("参数传递成功");
        return Result.success(merchantService.selectDishesByMerchantId(page,rows,merchantId));
    }

    @PostMapping("/addDish")
    public Result addDish(@RequestBody Dish dish){
        log.info("前端数据传入成功{}",dish);
        return  Result.success(merchantService.insertDish(dish));
    }

    @GetMapping("/changeStatus")
    public Result changeStatus(@RequestParam(defaultValue = "3") Short status, Integer orderId){
        log.info("修改订单状态{}",status);
        merchantService.changeOrderStatus(status,orderId);
        return Result.success("修改成功");
    }

    @GetMapping("/changeDishStatus")
    public Result changeDishStatus(@RequestParam(defaultValue = "1") Short status,Integer dishId){
        log.info("修改菜品状态{}",status);
        merchantService.changeStatus(status,dishId);
        return Result.success("修改成功");
    }


    @PostMapping("/changeDish")
    public Result changeDish(@RequestBody Dish dish){
        log.info("后端成功接收数据{}",dish);
        return merchantService.changeDish(dish)?Result.success("修改成功！"):Result.error("数据传入错误");
    }

    @PostMapping("/changeMerchantExpand")
    public Result changeMerchantExpand(@RequestBody MerchantExpand merchantExpand){
        log.info("数据传入成功{}",merchantExpand);
        return merchantService.changeMerchantExpand(merchantExpand)?Result.success("数据修改成功"):Result.error("数据传入错误，检查传入数据");
    }

    @GetMapping("/allDishesCheck")
    public Result allDishesCheck(Integer merchantId,
                                 @RequestParam(defaultValue = "1") Integer page,
                                 @RequestParam(defaultValue = "10") Integer rows){
        log.info("数据传入成功{},{},{}",merchantId,page,rows);
        return Result.success(merchantService.selectAllDishesByMerchantId(page,rows,merchantId));
    }

    @GetMapping("/allOrdersCheck")
    public Result allOrdersCheck(Integer merchantId,
                                 @RequestParam(defaultValue = "1") Integer page,
                                 @RequestParam(defaultValue = "10") Integer rows){
        log.info("数据传入成功{},{},{}",merchantId,page,rows);
        return Result.success(merchantService.selectAllOrdersByMerchantId(page,rows,merchantId));
    }

    @GetMapping("/merchantExpandInfo")
    public Result merchantExpandInfo(Integer merchantId){
        return Result.success(merchantService.getMerchantExpand(merchantId));
    }

    @GetMapping("/orderDishes")
    public Result orderDishes(Integer orderId){
        log.info("查询订单菜品{}", orderId);
        return Result.success(orderPreviewService.getOrderPreview(orderId));
    }

    /**
     * 核销自提订单：商家输入买家的 4 位核销码，校验通过后订单完成并结算
     */
    @GetMapping("/verifyPickup")
    public Result verifyPickup(Integer orderId, Integer merchantId, String code){
        String error = orderPreviewService.verifyPickup(orderId, merchantId, code);
        return error == null ? Result.success("核销成功，订单已完成") : Result.error(error);
    }

    /** 今日备餐统计：按菜品汇总还需要准备多少份 */
    @GetMapping("/prepStats")
    public Result prepStats(Integer merchantId){
        return Result.success(merchantService.getPrepStats(merchantId));
    }

    /** 近 N 天每日销售额（默认 7 天） */
    @GetMapping("/salesDaily")
    public Result salesDaily(Integer merchantId, @RequestParam(defaultValue = "7") Integer days){
        return Result.success(merchantService.getSalesDaily(merchantId, days));
    }

    /** 近 N 天菜品销量排行（默认 7 天、前 10 名） */
    @GetMapping("/salesDishes")
    public Result salesDishes(Integer merchantId,
                              @RequestParam(defaultValue = "7") Integer days,
                              @RequestParam(defaultValue = "10") Integer limit){
        return Result.success(merchantService.getSalesDishes(merchantId, days, limit));
    }
}
