package com.test.demo.pojo;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 管理员模式的发单记录
 */
@Data
@AllArgsConstructor
@NoArgsConstructor
public class DispatchRecord {

    /** 发送失败 */
    public static final int STATUS_FAILED = 0;
    /** 已发送，等待骑手确认接收 */
    public static final int STATUS_SENT = 1;
    /** 骑手已接收（开始配送） */
    public static final int STATUS_ACCEPTED = 2;
    /** 已送达/已完成 */
    public static final int STATUS_DELIVERED = 3;

    private Integer id;
    private Integer orderId;
    private Integer riderId;
    private String riderName;
    private String adminName;
    private Integer status;
    private String reason;
    /** 订单内容快照，便于事后核对 */
    private String orderContent;
    private String address;
    private BigDecimal sumPrice;
    private LocalDateTime createdAt;
    private LocalDateTime acceptedAt;
    private LocalDateTime deliveredAt;
}
