package com.test.demo.pojo;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class Result<T> {
    private T data;
    private String message;
    private String code;
    public static <T> Result<T> success(T data) {
        Result<T> result = new Result<T>();
        result.setData(data);
        result.setMessage("success");
        result.setCode("200");
        return result;
    }
    public static <T> Result<T> success(){
        return success(null);
    }

    public static <T> Result<T> success(T data,String message){
        Result<T> result = new Result<T>();
        result.setData(data);
        result.setMessage(message);
        result.setCode("200");
        return result;
    }
    public static <T> Result<T> error(String message){
        Result<T> result = new Result<T>();
        result.setMessage(message);
        result.setCode("500");
        return result;
    }
    public static <T> Result<T> error(){
        return error("error");
    }
    public static <T> Result<T> unauthorized(){
        Result<T> result = new Result<T>();
        result.setMessage("NOT_LOGIN");
        result.setCode("401");
        result.setData(null);
        return result;
    }
    public static <T> Result<T> forbidden(String message){
        Result<T> result = new Result<T>();
        result.setMessage(message);
        result.setCode("403");
        result.setData(null);
        return result;
    }
}
