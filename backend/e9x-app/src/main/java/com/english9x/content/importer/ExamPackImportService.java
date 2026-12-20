package com.english9x.content.importer;

import com.english9x.catalog.api.Exams;
import com.english9x.catalog.api.FieldError;
import com.english9x.catalog.api.QuestionTypeDef;
import com.english9x.catalog.api.QuestionTypes;
import com.english9x.catalog.api.SchemaValidator;
import com.english9x.content.media.api.MediaImports;
import com.english9x.content.media.api.MediaKind;
import com.english9x.org.api.CurrentContextHolder;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.StringReader;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.ErrorResponseException;
import org.springframework.web.multipart.MultipartFile;

/**
 * Bulk Multi-Part Exam & Question Bank Pack Importer (JSON or CSV + optional Media ZIP -> MinIO + PostgreSQL).
 * Designed for commercial TOEIC / multi-section test authoring: validates every question against the 93 official JSON Schemas,
 * probes & uploads bundled .mp3 / .png assets into MinIO, builds proportional ETS score tables, and optionally publishes in one step.
 */
@Service
class ExamPackImportService {

    private static final long MAX_SPEC_BYTES = 15L * 1024L * 1024L;
    private static final String PLACEHOLDER_AUDIO_UUID = "11111111-2222-4333-8444-000000000002";
    private static final String PLACEHOLDER_IMAGE_UUID = "11111111-2222-4333-8444-000000000001";

    record MediaSpec(String filename, MediaKind expectedKind) {}

    record PackResult(
            UUID testId,
            UUID testVersionId,
            String examCode,
            String title,
            int partCount,
            int groupCount,
            int questionCount,
            int uploadedMediaCount,
            String status) {}

    private final JdbcTemplate jdbc;
    private final Exams exams;
    private final QuestionTypes questionTypes;
    private final SchemaValidator validator;
    private final MediaImports mediaImports;
    private final ImportProperties props;
    private final ObjectMapper json;
    private final TransactionTemplate tx;

    ExamPackImportService(
            JdbcTemplate jdbc,
            Exams exams,
            QuestionTypes questionTypes,
            SchemaValidator validator,
            MediaImports mediaImports,
            ImportProperties props,
            ObjectMapper json,
            PlatformTransactionManager tm) {
        this.jdbc = jdbc;
        this.exams = exams;
        this.questionTypes = questionTypes;
        this.validator = validator;
        this.mediaImports = mediaImports;
        this.props = props;
        this.json = json;
        this.tx = new TransactionTemplate(tm);
    }

