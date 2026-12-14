package com.test.demo.pojo;

import lombok.Data;

/**
 * 今日备餐统计：某个菜品今天需要准备多少份
 */
@Data
public class PrepStat {
    private String dishName;
    /** 总份数 */
    private Integer totalQty;
    /** 涉及的订单数 */
    private Integer orderCount;
}
