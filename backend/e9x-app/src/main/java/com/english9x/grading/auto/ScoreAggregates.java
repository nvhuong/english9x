package com.english9x.grading.auto;

import com.english9x.domain.scoring.Aptis;
import com.english9x.domain.scoring.Ielts;
import com.english9x.domain.scoring.Toefl;
import com.english9x.domain.scoring.Toeic;
import com.english9x.domain.scoring.ToeicSw;
import com.english9x.domain.scoring.Vstep;
import java.util.Map;
import java.util.OptionalDouble;

/**
 * Combines skill scores of an attempt into the exam's official aggregate score across all supported exam systems:
 * TOEIC L&R (10..990), TOEIC S&W (0..400), IELTS (0.0..9.0 step 0.5), TOEFL iBT (0..120), VSTEP (0.0..10.0 step 0.5), and APTIS ESOL (0..200).
 */
public final class ScoreAggregates {

    public static final String LISTENING = "LISTENING";
    public static final String READING = "READING";
    public static final String WRITING = "WRITING";
    public static final String SPEAKING = "SPEAKING";
    public static final String TOEIC_TOTAL = "TOTAL";
    public static final String IELTS_OVERALL = "OVERALL";

    private ScoreAggregates() {}

    /** The aggregate skill this exam keeps, or null when it keeps none. */
    public static String aggregateSkill(String examCode) {
        return switch (examCode) {
            case "TOEIC", "TOEIC_SW", "TOEFL", "APTIS" -> TOEIC_TOTAL;
            case "IELTS", "VSTEP" -> IELTS_OVERALL;
            default -> null;
        };
    }

    public static OptionalDouble toeicTotal(Map<String, Double> scaled) {
        Double l = scaled.get(LISTENING);
        Double r = scaled.get(READING);
        if (l == null || r == null || l != Math.rint(l) || r != Math.rint(r)) {
            return OptionalDouble.empty();
        }
        try {
            return OptionalDouble.of(Toeic.total((int) (double) l, (int) (double) r));
        } catch (IllegalArgumentException e) {
            return OptionalDouble.empty();
        }
    }

    public static OptionalDouble toeicSwTotal(Map<String, Double> scaled) {
        Double s = scaled.get(SPEAKING);
        Double w = scaled.get(WRITING);
        if (s == null || w == null || s != Math.rint(s) || w != Math.rint(w)) {
            return OptionalDouble.empty();
        }
        try {
            return OptionalDouble.of(ToeicSw.total((int) (double) s, (int) (double) w));
        } catch (IllegalArgumentException e) {
            return OptionalDouble.empty();
        }
    }

    public static OptionalDouble ieltsOverall(Map<String, Double> bands) {
        Double l = bands.get(LISTENING);
        Double r = bands.get(READING);
        Double w = bands.get(WRITING);
        Double s = bands.get(SPEAKING);
        if (l == null || r == null || w == null || s == null) {
            return OptionalDouble.empty();
        }
        try {
            return OptionalDouble.of(Ielts.overall(l, r, w, s));
        } catch (IllegalArgumentException e) {
            return OptionalDouble.empty();
        }
    }

    public static OptionalDouble toeflTotal(Map<String, Double> scaled) {
        Double l = scaled.get(LISTENING);
        Double r = scaled.get(READING);
        Double w = scaled.get(WRITING);
        Double s = scaled.get(SPEAKING);
        if (l == null || r == null || w == null || s == null
                || l != Math.rint(l) || r != Math.rint(r) || w != Math.rint(w) || s != Math.rint(s)) {
            return OptionalDouble.empty();
        }
        try {
            return OptionalDouble.of(Toefl.total((int) (double) l, (int) (double) r, (int) (double) w, (int) (double) s));
        } catch (IllegalArgumentException e) {
            return OptionalDouble.empty();
        }
    }

    public static OptionalDouble vstepOverall(Map<String, Double> scores) {
        Double l = scores.get(LISTENING);
        Double r = scores.get(READING);
        Double w = scores.get(WRITING);
        Double s = scores.get(SPEAKING);
        if (l == null || r == null || w == null || s == null) {
            return OptionalDouble.empty();
        }
        try {
            return OptionalDouble.of(Vstep.overall(l, r, w, s));
        } catch (IllegalArgumentException e) {
            return OptionalDouble.empty();
        }
    }

    public static OptionalDouble aptisTotal(Map<String, Double> scaled) {
        Double l = scaled.get(LISTENING);
        Double r = scaled.get(READING);
        Double w = scaled.get(WRITING);
        Double s = scaled.get(SPEAKING);
        if (l == null || r == null || w == null || s == null
                || l != Math.rint(l) || r != Math.rint(r) || w != Math.rint(w) || s != Math.rint(s)) {
            return OptionalDouble.empty();
        }
        try {
            return OptionalDouble.of(Aptis.total((int) (double) l, (int) (double) r, (int) (double) w, (int) (double) s));
        } catch (IllegalArgumentException e) {
            return OptionalDouble.empty();
        }
    }

    public static OptionalDouble of(String examCode, Map<String, Double> scaled) {
        return switch (examCode) {
            case "TOEIC" -> toeicTotal(scaled);
            case "TOEIC_SW" -> toeicSwTotal(scaled);
            case "IELTS" -> ieltsOverall(scaled);
            case "TOEFL" -> toeflTotal(scaled);
            case "VSTEP" -> vstepOverall(scaled);
            case "APTIS" -> aptisTotal(scaled);
            default -> OptionalDouble.empty();
        };
    }
}
