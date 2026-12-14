package com.test.demo.service;

import com.test.demo.pojo.PageBean;
import com.test.demo.pojo.User;

import java.math.BigDecimal;

public interface UserService {
    /**
     * 查询登录的信息
     * @param user
     * @return
     */
    public User login(User user);

    /**
     * 登陆成功后下发jwt令牌
     * @param user
     * @return
     */
    public String jwtDistribute(User user);

    public void insertUser(User user);

    public PageBean selectMerchantByCondition(Integer page, Integer rows, Short merchantRole, String merchantName);


    public BigDecimal walletAdd(Integer userId, BigDecimal walletAdd);

    public void changeUser(User user);

    public BigDecimal walletCheck(Integer userId);

    public User getUserInfo(Integer userId);
}
