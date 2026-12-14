package com.test.demo.controller;

import com.test.demo.pojo.Result;
import com.test.demo.utils.AliyunOssUpload;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@Slf4j
@RestController
public class UploadController {
    @Autowired
    AliyunOssUpload aliyunOssUpload;

    /**
     * 文件上传接口 上传到阿里云oss的bucket
     * @param file
     * @return文件的url
     * @throws IOException
     */
    @PostMapping("/upload")
    public Result upload(MultipartFile file)throws IOException {
        log.info("接收参数成功{}",file.getOriginalFilename());
        //调用阿里云的工具类进行上传
        String url=aliyunOssUpload.upload(file);
        log.info("文件访问url为{}",url);
        return Result.success(url);
    }
    @PostMapping("/register/upload")
    public Result uploadRegister(MultipartFile file)throws IOException {
        log.info("接收参数成功{}",file.getOriginalFilename());
        //调用阿里云的工具类进行上传
        String url=aliyunOssUpload.upload(file);
        log.info("文件访问url为{}",url);
        return Result.success(url);
    }

}
