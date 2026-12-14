package com.test.demo.service;

import com.test.demo.pojo.DishOrder;
import com.test.demo.pojo.RiderStat;

import java.util.List;

/**
 * 骑手配送相关业务
 */
public interface RiderService {

    /** 订单大厅：已支付、还没人接的外卖订单 */
    List<DishOrder> getHallOrders();

    /** 骑手在途订单，按楼号从小到大排序 */
    List<DishOrder> getActiveOrders(Integer riderId);

    /** 骑手历史完成订单 */
    List<DishOrder> getHistory(Integer riderId, Integer limit);

    /** 单个骑手的负载统计 */
    RiderStat getStat(Integer riderId);

    /** 所有骑手的负载统计（管理端） */
    List<RiderStat> getAllRiderStats();

    /** 骑手抢单；返回 null 表示成功，否则返回失败原因 */
    String takeOrder(Integer orderId, Integer riderId);

    /** 管理员派单；返回 null 表示成功，否则返回失败原因 */
    String dispatchOrder(Integer orderId, Integer riderId);

    /** 开始配送；返回 null 表示成功 */
    String startDelivery(Integer orderId, Integer riderId);

    /** 送达并结算：商家出餐款入账、骑手拿酬劳；返回 null 表示成功 */
    String completeDelivery(Integer orderId, Integer riderId);
}
