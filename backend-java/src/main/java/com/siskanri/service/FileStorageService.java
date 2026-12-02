package com.siskanri.service;

import com.siskanri.config.ApiException;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FileStorageService {
    private final Path rootDir;

    public FileStorageService(@Value("${siskanri.storage.upload-dir:uploads}") String uploadDir) {
        this.rootDir = Path.of(uploadDir).toAbsolutePath().normalize();
    }

    public StoredFile save(Long issueId, MultipartFile file) {
        try {
            Files.createDirectories(rootDir);
            String origName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "evidence.bin";
            String safeName = origName.replaceAll("[^a-zA-Z0-9._-]", "_");
            String key = "issue-" + issueId + "-" + UUID.randomUUID().toString().substring(0, 8) + "-" + safeName;
            Path target = rootDir.resolve(key);
            Files.write(target, file.getBytes());
            return new StoredFile(key, safeName, file.getContentType(), file.getSize());
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store repair evidence file.");
        }
    }

    public byte[] readBytes(String storageKey) {
        try {
            Path target = rootDir.resolve(storageKey).normalize();
            if (!Files.exists(target)) {
                throw new ApiException(HttpStatus.NOT_FOUND, "Evidence file not found on disk.");
            }
            return Files.readAllBytes(target);
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to read evidence file.");
        }
    }

    public record StoredFile(String storageKey, String fileName, String mimeType, long fileSize) {}
}
