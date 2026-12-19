package com.english9x.billing.plan;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

final class PlanDtos {

    private PlanDtos() {}

    @Schema(name = "PlanView")
    record PlanView(
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) UUID id,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) String name,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "Price in VND, locked onto an order when it is placed") long priceVnd,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) int months,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "Most courses one order of this plan may select (0 for AI package or allCourses plan)") int maxCourses,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "COURSE (pick courses / all courses) or AI (attaches to user account across all courses)") String kind,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "True when this COURSE plan unlocks all English9x courses (e.g. 12+ months)") boolean allCourses,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "On sale; a learner sees only active plans") boolean active) {}

    @Schema(name = "PlanRequest")
    record PlanRequest(
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) @NotBlank @Size(max = 100) String name,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) @NotNull @Min(1) @Max(1_000_000_000_000L) Long priceVnd,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) @NotNull @Min(1) @Max(60) Integer months,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) @NotNull @Min(0) @Max(50) Integer maxCourses,
            @Schema(nullable = true, description = "COURSE (default) or AI") String kind,
            @Schema(nullable = true, description = "True when this COURSE plan unlocks all English9x courses (allowed only when rule tier permits allCourses)") Boolean allCourses,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) @NotNull Boolean active) {}

    @Schema(name = "PlanCourseRuleView")
    record PlanCourseRuleView(
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) UUID id,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) int minMonths,
            @Schema(nullable = true, description = "Inclusive upper month bound; null means minMonths and above (e.g. 12+ months)") Integer maxMonths,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "True when plans in this duration tier may unlock ALL courses") boolean allCourses,
            @Schema(nullable = true, description = "Simultaneous course cap when allCourses is false") Integer maxCourses) {}

    @Schema(name = "PlanCourseRuleItem")
    record PlanCourseRuleItem(
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) @NotNull @Min(1) @Max(60) Integer minMonths,
            @Schema(nullable = true) @Min(1) @Max(60) Integer maxMonths,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) @NotNull Boolean allCourses,
            @Schema(nullable = true) @Min(0) @Max(50) Integer maxCourses) {}

    @Schema(name = "ReplacePlanRulesRequest")
    record ReplacePlanRulesRequest(
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) @NotNull @Size(min = 1, max = 20) List<@Valid @NotNull PlanCourseRuleItem> rules) {}

    @Schema(name = "AiPricingView")
    record AiPricingView(
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "Monthly AI subscription price in VND (default 100,000 VND / month)") long monthlyPriceVnd) {}

    @Schema(name = "UpdateAiPricingRequest")
    record UpdateAiPricingRequest(
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) @NotNull @Min(1_000) @Max(100_000_000L) Long monthlyPriceVnd) {}
}
