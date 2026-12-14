package com.test.demo.service.impl;

import com.test.demo.mapper.FavoriteMapper;
import com.test.demo.pojo.FavoriteDish;
import com.test.demo.service.FavoriteService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class FavoriteServiceImpl implements FavoriteService {

    @Autowired
    private FavoriteMapper favoriteMapper;

    @Override
    public boolean toggle(Integer userId, Integer dishId, Integer merchantId) {
        if (favoriteMapper.count(userId, dishId) > 0) {
            favoriteMapper.delete(userId, dishId);
            return false;
        }
        favoriteMapper.insertIgnore(userId, dishId, merchantId);
        return true;
    }

    @Override
    public List<Integer> favoriteDishIds(Integer userId) {
        return favoriteMapper.selectDishIds(userId);
    }

    @Override
    public List<FavoriteDish> list(Integer userId) {
        return favoriteMapper.selectByUser(userId);
    }
}
