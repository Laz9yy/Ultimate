package com.test.demo.controller;

import com.test.demo.pojo.DishOrder;
import com.test.demo.pojo.OrderPreview;
import com.test.demo.pojo.Result;
import com.test.demo.service.OrderPreviewService;
import com.test.demo.utils.AddressUtils;
import com.test.demo.utils.OrderConst;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@Slf4j
@RestController()
@RequestMapping("/orderPreview")
public class OrderPreviewController {

    @Autowired
    private OrderPreviewService orderPreviewService;

    /**
     * 前端传递订单的总消费以及用户和商家的id 以及订单的各个菜品信息 后端根据这些信息 将其添加到对应的数据库
     * 配送方式：0 到店自提（不需要地址），1 外卖配送（地址必填，额外收 2.5 元配送费）
     * @param orderPreview
     * @return
     */
    @PostMapping("/add")
    public Result orderPreviewCreate(@RequestBody OrderPreview orderPreview){
        Integer deliveryType = orderPreview.getDeliveryType() == null
                ? OrderConst.DELIVERY_SELF : orderPreview.getDeliveryType();
        if(deliveryType != OrderConst.DELIVERY_SELF && deliveryType != OrderConst.DELIVERY_TAKEOUT){
            return Result.error("配送方式不正确");
        }
        String address = orderPreview.getAddress() == null ? "" : orderPreview.getAddress().trim();
        if(address.length() > 255){
            return Result.error("收货地址过长，请控制在 255 个字符以内");
        }
        BigDecimal deliveryFee = BigDecimal.ZERO;
        Integer buildingNo = null;
        if(deliveryType == OrderConst.DELIVERY_TAKEOUT){
            if(address.isEmpty()){
                return Result.error("外卖配送需要填写收货地址，骑手要知道送到哪");
            }
            deliveryFee = OrderConst.DELIVERY_FEE;
            buildingNo = AddressUtils.parseBuildingNo(address);
        }else if(address.isEmpty()){
            address = "到店自提";
        }
        String remark = orderPreview.getRemark() == null ? "" : orderPreview.getRemark().trim();
        if(remark.length() > 100){
            return Result.error("备注过长，请控制在 100 个字符以内");
        }
        orderPreview.setAddress(address);
        orderPreview.setRemark(remark);
        orderPreview.setDeliveryType(deliveryType);
        orderPreview.setDeliveryFee(deliveryFee);
        orderPreview.setBuildingNo(buildingNo);
        // 预约自取时间：只对自提订单有意义，传了就必须是将来时间
        if(deliveryType == OrderConst.DELIVERY_SELF && orderPreview.getPickupTime() != null){
            if(orderPreview.getPickupTime().isBefore(java.time.LocalDateTime.now())){
                return Result.error("预约取餐时间不能早于当前时间");
            }
        }else{
            orderPreview.setPickupTime(null);
        }
        // 自提订单生成 4 位核销码，商家核销取餐时核对
        if(deliveryType == OrderConst.DELIVERY_SELF){
            orderPreview.setPickupCode(String.format("%04d",
                    java.util.concurrent.ThreadLocalRandom.current().nextInt(1000, 10000)));
        }else{
            orderPreview.setPickupCode(null);
        }
        log.info("数据传递成功{}",orderPreview);
        try {
            return Result.success(orderPreviewService.insertOrderPreview(orderPreview));
        } catch (com.test.demo.exception.StockException e) {
            return Result.error(e.getMessage());
        }
    }

    /**
     * 查询订单主体信息（收货地址、备注、金额、状态）
     * @param orderId
     * @return
     */
    @GetMapping("/orderInfo")
    public Result orderPreviewGetInfo(Integer orderId){
        log.info("查询订单信息{}",orderId);
        DishOrder order = orderPreviewService.getOrderInfo(orderId);
        return order == null ? Result.error("订单不存在") : Result.success(order);
    }

    /**
     * 订单支付接口
     * @param orderId
     * @param userId
     * @return
     */
    @GetMapping("/payOrder")
    public Result orderPreviewPay(Integer orderId, Integer userId){
        log.info("数据传递成功{},{}",orderId,userId);
        return orderPreviewService.payOrder(orderId,userId)?Result.success("支付成功"):Result.success("支付失败，余额不足");
    }

    @GetMapping("/check")
    public Result orderPreviewCheckStatus(Integer orderId){
        log.info("数据传递成功{}",orderId);
        return Result.success(orderPreviewService.checkOrderStatus(orderId));
    }

    @GetMapping("/delete")
    public Result orderPreviewDelete(Integer orderId){
        log.info("数据传递成功{}",orderId);
        return orderPreviewService.deleteDishOrder(orderId)?Result.success("订单已取消"):Result.success("只有待支付的订单才能取消");
    }

    @GetMapping
    public Result orderPreviewGet(Integer userId,
                                  String merchantName,
                                  @RequestParam(defaultValue = "1") Integer page,
                                  @RequestParam(defaultValue = "10") Integer rows){
        log.info("数据传递成功{},商家名为{},第{}页,每页{}条数据",userId,merchantName,page,rows);
        return Result.success(orderPreviewService.getDishOrder(userId,merchantName,page,rows));
    }

    @GetMapping("/{orderId}")
    public Result orderPreviewGetByOrderId(@PathVariable Integer orderId){
        log.info("数据传递成功{}",orderId);
        return Result.success(orderPreviewService.getOrderPreview(orderId));
    }

    @GetMapping("/finishOrder")
    public Result orderFinish(Integer orderId){
        log.info("数据传递成功{}",orderId);
        DishOrder order = orderPreviewService.getOrderInfo(orderId);
        if(order != null && order.getDeliveryType() != null
                && order.getDeliveryType() == OrderConst.DELIVERY_TAKEOUT){
            return Result.error("这是外卖订单，骑手送达后会自动完成并结算，不需要买家确认取餐");
        }
        return orderPreviewService.orderFinish(orderId)?Result.success("订单已完成"):Result.error("订单金额出现问题，后台需要进行修复");
    }
}
