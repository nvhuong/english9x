package com.english9x.grading.ai;

import com.fasterxml.jackson.databind.JsonNode;
import java.math.BigDecimal;
import java.math.RoundingMode;

/** The band / scaled score of an answer across all 6 supported exam systems. */
public final class Bands {

    private Bands() {}

    public static double of(JsonNode criteria, JsonNode answer) {
        double sum = 0;
        int n = 0;
        if (criteria != null && criteria.isArray()) {
            for (JsonNode c : criteria) {
                JsonNode v = answer.path(c.path("code").asText());
                if (v.isNumber()) {
                    sum += v.asDouble();
                    n++;
                }
            }
        }
        return n == 0 ? 0 : nearestHalf(sum / n);
    }

    public static double nearestHalf(double v) {
        return BigDecimal.valueOf(v * 2).setScale(0, RoundingMode.HALF_UP).doubleValue() / 2;
    }

    /** Rounds a weighted skill mean to the official step of the exam (integer for TOEFL/APTIS, multiple of 10 for TOEIC_SW, 0.5 for IELTS/VSTEP). */
    public static double roundForExam(String examCode, double v) {
        if ("TOEFL".equals(examCode) || "APTIS".equals(examCode)) {
            return BigDecimal.valueOf(v).setScale(0, RoundingMode.HALF_UP).doubleValue();
        }
        if ("TOEIC_SW".equals(examCode)) {
            return BigDecimal.valueOf(v / 10.0).setScale(0, RoundingMode.HALF_UP).doubleValue() * 10.0;
        }
        return nearestHalf(v);
    }
}
