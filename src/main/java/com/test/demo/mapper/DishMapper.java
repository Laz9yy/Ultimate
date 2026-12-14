package com.test.demo.mapper;

import com.test.demo.pojo.Dish;
import com.test.demo.pojo.DishCard;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

@Mapper
public interface DishMapper {

    public void insertDish(Dish dish);

    public void updateStatus(Short status,Integer dishId);

    public void updateDish(Dish dish);

    public List<Dish> selectAllDishesByMerchantId(Integer merchantId);

    /** 按 id 查询菜品（含库存与版本号） */
    public Dish selectById(@Param("dishId") Integer dishId);

    /**
     * 乐观锁扣库存：只有版本号匹配且库存足够时才更新成功
     */
    public int deductStock(@Param("dishId") Integer dishId,
                           @Param("num") Integer num,
                           @Param("version") Integer version);

    /** 取消订单时回补库存 */
    public int restoreStock(@Param("dishId") Integer dishId, @Param("num") Integer num);

    /** 按关键词（菜名 / 标签）搜索上架菜品 */
    public List<DishCard> selectByKeywords(@Param("keywords") List<String> keywords);

    /** 热销菜品排行（按销量） */
    public List<DishCard> selectHotDishes(@Param("limit") Integer limit);
}
