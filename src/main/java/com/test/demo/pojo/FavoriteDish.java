package com.test.demo.pojo;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 买家收藏的菜品（连表带出菜品与店铺信息，方便直接展示/下单）
 */
@Data
public class FavoriteDish {
    private Integer dishId;
    private String dishName;
    private BigDecimal price;
    private String image;
    private Integer merchantId;
    private String merchantName;
    private LocalDateTime createdAt;
}
