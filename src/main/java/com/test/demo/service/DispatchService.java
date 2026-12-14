package com.test.demo.service;

import com.test.demo.pojo.DispatchRecord;

import java.util.List;

/**
 * 管理员模式发单业务
 */
public interface DispatchService {

    /**
     * 把订单派给骑手，并记录一条发单记录（成功为「已发送」，失败也留痕）
     */
    DispatchRecord dispatch(Integer orderId, Integer riderId, String adminName);

    /** 最近的发单记录 */
    List<DispatchRecord> recent(Integer limit);
}
