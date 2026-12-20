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
                    ? parseCsvToPack(text, examCodeParam, titleParam, createExam)
                    : parseJsonToPack(text, examCodeParam, titleParam, createExam);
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

            // Build automatic proportional ETS TOEIC score tables if none were explicitly supplied
            if (buildExam && "TOEIC".equals(examCode) && !normalized.has("scoreOverrides")) {
                ArrayNode overrides = normalized.putArray("scoreOverrides");
                if (skillRawMax.containsKey("LISTENING")) {
                    overrides.add(buildProportionalToeicTable("LISTENING", skillRawMax.get("LISTENING")));
                }
                if (skillRawMax.containsKey("READING")) {
                    overrides.add(buildProportionalToeicTable("READING", skillRawMax.get("READING")));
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
        ObjectNode root = json.createObjectNode();
        root.put("examCode", "TOEIC");
        root.put("title", "ETS® TOEIC® Custom Practice Test — Imported via Bulk Pack");
        root.put("maxResumes", 3);
        root.put("createExam", true);
        ArrayNode parts = root.putArray("parts");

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

        try {
            return json.writerWithDefaultPrettyPrinter().writeValueAsBytes(root);
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    byte[] sampleCsvBytes() {
        String csv = String.join("\r\n",
                "sectionCode,durationSec,groupKey,groupTitle,groupInstructions,passage,groupAudioFile,groupImageFile,typeCode,stem,quotedMessage,gapNumber,audioFile,imageFile,optionA,optionB,optionC,optionD,correctOption,transcript,explanation",
                "LISTENING,1800,L-P1,Part 1: Photographs,Select the one statement that best describes the photograph.,,,,TOEIC_P1_PHOTO,,,,11111111-2222-4333-8444-000000000002,11111111-2222-4333-8444-000000000001,(A),(B),(C),(D),B,\"(A) Servers are offline. (B) Analytics charts are displayed on the wide monitor. (C) Doors are locked. (D) Rain is falling.\",Phương án (B) mô tả đúng màn hình phân tích dữ liệu.",
                "LISTENING,1800,L-P2,Part 2: Question-Response,Listen to a question and three responses.,,,,TOEIC_P2_QUESTION_RESPONSE,,,,11111111-2222-4333-8444-000000000105,,(A),(B),(C),,C,\"Q: Who is leading tomorrow's supplier audit? (A) At nine o'clock. (B) Yes, in the main lobby. (C) Ms. Nguyen from Quality Assurance.\",Câu hỏi Who cần câu trả lời chỉ người: Ms. Nguyen (C).",
                "READING,2700,R-P5,Part 5: Incomplete Sentences,Select the best word or phrase to complete each sentence.,,,,TOEIC_P5_INCOMPLETE_SENTENCE,\"Complimentary shuttle buses depart _______ fifteen minutes from Terminal 2.\",,,,,every,each,all,much,A,,'every + số đếm + danh từ số nhiều' (every fifteen minutes = cứ mỗi 15 phút).",
                "READING,2700,R-P7-1,Part 7: Single Passage,Read the notice and answer the questions.,\"=== Notice: SkyBridge Co-Working Lounge ===\nMembers may reserve soundproof podcast booths up to 14 days in advance through the mobile portal. Cancellations made at least 4 hours prior to the slot incur no fee.\",,,TOEIC_P7_SINGLE_PASSAGE,\"How can members avoid a cancellation fee?\",,,,,By calling the security desk,By canceling at least four hours before the reserved time,By paying in cash at reception,By booking after midnight,B,,Thông báo ghi rõ hủy trước tối thiểu 4 giờ sẽ không mất phí (B)."
        ) + "\r\n";
        return csv.getBytes(StandardCharsets.UTF_8);
    }

    private ObjectNode parseJsonToPack(String text, String examOverride, String titleOverride, boolean createExam) throws IOException {
        JsonNode parsed = json.readTree(text);
        if (parsed == null || !parsed.isObject()) {
            throw new IOException("Root JSON must be an object");
        }
        ObjectNode root = ((ObjectNode) parsed).deepCopy();
        if (examOverride != null && !examOverride.isBlank()) {
            root.put("examCode", examOverride.trim().toUpperCase(Locale.ROOT));
        }
        if (titleOverride != null && !titleOverride.isBlank()) {
            root.put("title", titleOverride.trim());
        }
        if (!root.has("createExam")) {
            root.put("createExam", createExam);
        }
        return root;
    }

    private ObjectNode parseCsvToPack(String text, String examOverride, String titleOverride, boolean createExam) throws IOException {
        List<List<String>> rows = parseCsvRows(text);
        if (rows.size() < 2) {
            throw new IOException("Tệp CSV cần dòng tiêu đề cột và ít nhất 1 dòng dữ liệu.");
        }
        List<String> headers = rows.get(0).stream().map(h -> h.trim()).toList();
        Map<String, Integer> colIdx = new LinkedHashMap<>();
        for (int i = 0; i < headers.size(); i++) {
            colIdx.put(headers.get(i).toLowerCase(Locale.ROOT), i);
        }
        for (String req : List.of("sectioncode", "typecode", "optiona", "optionb", "optionc", "correctoption")) {
            if (!colIdx.containsKey(req)) {
                throw new IOException("Thiếu cột bắt buộc '" + req + "' trên dòng đầu tiên của CSV.");
            }
        }

        String examCode = (examOverride == null || examOverride.isBlank()) ? "TOEIC" : examOverride.trim().toUpperCase(Locale.ROOT);
        String title = (titleOverride == null || titleOverride.isBlank())
                ? "ETS® " + examCode + " Imported Test Pack"
                : titleOverride.trim();

        ObjectNode root = json.createObjectNode();
        root.put("examCode", examCode);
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
            int dur = parsePositiveInt(cell(row, colIdx, "durationsec"), "LISTENING".equals(sec) ? 2700 : 4500);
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
            ObjectNode q = ((ArrayNode) grp.path("questions")).addObject();
            q.put("typeCode", typeCode);
            q.put("points", 1);

            ObjectNode qc = q.putObject("content");
            String stem = cell(row, colIdx, "stem");
            if (!stem.isEmpty()) qc.put("stem", stem);
            String quoted = cell(row, colIdx, "quotedmessage");
            if (!quoted.isEmpty()) qc.put("quotedMessage", quoted);
            String gapStr = cell(row, colIdx, "gapnumber");
            if (!gapStr.isEmpty()) qc.put("gapNumber", parsePositiveInt(gapStr, 1));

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

            ArrayNode opts = qc.putArray("options");
            opts.addObject().put("key", "A").put("text", cell(row, colIdx, "optiona"));
            opts.addObject().put("key", "B").put("text", cell(row, colIdx, "optionb"));
            opts.addObject().put("key", "C").put("text", cell(row, colIdx, "optionc"));
            String optD = cell(row, colIdx, "optiond");
            if (!optD.isEmpty() && !"TOEIC_P2_QUESTION_RESPONSE".equals(typeCode)) {
                opts.addObject().put("key", "D").put("text", optD);
            }

            ObjectNode ak = q.putObject("answerKey");
            ak.putArray("slots").addArray().add(cell(row, colIdx, "correctoption").toUpperCase(Locale.ROOT));
            String transcript = cell(row, colIdx, "transcript");
            if (!transcript.isEmpty()) {
                if (typeCode.startsWith("TOEIC_P1_") || typeCode.startsWith("TOEIC_P2_")
                        || typeCode.startsWith("TOEIC_P3_") || typeCode.startsWith("TOEIC_P4_")) {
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

    private ObjectNode buildProportionalToeicTable(String skill, int rawMax) {
        ObjectNode out = json.createObjectNode();
        out.put("skill", skill);
        ArrayNode entries = out.putArray("entries");
        int cap = Math.max(1, rawMax);
        for (int r = 0; r <= cap; r++) {
            int scaled;
            if (r == 0) {
                scaled = 5;
            } else if (r == cap) {
                scaled = 495;
            } else {
                double ratio = (double) r / (double) cap;
                scaled = (int) (Math.round((5.0 + ratio * 490.0) / 5.0) * 5L);
                scaled = Math.max(5, Math.min(495, scaled));
            }
            entries.addObject().put("raw", r).put("scaled", scaled);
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
