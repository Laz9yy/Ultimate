package com.test.demo.pojo;

import lombok.Data;

import java.math.BigDecimal;

/**
 * 菜品卡片：用于搜索结果与热销榜展示
 */
@Data
public class DishCard {
    private Integer dishId;
    private String dishName;
    private BigDecimal price;
    private String image;
    private String tags;
    private Integer stock;
    private Integer merchantId;
    private String merchantName;
    /** 热销榜中的销量 */
    private Integer qty;
}
