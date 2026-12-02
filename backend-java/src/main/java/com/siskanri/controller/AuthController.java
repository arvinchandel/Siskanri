package com.siskanri.controller;

import com.siskanri.dto.ApiDtos.*;
import com.siskanri.security.UserPrincipal;
import com.siskanri.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public TokenOut register(@Valid @RequestBody RegisterRequest req) {
        return authService.registerStudent(req);
    }

    @PostMapping("/login")
    public TokenOut login(@Valid @RequestBody LoginRequest req) {
        return authService.login(req);
    }

    @GetMapping("/me")
    public UserOut me(@AuthenticationPrincipal UserPrincipal principal) {
        return authService.toUserOut(authService.requireUser(principal));
    }
}
