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
    @Operation(summary = "Download a ready-to-edit TOEIC 2-Block JSON Exam Pack sample")
    ResponseEntity<byte[]> sampleJson() {
        return download(MediaType.APPLICATION_JSON, "toeic-exam-pack-sample.json", service.sampleJsonBytes());
    }

    @GetMapping("/api/cms/import/exam-pack/sample.csv")
    @Operation(summary = "Download a ready-to-edit TOEIC 7-Part CSV Exam Pack sample")
    ResponseEntity<byte[]> sampleCsv() {
        return download(CSV_UTF8, "toeic-exam-pack-sample.csv", service.sampleCsvBytes());
    }

    @PostMapping(path = "/api/cms/import/exam-pack", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Operation(summary = "Import a complete multi-part TOEIC / official exam pack (.json or .csv + optional .zip of .mp3/.png media)")
    ResponseEntity<ExamPackImportService.PackResult> importPack(
            @RequestParam(required = false) String examCode,
            @RequestParam(required = false) String title,
            @RequestParam(defaultValue = "true") boolean publish,
            @RequestParam(defaultValue = "true") boolean createExam,
            MultipartHttpServletRequest request) {
        ExamPackImportService.PackResult res = service.importPack(
                examCode,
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