    PackResult importPack(
            String examCodeParam,
            String variantParam,
            String titleParam,
            boolean publish,
            boolean createExam,
            MultipartFile specFile,
            MultipartFile mediaZip) {
        CurrentContextHolder.Binding who = CurrentContextHolder.current()
                .orElseThrow(() -> new AccessDeniedException("no signed-in user"));

        if (specFile == null || specFile.isEmpty()) {
            throw problem(HttpStatus.BAD_REQUEST, "exam-pack-file-missing", "Thiếu tệp đề thi",
                    "Hãy chọn tệp đề thi định dạng .json hoặc .csv.");
        }
        if (specFile.getSize() > MAX_SPEC_BYTES) {
            throw ImportProblems.tooLarge("spec file", "15MB");
        }
        boolean hasZip = mediaZip != null && !mediaZip.isEmpty();
        if (hasZip && mediaZip.getSize() > props.maxMediaSize().toBytes()) {
            throw ImportProblems.tooLarge("media zip", props.maxMediaSize().toString());
        }

        String rawName = specFile.getOriginalFilename() == null ? "pack.json" : specFile.getOriginalFilename().trim();
        boolean isCsv = rawName.toLowerCase(Locale.ROOT).endsWith(".csv");

        ObjectNode normalized;
        try {
            String text = stripBom(new String(specFile.getBytes(), StandardCharsets.UTF_8));
            normalized = isCsv
                    ? parseCsvToPack(text, examCodeParam, variantParam, titleParam, createExam)
                    : parseJsonToPack(text, examCodeParam, variantParam, titleParam, createExam);
        } catch (ErrorResponseException e) {
            throw e;
        } catch (Exception e) {
            throw problem(HttpStatus.UNPROCESSABLE_ENTITY, "exam-pack-parse-error", "Không đọc được cấu trúc tệp đề thi",
                    "Tệp " + (isCsv ? "CSV" : "JSON") + " không đúng cú pháp: " + e.getMessage());
        }

        String examCode = normalized.path("examCode").asText("").trim().toUpperCase(Locale.ROOT);
        if (examCode.isEmpty() || exams.find(examCode).isEmpty()) {
            throw problem(HttpStatus.UNPROCESSABLE_ENTITY, "exam-pack-invalid-exam", "Mã kỳ thi không hợp lệ",
                    "examCode phải là một trong 6 kỳ thi: TOEIC, TOEIC_SW, IELTS, TOEFL, VSTEP, APTIS.");
        }
        String resolvedVariant = resolveDefaultVariant(examCode, normalized.path("variant").asText(""));
        if (resolvedVariant != null) {
            normalized.put("variant", resolvedVariant);
        } else {
            normalized.remove("variant");
        }

        Boolean allowed = tx.execute(st -> jdbc.queryForObject(
                "select cms_can_import_exam_pack(?, ?)",
                Boolean.class,
                who.orgId().orElse(null),
                examCode));
        if (!Boolean.TRUE.equals(allowed)) {
            throw new AccessDeniedException("not authorized to import exam pack for " + examCode);
        }

        String title = normalized.path("title").asText("").trim();
        boolean buildExam = normalized.path("createExam").asBoolean(true);
        if (buildExam && title.length() < 3) {
            throw problem(HttpStatus.UNPROCESSABLE_ENTITY, "exam-pack-title-missing", "Thiếu tên đề thi",
                    "Vui lòng nhập tiêu đề đề thi (ít nhất 3 ký tự).");
        }

        ArrayNode parts = (ArrayNode) normalized.path("parts");
        if (parts == null || parts.isEmpty()) {
            throw problem(HttpStatus.UNPROCESSABLE_ENTITY, "exam-pack-empty", "Đề thi chưa có phần thi nào",
                    "Cần ít nhất 1 phần thi (section/part) có câu hỏi.");
        }

        // 1. Collect referenced media filenames and pre-validate question structures (with placeholder UUIDs before storing media)
        Map<String, MediaKind> referencedFiles = new LinkedHashMap<>();
        List<String> validationErrors = new ArrayList<>();
        Map<String, Integer> skillRawMax = new LinkedHashMap<>();
        var examInfo = exams.find(examCode).orElseThrow();
        Map<String, String> sectionSkill = new LinkedHashMap<>();
        examInfo.sections().forEach(s -> sectionSkill.put(s.code(), s.skill()));

        int totalQuestions = 0;
        for (int pi = 0; pi < parts.size(); pi++) {
            ObjectNode part = (ObjectNode) parts.get(pi);
            String secCode = part.path("sectionCode").asText("").trim().toUpperCase(Locale.ROOT);
            part.put("sectionCode", secCode);
            if (!sectionSkill.containsKey(secCode)) {
                validationErrors.add("Phần #" + (pi + 1) + ": sectionCode '" + secCode + "' không thuộc kỳ thi " + examCode + ".");
                continue;
            }
            String skill = sectionSkill.get(secCode);
            ArrayNode groups = (ArrayNode) part.path("groups");
            if (groups == null || groups.isEmpty()) {
                validationErrors.add("Phần " + secCode + ": chưa có nhóm câu hỏi nào.");
                continue;
            }
            for (int gi = 0; gi < groups.size(); gi++) {
                ObjectNode grp = (ObjectNode) groups.get(gi);
                ObjectNode gContent = ensureObject(grp, "content");
                collectFileRef(gContent, "audioFile", MediaKind.AUDIO, referencedFiles, validationErrors, "Nhóm " + secCode + "#" + (gi + 1));
                collectFileRef(gContent, "imageFile", MediaKind.IMAGE, referencedFiles, validationErrors, "Nhóm " + secCode + "#" + (gi + 1));

                ArrayNode questions = (ArrayNode) grp.path("questions");
                if (questions == null || questions.isEmpty()) {
                    validationErrors.add("Nhóm " + secCode + "#" + (gi + 1) + ": chưa có câu hỏi nào.");
                    continue;
                }
                for (int qi = 0; qi < questions.size(); qi++) {
                    totalQuestions++;
                    ObjectNode q = (ObjectNode) questions.get(qi);
                    String label = "Câu #" + totalQuestions + " (" + secCode + ")";
                    String typeCode = q.path("typeCode").asText("").trim().toUpperCase(Locale.ROOT);
                    q.put("typeCode", typeCode);
                    QuestionTypeDef def = questionTypes.find(typeCode).orElse(null);
                    if (def == null || !def.examCode().equals(examCode)) {
                        validationErrors.add(label + ": typeCode '" + typeCode + "' không hợp lệ cho kỳ thi " + examCode + ".");
                        continue;
                    }
                    ObjectNode qContent = ensureObject(q, "content");
                    collectFileRef(qContent, "audioFile", MediaKind.AUDIO, referencedFiles, validationErrors, label);
                    collectFileRef(qContent, "imageFile", MediaKind.IMAGE, referencedFiles, validationErrors, label);

                    ObjectNode previewContent = qContent.deepCopy();
                    if (previewContent.has("audioFile")) {
                        previewContent.remove("audioFile");
                        previewContent.put("audioMediaId", PLACEHOLDER_AUDIO_UUID);
                    }
                    if (previewContent.has("imageFile")) {
                        previewContent.remove("imageFile");
                        previewContent.put("imageMediaId", PLACEHOLDER_IMAGE_UUID);
                    }
                    JsonNode answerKey = q.get("answerKey");
                    List<FieldError> schemaErrs = validator.validate(typeCode, previewContent, answerKey);
                    for (FieldError fe : schemaErrs) {
                        validationErrors.add(label + " [" + fe.path() + "]: " + fe.message());
                    }
                    int pts = Math.max(1, q.path("points").asInt(1));
                    q.put("points", pts);
                    if (def.kind().autoScored()) {
                        skillRawMax.merge(skill, pts, Integer::sum);
                    }
                }
            }
        }

        if (totalQuestions == 0) {
            validationErrors.add("Không tìm thấy câu hỏi nào trong tệp tải lên.");
        }
        if (!referencedFiles.isEmpty() && !hasZip) {
            validationErrors.add("Đề thi có tham chiếu " + referencedFiles.size() + " tệp âm thanh/hình ảnh ("
                    + String.join(", ", referencedFiles.keySet()) + ") nhưng bạn chưa đính kèm tệp .zip media.");
        }
        if (!validationErrors.isEmpty()) {
            throw validationProblem(validationErrors);
        }

        Path tempDir = null;
        List<UUID> storedMediaIds = new ArrayList<>();
        boolean committed = false;
        try {
            tempDir = Files.createTempDirectory("e9x-exampack-");
            Map<String, Path> extractedFiles = new LinkedHashMap<>();
            if (hasZip) {
                Path zipPath = tempDir.resolve("media.zip");
                mediaZip.transferTo(zipPath);
                try (ZipMedia zm = ZipMedia.open(zipPath, props.maxMediaSize().toBytes())) {
                    int idx = 0;
                    for (Map.Entry<String, MediaKind> entry : referencedFiles.entrySet()) {
                        String fname = entry.getKey();
                        MediaKind expected = entry.getValue();
                        if (!zm.contains(fname)) {
                            validationErrors.add("Không tìm thấy tệp '" + fname + "' bên trong gói media .zip.");
                            continue;
                        }
                        if (zm.isAmbiguous(fname)) {
                            validationErrors.add("Tệp '" + fname + "' xuất hiện trùng tên ở nhiều thư mục trong gói .zip.");
                            continue;
                        }
                        Path target = tempDir.resolve("m_" + (++idx) + "_" + fname);
                        zm.extract(fname, target);
                        StringBuilder refusal = new StringBuilder();
                        MediaImports.Inspection ins = mediaImports.inspect(target, fname, refusal);
                        if (ins == null) {
                            validationErrors.add("Tệp '" + fname + "' không hợp lệ: " + refusal);
                            continue;
                        }
                        if (ins.kind() != expected) {
                            validationErrors.add("Tệp '" + fname + "' có định dạng " + ins.kind() + " nhưng câu hỏi yêu cầu " + expected + ".");
                            continue;
                        }
                        extractedFiles.put(fname, target);
                    }
                } catch (ZipMedia.Unusable u) {
                    throw problem(HttpStatus.UNPROCESSABLE_ENTITY, "exam-pack-bad-zip", "Tệp ZIP không hợp lệ", u.getMessage());
                }
            }

            if (!validationErrors.isEmpty()) {
                throw validationProblem(validationErrors);
            }

            // Build automatic proportional TEST-scope score tables for any objective-scored exam if none were supplied
            if (buildExam && !normalized.has("scoreOverrides") && !skillRawMax.isEmpty()) {
                ArrayNode overrides = buildAutoScoreOverrides(examCode, resolvedVariant, skillRawMax);
                if (!overrides.isEmpty()) {
                    normalized.set("scoreOverrides", overrides);
                }
            }

            PackResult result = tx.execute(status -> {
                Map<String, UUID> uploadedByFilename = new LinkedHashMap<>();
                for (Map.Entry<String, Path> e : extractedFiles.entrySet()) {
                    UUID mediaId = mediaImports.storeExamPackMedia(examCode, e.getValue(), e.getKey());
                    storedMediaIds.add(mediaId);
                    uploadedByFilename.put(e.getKey(), mediaId);
                }

                // Substitute audioFile -> audioMediaId & imageFile -> imageMediaId across all groups and questions
                for (JsonNode partNode : parts) {
                    for (JsonNode grpNode : partNode.path("groups")) {
                        replaceFileRefs((ObjectNode) grpNode.path("content"), uploadedByFilename);
                        for (JsonNode qNode : grpNode.path("questions")) {
                            replaceFileRefs((ObjectNode) qNode.path("content"), uploadedByFilename);
                        }
                    }
                }

                List<PackResult> rows = jdbc.query(
                        "select test_id, test_version_id, group_count, question_count, final_status from cms_import_exam_pack(?::jsonb, ?)",
                        (rs, n) -> new PackResult(
                                rs.getObject("test_id", UUID.class),
                                rs.getObject("test_version_id", UUID.class),
                                examCode,
                                title,
                                parts.size(),
                                rs.getInt("group_count"),
                                rs.getInt("question_count"),
                                uploadedByFilename.size(),
                                rs.getString("final_status")),
                        normalized.toString(),
                        publish);
                return rows.get(0);
            });
            committed = true;
            return result;
        } catch (IOException e) {
            throw ImportProblems.unavailable();
        } finally {
            if (!committed) {
                storedMediaIds.forEach(mediaImports::discard);
            }
            deleteTree(tempDir);
        }
    }

    byte[] sampleJsonBytes() {
        return sampleJsonBytes("TOEIC");
    }

