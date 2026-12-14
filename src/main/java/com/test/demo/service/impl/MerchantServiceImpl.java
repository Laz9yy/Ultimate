package com.test.demo.service.impl;

import com.github.pagehelper.Page;
import com.github.pagehelper.PageHelper;
import com.test.demo.mapper.DishMapper;
import com.test.demo.mapper.DishOrderMapper;
import com.test.demo.mapper.MerchantExpandMapper;
import com.test.demo.mapper.MerchantMapper;
import com.test.demo.pojo.Dish;
import com.test.demo.pojo.DishOrder;
import com.test.demo.pojo.MerchantExpand;
import com.test.demo.pojo.PageBean;
import com.test.demo.service.MerchantService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class MerchantServiceImpl implements MerchantService {
    @Autowired
    private MerchantMapper merchantMapper;
    @Autowired
    private DishMapper dishMapper;
    @Autowired
    private MerchantExpandMapper merchantExpandMapper;
    @Autowired
    private DishOrderMapper dishOrderMapper;


    @Override
    public PageBean selectDishesByMerchantId(Integer page, Integer rows, Integer merchantId){
        PageHelper.startPage(page, rows);
        List<Dish> dishes = merchantMapper.selectDishesByMerchantId(merchantId);
        Page<Dish> pageinfo = (Page<Dish>) dishes;
        return new PageBean(pageinfo.getTotal(),pageinfo.getResult());
    }

    @Override
    public Integer insertDish(Dish dish){
        dish.setUpdatedAt(LocalDateTime.now());
        dish.setRenewAt(LocalDateTime.now());
        if(dish.getStatus() == null){
            dish.setStatus((short) 1);
        }
        if(dish.getStock() == null){
            dish.setStock(100);
        }
        dishMapper.insertDish(dish);
        return dish.getDishId();
    }
    @Override
    public void changeStatus(Short status,Integer dishId){
        dishMapper.updateStatus(status,dishId);
    }

    @Override
    public void changeOrderStatus(Short status, Integer orderId){
        dishOrderMapper.updateStatus(orderId, status, null);
    }

    @Override
    public boolean changeDish(Dish dish){
        if(dish.getDishId()==null)return false;
        dish.setRenewAt(LocalDateTime.now());
        dishMapper.updateDish(dish);
        return true;
    }

    @Override
    public boolean insertMerchantExpand(MerchantExpand merchantExpand){
        if (
        merchantExpand.getMerchantId()==null||
        merchantExpand.getMerchantName()==null||
        merchantExpand.getPosition()==null||
        merchantExpand.getPhoneNumber()==null
        )return false;
        merchantExpandMapper.insertExpand(merchantExpand);
        return true;
    }


    @Override
    public boolean changeMerchantExpand(MerchantExpand merchantExpand){
        if(merchantExpand.getMerchantId()==null)return false;
        merchantExpandMapper.updateExpand(merchantExpand);
        return true;
    }

    @Override
    public PageBean selectAllDishesByMerchantId(Integer page, Integer rows, Integer merchantId){
        PageHelper.startPage(page, rows);
        List<Dish> dishes = dishMapper.selectAllDishesByMerchantId(merchantId);
        Page<Dish> pageinfo = (Page<Dish>) dishes;
        return new PageBean(pageinfo.getTotal(),pageinfo.getResult());
    }

    @Override
    public PageBean selectAllOrdersByMerchantId(Integer page, Integer rows, Integer merchantId){
        PageHelper.startPage(page, rows);
        List<DishOrder> dishOrders=dishOrderMapper.selectByMerchantId(merchantId);
        Page<DishOrder> pageinfo = (Page<DishOrder>) dishOrders;
        return new PageBean(pageinfo.getTotal(),pageinfo.getResult());
    }

    @Override
    public MerchantExpand getMerchantExpand(Integer merchantId){
        return merchantExpandMapper.selectByMerchantId(merchantId);
    }

    @Override
    public java.util.List<com.test.demo.pojo.PrepStat> getPrepStats(Integer merchantId) {
        return dishOrderMapper.selectPrepStats(merchantId);
    }

    @Override
    public java.util.List<com.test.demo.pojo.SalesDaily> getSalesDaily(Integer merchantId, Integer days) {
        return dishOrderMapper.selectSalesDaily(merchantId, days == null ? 7 : days);
    }

    @Override
    public java.util.List<com.test.demo.pojo.SalesDish> getSalesDishes(Integer merchantId, Integer days, Integer limit) {
        return dishOrderMapper.selectSalesDishes(merchantId, days == null ? 7 : days, limit == null ? 10 : limit);
    }
}
