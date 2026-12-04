package com.electromatic.api.config;

import com.electromatic.api.service.AuthService;

public class GenerarHash {
 public static void main(String[] args) {
        String password = "adriano@123";

        String hash = AuthService.hash(password);

        System.out.println("Hash generado:");
        System.out.println(hash);
    }
}
