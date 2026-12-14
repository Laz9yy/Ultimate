package com.test.demo.utils;

import java.math.BigDecimal;

/**
 * 订单相关固定参数
 */
public final class OrderConst {
    /** 外卖配送费（买家支付） */
    public static final BigDecimal DELIVERY_FEE = new BigDecimal("2.50");
    /** 骑手每完成一单的固定酬劳（从商家处结算） */
    public static final BigDecimal RIDER_REWARD = new BigDecimal("2.50");
    /** 骑手最多同时承接的订单数 */
    public static final int MAX_ACTIVE_ORDERS = 6;

    /** 配送方式：到店自提 */
    public static final int DELIVERY_SELF = 0;
    /** 配送方式：外卖配送 */
    public static final int DELIVERY_TAKEOUT = 1;

    /** 骑手状态 */
    public static final int RIDER_PENDING = 0;
    public static final int RIDER_ACCEPTED = 1;
    public static final int RIDER_DELIVERING = 2;
    public static final int RIDER_DELIVERED = 3;

    /** 接单方式 */
    public static final int DISPATCH_NONE = 0;
    public static final int DISPATCH_ADMIN = 1;
    public static final int DISPATCH_GRAB = 2;

    private OrderConst() {
    }
}
