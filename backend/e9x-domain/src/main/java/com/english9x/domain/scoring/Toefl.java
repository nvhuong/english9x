package com.english9x.domain.scoring;

/** Official ETS TOEFL iBT scoring rules: 4 skills (0..30 integer each), total 0..120. */
public final class Toefl {

    private Toefl() {}

    public static int total(int listening, int reading, int writing, int speaking) {
        requireSection(listening, "listening");
        requireSection(reading, "reading");
        requireSection(writing, "writing");
        requireSection(speaking, "speaking");
        return listening + reading + writing + speaking;
    }

    public static void requireSection(int score, String name) {
        if (score < 0 || score > 30) {
            throw new IllegalArgumentException(name + " must be in [0, 30]: " + score);
        }
    }
}
