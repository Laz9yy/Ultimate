package com.test.demo.pojo;

import lombok.Data;

import java.math.BigDecimal;

/**
 * 菜品销量排行
 */
@Data
public class SalesDish {
    private String dishName;
    private Integer qty;
    private BigDecimal amount;
}
