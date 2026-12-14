package com.test.demo.service.impl;

import com.github.pagehelper.Page;
import com.github.pagehelper.PageHelper;
import com.test.demo.exception.StockException;
import com.test.demo.mapper.DishMapper;
import com.test.demo.mapper.DishOrderMapper;
import com.test.demo.mapper.MerchantExpandMapper;
import com.test.demo.mapper.OrderPreviewMapper;
import com.test.demo.mapper.UserMapper;
import com.test.demo.pojo.*;
import com.test.demo.service.OrderPreviewService;
import com.test.demo.utils.OrderConst;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class OrderPreviewServiceImpl implements OrderPreviewService {

    @Autowired
    private OrderPreviewMapper orderPreviewMapper;
    @Autowired
    private UserMapper userMapper;
    @Autowired
    private DishOrderMapper dishOrderMapper;
    @Autowired
    private DishMapper dishMapper;
    @Autowired
    MerchantExpandMapper merchantExpandMapper;

    private final Short payFail=1;
    private final Short paySuccess=2;
    private final Short payFinish=4;

    /**
     * 根据前端传来的数据 添加到对应的数据表
     * 利用注解 开始mysql的事务 遇到任何异常都回滚
     * @param orderPreview
     */
    @Transactional(rollbackFor = Exception.class)
    @Override
    public Integer insertOrderPreview(OrderPreview orderPreview){
        // 先按乐观锁扣库存：任何一道菜不足都抛异常，整单回滚
        for(OrderDishes orderDishes : orderPreview.getOrderDishes()){
            int num = orderDishes.getDishNum() == null ? 0 : orderDishes.getDishNum();
            if(!deductStockSafely(orderDishes.getDishId(), num)){
                String name = orderDishes.getDishName() == null
                        ? ("菜品#" + orderDishes.getDishId()) : orderDishes.getDishName();
                throw new StockException("「" + name + "」库存不足，请减少数量或换一道菜");
            }
        }
        dishOrderMapper.insertDishOrder(orderPreview);
        for(OrderDishes orderDishes : orderPreview.getOrderDishes()){
            orderPreviewMapper.insertOrderPreviewDish(
                    new OrderDishTemp(
                    orderPreview.getUserId(),
                    orderPreview.getMerchantId(),
                    orderPreview.getOrderId(),
                    orderDishes.getDishId(),
                    orderDishes.getDishNum(),
                    orderDishes.getDishSumPrice(),
                    orderDishes.getDishImage(),
                    orderDishes.getDishName()
                    )
            );
        }
        return orderPreview.getOrderId();
    }

    /**
     * 乐观锁扣库存：读版本号 -> 带条件更新 -> 失败重试（最多 3 次）
     * 两个请求同时扣最后几份时，只有一个能更新成功，避免超卖。
     */
    private boolean deductStockSafely(Integer dishId, int num){
        if(dishId == null || num <= 0){
            return true;
        }
        for(int attempt = 0; attempt < 3; attempt++){
            Dish dish = dishMapper.selectById(dishId);
            if(dish == null){
                return false;
            }
            int stock = dish.getStock() == null ? 0 : dish.getStock();
            if(stock < num){
                return false;
            }
            int version = dish.getVersion() == null ? 0 : dish.getVersion();
            if(dishMapper.deductStock(dishId, num, version) > 0){
                return true;
            }
        }
        return false;
    }


    /**
     * 订单支付方法 如果支付成功则返回true反之false
     * @param orderId
     * @param userId
     * @return
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean payOrder(Integer orderId, Integer userId){
        DishOrder order = dishOrderMapper.selectByOrderId(orderId);
        if (order == null || userId == null) {
            return false;
        }
        BigDecimal sumPrice = order.getSumPrice() == null ? BigDecimal.ZERO : order.getSumPrice();
        BigDecimal deliveryFee = order.getDeliveryFee() == null ? BigDecimal.ZERO : order.getDeliveryFee();
        // 外卖订单买家需要额外支付 2.5 元配送费
        BigDecimal total = sumPrice.add(deliveryFee);
        BigDecimal userWallet = userMapper.selectWalletByUserId(userId);
        if (userWallet == null || userWallet.compareTo(total) < 0) {
            return false;
        }
        userMapper.updateWallet(userWallet.subtract(total), userId);
        dishOrderMapper.updateStatus(orderId, paySuccess, LocalDateTime.now());
        return true;
    }

    @Override
    public Short checkOrderStatus(Integer orderId){
        return dishOrderMapper.selectOrderStatusByOrderId(orderId);
    }

    /**
     * 按照orderId删除订单 如果订单状态是1 就删除 如果不是 则不删除 首先检测订单状态 然后满足则先删除菜品 然后删除订单
     * @param orderId
     * @return
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean deleteDishOrder(Integer orderId){
        if (dishOrderMapper.selectOrderStatusByOrderId(orderId).equals(payFail)){
            // 取消未支付订单：把已扣的库存回补
            List<OrderDishes> dishes = orderPreviewMapper.selectOrderDishesByOrderId(orderId);
            orderPreviewMapper.deleteDishByOrderId(orderId);
            dishOrderMapper.deleteByOrderId(orderId);
            if(dishes != null){
                for(OrderDishes dish : dishes){
                    if(dish.getDishId() != null && dish.getDishNum() != null && dish.getDishNum() > 0){
                        dishMapper.restoreStock(dish.getDishId(), dish.getDishNum());
                    }
                }
            }
            return true;
        }else return false;
    }

    @Override
    public PageBean getDishOrder(Integer userId ,String merchantName,Integer page , Integer rows){
        List<Integer> merchantIds=merchantExpandMapper.selectMerchantIdByMerchantName(merchantName);
        PageHelper.startPage(page,rows);
        List<DishOrder> dishOrders=dishOrderMapper.selectByCondition(userId,merchantIds);
        Page<DishOrder> pageinfo=(Page<DishOrder>) dishOrders;
        return new PageBean(pageinfo.getTotal(),pageinfo.getResult());
    }


    @Override
    public List<OrderDishes> getOrderPreview(Integer orderId){
        return orderPreviewMapper.selectOrderDishesByOrderId(orderId);
    }

    @Override
    public DishOrder getOrderInfo(Integer orderId){
        return dishOrderMapper.selectByOrderId(orderId);
    }

    /**
     * 订单变为完成状态 交易金额给打到商家卡上
     * @param orderId
     * @return
     */
    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean orderFinish(Integer orderId){
        DishOrder order = dishOrderMapper.selectByOrderId(orderId);
        if (order == null) {
            return false;
        }
        // 外卖订单由骑手送达后结算，买家不能自己点完成
        if (order.getDeliveryType() != null
                && order.getDeliveryType() == com.test.demo.utils.OrderConst.DELIVERY_TAKEOUT) {
            return false;
        }
        if (dishOrderMapper.selectOrderStatusByOrderId(orderId).equals(payFail)) return false;
        //查询对应的商家id以及订单的金额
        BigDecimal sumPrice=dishOrderMapper.selectSumPriceByOrderId(orderId);
        Integer merchantId=dishOrderMapper.selectMerchantIdByOrderId(orderId);
        BigDecimal merchantWallet=userMapper.selectWalletByUserId(merchantId);
        BigDecimal finishMerchantWallet = merchantWallet.add(sumPrice);
        if(finishMerchantWallet.compareTo(merchantWallet)>0){
            userMapper.updateWallet(finishMerchantWallet,merchantId);
            dishOrderMapper.updateStatus(orderId,payFinish,LocalDateTime.now());
            return true;
        }else return false;
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public String verifyPickup(Integer orderId, Integer merchantId, String code) {
        DishOrder order = dishOrderMapper.selectByOrderId(orderId);
        if (order == null) {
            return "订单不存在";
        }
        if (merchantId == null || !merchantId.equals(order.getMerchantId())) {
            return "这不是本店的订单";
        }
        if (order.getDeliveryType() != null && order.getDeliveryType() == OrderConst.DELIVERY_TAKEOUT) {
            return "外卖订单由骑手送达，不需要核销码";
        }
        if (order.getStatus() == null || order.getStatus() < 2) {
            return "订单还未支付";
        }
        if (order.getStatus() == 4) {
            return "订单已经完成过了";
        }
        String expect = order.getPickupCode();
        if (expect == null || expect.isBlank()) {
            return "该订单没有核销码";
        }
        if (code == null || !expect.equals(code.trim())) {
            return "核销码不正确";
        }
        return orderFinish(orderId) ? null : "核销失败，请稍后重试";
    }
}
