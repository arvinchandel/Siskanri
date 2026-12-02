package com.siskanri.controller;

import com.siskanri.client.AiServiceClient;
import com.siskanri.dto.ApiDtos.IrisChatRequest;
import com.siskanri.dto.ApiDtos.IrisChatResponse;
import com.siskanri.security.UserPrincipal;
import com.siskanri.service.AuthService;
import jakarta.validation.Valid;
import java.util.HashMap;
import java.util.Map;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/**
 * Spring Boot bridge forwarding /api/v1/iris/** and /api/v1/voice/** to ai-service-python (:8001).
 */
@RestController
@RequestMapping("/api/v1")
public class AiProxyController {
    private final AiServiceClient aiClient;
    private final AuthService authService;

    public AiProxyController(AiServiceClient aiClient, AuthService authService) {
        this.aiClient = aiClient;
        this.authService = authService;
    }

    @PostMapping("/iris/chat")
    public IrisChatResponse irisChat(
            @Valid @RequestBody IrisChatRequest req,
            @AuthenticationPrincipal UserPrincipal principal) {
        var user = authService.requireUser(principal);
        return aiClient.chatWithIris(user, req.message(), req.session_id());
    }

    @GetMapping("/iris/sessions")
    public Object irisSessions(@AuthenticationPrincipal UserPrincipal principal) {
        return aiClient.listIrisSessions(principal.id());
    }

    @GetMapping("/iris/sessions/{sessionId}")
    public Object irisSessionDetail(
            @PathVariable String sessionId,
            @AuthenticationPrincipal UserPrincipal principal) {
        return aiClient.getIrisSession(sessionId, principal.id());
    }

    @PostMapping(value = "/voice/transcribe", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Object voiceTranscribe(@RequestPart("audio") MultipartFile audio) {
        return aiClient.forwardVoice("/ai/voice/transcribe", audio, Map.of());
    }

    @PostMapping(value = "/voice/ask-iris", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Object voiceAskIris(
            @RequestPart("audio") MultipartFile audio,
            @RequestParam(required = false) String session_id,
            @AuthenticationPrincipal UserPrincipal principal) {
        Map<String, Object> params = new HashMap<>();
        params.put("user_id", principal.id());
        if (session_id != null) params.put("session_id", session_id);
        return aiClient.forwardVoice("/ai/voice/ask-iris", audio, params);
    }

    @PostMapping(value = "/voice/report-issue", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('STUDENT','WARDEN')")
    public Object voiceReportIssue(
            @RequestPart("audio") MultipartFile audio,
            @RequestParam(required = false) Long hostel_id) {
        Map<String, Object> params = new HashMap<>();
        if (hostel_id != null) params.put("hostel_id", hostel_id);
        return aiClient.forwardVoice("/ai/voice/report-issue", audio, params);
    }
}
