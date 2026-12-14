package com.test.demo.mapper;

import com.test.demo.pojo.Dish;
import com.test.demo.pojo.DishOrder;
import com.test.demo.pojo.OrderPreview;
import com.test.demo.pojo.PrepStat;
import com.test.demo.pojo.RiderStat;
import com.test.demo.pojo.SalesDaily;
import com.test.demo.pojo.SalesDish;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Mapper
public interface DishOrderMapper {
    /**
     * 根据前端传来的用户id 商家id 订单总价钱 创建订单信息
     * 注意这里要传一个对象 因为开启了主键返回 而返回的主键是传给这个对象的id
     */
    public Integer insertDishOrder(OrderPreview orderPreview);

    public void updateStatus(Integer orderId, Short status, LocalDateTime finishAt);

    public BigDecimal selectSumPriceByOrderId(Integer orderId);

    public Short selectOrderStatusByOrderId(Integer orderId);

    public void deleteByOrderId(Integer orderId);

    public List<DishOrder> selectByCondition(Integer userId,List<Integer> merchantIds);

    public Integer selectMerchantIdByOrderId(Integer orderId);

    public List<DishOrder> selectByMerchantId(Integer merchantId);

    /**
     * 查询订单主体信息（含收货地址、备注、状态）
     */
    public DishOrder selectByOrderId(Integer orderId);

    /**
     * 订单大厅：已支付、还没有骑手接单的外卖订单
     */
    public List<DishOrder> selectHallOrders();

    /**
     * 骑手在途订单（已接单 / 配送中），按楼号从小到大排序
     */
    public List<DishOrder> selectActiveByRider(@Param("riderId") Integer riderId);

    /**
     * 骑手已完成的历史订单
     */
    public List<DishOrder> selectHistoryByRider(@Param("riderId") Integer riderId,
                                                @Param("limit") Integer limit);

    /**
     * 骑手当前在途单数（用于 6 单上限校验）
     */
    public int countActiveByRider(@Param("riderId") Integer riderId);

    /**
     * 接单：只有还没被人接走的订单才能更新成功（返回受影响行数）
     */
    public int claimOrder(@Param("orderId") Integer orderId,
                          @Param("riderId") Integer riderId,
                          @Param("dispatchType") Integer dispatchType,
                          @Param("acceptedAt") LocalDateTime acceptedAt);

    /**
     * 推进骑手状态：只允许 已接单->配送中、配送中->已送达
     */
    public int updateRiderStatus(@Param("orderId") Integer orderId,
                                 @Param("riderId") Integer riderId,
                                 @Param("riderStatus") Integer riderStatus,
                                 @Param("deliveredAt") LocalDateTime deliveredAt);

    /**
     * 所有骑手的负载统计（管理端派单用）
     */
    public List<RiderStat> selectRiderStats();

    /**
     * 今日备餐统计：按菜品汇总待出餐/已出餐订单的份数
     */
    public List<PrepStat> selectPrepStats(@Param("merchantId") Integer merchantId);

    /** 近 N 天每日销售额（已完成订单） */
    public List<SalesDaily> selectSalesDaily(@Param("merchantId") Integer merchantId,
                                             @Param("days") Integer days);

    /** 近 N 天菜品销量排行 */
    public List<SalesDish> selectSalesDishes(@Param("merchantId") Integer merchantId,
                                             @Param("days") Integer days,
                                             @Param("limit") Integer limit);
}
