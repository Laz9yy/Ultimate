package com.test.demo.mapper;

import com.test.demo.pojo.Dish;
import com.test.demo.pojo.MerchantExpand;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;

@Mapper
public interface MerchantMapper {

    public List<Dish> selectDishesByMerchantId(Integer merchantId);


}
