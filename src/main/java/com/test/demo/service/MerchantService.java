package com.test.demo.service;

import com.test.demo.pojo.Dish;
import com.test.demo.pojo.MerchantExpand;
import com.test.demo.pojo.PageBean;

public interface MerchantService {
    public PageBean selectDishesByMerchantId(Integer page, Integer rows, Integer merchantId);

    public Integer insertDish(Dish dish);

    public void changeStatus(Short status,Integer dishId);

    public void changeOrderStatus(Short status, Integer orderId);

    public boolean changeDish(Dish dish);

    public boolean insertMerchantExpand(MerchantExpand merchantExpand);

    public boolean changeMerchantExpand(MerchantExpand merchantExpand);

    public PageBean selectAllDishesByMerchantId(Integer page, Integer rows, Integer merchantId);

    public PageBean selectAllOrdersByMerchantId(Integer page, Integer rows, Integer merchantId);

    public MerchantExpand getMerchantExpand(Integer merchantId);

    /** 今日备餐统计 */
    public java.util.List<com.test.demo.pojo.PrepStat> getPrepStats(Integer merchantId);

    /** 近 N 天每日销售额 */
    public java.util.List<com.test.demo.pojo.SalesDaily> getSalesDaily(Integer merchantId, Integer days);

    /** 近 N 天菜品销量排行 */
    public java.util.List<com.test.demo.pojo.SalesDish> getSalesDishes(Integer merchantId, Integer days, Integer limit);
}
