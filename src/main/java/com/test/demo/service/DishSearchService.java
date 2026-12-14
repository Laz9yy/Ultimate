package com.test.demo.service;

import com.test.demo.pojo.DishCard;
import com.test.demo.pojo.PageBean;

import java.util.List;

/**
 * 菜品搜索与热销推荐
 */
public interface DishSearchService {

    /** 关键词搜索菜品（支持“减脂/清淡/早餐”等口语化词映射到标签） */
    PageBean search(String keyword, Integer page, Integer rows);

    /** 热销菜品榜 */
    List<DishCard> hot(Integer limit);
}
