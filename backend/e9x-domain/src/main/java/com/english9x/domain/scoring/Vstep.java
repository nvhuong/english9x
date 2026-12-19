package com.english9x.domain.scoring;

/**
 * Official Vietnam VSTEP (B1-B2-C1, Ministry of Education and Training) scoring rules:
 * four skills on a 0..10 scale; overall average rounded to the nearest 0.5 (e.g. 3.75 -> 4.0 B1, 5.75 -> 6.0 B2, 8.25 -> 8.5 C1).
 */
public final class Vstep {

    private Vstep() {}

    public static double overall(double listening, double reading, double writing, double speaking) {
        requireSkill(listening, "listening");
        requireSkill(reading, "reading");
        requireSkill(writing, "writing");
        requireSkill(speaking, "speaking");
        double avg = (listening + reading + writing + speaking) / 4.0;
        return Math.floor(avg * 2.0 + 0.5 + 1e-9) / 2.0;
    }

    /** Task 1 accounts for 1/3 and Task 2 for 2/3 of the VSTEP Writing score, rounded to 0.5 for skill band reporting. */
    public static double writingScore(double task1, double task2) {
        requireSkill(task1, "task1");
        requireSkill(task2, "task2");
        double weighted = (task1 + 2.0 * task2) / 3.0;
        return Math.floor(weighted * 2.0 + 0.5 + 1e-9) / 2.0;
    }

    public static String cefrLevel(double overall) {
        requireSkill(overall, "overall");
        if (overall < 4.0) {
            return "BELOW_B1";
        }
        if (overall < 6.0) {
            return "B1";
        }
        if (overall < 8.5) {
            return "B2";
        }
        return "C1";
    }

    public static void requireSkill(double score, String name) {
        if (!(score >= 0.0 && score <= 10.0)) {
            throw new IllegalArgumentException(name + " must be in [0.0, 10.0]: " + score);
        }
    }
}
