package com.english9x.content.importer;

import io.swagger.v3.oas.annotations.Operation;
import java.nio.charset.StandardCharsets;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartHttpServletRequest;

/**
 * Bulk Multi-Part TOEIC / Exam Pack Importer endpoints (/api/cms/import/exam-pack*).
 * Supports uploading a JSON or CSV exam pack together with an optional .zip of audio (.mp3) and image (.png/.jpg) files.
 */
@RestController
class ExamPackImportController {

    private static final MediaType CSV_UTF8 = new MediaType("text", "csv", StandardCharsets.UTF_8);

    private final ExamPackImportService service;

    ExamPackImportController(ExamPackImportService service) {
        this.service = service;
    }

    @GetMapping("/api/cms/import/exam-pack/sample.json")
    @Operation(summary = "Download a ready-to-edit JSON Exam Pack sample for any of the 6 certificates")
    ResponseEntity<byte[]> sampleJson(@RequestParam(required = false, defaultValue = "TOEIC") String examCode) {
        String code = (examCode == null || examCode.isBlank()) ? "TOEIC" : examCode.trim().toUpperCase(java.util.Locale.ROOT);
        String slug = code.toLowerCase(java.util.Locale.ROOT).replace('_', '-');
        return download(MediaType.APPLICATION_JSON, slug + "-exam-pack-sample.json", service.sampleJsonBytes(code));
    }

    @GetMapping("/api/cms/import/exam-pack/sample.csv")
    @Operation(summary = "Download a ready-to-edit CSV Exam Pack sample for any of the 6 certificates")
    ResponseEntity<byte[]> sampleCsv(@RequestParam(required = false, defaultValue = "TOEIC") String examCode) {
        String code = (examCode == null || examCode.isBlank()) ? "TOEIC" : examCode.trim().toUpperCase(java.util.Locale.ROOT);
        String slug = code.toLowerCase(java.util.Locale.ROOT).replace('_', '-');
        return download(CSV_UTF8, slug + "-exam-pack-sample.csv", service.sampleCsvBytes(code));
    }

    @PostMapping(path = "/api/cms/import/exam-pack", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Import a complete multi-part official exam pack (.json or .csv + optional .zip of .mp3/.png media) across any of the 6 certificates")
    ResponseEntity<ExamPackImportService.PackResult> importPack(
            @RequestParam(required = false) String examCode,
            @RequestParam(required = false) String variant,
            @RequestParam(required = false) String title,
            @RequestParam(defaultValue = "true") boolean publish,
            @RequestParam(defaultValue = "true") boolean createExam,
            MultipartHttpServletRequest request) {
        ExamPackImportService.PackResult res = service.importPack(
                examCode,
                variant,
                title,
                publish,
                createExam,
                request.getFile("specFile"),
                request.getFile("mediaZip"));
        return ResponseEntity.status(HttpStatus.CREATED)
                .cacheControl(CacheControl.noStore())
                .body(res);
    }

    private static ResponseEntity<byte[]> download(MediaType type, String filename, byte[] bytes) {
        return ResponseEntity.ok()
                .contentType(type)
                .cacheControl(CacheControl.noStore())
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(filename, StandardCharsets.UTF_8).build().toString())
                .body(bytes);
    }
}
