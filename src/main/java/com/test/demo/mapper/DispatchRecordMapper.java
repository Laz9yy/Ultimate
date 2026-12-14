package com.test.demo.mapper;

import com.test.demo.pojo.DispatchRecord;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.time.LocalDateTime;
import java.util.List;

@Mapper
public interface DispatchRecordMapper {

    void insert(DispatchRecord record);

    /** 骑手开始配送时，把最近一条「已发送」记录标记为已接收 */
    int markAccepted(@Param("orderId") Integer orderId,
                     @Param("riderId") Integer riderId,
                     @Param("acceptedAt") LocalDateTime acceptedAt);

    /** 骑手送达时，把最近一条「已接收」记录标记为已完成 */
    int markDelivered(@Param("orderId") Integer orderId,
                      @Param("riderId") Integer riderId,
                      @Param("deliveredAt") LocalDateTime deliveredAt);

    List<DispatchRecord> selectRecent(@Param("limit") Integer limit);

    /** 某个订单最近一条发单记录（用于骑手端提示） */
    DispatchRecord selectLatestByOrder(@Param("orderId") Integer orderId);
}
