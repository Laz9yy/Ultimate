package com.test.demo.utils;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Data
@Component
@ConfigurationProperties(prefix = "jwt.distribute")
public class JwtUtilsProperties {
    private String signKey;
    private Long expireTime;
}
