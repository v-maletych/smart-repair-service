package com.smartrepair;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class) // JWT only, no default user
@ConfigurationPropertiesScan
public class SmartRepairApplication {
    public static void main(String[] args) {
        SpringApplication.run(SmartRepairApplication.class, args);
    }
}
