package com.english9x.learning.internal;

import com.english9x.learning.internal.PracticeBankDtos.BookmarkRequest;
import com.english9x.learning.internal.PracticeBankDtos.BookmarkState;
import com.english9x.learning.internal.PracticeBankDtos.MockExamSummary;
import com.english9x.learning.internal.PracticeBankDtos.NotebookSummary;
import com.english9x.learning.internal.PracticeBankDtos.PracticeAiGradeRequest;
import com.english9x.learning.internal.PracticeBankDtos.PracticeAiGradeResult;
import com.english9x.learning.internal.PracticeBankDtos.PracticeCheckRequest;
import com.english9x.learning.internal.PracticeBankDtos.PracticeCheckResult;
import com.english9x.learning.internal.PracticeBankDtos.PracticeExerciseView;
import com.english9x.learning.internal.PracticeBankDtos.PracticeTypeSummary;
import io.swagger.v3.oas.annotations.Operation;
import java.util.List;
import java.util.UUID;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * Public & learner Practice Exercise Bank endpoints (/api/practice/*) backed directly by PostgreSQL.
 */
@RestController
class PracticeBankController {

    private final PracticeBankService service;

    PracticeBankController(PracticeBankService service) {
        this.service = service;
    }

    private static <T> ResponseEntity<T> noStore(T body) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(body);
    }

    @GetMapping("/api/practice/types")
    @Operation(summary = "All TOEIC and IELTS exercise types in the catalog with live PUBLISHED practice counts from PostgreSQL")
    ResponseEntity<List<PracticeTypeSummary>> types() {
        return noStore(service.types());
    }

    @GetMapping("/api/practice/exercises")
    @Operation(summary = "Fetch PUBLISHED English9x practice exercises (content and stimulus only, never answer keys)")
    ResponseEntity<List<PracticeExerciseView>> exercises(
            @RequestParam(required = false) String examCode,
            @RequestParam(required = false) String skill,
            @RequestParam(required = false) String typeCode,
            @RequestParam(defaultValue = "false") boolean autoScoredOnly,
            @RequestParam(required = false) Integer limit) {
        return noStore(service.exercises(examCode, skill, typeCode, autoScoredOnly, limit));
    }

    @PostMapping("/api/practice/check")
    @Operation(summary = "Score a practice exercise submission against PostgreSQL and return feedback, explanation, and model answer")
    ResponseEntity<PracticeCheckResult> check(@RequestBody PracticeCheckRequest body) {
        return noStore(service.check(body));
    }

    @PostMapping("/api/practice/ai-grade")
    @Operation(summary = "Grade a productive Writing/Speaking practice response with Gemini AI (requires an active user-scoped AI package)")
    ResponseEntity<PracticeAiGradeResult> aiGrade(@RequestBody PracticeAiGradeRequest body) {
        return noStore(service.aiGrade(body));
    }

    @GetMapping("/api/practice/mock-exams")
    @Operation(summary = "List PUBLISHED official virtual mock exams across all 6 exam systems with section blueprints and learner entitlement state")
    ResponseEntity<List<MockExamSummary>> mockExams(@RequestParam(required = false) String examCode) {
        return noStore(service.mockExams(examCode));
    }

    @GetMapping("/api/practice/notebook/summary")
    @Operation(summary = "Summary of the signed-in learner's Mistake Notebook and Bookmarked questions across exams and sections")
    ResponseEntity<NotebookSummary> notebookSummary(@RequestParam(required = false) String examCode) {
        return noStore(service.notebookSummary(examCode));
    }

    @GetMapping("/api/practice/notebook/exercises")
    @Operation(summary = "Fetch Mistake Notebook or Bookmarked questions for interactive 1-click retry")
    ResponseEntity<List<PracticeExerciseView>> notebookExercises(
            @RequestParam(required = false) String examCode,
            @RequestParam(required = false) String sectionCode,
            @RequestParam(required = false) String typeCode,
            @RequestParam(defaultValue = "WRONG") String filter,
            @RequestParam(required = false) UUID attemptId,
            @RequestParam(required = false) Integer limit) {
        return noStore(service.notebookExercises(examCode, sectionCode, typeCode, filter, attemptId, limit));
    }

    @PostMapping("/api/practice/notebook/bookmark")
    @Operation(summary = "Bookmark/unbookmark a question or attach a personal study note in the learner's Mistake Notebook")
    ResponseEntity<BookmarkState> bookmark(@RequestBody BookmarkRequest body) {
        return noStore(service.toggleBookmark(body));
    }
}
