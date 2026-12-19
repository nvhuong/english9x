package com.english9x.domain.scoring;

/** Official British Council Aptis ESOL scoring rules: 4 core skills (0..50 integer each), total 0..200. */
public final class Aptis {

    private Aptis() {}

    public static int total(int listening, int reading, int writing, int speaking) {
        requireSection(listening, "listening");
        requireSection(reading, "reading");
        requireSection(writing, "writing");
        requireSection(speaking, "speaking");
        return listening + reading + writing + speaking;
    }

    public static void requireSection(int score, String name) {
        if (score < 0 || score > 50) {
            throw new IllegalArgumentException(name + " must be in [0, 50]: " + score);
        }
    }
}
