package com.chisikiroom.realtime.presentation;

import com.chisikiroom.administration.application.AdminService;
import com.chisikiroom.realtime.application.ServerInformation;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

@RestController
public class ServerInformationController {

    private final ServerInformation information;
    private final AdminService admin;

    public ServerInformationController(ServerInformation information, AdminService admin) {
        this.information = information;
        this.admin = admin;
    }

    @GetMapping("/api/server-info")
    public ResponseEntity<ServerInformation.Info> user() {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(information.get());
    }

    @GetMapping("/api/admin/server-info")
    public ResponseEntity<ServerInformation.Info> administrator(
        @RequestHeader(value = "X-Admin-Key", required = false) String key
    ) {
        admin.authorize(key);
        return user();
    }
}
