package com.test.demo.mapper;

import com.test.demo.pojo.FavoriteDish;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface FavoriteMapper {

    /** 收藏（重复收藏由唯一索引忽略） */
    int insertIgnore(@Param("userId") Integer userId,
                     @Param("dishId") Integer dishId,
                     @Param("merchantId") Integer merchantId);

    int delete(@Param("userId") Integer userId, @Param("dishId") Integer dishId);

    int count(@Param("userId") Integer userId, @Param("dishId") Integer dishId);

    List<Integer> selectDishIds(@Param("userId") Integer userId);

    List<FavoriteDish> selectByUser(@Param("userId") Integer userId);
}
