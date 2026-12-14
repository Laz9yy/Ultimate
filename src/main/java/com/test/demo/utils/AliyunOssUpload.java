package com.test.demo.utils;


import com.aliyun.oss.OSS;
import com.aliyun.oss.OSSClient;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.util.UUID;

/**
 * 阿里云上传文件的工具包 商家上传菜品图片调用这个工具包
 */
@Component
public class AliyunOssUpload {
    //获取阿里云的静态oss配置
    @Autowired
    AliyunOssUploadProperties properties;

    /**
     * 文件上传方法
     * @param file
     * @return文件上传到oss的地址
     * @throws IOException
     */
    public String upload(MultipartFile file) throws IOException {
        //获取文件上传的输入流
        InputStream inputStream = file.getInputStream();
        //获取阿里云oss的静态配置注入
        String endpoint = properties.getEndpoint();
        String bucketName = properties.getBucketName();
        String accessKeyId = properties.getAccessKeyId();
        String accessKeySecret=properties.getAccessKeySecret();
        //采用uuid的方式给文件名命名 放置文件因为名字重复而被覆盖
        //获取文件名
        String originalFilename = file.getOriginalFilename();
        //获取文件后缀
        String suffix = originalFilename.substring(originalFilename.lastIndexOf("."));
        //得到新的文件名
        String fileName= UUID.randomUUID().toString()+originalFilename+suffix;
        OSS ossClient=null;
        try {
            //上传文件到oss
            ossClient = new OSSClient(endpoint, accessKeyId, accessKeySecret);
            ossClient.putObject(bucketName, fileName, inputStream);
            //返回文件访问路径 格式:https://bucketName.endpoint/filename
            String url=endpoint.split("//")[0] + "//" + bucketName + "." + endpoint.split("//")[1] + "/" + fileName;
            return url;
        }finally {
            // 关闭ossClient 放到finally保证一定执行
            if(ossClient!=null){
                ossClient.shutdown();
            }
        }
    }
}
