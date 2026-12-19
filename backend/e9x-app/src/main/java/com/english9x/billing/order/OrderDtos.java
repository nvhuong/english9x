package com.english9x.billing.order;

import com.english9x.billing.payment.PaymentInstructions.PayTo;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

final class OrderDtos {

    private OrderDtos() {}

    @Schema(name = "CreateOrderRequest")
    record CreateOrderRequest(
            @Schema(nullable = true, description = "Plan id for COURSE orders (optional for dynamic AI monthly subscription)") UUID planId,
            @Schema(nullable = true, description = "Published English9x courses, at most the plan's maxCourses (empty for AI or allCourses plan)") @Size(max = 100) List<@NotNull UUID> courseIds,
            @Schema(nullable = true, description = "Dynamic AI subscription months (1 .. longest remaining active course months, at 100k/month)") @Min(1) @Max(60) Integer aiMonths) {}

    @Schema(name = "OrderCreated")
    record OrderCreated(
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "6 characters, A-Z and 0-9") String orderCode,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "The price of the order when it was placed") long amountVnd,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "Text the payer puts in the bank transfer: E9X, the order code and the course codes (or ALL / AIPRO)") String transferNote,
            @Schema(nullable = true, description = "The VietQR text for the QR code. Null while no payment account is configured") String qrPayload,
            @Schema(nullable = true, description = "URL of the QR image (PNG, 512 px). Null while no payment account is configured") String qrPngUrl,
            @Schema(nullable = true, description = "The bank account to pay into. Null while no payment account is configured") PayTo payTo) {}

    @Schema(name = "OrderCourse")
    record OrderCourse(
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) UUID id,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) String code,
            @Schema(nullable = true) String title,
            @Schema(nullable = true) String examCode) {
        OrderCourse(UUID id, String code) {
            this(id, code, null, null);
        }
    }

    @Schema(name = "OrderView")
    record OrderView(
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) String code,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "PENDING_PAYMENT, CONFIRMED, REJECTED or EXPIRED") String status,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) long amountVnd,
            @Schema(nullable = true, description = "The plan of a personal course order; null for dynamic AI monthly subscription or org licence") UUID planId,
            @Schema(nullable = true, description = "The organisation licence this order pays for; null for a personal order") UUID licenseId,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "COURSE or AI") String planKind,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "True when this order unlocks all English9x courses (12+ month tier)") boolean allCourses,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) int planMonths,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) Instant createdAt,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) String transferNote,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "Purchased courses (for COURSE orders) or served active courses of the user (for AI orders)") List<OrderCourse> courses,
            @Schema(nullable = true, description = "Why the order was not confirmed (REJECTED)") String rejectReason,
            @Schema(nullable = true, description = "The VietQR text; only while the order is PENDING_PAYMENT and an account is configured") String qrPayload,
            @Schema(nullable = true, description = "URL of the QR image; same rule as qrPayload") String qrPngUrl,
            @Schema(nullable = true, description = "The bank account to pay into; same rule as qrPayload") PayTo payTo) {}
}
