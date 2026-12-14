package com.test.demo.pojo;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class OrderDishTemp {
    private Integer userId;
    private Integer merchantId;
    private Integer orderId;
    private Integer dishId;
    private Integer dishNum;
    private BigDecimal dishSumPrice;
    private String dishImage;
    private String dishName;
}
