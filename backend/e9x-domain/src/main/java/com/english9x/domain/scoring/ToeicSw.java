package com.english9x.domain.scoring;

/** Official ETS TOEIC Speaking & Writing scoring rules: Speaking (0..200 step 10) + Writing (0..200 step 10) = Total (0..400). */
public final class ToeicSw {

    private ToeicSw() {}

    public static int total(int speaking, int writing) {
        requireSection(speaking, "speaking");
        requireSection(writing, "writing");
        return speaking + writing;
    }

    public static void requireSection(int score, String name) {
        if (score < 0 || score > 200 || score % 10 != 0) {
            throw new IllegalArgumentException(name + " must be in [0, 200] and a multiple of 10: " + score);
        }
    }
}
