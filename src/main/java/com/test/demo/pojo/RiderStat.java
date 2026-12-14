package com.test.demo.pojo;

import lombok.Data;

import java.math.BigDecimal;

/**
 * 骑手负载统计，用于管理端派单时查看每位骑手当前接了几单
 */
@Data
public class RiderStat {
    private Integer riderId;
    private String username;
    private String name;
    private BigDecimal wallet;
    /** 当前在途（已接单 + 配送中）订单数 */
    private Integer activeCount;
    /** 今天完成的订单数 */
    private Integer todayCount;
    /** 今天收入 */
    private BigDecimal todayIncome;
}
