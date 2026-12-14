package com.test.demo.pojo;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class DishOrder {
    private Integer orderId;
    private Integer userId;
    private Integer merchantId;
    private Short status;
    private LocalDateTime createdAt;
    private LocalDateTime finishAt;
    private BigDecimal sumPrice;
    private String remark;
    /** 收货地址：商家按此地址把餐送到买家手中 */
    private String address;
    /** 配送方式：0 到店自提，1 外卖配送 */
    private Integer deliveryType;
    /** 配送费（外卖为 2.50，自提为 0） */
    private BigDecimal deliveryFee;
    /** 从地址解析出的楼号，骑手按楼号从小到大配送 */
    private Integer buildingNo;
    /** 预约自取时间（自提订单可选） */
    private LocalDateTime pickupTime;
    /** 自提核销码（4 位数字，商家核销取餐时使用） */
    private String pickupCode;
    /** 骑手 id，未接单时为 null */
    private Integer riderId;
    /** 骑手状态：0 待接单 1 已接单 2 配送中 3 已送达 */
    private Integer riderStatus;
    /** 接单方式：0 未接 1 管理员派单 2 骑手抢单 */
    private Integer dispatchType;
    private LocalDateTime acceptedAt;
    private LocalDateTime deliveredAt;
}
