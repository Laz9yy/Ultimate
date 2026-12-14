package com.test.demo.pojo;

import lombok.Data;

import java.time.LocalDateTime;

/**
 * 订单评价（一单一评，商家可回复）
 */
@Data
public class Review {
    private Integer id;
    private Integer orderId;
    private Integer userId;
    private Integer merchantId;
    /** 1-5 星 */
    private Integer rating;
    private String content;
    private String reply;
    private LocalDateTime replyAt;
    private LocalDateTime createdAt;

    /** 连表带出的展示字段 */
    private String userName;
    private String merchantName;
}
