package com.test.demo.service.impl;

import com.github.pagehelper.Page;
import com.github.pagehelper.PageHelper;
import com.test.demo.mapper.DishMapper;
import com.test.demo.pojo.DishCard;
import com.test.demo.pojo.PageBean;
import com.test.demo.service.DishSearchService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class DishSearchServiceImpl implements DishSearchService {

    /**
     * 轻量“语义”映射：把口语化描述映射到商家填写的标签上。
     * 真正的 Embedding 检索是后续规划，这里先解决“减脂少油”“清淡早餐”这类常见说法。
     */
    private static final Map<String, String[]> SYNONYMS = new LinkedHashMap<>();

    static {
        SYNONYMS.put("减脂", new String[]{"低脂", "清淡", "少油"});
        SYNONYMS.put("低脂", new String[]{"低脂", "清淡"});
        SYNONYMS.put("清淡", new String[]{"清淡", "少油"});
        SYNONYMS.put("健康", new String[]{"低脂", "清淡"});
        SYNONYMS.put("少油", new String[]{"少油", "清淡"});
        SYNONYMS.put("早餐", new String[]{"早餐"});
        SYNONYMS.put("辣", new String[]{"辣"});
        SYNONYMS.put("甜", new String[]{"甜"});
        SYNONYMS.put("面", new String[]{"面食"});
        SYNONYMS.put("饮品", new String[]{"饮品", "奶茶"});
    }

    @Autowired
    private DishMapper dishMapper;

    @Override
    public PageBean search(String keyword, Integer page, Integer rows) {
        List<String> keywords = expand(keyword);
        if (keywords.isEmpty()) {
            return new PageBean(0L, new ArrayList<>());
        }
        PageHelper.startPage(page == null || page < 1 ? 1 : page, rows == null ? 10 : rows);
        List<DishCard> list = dishMapper.selectByKeywords(keywords);
        Page<DishCard> pageinfo = (Page<DishCard>) list;
        return new PageBean(pageinfo.getTotal(), pageinfo.getResult());
    }

    @Override
    public List<DishCard> hot(Integer limit) {
        int size = (limit == null || limit <= 0) ? 10 : Math.min(limit, 20);
        return dishMapper.selectHotDishes(size);
    }

    private List<String> expand(String keyword) {
        String raw = keyword == null ? "" : keyword.trim();
        List<String> out = new ArrayList<>();
        if (!raw.isEmpty()) {
            out.add(raw);
        }
        for (Map.Entry<String, String[]> entry : SYNONYMS.entrySet()) {
            if (raw.contains(entry.getKey())) {
                for (String value : entry.getValue()) {
                    if (!out.contains(value)) {
                        out.add(value);
                    }
                }
            }
        }
        return out.size() > 6 ? out.subList(0, 6) : out;
    }
}
