package com.test.demo.pojo;

import lombok.Data;

import java.math.BigDecimal;

/**
 * 每日销售汇总（近 N 天）
 */
@Data
public class SalesDaily {
    /** 形如 11-17 */
    private String date;
    private Integer orderCount;
    private BigDecimal amount;
}
