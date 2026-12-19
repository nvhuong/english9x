package com.english9x.catalog.api;

/** How a score is produced (spec 10.2). Only {@link #TABLE} converts a single raw number; the others combine section results with the domain's own rules. */
public enum ScoreFunction {
    /** raw correct answers to a scaled score through a lookup table. */
    TABLE,
    /** IELTS overall band from the four skills ({@code Ielts.overall}). */
    IELTS_OVERALL,
    /** IELTS writing band from the two tasks ({@code Ielts.writingBand}). */
    IELTS_WRITING_WEIGHTED,
    /** VSTEP overall score (0..10 rounded to 0.5) from the four skills ({@code Vstep.overall}). */
    VSTEP_OVERALL,
    /** VSTEP writing weighted score (1/3 Task 1 + 2/3 Task 2, {@code Vstep.writingScore}). */
    VSTEP_WRITING_WEIGHTED,
    /** Sum of section scores ({@code Toeic.total}, {@code ToeicSw.total}, {@code Toefl.total}, {@code Aptis.total}). */
    SUM
}
