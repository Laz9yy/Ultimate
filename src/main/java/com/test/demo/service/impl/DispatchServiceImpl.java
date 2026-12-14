package com.test.demo.service.impl;

import com.test.demo.mapper.DishOrderMapper;
import com.test.demo.mapper.DispatchRecordMapper;
import com.test.demo.mapper.OrderPreviewMapper;
import com.test.demo.mapper.UserMapper;
import com.test.demo.pojo.DishOrder;
import com.test.demo.pojo.DispatchRecord;
import com.test.demo.pojo.OrderDishes;
import com.test.demo.pojo.User;
import com.test.demo.service.DispatchService;
import com.test.demo.service.RiderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class DispatchServiceImpl implements DispatchService {

    private static final int MAX_RECORDS = 100;

    @Autowired
    private DispatchRecordMapper dispatchRecordMapper;
    @Autowired
    private DishOrderMapper dishOrderMapper;
    @Autowired
    private OrderPreviewMapper orderPreviewMapper;
    @Autowired
    private UserMapper userMapper;
    @Autowired
    private RiderService riderService;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public DispatchRecord dispatch(Integer orderId, Integer riderId, String adminName) {
        DishOrder order = dishOrderMapper.selectByOrderId(orderId);
        User rider = userMapper.selectById(riderId);

        DispatchRecord record = new DispatchRecord();
        record.setOrderId(orderId);
        record.setRiderId(riderId);
        record.setAdminName(adminName == null || adminName.isBlank() ? "canteen" : adminName);
        record.setRiderName(rider == null ? ("#" + riderId) : rider.getUsername());
        record.setCreatedAt(LocalDateTime.now());
        if (order != null) {
            record.setAddress(order.getAddress());
            record.setSumPrice(order.getSumPrice());
        }
        record.setOrderContent(buildOrderContent(orderId));

        // 复用骑手端的接单校验（6 单上限、订单状态、是否已被接走）
        String error = riderService.dispatchOrder(orderId, riderId);
        if (error != null) {
            record.setStatus(DispatchRecord.STATUS_FAILED);
            record.setReason(error);
            dispatchRecordMapper.insert(record);
            return record;
        }
        record.setStatus(DispatchRecord.STATUS_SENT);
        record.setReason("已发送给骑手，等待骑手确认接收");
        dispatchRecordMapper.insert(record);
        return record;
    }

    @Override
    public List<DispatchRecord> recent(Integer limit) {
        int size = (limit == null || limit <= 0) ? 50 : Math.min(limit, MAX_RECORDS);
        return dispatchRecordMapper.selectRecent(size);
    }

    /**
     * 生成订单内容快照，例如「牛肉面×1、可乐×2」
     */
    private String buildOrderContent(Integer orderId) {
        if (orderId == null) {
            return null;
        }
        List<OrderDishes> dishes = orderPreviewMapper.selectOrderDishesByOrderId(orderId);
        if (dishes == null || dishes.isEmpty()) {
            return "（无菜品明细）";
        }
        List<String> parts = new ArrayList<>();
        for (OrderDishes dish : dishes) {
            parts.add((dish.getDishName() == null ? ("菜品#" + dish.getDishId()) : dish.getDishName())
                    + "×" + (dish.getDishNum() == null ? 1 : dish.getDishNum()));
        }
        String content = String.join("、", parts);
        return content.length() > 480 ? content.substring(0, 480) + "…" : content;
    }
}
