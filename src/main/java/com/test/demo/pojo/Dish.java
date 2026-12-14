package com.test.demo.pojo;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;


@Data
@AllArgsConstructor
@NoArgsConstructor
public class Dish {
    private Integer dishId;
    private String dishName;
    /** 菜品标签，逗号分隔，如 清淡,早餐,低脂 */
    private String tags;
    private Integer merchantId;
    private Float price;
    private String image;
    private Short status;
    /** 库存 */
    private Integer stock;
    /** 乐观锁版本号 */
    private Integer version;
    private LocalDateTime updatedAt;
    private LocalDateTime renewAt;
}
