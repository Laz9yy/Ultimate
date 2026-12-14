package com.test.demo.mapper;

import com.test.demo.pojo.OrderDishTemp;
import com.test.demo.pojo.OrderDishes;
import com.test.demo.pojo.OrderPreview;
import org.apache.ibatis.annotations.Mapper;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Mapper
public interface OrderPreviewMapper {


    /**
     * 向order_preview数据表里添加数据
     */
    public void insertOrderPreviewDish(OrderDishTemp orderDishTemp);

    public void deleteDishByOrderId(Integer orderId);

    public List<OrderDishes> selectOrderDishesByOrderId(Integer orderId);
}
