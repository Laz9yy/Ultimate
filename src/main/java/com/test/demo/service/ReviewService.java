package com.test.demo.service;

import com.test.demo.pojo.Review;

import java.util.List;
import java.util.Map;

public interface ReviewService {

    /** 买家评价；返回 null 表示成功，否则返回失败原因 */
    String add(Integer orderId, Integer userId, Integer rating, String content);

    Review getByOrder(Integer orderId);

    List<Review> listByMerchant(Integer merchantId, Integer limit);

    /** 店铺评价概览：平均分、评价数、最近评价 */
    Map<String, Object> shopSummary(Integer merchantId, Integer limit);

    /** 商家回复；返回 null 表示成功 */
    String reply(Integer reviewId, Integer merchantId, String reply);
}
