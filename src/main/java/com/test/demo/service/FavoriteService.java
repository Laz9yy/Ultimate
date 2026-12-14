package com.test.demo.service;

import com.test.demo.pojo.FavoriteDish;

import java.util.List;

public interface FavoriteService {

    /** 收藏/取消收藏，返回收藏后的状态 */
    boolean toggle(Integer userId, Integer dishId, Integer merchantId);

    List<Integer> favoriteDishIds(Integer userId);

    List<FavoriteDish> list(Integer userId);
}
