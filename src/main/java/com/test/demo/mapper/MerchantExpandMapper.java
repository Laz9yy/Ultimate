package com.test.demo.mapper;

import com.test.demo.pojo.DishOrder;
import com.test.demo.pojo.MerchantExpand;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;

@Mapper
public interface MerchantExpandMapper {
    public List<Integer> selectMerchantIdByMerchantName(String merchantName);

    public Integer selectOrderSumByMerchantId(Integer merchantId);

    public MerchantExpand selectByMerchantId(Integer merchantId);

    public void updateOrderSum(Integer merchantId,Integer orderSum);

    public void insertExpand(MerchantExpand merchantExpand);

    public void updateExpand(MerchantExpand merchantExpand);
}
