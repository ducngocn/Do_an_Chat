package com.chatsphere.service;

import io.minio.*;
import io.minio.http.Method;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
@Slf4j
public class FileService {

    private final MinioClient minioClient;

    @Value("${minio.bucket-name}")
    private String bucketName;

    @Value("${minio.endpoint}")
    private String endpoint;

    /** Upload file và trả về URL công khai */
    public String upload(MultipartFile file) {
        try {
            String ext      = getExtension(file.getOriginalFilename());
            String objectName = UUID.randomUUID() + ext;

            minioClient.putObject(PutObjectArgs.builder()
                    .bucket(bucketName)
                    .object(objectName)
                    .stream(file.getInputStream(), file.getSize(), -1)
                    .contentType(file.getContentType())
                    .build());

            // Trả về URL nội bộ qua Backend Proxy
            return "/api/files/" + objectName;

        } catch (Exception e) {
            log.error("Upload MinIO thất bại: {}", e.getMessage());
            throw new RuntimeException("Upload file thất bại");
        }
    }

    /** Lấy thông tin metadata của file (để biết Content-Type và dung lượng) */
    public StatObjectResponse getFileStat(String objectName) {
        try {
            return minioClient.statObject(StatObjectArgs.builder()
                    .bucket(bucketName)
                    .object(objectName)
                    .build());
        } catch (Exception e) {
            log.error("Lấy thông tin file thất bại: {}", e.getMessage());
            throw new RuntimeException("File không tồn tại", e);
        }
    }

    /** Lấy luồng dữ liệu (Stream) của file từ MinIO */
    public java.io.InputStream getFileStream(String objectName) {
        try {
            return minioClient.getObject(GetObjectArgs.builder()
                    .bucket(bucketName)
                    .object(objectName)
                    .build());
        } catch (Exception e) {
            log.error("Tải file thất bại: {}", e.getMessage());
            throw new RuntimeException("Không thể tải file", e);
        }
    }

    private String getExtension(String filename) {
        if (filename == null || !filename.contains(".")) return "";
        return filename.substring(filename.lastIndexOf("."));
    }
}
