package com.siskanri.client;

import com.siskanri.config.ApiException;
import com.siskanri.domain.IssueStatus;
import com.siskanri.domain.UserEntity;
import com.siskanri.dto.ApiDtos.IrisChatResponse;
import com.siskanri.repository.CategoryRepository;
import com.siskanri.repository.IssueRepository;
import java.util.Map;
import java.util.Objects;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.multipart.MultipartFile;

/**
 * Spring RestClient bridge delegating Iris AI chat & Whisper STT to the Python FastAPI microservice (port 8001).
 */
@Component
public class AiServiceClient {
    private final RestClient aiRestClient;
    private final IssueRepository issueRepo;
    private final CategoryRepository categoryRepo;

    public AiServiceClient(
            RestClient aiRestClient,
            IssueRepository issueRepo,
            CategoryRepository categoryRepo) {
        this.aiRestClient = aiRestClient;
        this.issueRepo = issueRepo;
        this.categoryRepo = categoryRepo;
    }

    public IrisChatResponse chatWithIris(UserEntity user, String message, String sessionId) {
        try {
            var payload = Map.of(
                    "user_id", user.getId(),
                    "user_name", user.getFullName(),
                    "role", user.getRole().name(),
                    "hostel_context", buildLiveContextSummary(user),
                    "message", message,
                    "session_id", sessionId == null ? "" : sessionId
            );
            return aiRestClient.post()
                    .uri("/ai/iris/chat")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .body(IrisChatResponse.class);
        } catch (RestClientException ex) {
            throw new ApiException(HttpStatus.BAD_GATEWAY,
                    "AI microservice unreachable on port 8001: " + ex.getMessage());
        }
    }

    public Object listIrisSessions(Long userId) {
        try {
            return aiRestClient.get()
                    .uri(uriBuilder -> uriBuilder.path("/ai/iris/sessions")
                            .queryParam("user_id", userId)
                            .build())
                    .retrieve()
                    .body(Object.class);
        } catch (RestClientException ex) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "AI microservice unreachable.");
        }
    }

    public Object getIrisSession(String sessionId, Long userId) {
        try {
            return aiRestClient.get()
                    .uri(uriBuilder -> uriBuilder.path("/ai/iris/sessions/{id}")
                            .queryParam("user_id", userId)
                            .build(sessionId))
                    .retrieve()
                    .body(Object.class);
        } catch (RestClientException ex) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "AI microservice unreachable.");
        }
    }

    public Object forwardVoice(String path, MultipartFile audio, Map<String, Object> queryParams) {
        try {
            byte[] bytes = audio.getBytes();
            var form = new LinkedMultiValueMap<String, Object>();
            form.add("audio", new ByteArrayResource(bytes) {
                @Override
                public String getFilename() {
                    return audio.getOriginalFilename() != null ? audio.getOriginalFilename() : "recording.webm";
                }
            });

            return aiRestClient.post()
                    .uri(uriBuilder -> {
                        var b = uriBuilder.path(path);
                        queryParams.forEach((k, v) -> {
                            if (v != null) b.queryParam(k, v);
                        });
                        return b.build();
                    })
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(form)
                    .retrieve()
                    .body(Object.class);
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.BAD_GATEWAY,
                    "Voice AI microservice error: " + ex.getMessage());
        }
    }

    private String buildLiveContextSummary(UserEntity user) {
        StringBuilder sb = new StringBuilder();
        sb.append("User=").append(user.getFullName()).append(" (").append(user.getRole()).append("). ");
        sb.append("Categories=");
        categoryRepo.findByIsActiveTrueOrderByNameAsc()
                .forEach(c -> sb.append(c.getName()).append("(S=").append(c.getSeverityWeight())
                        .append(",SLA=").append(c.getSlaHours()).append("h) "));
        sb.append("| Active Issues: ");
        issueRepo.findByMergedIntoIdIsNullAndStatusNotOrderByCachedScoreDescCreatedAtDesc(IssueStatus.RESOLVED)
                .stream()
                .filter(i -> user.getHostelId() == null || Objects.equals(i.getHostelId(), user.getHostelId()))
                .limit(10)
                .forEach(i -> sb.append("[#").append(i.getId()).append(" ")
                        .append(i.getTitle()).append(" | ").append(i.getStatus())
                        .append(" | score=").append(i.getCachedScore()).append("] "));
        return sb.toString();
    }
}
