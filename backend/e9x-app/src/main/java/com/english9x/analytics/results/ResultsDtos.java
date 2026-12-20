package com.english9x.analytics.results;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** The JSON of the results screen (F38) and exam attempt history. */
final class ResultsDtos {

    private ResultsDtos() {}

    record SkillScore(String skill, boolean aggregate, Double score, Double raw, Double rawMax, String label, String source) {}

    record QuestionStimulus(String title, String instructions, String passage, String audioUrl, String imageUrl) {}

    record QuestionResult(
            UUID questionId,
            UUID questionVersionId,
            String sectionCode,
            String skill,
            String typeCode,
            String typeName,
            String interactionKind,
            boolean scored,
            boolean correct,
            double earned,
            double max,
            JsonNode answer,
            JsonNode correctAnswer,
            String explanation,
            String transcript,
            JsonNode content,
            String audioUrl,
            String imageUrl,
            UUID groupVersionId,
            Integer groupPosition,
            QuestionStimulus stimulus,
            boolean bookmarked,
            String sampleAnswer,
            String gradingNotes,
            boolean hasRecording,
            Long recordingSizeBytes) {}

    record AiFeedback(UUID questionId, double band, JsonNode result) {}

    record TeacherFeedback(JsonNode criteria, String comment, double band) {}

    record ProductiveFeedback(String skill, List<AiFeedback> ai, TeacherFeedback teacher) {}

    record AttemptResult(
            UUID attemptId,
            UUID testVersionId,
            String state,
            String examCode,
            String variant,
            String testTitle,
            boolean interrupted,
            Instant submittedAt,
            String aiStatus,
            boolean hasActiveAi,
            List<SkillScore> skills,
            List<QuestionResult> questions,
            List<ProductiveFeedback> feedback) {}

    record AttemptHistoryItem(
            UUID attemptId,
            UUID testVersionId,
            String examCode,
            String variant,
            String testTitle,
            Instant submittedAt,
            String submitReason,
            boolean interrupted,
            boolean graded,
            String aiStatus,
            List<SkillScore> skills) {}

    record UnlockAiRequest(@NotNull UUID attemptId) {}

    record UnlockAiResponse(UUID attemptId, boolean queued, String message) {}

    record TypeRate(String typeCode, String typeName, int correct, int total, double rate) {}

    record LessonRef(UUID courseId, String courseTitle, UUID lessonId, String title) {}

    record Recommendation(String typeCode, String typeName, double rate, List<LessonRef> lessons) {}

    record Weakness(String exam, int attempts, List<TypeRate> types, List<Recommendation> recommendations) {}
}
