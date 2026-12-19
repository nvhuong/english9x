package com.english9x.learning.internal;

import com.fasterxml.jackson.databind.JsonNode;
import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.util.UUID;

/** Request and response DTOs for the database-backed Practice Exercise Bank (/api/practice/*). */
final class PracticeBankDtos {

    private PracticeBankDtos() {}

    @Schema(name = "PracticeTypeSummary")
    record PracticeTypeSummary(
            String code,
            String examCode,
            String sectionCode,
            String skill,
            int sectionPosition,
            String interactionKind,
            boolean autoScored,
            String name,
            long exerciseCount) {}

    @Schema(name = "PracticeStimulus")
    record PracticeStimulus(
            @Schema(nullable = true) String title,
            @Schema(nullable = true) String instructions,
            @Schema(nullable = true) String passage,
            @Schema(nullable = true) String audioUrl,
            @Schema(nullable = true) String imageUrl) {}

    @Schema(name = "PracticeExerciseView")
    record PracticeExerciseView(
            UUID versionId,
            UUID questionId,
            String examCode,
            String sectionCode,
            String skill,
            String typeCode,
            String typeName,
            String interactionKind,
            boolean autoScored,
            BigDecimal points,
            JsonNode content,
            @Schema(nullable = true) String audioUrl,
            @Schema(nullable = true) String imageUrl,
            @Schema(nullable = true) PracticeStimulus stimulus,
            @Schema(nullable = true) UUID groupVersionId,
            @Schema(nullable = true) Integer groupPosition) {}

    @Schema(name = "PracticeCheckRequest")
    record PracticeCheckRequest(UUID questionVersionId, JsonNode answer) {}

    @Schema(name = "PracticeAiGradeRequest")
    record PracticeAiGradeRequest(UUID questionVersionId, String text) {}

    @Schema(name = "PracticeAiGradeResult")
    record PracticeAiGradeResult(
            double band,
            String model,
            JsonNode result) {}

    @Schema(name = "PracticeCheckResult")
    record PracticeCheckResult(
            boolean correct,
            double earned,
            double maxPoints,
            boolean autoScored,
            String correctAnswer,
            @Schema(nullable = true) String explanation,
            @Schema(nullable = true) String transcript,
            @Schema(nullable = true) String sampleAnswer,
            @Schema(nullable = true) Integer wordCount) {}

    @Schema(name = "MockExamSectionSummary")
    record MockExamSectionSummary(
            int position,
            String sectionCode,
            String skill,
            int durationSec,
            int questionCount) {}

    @Schema(name = "MockExamSummary")
    record MockExamSummary(
            UUID testId,
            UUID testVersionId,
            String examCode,
            @Schema(nullable = true) String variant,
            String title,
            int maxResumes,
            int totalDurationSec,
            int totalQuestions,
            java.util.List<MockExamSectionSummary> sections,
            boolean entitled,
            @Schema(nullable = true) UUID activeAttemptId) {}
}
