package com.test.demo.service.impl;

import com.test.demo.mapper.DishOrderMapper;
import com.test.demo.mapper.ReviewMapper;
import com.test.demo.pojo.DishOrder;
import com.test.demo.pojo.Review;
import com.test.demo.service.ReviewService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ReviewServiceImpl implements ReviewService {

    private static final int MAX_CONTENT = 500;

    @Autowired
    private ReviewMapper reviewMapper;
    @Autowired
    private DishOrderMapper dishOrderMapper;

    @Override
    @Transactional(rollbackFor = Exception.class)
    public String add(Integer orderId, Integer userId, Integer rating, String content) {
        if (orderId == null || userId == null) {
            return "缺少订单或用户参数";
        }
        if (rating == null || rating < 1 || rating > 5) {
            return "请选择 1-5 星评分";
        }
        String text = content == null ? "" : content.trim();
        if (text.length() > MAX_CONTENT) {
            return "评价内容最多 " + MAX_CONTENT + " 字";
        }
        DishOrder order = dishOrderMapper.selectByOrderId(orderId);
        if (order == null) {
            return "订单不存在";
        }
        if (!userId.equals(order.getUserId())) {
            return "只能评价自己的订单";
        }
        if (order.getStatus() == null || order.getStatus() != 4) {
            return "订单完成后才能评价";
        }
        if (reviewMapper.selectByOrder(orderId) != null) {
            return "该订单已经评价过了";
        }
        Review review = new Review();
        review.setOrderId(orderId);
        review.setUserId(userId);
        review.setMerchantId(order.getMerchantId());
        review.setRating(rating);
        review.setContent(text);
        reviewMapper.insert(review);
        return null;
    }

    @Override
    public Review getByOrder(Integer orderId) {
        return reviewMapper.selectByOrder(orderId);
    }

    @Override
    public List<Review> listByMerchant(Integer merchantId, Integer limit) {
        int size = (limit == null || limit <= 0) ? 50 : Math.min(limit, 100);
        return reviewMapper.selectByMerchant(merchantId, size);
    }

    @Override
    public Map<String, Object> shopSummary(Integer merchantId, Integer limit) {
        int size = (limit == null || limit <= 0) ? 5 : Math.min(limit, 20);
        BigDecimal avg = reviewMapper.avgRating(merchantId);
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("avgRating", avg == null ? BigDecimal.ZERO : avg);
        data.put("reviewCount", reviewMapper.countByMerchant(merchantId));
        data.put("reviews", reviewMapper.selectByMerchant(merchantId, size));
        return data;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public String reply(Integer reviewId, Integer merchantId, String reply) {
        if (reviewId == null || merchantId == null) {
            return "缺少评价或商家参数";
        }
        String text = reply == null ? "" : reply.trim();
        if (text.isEmpty()) {
            return "回复内容不能为空";
        }
        if (text.length() > MAX_CONTENT) {
            return "回复最多 " + MAX_CONTENT + " 字";
        }
        Review review = reviewMapper.selectById(reviewId);
        if (review == null) {
            return "评价不存在";
        }
        if (!merchantId.equals(review.getMerchantId())) {
            return "只能回复本店的评价";
        }
        int rows = reviewMapper.reply(reviewId, merchantId, text, LocalDateTime.now());
        return rows > 0 ? null : "回复失败，请稍后重试";
    }
}
