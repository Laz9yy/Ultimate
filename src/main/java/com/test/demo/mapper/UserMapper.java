package com.test.demo.mapper;

import com.test.demo.pojo.MerchantExpand;
import com.test.demo.pojo.User;
import org.apache.ibatis.annotations.Mapper;

import java.math.BigDecimal;
import java.util.List;

@Mapper
public interface UserMapper {
    /**
     * 查询数据库是否存在用户信息
     * @param user
     * @return 所查用户信息或者null
     */
    public User getByLogin(User user);

    /**
     * 根据用户 id 查询用户信息
     * @param userId
     * @return 用户信息或 null
     */
    public User selectById(Integer userId);

    /**
     * 向数据库增加用户信息
     * @param user
     */
    public void insertUser(User user);

    public List<MerchantExpand>  selectMerchantByCondition(Short merchantRole, String merchantName);

    public BigDecimal selectWalletByUserId(Integer userId);

    public void updateWallet(BigDecimal wallet,Integer userId);

    public void updateUser(User user);
}
