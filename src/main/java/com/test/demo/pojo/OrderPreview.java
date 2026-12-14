package com.test.demo.pojo;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;


@Data
@AllArgsConstructor
@NoArgsConstructor
public class OrderPreview {
    private Integer userId;
    private Integer merchantId;
    private BigDecimal sumPrice;
    private List<OrderDishes> orderDishes;
    private Integer orderId;
    private String remark;
    /** 收货地址：外卖订单必填，跟着订单一起入库 */
    private String address;
    /** 配送方式：0 到店自提，1 外卖配送 */
    private Integer deliveryType;
    /** 配送费，后端按配送方式计算 */
    private BigDecimal deliveryFee;
    /** 楼号，后端从地址解析，用于骑手路线排序 */
    private Integer buildingNo;
    /** 预约自取时间（自提订单可选） */
    private java.time.LocalDateTime pickupTime;
    /** 自提核销码（后端生成） */
    private String pickupCode;
}
