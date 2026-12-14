package com.test.demo.mapper;

import com.test.demo.pojo.Review;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Mapper
public interface ReviewMapper {

    int insert(Review review);

    Review selectByOrder(@Param("orderId") Integer orderId);

    Review selectById(@Param("id") Integer id);

    List<Review> selectByMerchant(@Param("merchantId") Integer merchantId,
                                  @Param("limit") Integer limit);

    int reply(@Param("id") Integer id,
              @Param("merchantId") Integer merchantId,
              @Param("reply") String reply,
              @Param("replyAt") LocalDateTime replyAt);

    BigDecimal avgRating(@Param("merchantId") Integer merchantId);

    int countByMerchant(@Param("merchantId") Integer merchantId);
}
