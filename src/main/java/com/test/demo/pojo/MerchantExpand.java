package com.test.demo.pojo;

import com.fasterxml.jackson.annotation.JsonFormat;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class MerchantExpand {
    private Integer merchantId;
    private String merchantName;
    private Short merchantRole;
    private String position;
    private String backgroundImage;
    private Integer orderSum;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private String phoneNumber;
}