    byte[] sampleJsonBytes(String requestedExam) {
        String code = (requestedExam == null || requestedExam.isBlank()) ? "TOEIC" : requestedExam.trim().toUpperCase(Locale.ROOT);
        ObjectNode root = json.createObjectNode();
        root.put("examCode", code);
        root.put("maxResumes", 3);
        root.put("createExam", true);
        String defVar = resolveDefaultVariant(code, null);
        if (defVar != null) {
            root.put("variant", defVar);
        }
        ArrayNode parts = root.putArray("parts");

        switch (code) {
            case "TOEIC_SW" -> {
                root.put("title", "ETS® TOEIC® Speaking & Writing Custom Workstation Pack");
                ObjectNode spk = parts.addObject();
                spk.put("sectionCode", "SPEAKING").put("durationSec", 1200);
                ObjectNode sg = spk.putArray("groups").addObject();
                sg.putObject("content").put("title", "Speaking Q1–2: Read a Text Aloud").put("instructions", "Read the announcement aloud clearly.");
                ObjectNode sq = sg.putArray("questions").addObject();
                sq.put("typeCode", "TOEIC_SW_S_READ_ALOUD").put("points", 1);
                sq.putObject("content")
                        .put("topic", "Airport Gate Change Announcement")
                        .put("readingText", "Attention passengers booked on Flight VN-218 to Da Nang. Boarding will now begin at Gate B14 in fifteen minutes. Please have your boarding pass and photo identification ready.")
                        .put("prepareSeconds", 45)
                        .put("speakSeconds", 45);
                sq.putObject("answerKey")
                        .put("sampleAnswer", "Read at a steady 135 WPM pace with clear rising intonation on 'Flight VN-218 to Da Nang' and crisp consonant endings on 'Gate B14' and 'identification'.")
                        .put("notes", "ETS 0–3 rubric: Pronunciation & Intonation/Stress across multi-syllable nouns and numbers.");

                ObjectNode wrt = parts.addObject();
                wrt.put("sectionCode", "WRITING").put("durationSec", 2400);
                ObjectNode wg = wrt.putArray("groups").addObject();
                wg.putObject("content").put("title", "Writing Q1–5: Write a Sentence Based on a Picture");
                ObjectNode wq = wg.putArray("questions").addObject();
                wq.put("typeCode", "TOEIC_SW_W_PICTURE_SENTENCE").put("points", 1);
                ObjectNode wqc = wq.putObject("content");
                wqc.put("imageMediaId", PLACEHOLDER_IMAGE_UUID)
                        .put("prompt", "Write ONE grammatically complete sentence about the picture using BOTH given keywords.")
                        .put("minWords", 8);
                wqc.putArray("keywords").add("review").add("screen");
                wq.putObject("answerKey")
                        .put("sampleAnswer", "Two analysts are reviewing quarterly performance charts together on a wide computer screen.")
                        .put("notes", "ETS 0–3 rubric: 1 single grammatical sentence, both keywords used accurately, directly relevant to the photo.");
            }
            case "IELTS" -> {
                root.put("title", "IELTS™ Academic CDI Custom Practice Pack (Band 0.0–9.0)");
                ObjectNode lis = parts.addObject();
                lis.put("sectionCode", "LISTENING").put("durationSec", 1800);
                ObjectNode lg = lis.putArray("groups").addObject();
                lg.putObject("content")
                        .put("title", "Part 1: Academic Conference Registration")
                        .put("instructions", "Write NO MORE THAN TWO WORDS AND/OR A NUMBER for each answer.")
                        .put("audioMediaId", PLACEHOLDER_AUDIO_UUID);
                ObjectNode lq = lg.putArray("questions").addObject();
                lq.put("typeCode", "IELTS_L_FORM_NOTE_TABLE_FLOW_CHART_SUMMARY_COMPLETION").put("points", 1);
                lq.putObject("content")
                        .put("title", "Delegate Booking Notes")
                        .put("text", "Workshop stream selected: [[1]] Engineering");
                ObjectNode lak = lq.putObject("answerKey");
                lak.putArray("slots").addArray().add("renewable").add("Renewable");
                lak.put("maxWords", 2).put("transcript", "Coordinator: Which stream would you like to join? Delegate: Please register me under Renewable Engineering.");
                lq.put("explanation", "Người đăng ký nói rõ: 'register me under Renewable Engineering'.");

                ObjectNode rdg = parts.addObject();
                rdg.put("sectionCode", "READING").put("durationSec", 3600);
                ObjectNode rg = rdg.putArray("groups").addObject();
                rg.putObject("content")
                        .put("title", "Passage 1: Urban Micro-Forests and Heat Island Mitigation")
                        .put("instructions", "Do the following statements agree with the information in the Reading Passage?")
                        .put("passage", "Dense Miyawaki micro-forests planted along metropolitan transit corridors can lower adjacent pavement temperatures by up to 4.2 degrees Celsius within three growing seasons while supporting native pollinators.");
                ObjectNode rq = rg.putArray("questions").addObject();
                rq.put("typeCode", "IELTS_R_IDENTIFYING_INFORMATION").put("points", 1);
                rq.putObject("content").put("statement", "Miyawaki micro-forests can reduce nearby surface temperatures within three years of planting.");
                rq.putObject("answerKey").putArray("slots").addArray().add("TRUE");
                rq.put("explanation", "Bài đọc nêu rõ giảm tới 4.2°C 'within three growing seasons' -> TRUE.");

                ObjectNode wrt = parts.addObject();
                wrt.put("sectionCode", "WRITING").put("durationSec", 3600);
                ObjectNode wg = wrt.putArray("groups").addObject();
                wg.putObject("content").put("title", "Writing Task 1: Academic Report");
                ObjectNode wq = wg.putArray("questions").addObject();
                wq.put("typeCode", "IELTS_W_AC_TASK1").put("points", 1);
                wq.putObject("content")
                        .put("imageMediaId", PLACEHOLDER_IMAGE_UUID)
                        .put("minWords", 150)
                        .put("prompt", "The chart shows quarterly renewable electricity generation across five quarters. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.");
                wq.putObject("answerKey")
                        .put("sampleAnswer", "Overall, renewable power output rose steadily across all five quarters, more than doubling from Q1 to Q5 and surpassing the 35% benchmark in the fourth quarter.")
                        .put("notes", "Band 8+ Task Achievement requires a clear overview paragraph and accurate data comparisons.");
            }
            case "TOEFL" -> {
                root.put("title", "ETS® TOEFL iBT® Academic Simulator Custom Pack (116-Min Edition)");
                ObjectNode rdg = parts.addObject();
                rdg.put("sectionCode", "READING").put("durationSec", 2100);
                ObjectNode rg = rdg.putArray("groups").addObject();
                rg.putObject("content")
                        .put("title", "Academic Passage: Geothermal Brine Lithium Extraction")
                        .put("passage", "Direct lithium extraction (DLE) passes hot geothermal brine through selective ceramic sorbents, capturing lithium ions in hours rather than waiting eighteen months for open evaporation ponds. This closed-loop process leaves groundwater reserves virtually undisturbed.");
                ObjectNode rq = rg.putArray("questions").addObject();
                rq.put("typeCode", "TOEFL_R_VOCABULARY").put("points", 1);
                ObjectNode rqc = rq.putObject("content");
                rqc.put("targetWord", "undisturbed")
                        .put("stem", "The word 'undisturbed' in the passage is closest in meaning to");
                ArrayNode ropts = rqc.putArray("options");
                ropts.addObject().put("key", "A").put("text", "unheated");
                ropts.addObject().put("key", "B").put("text", "unaffected");
                ropts.addObject().put("key", "C").put("text", "unmeasured");
                ropts.addObject().put("key", "D").put("text", "unprofitable");
                rq.putObject("answerKey").putArray("slots").addArray().add("B");
                rq.put("explanation", "'undisturbed' = 'unaffected' (không bị xáo trộn/ảnh hưởng).");

                ObjectNode lis = parts.addObject();
                lis.put("sectionCode", "LISTENING").put("durationSec", 2160);
                ObjectNode lg = lis.putArray("groups").addObject();
                lg.putObject("content").put("title", "Environmental Science Lecture").put("audioMediaId", PLACEHOLDER_AUDIO_UUID);
                ObjectNode lq = lg.putArray("questions").addObject();
                lq.put("typeCode", "TOEFL_L_GIST").put("points", 1);
                ObjectNode lqc = lq.putObject("content");
                lqc.put("audioMediaId", PLACEHOLDER_AUDIO_UUID).put("stem", "What is the main topic of the professor's lecture?");
                ArrayNode lopts = lqc.putArray("options");
                lopts.addObject().put("key", "A").put("text", "Why traditional solar panels fail in winter");
                lopts.addObject().put("key", "B").put("text", "How closed-loop geothermal plants co-produce clean power and battery-grade lithium");
                lopts.addObject().put("key", "C").put("text", "A history of nineteenth-century coal mining");
                lopts.addObject().put("key", "D").put("text", "Campus parking regulations");
                lq.putObject("answerKey")
                        .put("transcript", "Professor: Today we'll examine how modern closed-loop geothermal plants generate baseload electricity while simultaneously extracting battery-grade lithium.")
                        .putArray("slots").addArray().add("B");
            }
            case "VSTEP" -> {
                root.put("title", "Đề Thi VSTEP B1–B2–C1 Chuẩn Bộ GD&ĐT — Gói Đề Import");
                ObjectNode lis = parts.addObject();
                lis.put("sectionCode", "LISTENING").put("durationSec", 2400);
                ObjectNode lg = lis.putArray("groups").addObject();
                lg.putObject("content").put("title", "Part 1: Short Announcements").put("instructions", "Listen to the announcement and choose A, B, C or D.");
                ObjectNode lq = lg.putArray("questions").addObject();
                lq.put("typeCode", "VSTEP_L_PART1_ANNOUNCEMENT").put("points", 1);
                ObjectNode lqc = lq.putObject("content");
                lqc.put("audioMediaId", PLACEHOLDER_AUDIO_UUID).put("stem", "Where should graduate students submit their internship forms?");
                ArrayNode lopts = lqc.putArray("options");
                lopts.addObject().put("key", "A").put("text", "At Academic Affairs Office Room 204");
                lopts.addObject().put("key", "B").put("text", "At the sports gymnasium");
                lopts.addObject().put("key", "C").put("text", "At the cafeteria cashier");
                lopts.addObject().put("key", "D").put("text", "At the bus station");
                lq.putObject("answerKey")
                        .put("transcript", "Announcement: Please submit all signed internship forms to the Academic Affairs Office in Room 204 before 4:30 p.m. on Thursday.")
                        .putArray("slots").addArray().add("A");

                ObjectNode rdg = parts.addObject();
                rdg.put("sectionCode", "READING").put("durationSec", 3600);
                ObjectNode rg = rdg.putArray("groups").addObject();
                rg.putObject("content")
                        .put("title", "Passage 1: Green Public Transit in Vietnamese Cities")
                        .put("passage", "Electric bus networks in Hanoi, Da Nang, and Ho Chi Minh City have expanded rapidly since 2023, cutting commuter noise pollution and offering contactless QR fare payment integrated with student smartcards.");
                ObjectNode rq = rg.putArray("questions").addObject();
                rq.put("typeCode", "VSTEP_R_MAIN_IDEA_DETAIL").put("points", 1);
                ObjectNode rqc = rq.putObject("content");
                rqc.put("stem", "What payment feature is mentioned for the electric bus networks?");
                ArrayNode ropts = rqc.putArray("options");
                ropts.addObject().put("key", "A").put("text", "Paper-only monthly stamps");
                ropts.addObject().put("key", "B").put("text", "Contactless QR payment linked with student smartcards");
                ropts.addObject().put("key", "C").put("text", "Foreign currency coins only");
                ropts.addObject().put("key", "D").put("text", "Annual bank wire transfers");
                rq.putObject("answerKey").putArray("slots").addArray().add("B");
            }
            case "APTIS" -> {
                root.put("title", "British Council Aptis ESOL Computer Assessment — Imported Pack");
                ObjectNode rdg = parts.addObject();
                rdg.put("sectionCode", "READING").put("durationSec", 2100);
                ObjectNode rg = rdg.putArray("groups").addObject();
                rg.putObject("content").put("title", "Core Grammar & Vocabulary");
                ObjectNode rq = rg.putArray("questions").addObject();
                rq.put("typeCode", "APTIS_R_GRAMMAR_VOCAB").put("points", 1);
                ObjectNode rqc = rq.putObject("content");
                rqc.put("stem", "Had I known about the rail strike earlier, I _______ an earlier coach to Manchester.");
                ArrayNode ropts = rqc.putArray("options");
                ropts.addObject().put("key", "A").put("text", "would have booked");
                ropts.addObject().put("key", "B").put("text", "will book");
                ropts.addObject().put("key", "C").put("text", "am booking");
                rq.putObject("answerKey").putArray("slots").addArray().add("A");

                ObjectNode lis = parts.addObject();
                lis.put("sectionCode", "LISTENING").put("durationSec", 2400);
                ObjectNode lg = lis.putArray("groups").addObject();
                lg.putObject("content").put("title", "Listening Part 1: Voicemail Recognition");
                ObjectNode lq = lg.putArray("questions").addObject();
                lq.put("typeCode", "APTIS_L_SHORT_MONOLOGUE").put("points", 1);
                ObjectNode lqc = lq.putObject("content");
                lqc.put("audioMediaId", PLACEHOLDER_AUDIO_UUID).put("stem", "What time does the dental clinic open on Saturdays?");
                ArrayNode lopts = lqc.putArray("options");
                lopts.addObject().put("key", "A").put("text", "8:30 a.m.");
                lopts.addObject().put("key", "B").put("text", "9:15 a.m.");
                lopts.addObject().put("key", "C").put("text", "10:30 a.m.");
                lopts.addObject().put("key", "D").put("text", "12:00 p.m.");
                lq.putObject("answerKey")
                        .put("transcript", "Voicemail: Hello, this is Riverside Dental Clinic. On weekdays we open at 8:30, and on Saturdays reception opens at 9:15 a.m.")
                        .putArray("slots").addArray().add("B");
            }
            default -> {
                root.put("examCode", "TOEIC");
                root.put("title", "ETS® TOEIC® Custom Practice Test — Imported via Bulk Pack");

                ObjectNode listening = parts.addObject();
                listening.put("sectionCode", "LISTENING");
                listening.put("durationSec", 1800);
                ArrayNode lGroups = listening.putArray("groups");

                ObjectNode g1 = lGroups.addObject();
                g1.putObject("content")
                        .put("title", "Part 1: Photographs")
                        .put("instructions", "Listen to four statements about the photograph and select the best description.");
                ObjectNode q1 = g1.putArray("questions").addObject();
                q1.put("typeCode", "TOEIC_P1_PHOTO");
                q1.put("points", 1);
                ObjectNode q1c = q1.putObject("content");
                q1c.put("imageMediaId", PLACEHOLDER_IMAGE_UUID);
                q1c.put("audioMediaId", PLACEHOLDER_AUDIO_UUID);
                ArrayNode q1opts = q1c.putArray("options");
                for (String k : List.of("A", "B", "C", "D")) {
                    q1opts.addObject().put("key", k).put("text", "(" + k + ")");
                }
                ObjectNode q1k = q1.putObject("answerKey");
                q1k.putArray("slots").addArray().add("B");
                q1k.put("transcript", "(A) They are packing boxes. (B) Analytics charts are shown on the wide monitor. (C) The room is dark. (D) A bus is arriving.");
                q1.put("explanation", "Đáp án (B) mô tả chính xác biểu đồ phân tích hiển thị trên màn hình lớn.");

                ObjectNode reading = parts.addObject();
                reading.put("sectionCode", "READING");
                reading.put("durationSec", 2700);
                ArrayNode rGroups = reading.putArray("groups");

                ObjectNode g5 = rGroups.addObject();
                g5.putObject("content")
                        .put("title", "Part 5: Incomplete Sentences")
                        .put("instructions", "Choose the word or phrase that best completes each sentence.");
                ObjectNode q5 = g5.putArray("questions").addObject();
                q5.put("typeCode", "TOEIC_P5_INCOMPLETE_SENTENCE");
                q5.put("points", 1);
                ObjectNode q5c = q5.putObject("content");
                q5c.put("stem", "All quarterly procurement budgets must be approved _______ the Chief Financial Officer prior to vendor onboarding.");
                ArrayNode q5opts = q5c.putArray("options");
                q5opts.addObject().put("key", "A").put("text", "by");
                q5opts.addObject().put("key", "B").put("text", "until");
                q5opts.addObject().put("key", "C").put("text", "among");
                q5opts.addObject().put("key", "D").put("text", "during");
                q5.putObject("answerKey").putArray("slots").addArray().add("A");
                q5.put("explanation", "Cấu trúc bị động 'be approved by + tác nhân' (được phê duyệt bởi Giám đốc Tài chính).");

                ObjectNode g7 = rGroups.addObject();
                g7.putObject("content")
                        .put("title", "Part 7: Reading Comprehension")
                        .put("instructions", "Read the internal email and answer the questions.")
                        .put("passage", "=== Internal Email: Da Nang Logistics Hub ===\nTo: Warehouse Supervisors\nFrom: Minh Tran, Operations Director\nDate: March 18\n\nEffective April 1, all outbound cold-chain pallets bound for Singapore must carry dual RFID temperature tags. Training sessions will take place in Room 302 on March 25 at 9:00 a.m.");
                ArrayNode g7qs = g7.putArray("questions");
                ObjectNode q7 = g7qs.addObject();
                q7.put("typeCode", "TOEIC_P7_SINGLE_PASSAGE");
                q7.put("points", 1);
                ObjectNode q7c = q7.putObject("content");
                q7c.put("stem", "What new requirement takes effect on April 1?");
                ArrayNode q7opts = q7c.putArray("options");
                q7opts.addObject().put("key", "A").put("text", "Closing the Da Nang warehouse on weekends");
                q7opts.addObject().put("key", "B").put("text", "Attaching dual RFID temperature tags to Singapore-bound cold-chain pallets");
                q7opts.addObject().put("key", "C").put("text", "Moving the training room to Hanoi");
                q7opts.addObject().put("key", "D").put("text", "Replacing electric forklifts with manual carts");
                q7.putObject("answerKey").putArray("slots").addArray().add("B");
                q7.put("explanation", "Email nêu rõ từ ngày 1/4 mọi pallet lạnh đi Singapore phải gắn thẻ nhiệt độ RFID kép (B).");
            }
        }

        try {
            return json.writerWithDefaultPrettyPrinter().writeValueAsBytes(root);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    byte[] sampleCsvBytes() {
        return sampleCsvBytes("TOEIC");
    }

    byte[] sampleCsvBytes(String requestedExam) {
        String code = (requestedExam == null || requestedExam.isBlank()) ? "TOEIC" : requestedExam.trim().toUpperCase(Locale.ROOT);
        String header = "sectionCode,durationSec,groupKey,groupTitle,groupInstructions,passage,groupAudioFile,groupImageFile,typeCode,stem,quotedMessage,gapNumber,audioFile,imageFile,optionA,optionB,optionC,optionD,correctOption,transcript,explanation,targetWord,minWords,keywords,prepareSeconds,speakSeconds,sampleAnswer";
        String csv = switch (code) {
            case "TOEIC_SW" -> String.join("\r\n",
                    header,
                    "SPEAKING,1200,SW-S1,Speaking Q1-2: Read Aloud,Read the announcement aloud clearly.,,,,TOEIC_SW_S_READ_ALOUD,\"Airport Boarding Notice ||| Attention passengers on Flight VN-218 to Da Nang. Boarding will begin at Gate B14 in ten minutes.\",,,,,,,,,,,,,,,,,,45,45,\"Read at 135 WPM with clear stress on Flight VN-218 and Gate B14.\"",
                    "WRITING,2400,SW-W1,Writing Q1-5: Picture Sentence,Write ONE sentence using both keywords.,,,,TOEIC_SW_W_PICTURE_SENTENCE,\"Write ONE grammatically complete sentence about the picture using BOTH given keywords.\",,,,11111111-2222-4333-8444-000000000001,,,,,,,,,8,review|screen,,,\"Two analysts are reviewing quarterly sales charts together on a wide screen.\""
            );
            case "IELTS" -> String.join("\r\n",
                    header,
                    "LISTENING,1800,IEL-L1,Part 1: Booking Notes,Write NO MORE THAN TWO WORDS.,11111111-2222-4333-8444-000000000002,,,IELTS_L_FORM_NOTE_TABLE_FLOW_CHART_SUMMARY_COMPLETION,\"Workshop stream selected: [[1]] Engineering\",,,,11111111-2222-4333-8444-000000000002,,,,,renewable|Renewable,\"Delegate: Please register me under Renewable Engineering.\",Điền danh từ/tính từ trước Engineering.,,,,,,",
                    "READING,3600,IEL-R1,Passage 1: Urban Micro-Forests,Choose TRUE / FALSE / NOT GIVEN.,\"Dense Miyawaki micro-forests planted along transit corridors can lower pavement temperatures by up to 4.2 degrees Celsius within three years.\",,,IELTS_R_IDENTIFYING_INFORMATION,\"Miyawaki micro-forests can reduce nearby surface temperatures within three years.\",,,,,,,,,TRUE,,Bài đọc nêu rõ giảm 4.2°C trong vòng 3 năm -> TRUE.,,,,,,",
                    "WRITING,3600,IEL-W1,Writing Task 1: Academic Report,Spend about 20 minutes on this task.,,,,IELTS_W_AC_TASK1,\"The chart illustrates quarterly renewable power output across five quarters. Summarise the main features and make comparisons.\",,,,11111111-2222-4333-8444-000000000001,,,,,,,,,150,,,,\"Overall, renewable electricity output climbed steadily from Q1 to Q5, crossing the 35% target in Q4.\""
            );
            case "TOEFL" -> String.join("\r\n",
                    header,
                    "READING,2100,TFL-R1,Academic Passage: Geothermal Brine,Read the passage and answer the questions.,\"Direct lithium extraction passes hot geothermal brine through ceramic sorbents, leaving groundwater reserves virtually undisturbed.\",,,TOEFL_R_VOCABULARY,\"The word 'undisturbed' in the passage is closest in meaning to\",,,,,unheated,unaffected,unmeasured,unprofitable,B,,undisturbed = unaffected.,undisturbed,,,,,",
                    "LISTENING,2160,TFL-L1,Environmental Science Lecture,Listen to the lecture.,11111111-2222-4333-8444-000000000002,,,TOEFL_L_GIST,\"What is the main topic of the lecture?\",,,11111111-2222-4333-8444-000000000002,,Why solar fails in winter,Closed-loop geothermal power and lithium co-production,Coal mining history,Campus parking rules,B,\"Professor: Today we examine closed-loop geothermal lithium co-production.\",Bài giảng tập trung vào đồng sản xuất điện địa nhiệt và lithium.,,,,,,"
            );
            case "VSTEP" -> String.join("\r\n",
                    header,
                    "LISTENING,2400,VST-L1,Part 1: Announcements,Listen and choose A B C or D.,,,,VSTEP_L_PART1_ANNOUNCEMENT,\"Where should students submit internship forms?\",,,11111111-2222-4333-8444-000000000002,,Academic Affairs Room 204,Sports Hall,Cafeteria,Bus Terminal,A,\"Submit all signed internship forms to Room 204 before 4:30 p.m.\",Nộp tại Phòng Đào tạo 204.,,,,,,",
                    "READING,3600,VST-R1,Passage 1: Electric Bus Transit,Read the passage and choose A B C or D.,\"Electric bus routes in Hanoi and Da Nang offer contactless QR fare payment linked with student smartcards.\",,,VSTEP_R_MAIN_IDEA_DETAIL,\"What payment feature is mentioned in the passage?\",,,,,Paper stamps,Contactless QR payment linked with student smartcards,Foreign coins,Annual wire transfer,B,,Đoạn văn nêu rõ thanh toán QR không tiếp xúc tích hợp thẻ sinh viên.,,,,,,"
            );
            case "APTIS" -> String.join("\r\n",
                    header,
                    "READING,2100,APT-R1,Core Grammar & Vocabulary,Choose the correct option.,,,,APTIS_R_GRAMMAR_VOCAB,\"Had I known about the rail strike, I _______ an earlier coach.\",,,,,would have booked,will book,am booking,,A,,Câu điều kiện loại 3 đảo ngữ: Had + S + V3 -> would have V3.,,,,,,",
                    "LISTENING,2400,APT-L1,Listening Part 1: Voicemail,Listen to the short message.,,,,APTIS_L_SHORT_MONOLOGUE,\"What time does the clinic open on Saturdays?\",,,11111111-2222-4333-8444-000000000002,,8:30 a.m.,9:15 a.m.,10:30 a.m.,12:00 p.m.,B,\"On Saturdays reception opens at 9:15 a.m.\",Mở cửa thứ Bảy lúc 9:15 sáng.,,,,,,"
            );
            default -> String.join("\r\n",
                    "sectionCode,durationSec,groupKey,groupTitle,groupInstructions,passage,groupAudioFile,groupImageFile,typeCode,stem,quotedMessage,gapNumber,audioFile,imageFile,optionA,optionB,optionC,optionD,correctOption,transcript,explanation",
                    "LISTENING,1800,L-P1,Part 1: Photographs,Select the one statement that best describes the photograph.,,,,TOEIC_P1_PHOTO,,,,11111111-2222-4333-8444-000000000002,11111111-2222-4333-8444-000000000001,(A),(B),(C),(D),B,\"(A) Servers are offline. (B) Analytics charts are displayed on the wide monitor. (C) Doors are locked. (D) Rain is falling.\",Phương án (B) mô tả đúng màn hình phân tích dữ liệu.",
                    "LISTENING,1800,L-P2,Part 2: Question-Response,Listen to a question and three responses.,,,,TOEIC_P2_QUESTION_RESPONSE,,,,11111111-2222-4333-8444-000000000105,,(A),(B),(C),,C,\"Q: Who is leading tomorrow's supplier audit? (A) At nine o'clock. (B) Yes, in the main lobby. (C) Ms. Nguyen from Quality Assurance.\",Câu hỏi Who cần câu trả lời chỉ người: Ms. Nguyen (C).",
                    "READING,2700,R-P5,Part 5: Incomplete Sentences,Select the best word or phrase to complete each sentence.,,,,TOEIC_P5_INCOMPLETE_SENTENCE,\"Complimentary shuttle buses depart _______ fifteen minutes from Terminal 2.\",,,,,every,each,all,much,A,,'every + số đếm + danh từ số nhiều' (every fifteen minutes = cứ mỗi 15 phút).",
                    "READING,2700,R-P7-1,Part 7: Single Passage,Read the notice and answer the questions.,\"=== Notice: SkyBridge Co-Working Lounge ===\nMembers may reserve soundproof podcast booths up to 14 days in advance through the mobile portal. Cancellations made at least 4 hours prior to the slot incur no fee.\",,,TOEIC_P7_SINGLE_PASSAGE,\"How can members avoid a cancellation fee?\",,,,,By calling the security desk,By canceling at least four hours before the reserved time,By paying in cash at reception,By booking after midnight,B,,Thông báo ghi rõ hủy trước tối thiểu 4 giờ sẽ không mất phí (B)."
            );
        };
        return (csv + "\r\n").getBytes(StandardCharsets.UTF_8);
    }

    private static String resolveDefaultVariant(String examCode, String candidate) {
        String c = candidate == null ? "" : candidate.trim().toUpperCase(Locale.ROOT);
        return switch (examCode) {
            case "IELTS" -> ("GT".equals(c) || "AC".equals(c)) ? c : "AC";
            case "APTIS" -> ("ADVANCED".equals(c) || "GENERAL".equals(c)) ? c : "GENERAL";
            case "VSTEP" -> "B1_C1";
            default -> null;
        };
    }

    private ObjectNode parseJsonToPack(String text, String examOverride, String variantOverride, String titleOverride, boolean createExam) throws IOException {
        JsonNode parsed = json.readTree(text);
        if (parsed == null || !parsed.isObject()) {
            throw new IOException("Root JSON must be an object");
        }
        ObjectNode root = ((ObjectNode) parsed).deepCopy();
        if (examOverride != null && !examOverride.isBlank()) {
            root.put("examCode", examOverride.trim().toUpperCase(Locale.ROOT));
        }
        if (variantOverride != null && !variantOverride.isBlank()) {
            root.put("variant", variantOverride.trim().toUpperCase(Locale.ROOT));
        }
        if (titleOverride != null && !titleOverride.isBlank()) {
            root.put("title", titleOverride.trim());
        }
        if (!root.has("createExam")) {
            root.put("createExam", createExam);
        }
        return root;
    }

    private ObjectNode parseCsvToPack(String text, String examOverride, String variantOverride, String titleOverride, boolean createExam) throws IOException {
        List<List<String>> rows = parseCsvRows(text);
        if (rows.size() < 2) {
            throw new IOException("Tệp CSV cần dòng tiêu đề cột và ít nhất 1 dòng dữ liệu.");
        }
        List<String> headers = rows.get(0).stream().map(h -> h.trim()).toList();
        Map<String, Integer> colIdx = new LinkedHashMap<>();
        for (int i = 0; i < headers.size(); i++) {
            colIdx.put(headers.get(i).toLowerCase(Locale.ROOT), i);
        }
        for (String req : List.of("sectioncode", "typecode")) {
            if (!colIdx.containsKey(req)) {
                throw new IOException("Thiếu cột bắt buộc '" + req + "' trên dòng đầu tiên của CSV.");
            }
        }

        String examCode = (examOverride == null || examOverride.isBlank()) ? "TOEIC" : examOverride.trim().toUpperCase(Locale.ROOT);
        String title = (titleOverride == null || titleOverride.isBlank())
                ? examCode + " Imported Official Test Pack"
                : titleOverride.trim();

        ObjectNode root = json.createObjectNode();
        root.put("examCode", examCode);
        String v = resolveDefaultVariant(examCode, variantOverride);
        if (v != null) {
            root.put("variant", v);
        }
        root.put("title", title);
        root.put("createExam", createExam);
        root.put("maxResumes", 3);

        Map<String, ObjectNode> partBySection = new LinkedHashMap<>();
        Map<String, ObjectNode> groupByCompositeKey = new LinkedHashMap<>();

        for (int r = 1; r < rows.size(); r++) {
            List<String> row = rows.get(r);
            if (row.stream().allMatch(s -> s.trim().isEmpty())) {
                continue;
            }
            String sec = cell(row, colIdx, "sectioncode").toUpperCase(Locale.ROOT);
            int dur = parsePositiveInt(cell(row, colIdx, "durationsec"), "LISTENING".equals(sec) ? 2400 : "SPEAKING".equals(sec) ? 900 : 3600);
            ObjectNode part = partBySection.computeIfAbsent(sec, k -> {
                ObjectNode p = json.createObjectNode();
                p.put("sectionCode", k);
                p.put("durationSec", dur);
                p.putArray("groups");
                return p;
            });

            String gKey = cell(row, colIdx, "groupkey");
            if (gKey.isEmpty()) {
                gKey = "ROW_" + r;
            }
            String composite = sec + "::" + gKey;
            String gTitle = cell(row, colIdx, "grouptitle");
            String gInst = cell(row, colIdx, "groupinstructions");
            String passage = cell(row, colIdx, "passage");
            String gAudio = cell(row, colIdx, "groupaudiofile");
            String gImage = cell(row, colIdx, "groupimagefile");

            ObjectNode grp = groupByCompositeKey.get(composite);
            if (grp == null) {
                grp = json.createObjectNode();
                ObjectNode gc = grp.putObject("content");
                if (!gTitle.isEmpty()) gc.put("title", gTitle);
                if (!gInst.isEmpty()) gc.put("instructions", gInst);
                if (!passage.isEmpty()) gc.put("passage", passage);
                putMediaRefOrUuid(gc, "audioMediaId", "audioFile", gAudio);
                putMediaRefOrUuid(gc, "imageMediaId", "imageFile", gImage);
                grp.putObject("solution");
                grp.putArray("questions");
                ((ArrayNode) part.path("groups")).add(grp);
                groupByCompositeKey.put(composite, grp);
            }

            String typeCode = cell(row, colIdx, "typecode").toUpperCase(Locale.ROOT);
            QuestionTypeDef def = questionTypes.find(typeCode).orElse(null);
            String kind = def == null ? "MCQ_SINGLE" : def.kind().name();

            ObjectNode q = ((ArrayNode) grp.path("questions")).addObject();
            q.put("typeCode", typeCode);
            q.put("points", 1);

            ObjectNode qc = q.putObject("content");
            String stem = cell(row, colIdx, "stem");
            String quoted = cell(row, colIdx, "quotedmessage");
            String gapStr = cell(row, colIdx, "gapnumber");
            String targetWord = cell(row, colIdx, "targetword");
            String qAudio = cell(row, colIdx, "audiofile");
            String qImage = cell(row, colIdx, "imagefile");
            if (qAudio.isEmpty() && ("TOEIC_P3_GRAPHIC".equals(typeCode) || "TOEIC_P4_GRAPHIC".equals(typeCode))) {
                qAudio = gAudio;
            }
            if (qImage.isEmpty() && ("TOEIC_P3_GRAPHIC".equals(typeCode) || "TOEIC_P4_GRAPHIC".equals(typeCode))) {
                qImage = gImage;
            }
            putMediaRefOrUuid(qc, "audioMediaId", "audioFile", qAudio);
            putMediaRefOrUuid(qc, "imageMediaId", "imageFile", qImage);

            ObjectNode ak = q.putObject("answerKey");
            String correctRaw = cell(row, colIdx, "correctoption");
            String sampleAnswer = cell(row, colIdx, "sampleanswer");

            switch (kind) {
                case "TRUE_FALSE_NG", "YES_NO_NG" -> {
                    qc.put("statement", stem);
                    ak.putArray("slots").addArray().add(correctRaw.toUpperCase(Locale.ROOT));
                }
                case "GAP_TYPED" -> {
                    qc.put("text", stem);
                    ArrayNode slots = ak.putArray("slots");
                    for (String slotPart : correctRaw.split(";")) {
                        ArrayNode variants = slots.addArray();
                        for (String alt : slotPart.split("\\|")) {
                            if (!alt.trim().isEmpty()) variants.add(alt.trim());
                        }
                    }
                    ak.put("maxWords", 3);
                }
                case "SHORT_ANSWER" -> {
                    qc.put("stem", stem);
                    ArrayNode variants = ak.putArray("slots").addArray();
                    for (String alt : correctRaw.split("\\|")) {
                        if (!alt.trim().isEmpty()) variants.add(alt.trim());
                    }
                    ak.put("maxWords", 3);
                }
                case "ESSAY" -> {
                    qc.put("prompt", stem);
                    qc.put("minWords", parsePositiveInt(cell(row, colIdx, "minwords"), typeCode.contains("PICTURE_SENTENCE") ? 8 : 150));
                    String kwRaw = cell(row, colIdx, "keywords");
                    if (!kwRaw.isEmpty()) {
                        ArrayNode kws = qc.putArray("keywords");
                        for (String kw : kwRaw.split("\\|")) {
                            if (!kw.trim().isEmpty()) kws.add(kw.trim());
                        }
                    }
                    if (!sampleAnswer.isEmpty()) {
                        ak.put("sampleAnswer", sampleAnswer);
                    }
                }
                case "SPEAKING_RESPONSE" -> {
                    if (stem.contains("|||")) {
                        String[] split = stem.split("\\|\\|\\|", 2);
                        qc.put("topic", split[0].trim());
                        qc.put("readingText", split[1].trim());
                    } else {
                        qc.put("topic", stem);
                    }
                    int prep = parsePositiveInt(cell(row, colIdx, "prepareseconds"), 30);
                    int spk = parsePositiveInt(cell(row, colIdx, "speakseconds"), 45);
                    qc.put("prepareSeconds", prep);
                    qc.put("speakSeconds", spk);
                    if (!sampleAnswer.isEmpty()) {
                        ak.put("sampleAnswer", sampleAnswer);
                    }
                }
                default -> {
                    if (!stem.isEmpty()) qc.put("stem", stem);
                    if (!quoted.isEmpty()) qc.put("quotedMessage", quoted);
                    if (!gapStr.isEmpty()) qc.put("gapNumber", parsePositiveInt(gapStr, 1));
                    if (!targetWord.isEmpty()) qc.put("targetWord", targetWord);

                    ArrayNode opts = qc.putArray("options");
                    for (String letter : List.of("A", "B", "C", "D", "E", "F")) {
                        String val = cell(row, colIdx, "option" + letter.toLowerCase(Locale.ROOT));
                        if (!val.isEmpty() && !("D".equals(letter) && "TOEIC_P2_QUESTION_RESPONSE".equals(typeCode))) {
                            opts.addObject().put("key", letter).put("text", val);
                        }
                    }
                    ArrayNode slot0 = ak.putArray("slots").addArray();
                    for (String k : correctRaw.split("\\|")) {
                        if (!k.trim().isEmpty()) slot0.add(k.trim().toUpperCase(Locale.ROOT));
                    }
                    if ("MCQ_MULTI".equals(kind) && slot0.size() > 1) {
                        qc.put("selectCount", slot0.size());
                    }
                }
            }

            String transcript = cell(row, colIdx, "transcript");
            if (!transcript.isEmpty()) {
                if (typeCode.contains("_L_")
                        || typeCode.startsWith("TOEIC_P1_")
                        || typeCode.startsWith("TOEIC_P2_")
                        || typeCode.startsWith("TOEIC_P3_")
                        || typeCode.startsWith("TOEIC_P4_")) {
                    ak.put("transcript", transcript);
                } else {
                    ((ObjectNode) grp.path("solution")).put("transcript", transcript);
                }
            }
            String expl = cell(row, colIdx, "explanation");
            if (!expl.isEmpty()) {
                q.put("explanation", expl);
            }
        }

        ArrayNode parts = root.putArray("parts");
        partBySection.values().forEach(parts::add);
        return root;
    }

    private ArrayNode buildAutoScoreOverrides(String examCode, String variant, Map<String, Integer> skillRawMax) {
        ArrayNode overrides = json.createArrayNode();
        switch (examCode) {
            case "TOEIC" -> {
                if (skillRawMax.containsKey("LISTENING")) {
                    overrides.add(buildScaledTable("LISTENING", skillRawMax.get("LISTENING"), 5.0, 495.0, 5.0, true));
                }
                if (skillRawMax.containsKey("READING")) {
                    overrides.add(buildScaledTable("READING", skillRawMax.get("READING"), 5.0, 495.0, 5.0, true));
                }
            }
            case "IELTS" -> {
                if (skillRawMax.containsKey("LISTENING")) {
                    overrides.add(buildScaledTable("LISTENING", skillRawMax.get("LISTENING"), 0.0, 9.0, 0.5, false));
                }
                if (skillRawMax.containsKey("READING")) {
                    String readingSkill = "GT".equals(variant) ? "READING_GT" : "READING_AC";
                    overrides.add(buildScaledTable(readingSkill, skillRawMax.get("READING"), 0.0, 9.0, 0.5, false));
                }
            }
            case "TOEFL" -> {
                if (skillRawMax.containsKey("READING")) {
                    overrides.add(buildScaledTable("READING", skillRawMax.get("READING"), 0.0, 30.0, 1.0, true));
                }
                if (skillRawMax.containsKey("LISTENING")) {
                    overrides.add(buildScaledTable("LISTENING", skillRawMax.get("LISTENING"), 0.0, 30.0, 1.0, true));
                }
            }
            case "VSTEP" -> {
                if (skillRawMax.containsKey("LISTENING")) {
                    overrides.add(buildScaledTable("LISTENING", skillRawMax.get("LISTENING"), 0.0, 10.0, 0.5, false));
                }
                if (skillRawMax.containsKey("READING")) {
                    overrides.add(buildScaledTable("READING", skillRawMax.get("READING"), 0.0, 10.0, 0.5, false));
                }
            }
            case "APTIS" -> {
                if (skillRawMax.containsKey("READING")) {
                    overrides.add(buildScaledTable("READING", skillRawMax.get("READING"), 0.0, 50.0, 1.0, true));
                }
                if (skillRawMax.containsKey("LISTENING")) {
                    overrides.add(buildScaledTable("LISTENING", skillRawMax.get("LISTENING"), 0.0, 50.0, 1.0, true));
                }
            }
            default -> {
                // TOEIC_SW has only productive skills (SPEAKING & WRITING), scored by AI / Teacher rubrics
            }
        }
        return overrides;
    }

    private ObjectNode buildScaledTable(String skill, int rawMax, double minScaled, double maxScaled, double step, boolean integerOut) {
        ObjectNode out = json.createObjectNode();
        out.put("skill", skill);
        ArrayNode entries = out.putArray("entries");
        int cap = Math.max(1, rawMax);
        double prev = minScaled;
        for (int r = 0; r <= cap; r++) {
            double val;
            if (r == 0) {
                val = minScaled;
            } else if (r == cap) {
                val = maxScaled;
            } else {
                double ratio = (double) r / (double) cap;
                val = Math.round((minScaled + ratio * (maxScaled - minScaled)) / step) * step;
                val = Math.max(prev, Math.min(maxScaled, val));
            }
            prev = val;
            if (integerOut) {
                entries.addObject().put("raw", r).put("scaled", (int) Math.round(val));
            } else {
                entries.addObject().put("raw", r).put("scaled", Math.round(val * 10.0) / 10.0);
            }
        }
        return out;
    }

    private static void putMediaRefOrUuid(ObjectNode target, String uuidField, String fileField, String raw) {
        if (raw == null || raw.isBlank()) return;
        String clean = raw.trim();
        try {
            UUID.fromString(clean);
            target.put(uuidField, clean);
        } catch (IllegalArgumentException notUuid) {
            target.put(fileField, baseName(clean));
        }
    }

    private static void collectFileRef(
            ObjectNode content,
            String field,
            MediaKind kind,
            Map<String, MediaKind> out,
            List<String> errors,
            String where) {
        if (!content.hasNonNull(field)) return;
        String name = baseName(content.path(field).asText("").trim());
        if (name.isEmpty()) {
            content.remove(field);
            return;
        }
        content.put(field, name);
        MediaKind existing = out.putIfAbsent(name, kind);
        if (existing != null && existing != kind) {
            errors.add(where + ": tệp '" + name + "' vừa được dùng làm AUDIO vừa làm IMAGE.");
        }
    }

    private static void replaceFileRefs(ObjectNode content, Map<String, UUID> uploaded) {
        if (content == null) return;
        if (content.has("audioFile")) {
            String name = content.remove("audioFile").asText();
            UUID id = uploaded.get(name);
            if (id != null) content.put("audioMediaId", id.toString());
        }
        if (content.has("imageFile")) {
            String name = content.remove("imageFile").asText();
            UUID id = uploaded.get(name);
            if (id != null) content.put("imageMediaId", id.toString());
        }
    }

    private static ObjectNode ensureObject(ObjectNode parent, String field) {
        JsonNode n = parent.get(field);
        if (n instanceof ObjectNode o) {
            return o;
        }
        return parent.putObject(field);
    }

    private static String baseName(String path) {
        return path.substring(Math.max(path.lastIndexOf('/'), path.lastIndexOf('\\')) + 1);
    }

    private static String cell(List<String> row, Map<String, Integer> idx, String key) {
        Integer i = idx.get(key);
        if (i == null || i < 0 || i >= row.size()) return "";
        return row.get(i).trim();
    }

    private static int parsePositiveInt(String s, int fallback) {
        if (s == null || s.isBlank()) return fallback;
        try {
            int v = Integer.parseInt(s.trim());
            return v > 0 ? v : fallback;
        } catch (NumberFormatException e) {
            return fallback;
        }
    }

    private static String stripBom(String s) {
        return (!s.isEmpty() && s.charAt(0) == '\uFEFF') ? s.substring(1) : s;
    }

    /** RFC 4180 CSV parser handling quoted multiline passages, escaped quotes (""), and CRLF/LF line endings. */
    static List<List<String>> parseCsvRows(String text) throws IOException {
        List<List<String>> rows = new ArrayList<>();
        List<String> curRow = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        boolean inQuotes = false;
        try (BufferedReader r = new BufferedReader(new StringReader(text))) {
            for (int ch = r.read(); ch != -1; ch = r.read()) {
                char c = (char) ch;
                if (inQuotes) {
                    if (c == '"') {
                        r.mark(1);
                        int next = r.read();
                        if (next == '"') {
                            cur.append('"');
                        } else {
                            inQuotes = false;
                            if (next != -1) r.reset();
                        }
                    } else {
                        cur.append(c);
                    }
                } else {
                    if (c == '"') {
                        inQuotes = true;
                    } else if (c == ',') {
                        curRow.add(cur.toString());
                        cur.setLength(0);
                    } else if (c == '\r') {
                        continue;
                    } else if (c == '\n') {
                        curRow.add(cur.toString());
                        cur.setLength(0);
                        rows.add(curRow);
                        curRow = new ArrayList<>();
                    } else {
                        cur.append(c);
                    }
                }
            }
        }
        if (cur.length() > 0 || !curRow.isEmpty()) {
            curRow.add(cur.toString());
            rows.add(curRow);
        }
        return rows;
    }

    private static ErrorResponseException validationProblem(List<String> errors) {
        int cap = Math.min(errors.size(), 15);
        String summary = String.join(" | ", errors.subList(0, cap))
                + (errors.size() > cap ? " (và " + (errors.size() - cap) + " lỗi khác)" : "");
        ProblemDetail p = ProblemDetail.forStatusAndDetail(HttpStatus.UNPROCESSABLE_ENTITY, summary);
        p.setType(URI.create("urn:e9x:problem:exam-pack-validation-failed"));
        p.setTitle("Dữ liệu gói đề thi chưa hợp lệ (" + errors.size() + " lỗi)");
        p.setProperty("errors", errors.size() > 50 ? errors.subList(0, 50) : errors);
        return new ErrorResponseException(HttpStatus.UNPROCESSABLE_ENTITY, p, null);
    }

    private static ErrorResponseException problem(HttpStatus status, String slug, String title, String detail) {
        ProblemDetail p = ProblemDetail.forStatusAndDetail(status, detail);
        p.setType(URI.create("urn:e9x:problem:" + slug));
        p.setTitle(title);
        return new ErrorResponseException(status, p, null);
    }

    private static void deleteTree(Path dir) {
        if (dir == null) return;
        try (var s = Files.walk(dir)) {
            for (Path p : s.sorted(java.util.Comparator.reverseOrder()).toList()) {
                Files.deleteIfExists(p);
            }
        } catch (IOException ignored) {
            // temp cleanup best-effort
        }
    }
}
