package com.chisikiroom.administration.presentation;

import com.chisikiroom.administration.application.ClientActivityService;
import com.chisikiroom.administration.infrastructure.ClientAddressResolver;
import com.chisikiroom.common.security.CurrentUser;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.UUID;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/client-activity")
public class ClientActivityController {

    private final ClientActivityService service;
    private final ClientAddressResolver addresses;

    public ClientActivityController(
        ClientActivityService service,
        ClientAddressResolver addresses
    ) {
        this.service = service;
        this.addresses = addresses;
    }

    public record Activity(
        @NotNull UUID clientId,
        UUID roomId,
        @NotNull @Pattern(regexp = "home|chat|quiz|ranking") String view
    ) {}

    @PostMapping
    public void update(
        Authentication auth,
        HttpServletRequest request,
        @Valid @RequestBody Activity input
    ) {
        service.update(
            CurrentUser.id(auth),
            input.clientId(),
            addresses.resolve(request),
            input.roomId(),
            input.view()
        );
    }
}
