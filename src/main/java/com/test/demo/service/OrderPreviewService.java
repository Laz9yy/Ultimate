package com.test.demo.service;

import com.test.demo.pojo.DishOrder;
import com.test.demo.pojo.OrderDishes;
import com.test.demo.pojo.OrderPreview;
import com.test.demo.pojo.PageBean;

import java.math.BigDecimal;
import java.util.List;

public interface OrderPreviewService {
    public Integer insertOrderPreview(OrderPreview orderPreview);


    public boolean payOrder(Integer orderId, Integer userId);

    public Short checkOrderStatus(Integer orderId);

    public boolean deleteDishOrder(Integer orderId);

    public PageBean getDishOrder(Integer userId, String merchantName,Integer page, Integer rows);

    public List<OrderDishes> getOrderPreview(Integer orderId);

    /**
     * 查询订单主体信息（收货地址、备注、金额、状态）
     */
    public DishOrder getOrderInfo(Integer orderId);

    public boolean orderFinish(Integer orderId);

    /**
     * 商家核销自提订单：校验核销码后完成订单并把金额结算给商家
     * @return null 表示成功，否则返回失败原因
     */
    public String verifyPickup(Integer orderId, Integer merchantId, String code);
}
