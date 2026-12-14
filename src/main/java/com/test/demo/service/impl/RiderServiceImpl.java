package com.test.demo.service.impl;

import com.test.demo.mapper.DishOrderMapper;
import com.test.demo.mapper.DispatchRecordMapper;
import com.test.demo.mapper.UserMapper;
import com.test.demo.pojo.DishOrder;
import com.test.demo.pojo.RiderStat;
import com.test.demo.service.RiderService;
import com.test.demo.utils.OrderConst;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class RiderServiceImpl implements RiderService {

    @Autowired
    private DishOrderMapper dishOrderMapper;
    @Autowired
    private UserMapper userMapper;
    @Autowired
    private DispatchRecordMapper dispatchRecordMapper;

    @Override
    public List<DishOrder> getHallOrders() {
        return dishOrderMapper.selectHallOrders();
    }

    @Override
    public List<DishOrder> getActiveOrders(Integer riderId) {
        if (riderId == null) {
            return new ArrayList<>();
        }
        return dishOrderMapper.selectActiveByRider(riderId);
    }

    @Override
    public List<DishOrder> getHistory(Integer riderId, Integer limit) {
        if (riderId == null) {
            return new ArrayList<>();
        }
        int size = (limit == null || limit <= 0) ? 20 : Math.min(limit, 100);
        return dishOrderMapper.selectHistoryByRider(riderId, size);
    }

    @Override
    public RiderStat getStat(Integer riderId) {
        List<RiderStat> stats = dishOrderMapper.selectRiderStats();
        for (RiderStat stat : stats) {
            if (riderId != null && riderId.equals(stat.getRiderId())) {
                return fillIncome(stat);
            }
        }
        RiderStat empty = new RiderStat();
        empty.setRiderId(riderId);
        empty.setActiveCount(0);
        empty.setTodayCount(0);
        empty.setTodayIncome(BigDecimal.ZERO);
        empty.setWallet(riderId == null ? BigDecimal.ZERO : userMapper.selectWalletByUserId(riderId));
        return empty;
    }

    @Override
    public List<RiderStat> getAllRiderStats() {
        List<RiderStat> stats = dishOrderMapper.selectRiderStats();
        for (RiderStat stat : stats) {
            fillIncome(stat);
        }
        return stats;
    }

    private RiderStat fillIncome(RiderStat stat) {
        int todayCount = stat.getTodayCount() == null ? 0 : stat.getTodayCount();
        stat.setTodayIncome(OrderConst.RIDER_REWARD.multiply(new BigDecimal(todayCount)));
        return stat;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public String takeOrder(Integer orderId, Integer riderId) {
        return acceptOrder(orderId, riderId, OrderConst.DISPATCH_GRAB);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public String dispatchOrder(Integer orderId, Integer riderId) {
        return acceptOrder(orderId, riderId, OrderConst.DISPATCH_ADMIN);
    }

    /**
     * 抢单和派单共用的接单逻辑：先校验订单和 6 单上限，再用带条件的 update 抢占，
     * 避免两名骑手同时点抢单时把同一单接走两次。
     */
    private String acceptOrder(Integer orderId, Integer riderId, int dispatchType) {
        if (riderId == null) {
            return "骑手信息缺失，请重新登录";
        }
        DishOrder order = dishOrderMapper.selectByOrderId(orderId);
        if (order == null) {
            return "订单不存在";
        }
        if (order.getDeliveryType() == null || order.getDeliveryType() != OrderConst.DELIVERY_TAKEOUT) {
            return "该订单是到店自提，不需要骑手配送";
        }
        if (order.getStatus() == null || (order.getStatus() != 2 && order.getStatus() != 3)) {
            return "订单还未支付或已经完成";
        }
        if (order.getRiderId() != null) {
            return dispatchType == OrderConst.DISPATCH_ADMIN ? "该订单已经有骑手承接" : "手慢了，这单已经被接走";
        }
        int active = dishOrderMapper.countActiveByRider(riderId);
        if (active >= OrderConst.MAX_ACTIVE_ORDERS) {
            return "同时最多承接 " + OrderConst.MAX_ACTIVE_ORDERS + " 单，请先完成手上的订单";
        }
        int rows = dishOrderMapper.claimOrder(orderId, riderId, dispatchType, LocalDateTime.now());
        if (rows == 0) {
            return "手慢了，这单已经被接走";
        }
        return null;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public String startDelivery(Integer orderId, Integer riderId) {
        if (riderId == null) {
            return "骑手信息缺失，请重新登录";
        }
        int rows = dishOrderMapper.updateRiderStatus(orderId, riderId, OrderConst.RIDER_DELIVERING, null);
        if (rows == 0) {
            return "订单状态已变化，请刷新后再试";
        }
        // 骑手开始配送 = 已接收这单，回写管理员发单记录的状态
        dispatchRecordMapper.markAccepted(orderId, riderId, LocalDateTime.now());
        return null;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public String completeDelivery(Integer orderId, Integer riderId) {
        if (riderId == null) {
            return "骑手信息缺失，请重新登录";
        }
        DishOrder order = dishOrderMapper.selectByOrderId(orderId);
        if (order == null) {
            return "订单不存在";
        }
        if (!riderId.equals(order.getRiderId())) {
            return "这不是你的配送单";
        }
        if (order.getRiderStatus() != null && order.getRiderStatus() == OrderConst.RIDER_DELIVERED) {
            return "该订单已经送达";
        }
        LocalDateTime now = LocalDateTime.now();
        int rows = dishOrderMapper.updateRiderStatus(orderId, riderId, OrderConst.RIDER_DELIVERED, now);
        if (rows == 0) {
            return "请先点击「开始配送」，确认送达后才能结算";
        }

        // 买家已支付 商品金额 + 配送费；商家拿到商品金额（配送费抵扣骑手酬劳），骑手拿固定酬劳
        BigDecimal deliveryFee = order.getDeliveryFee() == null ? BigDecimal.ZERO : order.getDeliveryFee();
        BigDecimal sumPrice = order.getSumPrice() == null ? BigDecimal.ZERO : order.getSumPrice();
        BigDecimal merchantIncome = sumPrice.add(deliveryFee).subtract(OrderConst.RIDER_REWARD);
        if (merchantIncome.compareTo(BigDecimal.ZERO) < 0) {
            merchantIncome = BigDecimal.ZERO;
        }
        BigDecimal merchantWallet = userMapper.selectWalletByUserId(order.getMerchantId());
        userMapper.updateWallet(merchantWallet.add(merchantIncome), order.getMerchantId());
        BigDecimal riderWallet = userMapper.selectWalletByUserId(riderId);
        userMapper.updateWallet(riderWallet.add(OrderConst.RIDER_REWARD), riderId);

        // 外卖订单由骑手送达即完成
        dishOrderMapper.updateStatus(orderId, (short) 4, now);
        // 回写管理员发单记录：已接收 -> 已完成
        dispatchRecordMapper.markDelivered(orderId, riderId, now);
        return null;
    }
}
