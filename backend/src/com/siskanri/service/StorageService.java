package com.siskanri.service;

import com.siskanri.config.AppConfig;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Set;
import java.util.UUID;

/**
 * Local evidence file storage abstracted via StorageBackend so it can swap to S3 later.
 */
public final class StorageService {
    private static final Set<String> ALLOWED_MIME = Set.of(
            "image/jpeg", "image/png", "image/webp", "application/pdf", "text/plain"
    );
    private static final int MAX_BYTES = 10 * 1024 * 1024;

    public record StoredFile(String storageKey, String fileName, String mimeType, int fileSize) {}

    public interface StorageBackend {
        StoredFile save(int issueId, String originalName, String mimeType, byte[] data);
        byte[] read(String storageKey);
    }

    public static final class LocalStorageBackend implements StorageBackend {
        private final Path baseDir;

        public LocalStorageBackend(String dir) {
            this.baseDir = Path.of(dir).toAbsolutePath().normalize();
            try {
                Files.createDirectories(this.baseDir);
            } catch (IOException e) {
                throw new IllegalStateException("Cannot create upload directory: " + this.baseDir, e);
            }
        }

        @Override
        public StoredFile save(int issueId, String originalName, String mimeType, byte[] data) {
            String safeMime = (mimeType == null || mimeType.isBlank()) ? "application/octet-stream" : mimeType.toLowerCase();
            if (!ALLOWED_MIME.contains(safeMime)) {
                throw new ApiException(400, "Unsupported evidence file type: " + safeMime);
            }
            if (data == null || data.length == 0) {
                throw new ApiException(400, "Uploaded evidence file is empty.");
            }
            if (data.length > MAX_BYTES) {
                throw new ApiException(413, "Evidence file exceeds 10 MB limit.");
            }

            String rawName = Path.of(originalName == null ? "evidence.bin" : originalName).getFileName().toString();
            String safeName = rawName.replaceAll("[^A-Za-z0-9._-]", "_");
            if (safeName.isBlank()) safeName = "evidence.bin";
            if (safeName.length() > 120) safeName = safeName.substring(0, 120);

            String key = "issues/" + issueId + "/" + UUID.randomUUID().toString().replace("-", "") + "_" + safeName;
            Path dest = resolveSafe(key);
            try {
                Files.createDirectories(dest.getParent());
                Files.write(dest, data);
            } catch (IOException e) {
                throw new ApiException(500, "Failed to persist evidence file.");
            }
            return new StoredFile(key, safeName, safeMime, data.length);
        }

        @Override
        public byte[] read(String storageKey) {
            Path target = resolveSafe(storageKey);
            if (!Files.isRegularFile(target)) {
                throw new ApiException(404, "Evidence file not found.");
            }
            try {
                return Files.readAllBytes(target);
            } catch (IOException e) {
                throw new ApiException(500, "Failed to read evidence file.");
            }
        }

        private Path resolveSafe(String key) {
            Path target = baseDir.resolve(key).normalize();
            if (!target.startsWith(baseDir)) {
                throw new ApiException(400, "Invalid storage path.");
            }
            return target;
        }
    }

    public static StorageBackend backend() {
        return new LocalStorageBackend(AppConfig.uploadDir());
    }
}
