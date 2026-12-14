package com.test.demo.service.impl;

import com.github.pagehelper.Page;
import com.github.pagehelper.PageHelper;
import com.test.demo.mapper.UserMapper;
import com.test.demo.pojo.MerchantExpand;
import com.test.demo.pojo.PageBean;
import com.test.demo.pojo.User;
import com.test.demo.service.UserService;
import com.test.demo.utils.JwtUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class UserServiceImpl implements UserService {
    @Autowired
    UserMapper userMapper;
    @Autowired
    JwtUtils jwtUtils;
    @Override
    public User login(User user){
        return userMapper.getByLogin(user);
    }

    @Override
    public String jwtDistribute(User user){
        Map<String,Object> claims = new HashMap<>();
        claims.put("password",user.getPassword());
        claims.put("username",user.getUsername());
        claims.put("roleId",user.getRoleId());
        return jwtUtils.generateJwt(claims);
    }

    /**
     * 向数据库中插入注册的账号信息
     * @param user
     */
    @Override
    public void insertUser(User user){
        user.setCreatedAt(LocalDateTime.now());
        user.setUpdatedAt(LocalDateTime.now());
        user.setWallet(0f);
        userMapper.insertUser(user);
    }

    @Override
    public PageBean selectMerchantByCondition(Integer page, Integer rows, Short merchantRole, String merchantName){
        PageHelper.startPage(page,rows);
        List<MerchantExpand> merchantExpands = userMapper.selectMerchantByCondition(merchantRole,merchantName);
        Page<MerchantExpand> pageinfo=(Page<MerchantExpand>) merchantExpands;
        return new PageBean(pageinfo.getTotal(),pageinfo.getResult());
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public BigDecimal walletAdd(Integer userId, BigDecimal walletAdd){
        BigDecimal currentWallet = userMapper.selectWalletByUserId(userId);
        BigDecimal newWallet = currentWallet.add(walletAdd);
        if(newWallet.compareTo(currentWallet)>0){
            userMapper.updateWallet(newWallet,userId);
            return newWallet;
        }else return null;
    }

    @Override
    public void changeUser(User user){
        userMapper.updateUser(user);
    }
    @Override
    public BigDecimal walletCheck(Integer userId){
        return userMapper.selectWalletByUserId(userId);
    }

    @Override
    public User getUserInfo(Integer userId){
        return userMapper.selectById(userId);
    }
}
