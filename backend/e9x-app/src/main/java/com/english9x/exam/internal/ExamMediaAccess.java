package com.english9x.exam.internal;

import com.english9x.content.media.api.MediaAccessPolicy;
import com.english9x.org.api.CurrentContextHolder;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Allows a signed-in candidate to load IMAGE assets (photographs, charts, schedules, maps) referenced inside an exam attempt
 * they currently hold (IN_PROGRESS or SUBMITTED). AUDIO assets remain strictly governed by single-play {@link ExamService#audio}.
 */
@Component
class ExamMediaAccess implements MediaAccessPolicy {

    private final JdbcTemplate jdbc;

    ExamMediaAccess(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    @Transactional(readOnly = true)
    public boolean mayPlay(UUID mediaId) {
        if (mediaId == null || CurrentContextHolder.current().isEmpty()) {
            return false;
        }
        return Boolean.TRUE.equals(jdbc.queryForObject("select exam_has_image_media(?)", Boolean.class, mediaId));
    }
}
