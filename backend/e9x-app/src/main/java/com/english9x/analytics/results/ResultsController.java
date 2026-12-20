package com.english9x.analytics.results;

import com.english9x.analytics.results.ResultsDtos.AttemptHistoryItem;
import com.english9x.analytics.results.ResultsDtos.AttemptResult;
import com.english9x.analytics.results.ResultsDtos.UnlockAiRequest;
import com.english9x.analytics.results.ResultsDtos.UnlockAiResponse;
import com.english9x.analytics.results.ResultsDtos.Weakness;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The learner's results, attempt history across all 6 exams, and AI grading unlock. */
@RestController
@RequestMapping("/api/results")
class ResultsController {

    private final ResultsService service;

    ResultsController(ResultsService service) {
        this.service = service;
    }

    @GetMapping("/attempts")
    @Operation(summary = "My submitted exam attempt history across all 6 exams")
    ResponseEntity<List<AttemptHistoryItem>> history(@RequestParam(required = false) String exam) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.history(exam));
    }

    @GetMapping("/attempts/{id}")
    @Operation(summary = "The result of one of my attempts")
    ResponseEntity<AttemptResult> attempt(@PathVariable UUID id) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.attempt(id));
    }

    @GetMapping("/attempts/{id}/recordings/{questionId}")
    @Operation(summary = "Replay my own submitted Speaking recording on the post-exam review page")
    ResponseEntity<byte[]> myRecording(@PathVariable UUID id, @PathVariable UUID questionId) {
        ResultsService.LoadedRecording rec = service.myRecording(id, questionId);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .contentType(MediaType.parseMediaType(rec.mime()))
                .body(rec.bytes());
    }

    @PostMapping("/unlock-ai")
    @Operation(summary = "Trigger AI grading on one of my submitted attempts once I hold an active user-scoped AI package")
    ResponseEntity<UnlockAiResponse> unlockAi(@Valid @RequestBody UnlockAiRequest req) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.unlockAi(req.attemptId()));
    }

    @GetMapping("/weakness")
    @Operation(summary = "My weak question types")
    ResponseEntity<Weakness> weakness(@RequestParam(required = false) String exam) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.weakness(exam));
    }
}
