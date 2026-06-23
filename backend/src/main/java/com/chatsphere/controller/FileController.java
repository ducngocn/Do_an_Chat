package com.chatsphere.controller;

import com.chatsphere.service.FileService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/files")
@RequiredArgsConstructor
public class FileController {

    private static final long   MAX_SIZE_BYTES = 20L * 1024 * 1024; // 20 MB
    private static final List<String> ALLOWED_TYPES = List.of(
            "image/jpeg", "image/png", "image/gif",
            "application/pdf",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/zip");

    private final FileService fileService;

    @PostMapping("/upload")
    public ResponseEntity<?> upload(@RequestParam("file") MultipartFile file) {
        if (file.getSize() > MAX_SIZE_BYTES) {
            return ResponseEntity.badRequest().body("File vượt quá giới hạn 20MB");
        }
        if (!ALLOWED_TYPES.contains(file.getContentType())) {
            return ResponseEntity.badRequest().body("Định dạng file không được hỗ trợ");
        }
        String url = fileService.upload(file);
        return ResponseEntity.ok(Map.of("url", url));
    }

    @GetMapping("/{filename:.+}")
    public ResponseEntity<org.springframework.core.io.InputStreamResource> download(@PathVariable String filename) {
        try {
            io.minio.StatObjectResponse stat = fileService.getFileStat(filename);
            java.io.InputStream stream = fileService.getFileStream(filename);
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(stat.contentType()))
                    .contentLength(stat.size())
                    .body(new org.springframework.core.io.InputStreamResource(stream));
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }
}
