package com.english9x.identity.internal;

import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Local / Demo sandbox self-verification helper so a newly registered learner in local development
 * can verify their own signed-in account in 1 click without hunting through SMTP logs.
 * Instantiated ONLY when Spring profile {@code e2e} AND {@code e9x.demo.enabled=true} are both active.
 */
@RestController
@Profile("e2e")
@ConditionalOnProperty(name = "e9x.demo.enabled", havingValue = "true")
@RequestMapping("/api/auth/demo")
class DemoIdentityController {

    private final JdbcTemplate jdbc;

    DemoIdentityController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @PostMapping("/verify-me")
    @Transactional
    Map<String, Object> verifyMe() {
        Boolean ok = jdbc.queryForObject("select identity_demo_verify_own_email()", Boolean.class);
        return Map.of("verified", Boolean.TRUE.equals(ok));
    }
}
