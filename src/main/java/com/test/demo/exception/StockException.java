package com.test.demo.exception;

/**
 * 库存不足（乐观锁扣减失败）时抛出，交由 controller 转成友好提示
 */
public class StockException extends RuntimeException {
    public StockException(String message) {
        super(message);
    }
}
