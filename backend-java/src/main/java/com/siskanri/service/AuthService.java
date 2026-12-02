package com.siskanri.service;

import com.siskanri.config.ApiException;
import com.siskanri.domain.UserEntity;
import com.siskanri.domain.UserRole;
import com.siskanri.dto.ApiDtos.*;
import com.siskanri.repository.UserRepository;
import com.siskanri.security.JwtService;
import com.siskanri.security.UserPrincipal;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {
    private final UserRepository userRepo;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepo, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepo = userRepo;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    public TokenOut registerStudent(RegisterRequest req) {
        if (userRepo.existsByEmailIgnoreCase(req.email().trim())) {
            throw new ApiException(HttpStatus.CONFLICT, "An account with this email already exists.");
        }
        UserEntity user = new UserEntity();
        user.setEmail(req.email().trim().toLowerCase());
        user.setFullName(req.full_name().trim());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRole(UserRole.STUDENT);
        user.setGender(req.gender());
        user.setCampusId(req.campus_id());
        user.setHostelId(req.hostel_id());
        user.setBlockId(req.block_id());
        user.setRoomNumber(req.room_number());
        UserEntity saved = userRepo.save(user);
        String token = jwtService.generateToken(saved.getId(), saved.getEmail(), saved.getRole());
        return new TokenOut(token, "bearer", toUserOut(saved));
    }

    public TokenOut login(LoginRequest req) {
        UserEntity user = userRepo.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password."));
        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
        }
        String token = jwtService.generateToken(user.getId(), user.getEmail(), user.getRole());
        return new TokenOut(token, "bearer", toUserOut(user));
    }

    public UserEntity requireUser(UserPrincipal principal) {
        return userRepo.findById(principal.id())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "User not found."));
    }

    public UserOut toUserOut(UserEntity u) {
        return new UserOut(
                u.getId(), u.getEmail(), u.getFullName(), u.getRole(), u.getGender(),
                u.getCampusId(), u.getHostelId(), u.getBlockId(), u.getRoomNumber(),
                u.getIsActive(), u.getCreatedAt());
    }
}
