-- ==============================================================================
-- English9x: Dữ liệu mẫu toàn diện (Sample Data) cho hệ thống
-- Bao gồm: Strategy Lessons, Questions, Question Groups, Tests, Score Tables,
--          Courses (Chapters, Lessons, Chapter Tests, Mock Tests),
--          Lịch sử thi mẫu (Exam Attempts) & Thống kê điểm yếu (Weakness Radar),
--          Chuỗi ngày học (Streaks), Tiến độ bài học, Bảng giá & Đơn hàng mẫu.
-- ==============================================================================

DO $$
DECLARE
  v_admin_id uuid;
  v_author_id uuid;
  v_learner_id uuid;

  -- Lessons
  v_l1 uuid; v_l1_v uuid;
  v_l2 uuid; v_l2_v uuid;
  v_l3 uuid; v_l3_v uuid;
  v_l4 uuid; v_l4_v uuid;
  v_l5 uuid; v_l5_v uuid;
  v_l6 uuid; v_l6_v uuid;
  v_l7 uuid; v_l7_v uuid;
  v_l8 uuid; v_l8_v uuid;

  -- Questions & Groups
  v_g1 uuid; v_g1_v uuid;
  v_q1 uuid; v_q1_v uuid;
  v_q2 uuid; v_q2_v uuid;
  v_q3 uuid; v_q3_v uuid;
  v_q4 uuid; v_q4_v uuid;

  -- Test & Test Version
  v_test_id uuid;
  v_test_ver_id uuid;
  v_table_id uuid;
  v_table_ver_id uuid;

  -- Courses
  v_c1_id uuid; v_c1_ver_id uuid;
  v_c2_id uuid; v_c2_ver_id uuid;
  v_c3_id uuid; v_c3_ver_id uuid;
  v_c4_id uuid; v_c4_ver_id uuid;

  -- Attempt & Billing
  v_attempt_id uuid;
  v_start_ts timestamptz;
  v_plan_id uuid;
  v_order_id uuid;
BEGIN
  -- 1. Xác định User IDs
  SELECT id INTO v_admin_id FROM users WHERE email = 'admin@english9x.vn';
  SELECT id INTO v_author_id FROM users WHERE email = 'author@english9x.vn';
  SELECT id INTO v_learner_id FROM users WHERE email = 'hocvien@english9x.vn';

  IF v_author_id IS NULL THEN v_author_id := v_admin_id; END IF;
  IF v_admin_id IS NULL THEN
    SELECT id INTO v_admin_id FROM users ORDER BY created_at LIMIT 1;
    v_author_id := v_admin_id;
  END IF;

  IF v_admin_id IS NULL THEN
    RAISE NOTICE 'Chưa có tài khoản người dùng trong bảng users. Hãy chạy seed-sample-data.mjs trước!';
    RETURN;
  END IF;

  -- ==============================================================================
  -- 2. BÀI HỌC PHƯƠNG PHÁP (Strategy Lessons — DRAFT -> types -> IN_REVIEW -> PUBLISHED)
  -- ==============================================================================
  -- Lesson 1: TOEIC P1
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE title = 'Chiến thuật phân tích tranh miêu tả hành động người') THEN
    v_l1 := gen_random_uuid(); v_l1_v := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_l1, 'TOEIC', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES (v_l1_v, v_l1, 'TOEIC', 1, 'DRAFT', 'Chiến thuật phân tích tranh miêu tả hành động người',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Phương pháp quan sát tổng quan 3 giây'),
        jsonb_build_object('type', 'paragraph', 'text', 'Khi nhìn tranh có người, lập tức xác định: Chủ thể (Ai?) - Hành động (Đang làm gì?) - Bối cảnh (Ở đâu?). Chú ý các động từ thể hiện hành động tiếp diễn (be + V-ing) như holding, looking at, typing on.'),
        jsonb_build_object('type', 'callout', 'kind', 'tip', 'text', 'Mẹo ăn điểm nhanh: Luôn nghe kỹ động từ chính ngay sau is/are để loại trừ 2 đáp án sai về hành động tay/mắt.'),
        jsonb_build_object('type', 'callout', 'kind', 'trap', 'text', 'Cẩn thận bẫy Put on vs Wear: Putting on là hành động ĐANG mặc vào, còn Wearing là trạng thái ĐÃ mặc trên người!'),
        jsonb_build_object('type', 'worked-example', 'title', 'Ví dụ thực chiến Part 1', 'problem', 'Tranh chụp 1 nhân viên nữ đã đeo kính sẵn và đang gõ laptop trong văn phòng.', 'steps', jsonb_build_array('Loại A: She is putting on her glasses (bẫy hành động).', 'Loại B: The office is being painted (bẫy bị động tiếp diễn).', 'Chọn C: She is working on a laptop computer.'), 'answer', 'C. She is working on a laptop computer.')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES (v_l1_v, 'TOEIC_P1_PHOTO', 'TOEIC');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = v_l1_v;
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = v_l1_v;
  ELSE
    SELECT id INTO v_l1_v FROM strategy_lesson_versions WHERE title = 'Chiến thuật phân tích tranh miêu tả hành động người' LIMIT 1;
  END IF;

  -- Lesson 2: TOEIC P1
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE title = 'Bẫy tranh miêu tả đồ vật và không gian tĩnh') THEN
    v_l2 := gen_random_uuid(); v_l2_v := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_l2, 'TOEIC', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES (v_l2_v, v_l2, 'TOEIC', 1, 'DRAFT', 'Bẫy tranh miêu tả đồ vật và không gian tĩnh',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Bẫy bị động Being + PII'),
        jsonb_build_object('type', 'paragraph', 'text', 'Nếu trong tranh KHÔNG có người, loại ngay các đáp án có thì Hiện tại tiếp diễn bị động (is/are being + V-ed) vì cấu trúc này diễn tả hành động đang được thực hiện bởi người.')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES (v_l2_v, 'TOEIC_P1_PHOTO', 'TOEIC');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = v_l2_v;
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = v_l2_v;
  ELSE
    SELECT id INTO v_l2_v FROM strategy_lesson_versions WHERE title = 'Bẫy tranh miêu tả đồ vật và không gian tĩnh' LIMIT 1;
  END IF;

  -- Lesson 3: TOEIC P5
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE title = 'Mẹo nhận diện Từ loại nhanh trong 5 giây') THEN
    v_l3 := gen_random_uuid(); v_l3_v := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_l3, 'TOEIC', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES (v_l3_v, v_l3, 'TOEIC', 1, 'DRAFT', 'Mẹo nhận diện Từ loại nhanh trong 5 giây',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Vị trí của Danh từ và Tính từ'),
        jsonb_build_object('type', 'paragraph', 'text', 'Đứng trước danh từ thường là tính từ (Adj + N). Đứng sau mạo từ a/an/the hoặc tính từ sở hữu (our, their, my) bắt buộc là danh từ.')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES (v_l3_v, 'TOEIC_P5_INCOMPLETE_SENTENCE', 'TOEIC');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = v_l3_v;
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = v_l3_v;
  ELSE
    SELECT id INTO v_l3_v FROM strategy_lesson_versions WHERE title = 'Mẹo nhận diện Từ loại nhanh trong 5 giây' LIMIT 1;
  END IF;

  -- Lesson 4: TOEIC P5
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE title = 'Phân biệt By vs Until & Giới từ chỉ mốc thời gian') THEN
    v_l4 := gen_random_uuid(); v_l4_v := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_l4, 'TOEIC', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES (v_l4_v, v_l4, 'TOEIC', 1, 'DRAFT', 'Phân biệt By vs Until & Giới từ chỉ mốc thời gian',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Quy tắc By và Until'),
        jsonb_build_object('type', 'paragraph', 'text', 'By diễn tả hành động hoàn tất TRƯỚC một hạn chót (submit report by 5 PM). Until diễn tả trạng thái kéo dài LIÊN TỤC cho tới mốc đó (the store is open until 9 PM).')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES (v_l4_v, 'TOEIC_P5_INCOMPLETE_SENTENCE', 'TOEIC');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = v_l4_v;
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = v_l4_v;
  ELSE
    SELECT id INTO v_l4_v FROM strategy_lesson_versions WHERE title = 'Phân biệt By vs Until & Giới từ chỉ mốc thời gian' LIMIT 1;
  END IF;

  -- Lesson 5: TOEIC P7
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE title = 'Kỹ thuật nối thông tin đoạn kép và đoạn ba Part 7') THEN
    v_l5 := gen_random_uuid(); v_l5_v := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_l5, 'TOEIC', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES (v_l5_v, v_l5, 'TOEIC', 1, 'DRAFT', 'Kỹ thuật nối thông tin đoạn kép và đoạn ba Part 7',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Cross-reference Linking Strategy'),
        jsonb_build_object('type', 'paragraph', 'text', 'Câu hỏi suy luận liên đoạn văn luôn cần ghép 2 mảnh ghép: Đọc câu hỏi -> tìm từ khóa ở đoạn 1 -> đối chiếu bảng thông tin/hóa đơn ở đoạn 2 để ra đáp án.')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES (v_l5_v, 'TOEIC_P7_MULTIPLE_PASSAGES', 'TOEIC');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = v_l5_v;
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = v_l5_v;
  ELSE
    SELECT id INTO v_l5_v FROM strategy_lesson_versions WHERE title = 'Kỹ thuật nối thông tin đoạn kép và đoạn ba Part 7' LIMIT 1;
  END IF;

  -- Lesson 6: IELTS W Task 1
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE title = 'Cấu trúc bài viết Writing Task 1 chuẩn Band 7.0+') THEN
    v_l6 := gen_random_uuid(); v_l6_v := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_l6, 'IELTS', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES (v_l6_v, v_l6, 'IELTS', 1, 'DRAFT', 'Cấu trúc bài viết Writing Task 1 chuẩn Band 7.0+',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Bố cục 4 đoạn chuẩn'),
        jsonb_build_object('type', 'paragraph', 'text', 'Bố cục gồm: Introduction (Paraphrase đề bài) - Overview (2 đặc điểm nổi bật nhất) - Body 1 (Nhóm số liệu chi tiết) - Body 2 (Nhóm số liệu so sánh).')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES (v_l6_v, 'IELTS_W_AC_TASK1', 'IELTS');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = v_l6_v;
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = v_l6_v;
  ELSE
    SELECT id INTO v_l6_v FROM strategy_lesson_versions WHERE title = 'Cấu trúc bài viết Writing Task 1 chuẩn Band 7.0+' LIMIT 1;
  END IF;

  -- Lesson 7: IELTS W Task 2
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE title = 'Phát triển đoạn văn Task 2 theo phương pháp PEEL') THEN
    v_l7 := gen_random_uuid(); v_l7_v := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_l7, 'IELTS', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES (v_l7_v, v_l7, 'IELTS', 1, 'DRAFT', 'Phát triển đoạn văn Task 2 theo phương pháp PEEL',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Phương pháp PEEL'),
        jsonb_build_object('type', 'paragraph', 'text', 'Point (Luận điểm chính) - Explanation (Giải thích nguyên nhân) - Example (Dẫn chứng cụ thể) - Link (Câu chốt liên kết lại đề tài).')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES (v_l7_v, 'IELTS_W_TASK2', 'IELTS');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = v_l7_v;
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = v_l7_v;
  ELSE
    SELECT id INTO v_l7_v FROM strategy_lesson_versions WHERE title = 'Phát triển đoạn văn Task 2 theo phương pháp PEEL' LIMIT 1;
  END IF;

  -- Lesson 8: IELTS Speaking
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE title = 'Kỹ thuật mở rộng câu trả lời Speaking Part 2') THEN
    v_l8 := gen_random_uuid(); v_l8_v := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_l8, 'IELTS', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES (v_l8_v, v_l8, 'IELTS', 1, 'DRAFT', 'Kỹ thuật mở rộng câu trả lời Speaking Part 2',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Kể chuyện theo trình tự thời gian'),
        jsonb_build_object('type', 'paragraph', 'text', 'Tận dụng 1 phút chuẩn bị ghi lại 4-5 gạch đầu dòng theo quy tắc 5W1H (Who, When, Where, What, Why).')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES (v_l8_v, 'IELTS_S_PART2', 'IELTS');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = v_l8_v;
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = v_l8_v;
  ELSE
    SELECT id INTO v_l8_v FROM strategy_lesson_versions WHERE title = 'Kỹ thuật mở rộng câu trả lời Speaking Part 2' LIMIT 1;
  END IF;

  -- ==============================================================================
  -- 3. NGÂN HÀNG CÂU HỎI & ĐỀ THI MẪU (Questions & Tests)
  -- ==============================================================================
  IF NOT EXISTS (SELECT 1 FROM tests WHERE id IN (SELECT test_id FROM test_versions WHERE title LIKE '%TOEIC Mini-Test%')) THEN
    v_g1 := gen_random_uuid(); v_g1_v := gen_random_uuid();
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by)
    VALUES (v_g1, NULL, 'TOEIC', v_author_id);

    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES (v_g1_v, v_g1, NULL, 'TOEIC', 1, 'DRAFT',
      jsonb_build_object('title', 'Part 5 Incomplete Sentences', 'instructions', 'Select the best answer to complete each sentence.'),
      '{}'::jsonb, v_author_id);

    -- Question 1
    v_q1 := gen_random_uuid(); v_q1_v := gen_random_uuid();
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
    VALUES (v_q1, NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', v_g1, v_author_id);
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
    VALUES (v_q1_v, v_q1, NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', 1, 'PUBLISHED',
      jsonb_build_object(
        'stem', 'Customer satisfaction remains our highest _______ for the upcoming fiscal quarter.',
        'options', jsonb_build_array(
          jsonb_build_object('key', 'A', 'text', 'priority'),
          jsonb_build_object('key', 'B', 'text', 'prioritize'),
          jsonb_build_object('key', 'C', 'text', 'prioritized'),
          jsonb_build_object('key', 'D', 'text', 'prioritizing')
        )
      ),
      jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('A'))),
      'Đứng sau tính từ sở hữu "our highest" cần một Danh từ (priority).',
      1, v_author_id);

    -- Question 2
    v_q2 := gen_random_uuid(); v_q2_v := gen_random_uuid();
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
    VALUES (v_q2, NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', v_g1, v_author_id);
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
    VALUES (v_q2_v, v_q2, NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', 1, 'PUBLISHED',
      jsonb_build_object(
        'stem', 'All department expense reports must be submitted to the accounting office _______ Friday afternoon.',
        'options', jsonb_build_array(
          jsonb_build_object('key', 'A', 'text', 'by'),
          jsonb_build_object('key', 'B', 'text', 'until'),
          jsonb_build_object('key', 'C', 'text', 'during'),
          jsonb_build_object('key', 'D', 'text', 'while')
        )
      ),
      jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('A'))),
      'Giới từ "By" dùng để chỉ hạn chót mà hành động phải hoàn tất trước thời điểm đó.',
      1, v_author_id);

    -- Question 3
    v_q3 := gen_random_uuid(); v_q3_v := gen_random_uuid();
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
    VALUES (v_q3, NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', v_g1, v_author_id);
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
    VALUES (v_q3_v, v_q3, NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', 1, 'PUBLISHED',
      jsonb_build_object(
        'stem', 'Ms. Tran was promoted to senior director because of her _______ negotiation abilities.',
        'options', jsonb_build_array(
          jsonb_build_object('key', 'A', 'text', 'exceptionally'),
          jsonb_build_object('key', 'B', 'text', 'exceptional'),
          jsonb_build_object('key', 'C', 'text', 'exception'),
          jsonb_build_object('key', 'D', 'text', 'exceptionality')
        )
      ),
      jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('B'))),
      'Đứng trước cụm danh từ "negotiation abilities" cần một Tính từ bổ nghĩa (exceptional).',
      1, v_author_id);

    -- Question 4
    v_q4 := gen_random_uuid(); v_q4_v := gen_random_uuid();
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
    VALUES (v_q4, NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', v_g1, v_author_id);
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
    VALUES (v_q4_v, v_q4, NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', 1, 'PUBLISHED',
      jsonb_build_object(
        'stem', 'The boardroom members unanimously agreed that the strategic campaign was _______ executed.',
        'options', jsonb_build_array(
          jsonb_build_object('key', 'A', 'text', 'flawless'),
          jsonb_build_object('key', 'B', 'text', 'flawlessly'),
          jsonb_build_object('key', 'C', 'text', 'flaw'),
          jsonb_build_object('key', 'D', 'text', 'flawing')
        )
      ),
      jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('B'))),
      'Đứng trước động từ quá khứ phân từ "executed" cần một Trạng từ bổ nghĩa (flawlessly).',
      1, v_author_id);

    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code)
    VALUES
      (v_g1_v, 1, v_q1_v, NULL, 'TOEIC'),
      (v_g1_v, 2, v_q2_v, NULL, 'TOEIC'),
      (v_g1_v, 3, v_q3_v, NULL, 'TOEIC'),
      (v_g1_v, 4, v_q4_v, NULL, 'TOEIC');

    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = v_g1_v;
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = v_g1_v;

    -- 3.2 Tạo Đề thi TOEIC Mini-Test
    v_test_id := gen_random_uuid(); v_test_ver_id := gen_random_uuid();
    INSERT INTO tests(id, owner_org_id, exam_code, variant, created_by)
    VALUES (v_test_id, NULL, 'TOEIC', NULL, v_author_id);

    INSERT INTO test_versions(id, test_id, owner_org_id, exam_code, variant, version_no, status, title, max_resumes, created_by)
    VALUES (v_test_ver_id, v_test_id, NULL, 'TOEIC', NULL, 1, 'DRAFT',
      'TOEIC Mini-Test 2026: Trọng Điểm Part 5', 3, v_author_id);

    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code)
    VALUES (v_test_ver_id, 1, 'P5', 900, NULL, 'TOEIC');

    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code)
    VALUES (v_test_ver_id, 1, 1, v_g1_v, NULL, 'TOEIC');

    UPDATE test_versions SET status = 'IN_REVIEW' WHERE id = v_test_ver_id;
    UPDATE test_versions SET status = 'PUBLISHED' WHERE id = v_test_ver_id;

    -- 3.3 Bảng quy đổi điểm (Score Table)
    v_table_id := gen_random_uuid(); v_table_ver_id := gen_random_uuid();
    INSERT INTO score_tables(id, owner_org_id, exam_code, skill, scope, test_id)
    VALUES (v_table_id, NULL, 'TOEIC', 'READING', 'TEST', v_test_id);

    INSERT INTO score_table_versions(id, score_table_id, owner_org_id, exam_code, version_no, status, entries)
    VALUES (v_table_ver_id, v_table_id, NULL, 'TOEIC', 1, 'PUBLISHED',
      jsonb_build_array(
        jsonb_build_object('raw', 0, 'scaled', 5),
        jsonb_build_object('raw', 1, 'scaled', 70),
        jsonb_build_object('raw', 2, 'scaled', 150),
        jsonb_build_object('raw', 3, 'scaled', 290),
        jsonb_build_object('raw', 4, 'scaled', 450)
      ));
  ELSE
    SELECT id INTO v_test_ver_id FROM test_versions WHERE title LIKE '%TOEIC Mini-Test%' AND status = 'PUBLISHED' LIMIT 1;
  END IF;

  -- ==============================================================================
  -- 4. KHÓA HỌC & GIÁO TRÌNH (Courses, Chapters, Lessons)
  -- ==============================================================================
  IF NOT EXISTS (SELECT 1 FROM courses WHERE code = 'TOE650') THEN
    v_c1_id := gen_random_uuid(); v_c1_ver_id := gen_random_uuid();
    INSERT INTO courses(id, exam_code, code, title, status, created_by)
    VALUES (v_c1_id, 'TOEIC', 'TOE650', 'TOEIC 450 - 650+: Chiến Thuật Toàn Diện 7 Parts', 'DRAFT', v_admin_id);

    INSERT INTO course_versions(id, course_id, exam_code, version_no, status, title, description, author_display, unlock_rule, created_by)
    VALUES (v_c1_ver_id, v_c1_id, 'TOEIC', 1, 'DRAFT', 'TOEIC 450 - 650+: Chiến Thuật Toàn Diện 7 Parts',
      'Khoá học trọng tâm trang bị chiến lược xử lý bẫy Listening Part 1-4 và ngữ pháp đọc hiểu Part 5-7 kèm ngân hàng đề thi thử thực chiến.',
      'Đội ngũ Học thuật English9x', 'FREE', v_admin_id);

    INSERT INTO course_chapters(course_version_id, position, title, pass_threshold, exam_code)
    VALUES
      (v_c1_ver_id, 1, 'Listening Part 1 - Bẫy hình ảnh & Hành động', 0.7, 'TOEIC'),
      (v_c1_ver_id, 2, 'Reading Part 5 - Ngữ pháp trọng điểm & Từ loại', 0.7, 'TOEIC'),
      (v_c1_ver_id, 3, 'Reading Part 7 - Kỹ thuật Skimming & Scanning', 0.7, 'TOEIC');

    INSERT INTO course_lessons(course_version_id, chapter_position, position, kind, ref_id, title, exam_code)
    VALUES
      (v_c1_ver_id, 1, 1, 'LESSON', v_l1_v, 'Bài 1: Phân tích tranh miêu tả hành động người', 'TOEIC'),
      (v_c1_ver_id, 1, 2, 'LESSON', v_l2_v, 'Bài 2: Bẫy tranh miêu tả đồ vật và không gian tĩnh', 'TOEIC'),
      (v_c1_ver_id, 2, 1, 'LESSON', v_l3_v, 'Bài 3: Mẹo nhận diện Từ loại nhanh trong 5 giây', 'TOEIC'),
      (v_c1_ver_id, 2, 2, 'LESSON', v_l4_v, 'Bài 4: Phân biệt By vs Until & Giới từ chỉ mốc thời gian', 'TOEIC');

    IF v_test_ver_id IS NOT NULL THEN
      INSERT INTO course_lessons(course_version_id, chapter_position, position, kind, ref_id, title, exam_code)
      VALUES
        (v_c1_ver_id, 2, 3, 'CHAPTER_TEST', v_test_ver_id, 'Kiểm tra chương 2: Mini-Test Part 5', 'TOEIC'),
        (v_c1_ver_id, 3, 1, 'LESSON', v_l5_v, 'Bài 5: Kỹ thuật nối thông tin đoạn kép và đoạn ba Part 7', 'TOEIC'),
        (v_c1_ver_id, 3, 2, 'MOCK_TEST', v_test_ver_id, 'Thi thử tổng hợp: TOEIC Mini-Test 2026', 'TOEIC');
    ELSE
      INSERT INTO course_lessons(course_version_id, chapter_position, position, kind, ref_id, title, exam_code)
      VALUES (v_c1_ver_id, 3, 1, 'LESSON', v_l5_v, 'Bài 5: Kỹ thuật nối thông tin đoạn kép và đoạn ba Part 7', 'TOEIC');
    END IF;

    UPDATE course_versions SET status = 'IN_REVIEW' WHERE id = v_c1_ver_id;
    UPDATE course_versions SET status = 'PUBLISHED' WHERE id = v_c1_ver_id;
    UPDATE courses SET status = 'PUBLISHED' WHERE id = v_c1_id;
  ELSE
    SELECT id INTO v_c1_id FROM courses WHERE code = 'TOE650' LIMIT 1;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM courses WHERE code = 'IEL700') THEN
    v_c2_id := gen_random_uuid(); v_c2_ver_id := gen_random_uuid();
    INSERT INTO courses(id, exam_code, code, title, status, created_by)
    VALUES (v_c2_id, 'IELTS', 'IEL700', 'IELTS Academic: Bứt Phá Band 7.0+ 4 Kỹ Năng', 'DRAFT', v_admin_id);

    INSERT INTO course_versions(id, course_id, exam_code, version_no, status, title, description, author_display, unlock_rule, created_by)
    VALUES (v_c2_ver_id, v_c2_id, 'IELTS', 1, 'DRAFT', 'IELTS Academic: Bứt Phá Band 7.0+ 4 Kỹ Năng',
      'Lộ trình chuyên sâu Academic Writing Task 1 & 2 với tiêu chuẩn chấm AI, Speaking phản xạ tự nhiên và Listening - Reading tốc độ cao.',
      'Thầy Mark Robertson & Cô Minh Anh', 'FREE', v_admin_id);

    INSERT INTO course_chapters(course_version_id, position, title, pass_threshold, exam_code)
    VALUES
      (v_c2_ver_id, 1, 'Writing Task 1 - Biểu đồ số liệu & Xu hướng', 0.7, 'IELTS'),
      (v_c2_ver_id, 2, 'Writing Task 2 - Xây dựng luận điểm Coherence', 0.7, 'IELTS'),
      (v_c2_ver_id, 3, 'Speaking Part 2 - Mở rộng câu trả lời tự nhiên', 0.7, 'IELTS');

    INSERT INTO course_lessons(course_version_id, chapter_position, position, kind, ref_id, title, exam_code)
    VALUES
      (v_c2_ver_id, 1, 1, 'LESSON', v_l6_v, 'Bài 1: Cấu trúc bài viết Writing Task 1 chuẩn Band 7.0+', 'IELTS'),
      (v_c2_ver_id, 2, 1, 'LESSON', v_l7_v, 'Bài 2: Phát triển đoạn văn Task 2 theo phương pháp PEEL', 'IELTS'),
      (v_c2_ver_id, 3, 1, 'LESSON', v_l8_v, 'Bài 3: Kỹ thuật mở rộng câu trả lời Speaking Part 2', 'IELTS');

    UPDATE course_versions SET status = 'IN_REVIEW' WHERE id = v_c2_ver_id;
    UPDATE course_versions SET status = 'PUBLISHED' WHERE id = v_c2_ver_id;
    UPDATE courses SET status = 'PUBLISHED' WHERE id = v_c2_id;
  ELSE
    SELECT id INTO v_c2_id FROM courses WHERE code = 'IEL700' LIMIT 1;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM courses WHERE code = 'TOE850') THEN
    v_c3_id := gen_random_uuid(); v_c3_ver_id := gen_random_uuid();
    INSERT INTO courses(id, exam_code, code, title, status, created_by)
    VALUES (v_c3_id, 'TOEIC', 'TOE850', 'TOEIC 650 - 850+: Luyện Đề Chuyên Sâu ETS 2026', 'DRAFT', v_admin_id);

    INSERT INTO course_versions(id, course_id, exam_code, version_no, status, title, description, author_display, unlock_rule, created_by)
    VALUES (v_c3_ver_id, v_c3_id, 'TOEIC', 1, 'DRAFT', 'TOEIC 650 - 850+: Luyện Đề Chuyên Sâu ETS 2026',
      'Tăng tốc giải đề dưới áp lực thời gian thực, chinh phục bẫy suy luận đoạn đôi - đoạn ba Part 7 và tối ưu tốc độ phản xạ Listening.',
      'Cô Lan Hương (990/990 TOEIC)', 'COMPLETION', v_admin_id);

    INSERT INTO course_chapters(course_version_id, position, title, pass_threshold, exam_code)
    VALUES
      (v_c3_ver_id, 1, 'Chiến thuật bẫy nâng cao Part 5 & Part 6', 0.75, 'TOEIC'),
      (v_c3_ver_id, 2, 'Đọc hiểu liên đoạn Triple Passages Part 7', 0.75, 'TOEIC');

    INSERT INTO course_lessons(course_version_id, chapter_position, position, kind, ref_id, title, exam_code)
    VALUES
      (v_c3_ver_id, 1, 1, 'LESSON', v_l3_v, 'Bài 1: Mẹo nhận diện Từ loại nâng cao & Bẫy từ đồng hình', 'TOEIC'),
      (v_c3_ver_id, 1, 2, 'LESSON', v_l4_v, 'Bài 2: Hệ thống Liên từ & Giới từ học thuật', 'TOEIC'),
      (v_c3_ver_id, 2, 1, 'LESSON', v_l5_v, 'Bài 3: Cross-reference Linking đoạn kép & đoạn ba', 'TOEIC');

    UPDATE course_versions SET status = 'IN_REVIEW' WHERE id = v_c3_ver_id;
    UPDATE course_versions SET status = 'PUBLISHED' WHERE id = v_c3_ver_id;
    UPDATE courses SET status = 'PUBLISHED' WHERE id = v_c3_id;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM courses WHERE code = 'IEL600') THEN
    v_c4_id := gen_random_uuid(); v_c4_ver_id := gen_random_uuid();
    INSERT INTO courses(id, exam_code, code, title, status, created_by)
    VALUES (v_c4_id, 'IELTS', 'IEL600', 'IELTS Foundation 5.0 - 6.5: Nền Tảng Học Thuật Vững Chắc', 'DRAFT', v_admin_id);

    INSERT INTO course_versions(id, course_id, exam_code, version_no, status, title, description, author_display, unlock_rule, created_by)
    VALUES (v_c4_ver_id, v_c4_id, 'IELTS', 1, 'DRAFT', 'IELTS Foundation 5.0 - 6.5: Nền Tảng Học Thuật Vững Chắc',
      'Xây dựng khung ngữ pháp học thuật, từ vựng theo 12 chủ đề cốt lõi và phương pháp viết đoạn văn chuẩn tiêu chí chấm AI Grader.',
      'Thầy Minh Khôi (IELTS 8.5)', 'FREE', v_admin_id);

    INSERT INTO course_chapters(course_version_id, position, title, pass_threshold, exam_code)
    VALUES
      (v_c4_ver_id, 1, 'Nền tảng Writing Academic Task 1 & Task 2', 0.7, 'IELTS'),
      (v_c4_ver_id, 2, 'Phản xạ Speaking tự nhiên theo chủ đề', 0.7, 'IELTS');

    INSERT INTO course_lessons(course_version_id, chapter_position, position, kind, ref_id, title, exam_code)
    VALUES
      (v_c4_ver_id, 1, 1, 'LESSON', v_l6_v, 'Bài 1: Khung 4 đoạn Writing Task 1 dễ áp dụng', 'IELTS'),
      (v_c4_ver_id, 1, 2, 'LESSON', v_l7_v, 'Bài 2: Viết đoạn thân bài mạch lạc với PEEL', 'IELTS'),
      (v_c4_ver_id, 2, 1, 'LESSON', v_l8_v, 'Bài 3: Bí quyết ghi chú 1 phút Speaking Part 2', 'IELTS');

    UPDATE course_versions SET status = 'IN_REVIEW' WHERE id = v_c4_ver_id;
    UPDATE course_versions SET status = 'PUBLISHED' WHERE id = v_c4_ver_id;
    UPDATE courses SET status = 'PUBLISHED' WHERE id = v_c4_id;
  END IF;

  -- ==============================================================================
  -- 5. GÓI HỌC B2C (Plans), VIETQR ACCOUNT, ĐƠN HÀNG & QUYỀN HỌC (Entitlements)
  -- ==============================================================================
  IF NOT EXISTS (SELECT 1 FROM payment_accounts WHERE active = true) THEN
    INSERT INTO payment_accounts(bank_bin, account_no, account_name, active)
    VALUES ('970436', '1029384756', 'CONG TY CO PHAN CONG NGHE ENGLISH9X', true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM plans WHERE name = 'Gói Luyện Thi 1 Tháng (1 Khóa học)') THEN
    INSERT INTO plans (name, price_vnd, months, max_courses, active) VALUES
      ('Gói Luyện Thi 1 Tháng (1 Khóa học)', 299000, 1, 1, true),
      ('Gói Bứt Phá 3 Tháng (3 Khóa học)', 699000, 3, 3, true),
      ('Gói Toàn Diện 12 Tháng (Không giới hạn)', 1999000, 12, 10, true);
  END IF;

  IF v_learner_id IS NOT NULL THEN
    SELECT id INTO v_plan_id FROM plans WHERE months = 3 ORDER BY created_at LIMIT 1;
    IF v_plan_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM orders WHERE code = 'SAMP26') THEN
      v_order_id := gen_random_uuid();
      INSERT INTO orders(id, code, user_id, plan_id, plan_months, amount_vnd, status, confirmed_at, created_at)
      VALUES (v_order_id, 'SAMP26', v_learner_id, v_plan_id, 3, 699000, 'CONFIRMED', now() - interval '9 days', now() - interval '10 days');
    ELSE
      SELECT id INTO v_order_id FROM orders WHERE code = 'SAMP26' LIMIT 1;
      IF v_order_id IS NULL THEN v_order_id := gen_random_uuid(); END IF;
    END IF;

    IF v_c1_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM entitlements WHERE user_id = v_learner_id AND course_id = v_c1_id) THEN
      INSERT INTO entitlements(user_id, course_id, valid_from, valid_until, source_order_id)
      VALUES (v_learner_id, v_c1_id, now() - interval '9 days', now() + interval '81 days', v_order_id);
    END IF;
    IF v_c2_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM entitlements WHERE user_id = v_learner_id AND course_id = v_c2_id) THEN
      INSERT INTO entitlements(user_id, course_id, valid_from, valid_until, source_order_id)
      VALUES (v_learner_id, v_c2_id, now() - interval '9 days', now() + interval '81 days', v_order_id);
    END IF;

    -- ==============================================================================
    -- 6. CHUỖI NGÀY HỌC (Streak), THỜI GIAN HỌC & TIẾN ĐỘ BÀI HỌC
    -- ==============================================================================
    INSERT INTO study_streaks(user_id, current_days, longest_days, last_day)
    VALUES (v_learner_id, 7, 14, CURRENT_DATE)
    ON CONFLICT (user_id) DO UPDATE SET current_days = 7, longest_days = 14, last_day = CURRENT_DATE;

    INSERT INTO study_time_daily(user_id, day, seconds, lessons_completed) VALUES
      (v_learner_id, CURRENT_DATE, 2700, 1),
      (v_learner_id, CURRENT_DATE - 1, 3600, 1),
      (v_learner_id, CURRENT_DATE - 2, 2400, 1),
      (v_learner_id, CURRENT_DATE - 7, 4200, 2),
      (v_learner_id, CURRENT_DATE - 14, 3000, 1),
      (v_learner_id, CURRENT_DATE - 21, 1800, 1)
    ON CONFLICT (user_id, day) DO NOTHING;

    IF v_c1_id IS NOT NULL AND v_l1_v IS NOT NULL AND v_l2_v IS NOT NULL THEN
      INSERT INTO lesson_progress(user_id, course_id, ref_id, kind, completed, completed_at) VALUES
        (v_learner_id, v_c1_id, v_l1_v, 'LESSON', true, now() - interval '2 days'),
        (v_learner_id, v_c1_id, v_l2_v, 'LESSON', true, now() - interval '1 day')
      ON CONFLICT (user_id, course_id, ref_id) DO NOTHING;
    END IF;
  END IF;

  -- ==============================================================================
  -- 7. LỊCH SỬ THI MẪU & RADAR ĐIỂM YẾU CHO HỌC VIÊN (hocvien@english9x.vn)
  -- ==============================================================================
  IF v_learner_id IS NOT NULL AND v_test_ver_id IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM exam_attempts WHERE user_id = v_learner_id) THEN
      v_attempt_id := gen_random_uuid();
      v_start_ts := now() - interval '2 days';

      -- Start IN_PROGRESS so section/question/response triggers allow populating answers
      INSERT INTO exam_attempts(
        id, owner_org_id, course_id, test_version_id, user_id, started_at, status,
        exam_code, max_resumes, resume_count, interrupted, current_section_index, version
      ) VALUES (
        v_attempt_id, NULL, v_c1_id, v_test_ver_id, v_learner_id, v_start_ts, 'IN_PROGRESS',
        'TOEIC', 3, 0, false, 0, 1
      );

      INSERT INTO attempt_sections(attempt_id, position, user_id, section_code, skill, duration_sec, starts_at, ends_at)
      VALUES (v_attempt_id, 0, v_learner_id, 'P5', 'READING', 900, v_start_ts, v_start_ts + interval '15 minutes');

      IF v_q1 IS NOT NULL THEN
        INSERT INTO attempt_questions(attempt_id, question_id, user_id, question_version_id, section_code) VALUES
          (v_attempt_id, v_q1, v_learner_id, v_q1_v, 'P5'),
          (v_attempt_id, v_q2, v_learner_id, v_q2_v, 'P5'),
          (v_attempt_id, v_q3, v_learner_id, v_q3_v, 'P5'),
          (v_attempt_id, v_q4, v_learner_id, v_q4_v, 'P5');

        INSERT INTO responses(attempt_id, question_id, user_id, answer, answered_at, saved_at) VALUES
          (v_attempt_id, v_q1, v_learner_id, '"A"'::jsonb, v_start_ts + interval '2 minutes', v_start_ts + interval '2 minutes'),
          (v_attempt_id, v_q2, v_learner_id, '"A"'::jsonb, v_start_ts + interval '4 minutes', v_start_ts + interval '4 minutes'),
          (v_attempt_id, v_q3, v_learner_id, '"A"'::jsonb, v_start_ts + interval '7 minutes', v_start_ts + interval '7 minutes'),
          (v_attempt_id, v_q4, v_learner_id, '"A"'::jsonb, v_start_ts + interval '10 minutes', v_start_ts + interval '10 minutes');
      END IF;

      -- Submit attempt & attach scores + weakness radar stats
      UPDATE exam_attempts
         SET status = 'SUBMITTED',
             submitted_at = v_start_ts + interval '12 minutes',
             submit_reason = 'LEARNER'
       WHERE id = v_attempt_id;

      INSERT INTO scores(attempt_id, user_id, owner_org_id, skill, kind, source, raw, raw_max, scaled, score_table_version_id)
      VALUES
        (v_attempt_id, v_learner_id, NULL, 'READING', 'OFFICIAL', 'AUTO', 2, 4, 295, v_table_ver_id),
        (v_attempt_id, v_learner_id, NULL, 'LISTENING', 'OFFICIAL', 'AUTO', 34, 40, 355, NULL),
        (v_attempt_id, v_learner_id, NULL, 'TOTAL', 'OFFICIAL', 'AUTO', 36, 44, 650, NULL)
      ON CONFLICT DO NOTHING;

      INSERT INTO attempt_gradings(attempt_id, user_id, owner_org_id, interrupted, graded_at, announced_at, official_announced_at)
      VALUES (v_attempt_id, v_learner_id, NULL, false, v_start_ts + interval '12 minutes', v_start_ts + interval '12 minutes', v_start_ts + interval '12 minutes')
      ON CONFLICT DO NOTHING;

      IF v_q1_v IS NOT NULL THEN
        INSERT INTO item_type_stats(attempt_id, question_version_id, user_id, owner_org_id, exam_code, type_code, skill, earned, max_points, correct, created_at)
        VALUES
          (v_attempt_id, v_q1_v, v_learner_id, NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', 'READING', 1, 1, true, v_start_ts + interval '12 minutes'),
          (v_attempt_id, v_q2_v, v_learner_id, NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', 'READING', 1, 1, true, v_start_ts + interval '12 minutes'),
          (v_attempt_id, v_q3_v, v_learner_id, NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', 'READING', 0, 1, false, v_start_ts + interval '12 minutes'),
          (v_attempt_id, v_q4_v, v_learner_id, NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', 'READING', 0, 1, false, v_start_ts + interval '12 minutes')
        ON CONFLICT DO NOTHING;
      END IF;
    END IF;
  END IF;

  RAISE NOTICE 'Toàn bộ dữ liệu mẫu cơ bản đã được nạp!';
END $$;

-- ==============================================================================
-- 8. NGÂN HÀNG BÀI TẬP THỰC CHIẾN TOÀN DIỆN (37/37 DẠNG BÀI TOEIC & IELTS, 12/12 INTERACTION KINDS)
--    + NHÚNG BÀI TẬP ĐA TƯƠNG TÁC (MCQ_SINGLE, GAP_SELECT, TRUE_FALSE_NG, GAP_TYPED, ORDERING, MATCHING)
--      TRỰC TIẾP VÀO BÀI GIẢNG CHIẾN THUẬT KHÓA TOE650 & IEL700
-- ==============================================================================
DO $$
DECLARE
  v_author_id uuid;
  v_admin_id uuid;

  -- Deterministic Media Asset UUIDs (matching fake-s3 / MinIO bucket e9x-media)
  m_toeic_photo uuid := '11111111-2222-4333-8444-000000000001';
  m_toeic_audio uuid := '11111111-2222-4333-8444-000000000002';
  m_ielts_map   uuid := '11111111-2222-4333-8444-000000000003';
  m_ielts_audio uuid := '11111111-2222-4333-8444-000000000004';
  m_ielts_diag  uuid := '11111111-2222-4333-8444-000000000005';
  m_ielts_chart uuid := '11111111-2222-4333-8444-000000000006';

  -- Practice Stimulus Groups
  g_p6 uuid := '33333333-0000-4000-8000-000000000001';
  gv_p6 uuid := '33333333-1111-4000-8000-000000000001';
  g_p7s uuid := '33333333-0000-4000-8000-000000000002';
  gv_p7s uuid := '33333333-1111-4000-8000-000000000002';
  g_p7m uuid := '33333333-0000-4000-8000-000000000003';
  gv_p7m uuid := '33333333-1111-4000-8000-000000000003';
  g_p7chat uuid := '33333333-0000-4000-8000-000000000004';
  gv_p7chat uuid := '33333333-1111-4000-8000-000000000004';
  g_ir uuid := '33333333-0000-4000-8000-000000000005';
  gv_ir uuid := '33333333-1111-4000-8000-000000000005';

  -- Interactive multi-kind lessons & upgraded course versions
  v_toe_lesson uuid;
  v_toe_lesson_v uuid := '44444444-1111-4000-8000-000000000001';
  v_iel_lesson uuid;
  v_iel_lesson_v uuid := '44444444-1111-4000-8000-000000000002';
  v_c_toe uuid;
  v_cv_toe_old uuid;
  v_cv_toe_new uuid;
  v_c_iel uuid;
  v_cv_iel_old uuid;
  v_cv_iel_new uuid;
  v_next_ver int;
  v_test_ver uuid;
BEGIN
  SELECT id INTO v_admin_id FROM users WHERE email = 'admin@english9x.vn';
  SELECT id INTO v_author_id FROM users WHERE email = 'author@english9x.vn';
  IF v_author_id IS NULL THEN v_author_id := v_admin_id; END IF;
  IF v_admin_id IS NULL THEN
    SELECT id INTO v_admin_id FROM users ORDER BY created_at LIMIT 1;
    v_author_id := v_admin_id;
  END IF;
  IF v_author_id IS NULL THEN RETURN; END IF;

  -- 8.1 Media Assets cho Listening, Photo, Map, Diagram, Chart
  INSERT INTO media_assets(id, owner_org_id, exam_code, kind, mime_type, size_bytes, duration_ms, original_filename, uploaded_by) VALUES
    (m_toeic_photo, NULL, 'TOEIC', 'IMAGE', 'image/png',  18400, NULL, 'toeic-p1-office-collaboration.png', v_author_id),
    (m_toeic_audio, NULL, 'TOEIC', 'AUDIO', 'audio/mpeg', 20100, 2500, 'toeic-listening-practice.mp3',      v_author_id),
    (m_ielts_map,   NULL, 'IELTS', 'IMAGE', 'image/png',  19200, NULL, 'ielts-campus-innovation-map.png',   v_author_id),
    (m_ielts_audio, NULL, 'IELTS', 'AUDIO', 'audio/mpeg', 20100, 2500, 'ielts-listening-seminar.mp3',       v_author_id),
    (m_ielts_diag,  NULL, 'IELTS', 'IMAGE', 'image/png',  19200, NULL, 'ielts-solar-desalination-flow.png', v_author_id),
    (m_ielts_chart, NULL, 'IELTS', 'IMAGE', 'image/png',  19800, NULL, 'ielts-ac-task1-renewables.png',     v_author_id)
  ON CONFLICT (id) DO NOTHING;

  -- Helper: insert 37 practice questions (22222222-0000-4000-8000-000000000001 .. 000037)
  -- ============================================================================
  -- A. TOEIC LISTENING & READING (11 TYPES: 01 .. 11)
  -- ============================================================================

  -- [01] TOEIC_P1_PHOTO (MCQ_SINGLE)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000001', NULL, 'TOEIC', 'TOEIC_P1_PHOTO', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000001', '22222222-aaaa-4000-8000-000000000001', NULL, 'TOEIC', 'TOEIC_P1_PHOTO', 1, 'PUBLISHED',
    jsonb_build_object(
      'imageMediaId', m_toeic_photo::text,
      'audioMediaId', m_toeic_audio::text,
      'stem', 'Listen to the four statements (A–D) about the office photograph and choose the best description.',
      'options', jsonb_build_array(
        jsonb_build_object('key', 'A', 'text', 'Listen & select Statement A'),
        jsonb_build_object('key', 'B', 'text', 'Listen & select Statement B'),
        jsonb_build_object('key', 'C', 'text', 'Listen & select Statement C'),
        jsonb_build_object('key', 'D', 'text', 'Listen & select Statement D')
      )
    ),
    jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('C')),
      'transcript', '(A) They are boarding a commuter train. (B) The monitor screens have been unplugged. (C) Colleagues are reviewing charts on a wide display. (D) Chairs are stacked in the hallway.'),
    'Đáp án C miêu tả chính xác hành động nhóm nhân viên đang xem biểu đồ trên màn hình; A/B/D dùng bẫy địa điểm và trạng thái bị động sai.',
    1, v_author_id) ON CONFLICT (id) DO NOTHING;

  -- [02] TOEIC_P2_QUESTION_RESPONSE (MCQ_SINGLE)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000002', NULL, 'TOEIC', 'TOEIC_P2_QUESTION_RESPONSE', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000002', '22222222-aaaa-4000-8000-000000000002', NULL, 'TOEIC', 'TOEIC_P2_QUESTION_RESPONSE', 1, 'PUBLISHED',
    jsonb_build_object(
      'audioMediaId', m_toeic_audio::text,
      'stem', 'Question: "When will the revised software patch be deployed to production?" — Choose the best response.',
      'options', jsonb_build_array(
        jsonb_build_object('key', 'A', 'text', 'Response A (As soon as QA signs off at noon.)'),
        jsonb_build_object('key', 'B', 'text', 'Response B (In the third-floor conference room.)'),
        jsonb_build_object('key', 'C', 'text', 'Response C (Yes, the patches are made of cotton.)')
      )
    ),
    jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('A')),
      'transcript', 'Q: When will the revised software patch be deployed to production? — (A) As soon as QA signs off at noon. (B) In the third-floor conference room. (C) Yes, the patches are made of cotton.'),
    'Câu hỏi When hỏi mốc thời gian: (A) trả lời bằng mệnh đề thời gian "As soon as QA signs off at noon"; (B) bẫy Where, (C) bẫy đồng âm từ "patch".',
    1, v_author_id) ON CONFLICT (id) DO NOTHING;

  -- [03] TOEIC_P3_CONVERSATION (MCQ_SINGLE)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000003', NULL, 'TOEIC', 'TOEIC_P3_CONVERSATION', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000003', '22222222-aaaa-4000-8000-000000000003', NULL, 'TOEIC', 'TOEIC_P3_CONVERSATION', 1, 'PUBLISHED',
    jsonb_build_object(
      'audioMediaId', m_toeic_audio::text,
      'stem', 'Why does the woman ask to reschedule Thursday''s supplier meeting?',
      'options', jsonb_build_array(
        jsonb_build_object('key', 'A', 'text', 'Her flight from Singapore was delayed.'),
        jsonb_build_object('key', 'B', 'text', 'The updated cost spreadsheet is still awaiting finance approval.'),
        jsonb_build_object('key', 'C', 'text', 'The main auditorium is undergoing electrical repairs.'),
        jsonb_build_object('key', 'D', 'text', 'The supplier cancelled the contract.')
      )
    ),
    jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('B')),
      'transcript', 'W: Hi Kenji, could we move Thursday''s vendor call to Friday morning? Finance hasn''t signed off on the revised unit-cost sheet yet. M: Sure, I''ll send a calendar update right now.'),
    'Người phụ nữ nêu rõ "Finance hasn''t signed off on the revised unit-cost sheet yet", paraphrase trực tiếp thành đáp án B.',
    1, v_author_id) ON CONFLICT (id) DO NOTHING;

  -- [04] TOEIC_P4_TALK (MCQ_SINGLE)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000004', NULL, 'TOEIC', 'TOEIC_P4_TALK', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000004', '22222222-aaaa-4000-8000-000000000004', NULL, 'TOEIC', 'TOEIC_P4_TALK', 1, 'PUBLISHED',
    jsonb_build_object(
      'audioMediaId', m_toeic_audio::text,
      'stem', 'What are attendees instructed to do before entering Hall B?',
      'options', jsonb_build_array(
        jsonb_build_object('key', 'A', 'text', 'Leave their laptops at the coat check.'),
        jsonb_build_object('key', 'B', 'text', 'Scan the QR badge on the mobile event app.'),
        jsonb_build_object('key', 'C', 'text', 'Pay an additional workshop fee in cash.'),
        jsonb_build_object('key', 'D', 'text', 'Pick up a paper parking voucher.')
      )
    ),
    jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('B')),
      'transcript', 'Attention TechSummit guests: Keynote registration is now open. Before stepping into Hall B, please open the summit app and scan your digital QR badge at the express turnstiles.'),
    'Thông báo hướng dẫn rõ "open the summit app and scan your digital QR badge" trước khi vào Hall B → chọn B.',
    1, v_author_id) ON CONFLICT (id) DO NOTHING;

  -- [05] TOEIC_P5_INCOMPLETE_SENTENCE (MCQ_SINGLE)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000005', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000005', '22222222-aaaa-4000-8000-000000000005', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', 1, 'PUBLISHED',
    jsonb_build_object(
      'stem', '_______ strong demand for cloud security tools, AuraSoft will open a second engineering hub in Da Nang.',
      'options', jsonb_build_array(
        jsonb_build_object('key', 'A', 'text', 'Given'),
        jsonb_build_object('key', 'B', 'text', 'Although'),
        jsonb_build_object('key', 'C', 'text', 'Whereas'),
        jsonb_build_object('key', 'D', 'text', 'So that')
      )
    ),
    jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('A'))),
    '"strong demand for cloud security tools" là cụm danh từ (không có động từ chia thì) → dùng giới từ "Given" (= Xét thấy / Dựa trên), loại liên từ B/C/D.',
    1, v_author_id) ON CONFLICT (id) DO NOTHING;

  -- [06] TOEIC_P6_TEXT_COMPLETION & [07] TOEIC_P6_SENTENCE_INSERTION (shared Part 6 business email passage)
  IF NOT EXISTS (SELECT 1 FROM question_groups WHERE id = g_p6) THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES (g_p6, NULL, 'TOEIC', v_author_id);
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES (gv_p6, g_p6, NULL, 'TOEIC', 1, 'DRAFT',
      jsonb_build_object(
        'title', 'Part 6 Email: Workspace Renewal Notice',
        'instructions', 'Read the email below and select the best word, phrase, or sentence for each numbered blank.',
        'passage', E'To: All Product & Design Staff\nFrom: Facilities Management\nSubject: Hybrid Desk Booking Upgrade\n\nStarting next Monday, employees working on-site will reserve desks through the FlexiSeat mobile portal. The platform [131] syncs with your team calendar so colleagues in the same squad can sit together. — [134] — If you experience any login issues, please contact the IT Helpdesk on extension 402.'
      ), '{}'::jsonb, v_author_id);

    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES
      ('22222222-aaaa-4000-8000-000000000006', NULL, 'TOEIC', 'TOEIC_P6_TEXT_COMPLETION', g_p6, v_author_id),
      ('22222222-aaaa-4000-8000-000000000007', NULL, 'TOEIC', 'TOEIC_P6_SENTENCE_INSERTION', g_p6, v_author_id);

    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
      ('22222222-0000-4000-8000-000000000006', '22222222-aaaa-4000-8000-000000000006', NULL, 'TOEIC', 'TOEIC_P6_TEXT_COMPLETION', 1, 'PUBLISHED',
        jsonb_build_object(
          'gapNumber', 131,
          'stem', 'The platform [131] syncs with your team calendar.',
          'options', jsonb_build_array(
            jsonb_build_object('key', 'A', 'text', 'automatic'),
            jsonb_build_object('key', 'B', 'text', 'automatically'),
            jsonb_build_object('key', 'C', 'text', 'automate'),
            jsonb_build_object('key', 'D', 'text', 'automation')
          )
        ),
        jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('B'))),
        'Đứng giữa chủ ngữ "The platform" và động từ thường "syncs" cần trạng từ "automatically".',
        1, v_author_id),
      ('22222222-0000-4000-8000-000000000007', '22222222-aaaa-4000-8000-000000000007', NULL, 'TOEIC', 'TOEIC_P6_SENTENCE_INSERTION', 1, 'PUBLISHED',
        jsonb_build_object(
          'gapNumber', 134,
          'stem', 'Choose the sentence that best fits blank [134] in the email.',
          'options', jsonb_build_array(
            jsonb_build_object('key', 'A', 'text', 'Reservations can be modified up to thirty minutes before your arrival.'),
            jsonb_build_object('key', 'B', 'text', 'The cafeteria menu features three vegetarian soups on Wednesdays.'),
            jsonb_build_object('key', 'C', 'text', 'Last year''s annual gala was hosted at the Riverside Hotel.'),
            jsonb_build_object('key', 'D', 'text', 'Several shipping containers arrived at the warehouse yesterday.')
          )
        ),
        jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('A'))),
        'Đoạn văn đang hướng dẫn cách đặt chỗ ngồi trên FlexiSeat → câu A bổ sung quy định chỉnh sửa lịch đặt chỗ trước 30 phút là mạch lạc nhất.',
        1, v_author_id);

    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES
      (gv_p6, 1, '22222222-0000-4000-8000-000000000006', NULL, 'TOEIC'),
      (gv_p6, 2, '22222222-0000-4000-8000-000000000007', NULL, 'TOEIC');
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = gv_p6;
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = gv_p6;
  END IF;

  -- [08] TOEIC_P7_SINGLE_PASSAGE & [10] TOEIC_P7_SENTENCE_INSERTION (shared Single Passage with [1]..[4])
  IF NOT EXISTS (SELECT 1 FROM question_groups WHERE id = g_p7s) THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES (g_p7s, NULL, 'TOEIC', v_author_id);
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES (gv_p7s, g_p7s, NULL, 'TOEIC', 1, 'DRAFT',
      jsonb_build_object(
        'title', 'Part 7 Notice: GreenCycle Commuter Subsidy',
        'instructions', 'Refer to the company notice below.',
        'passage', E'GreenCycle Logistics — Employee Sustainability Memo\n\n[1] Beginning April 1, full-time staff who commute by metro or electric bicycle are eligible for a monthly transit reimbursement of up to 800,000 VND. [2] Unfortunately, paper receipts from single-trip ticket machines can fade quickly. [3] Approved reimbursements will appear directly on the following month''s payroll statement. [4]'
      ), '{}'::jsonb, v_author_id);

    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES
      ('22222222-aaaa-4000-8000-000000000008', NULL, 'TOEIC', 'TOEIC_P7_SINGLE_PASSAGE', g_p7s, v_author_id),
      ('22222222-aaaa-4000-8000-000000000010', NULL, 'TOEIC', 'TOEIC_P7_SENTENCE_INSERTION', g_p7s, v_author_id);

    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
      ('22222222-0000-4000-8000-000000000008', '22222222-aaaa-4000-8000-000000000008', NULL, 'TOEIC', 'TOEIC_P7_SINGLE_PASSAGE', 1, 'PUBLISHED',
        jsonb_build_object(
          'stem', 'How will eligible employees receive their transit subsidy?',
          'options', jsonb_build_array(
            jsonb_build_object('key', 'A', 'text', 'As cash distributed at the reception desk'),
            jsonb_build_object('key', 'B', 'text', 'Through an addition to their next monthly paycheck'),
            jsonb_build_object('key', 'C', 'text', 'Via cafeteria meal coupons'),
            jsonb_build_object('key', 'D', 'text', 'As a discount on company parking permits')
          )
        ),
        jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('B'))),
        'Thông báo nêu rõ "appear directly on the following month''s payroll statement" = cộng vào bảng lương tháng kế tiếp (B).',
        1, v_author_id),
      ('22222222-0000-4000-8000-000000000010', '22222222-aaaa-4000-8000-000000000010', NULL, 'TOEIC', 'TOEIC_P7_SENTENCE_INSERTION', 1, 'PUBLISHED',
        jsonb_build_object(
          'targetSentence', 'For this reason, applicants should upload digital screenshots from the MetroPass app instead.',
          'stem', 'In which of the positions marked [1], [2], [3], and [4] does the following sentence best belong?',
          'options', jsonb_build_array(
            jsonb_build_object('key', 'A', 'text', '[1]'),
            jsonb_build_object('key', 'B', 'text', '[2]'),
            jsonb_build_object('key', 'C', 'text', '[3]'),
            jsonb_build_object('key', 'D', 'text', '[4]')
          )
        ),
        jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('C'))),
        'Cụm "For this reason ... instead" giải pháp hoá trực tiếp vấn đề ở câu trước [3]: "paper receipts ... can fade quickly" → đặt tại vị trí [3] (đáp án C).',
        1, v_author_id);

    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES
      (gv_p7s, 1, '22222222-0000-4000-8000-000000000008', NULL, 'TOEIC'),
      (gv_p7s, 2, '22222222-0000-4000-8000-000000000010', NULL, 'TOEIC');
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = gv_p7s;
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = gv_p7s;
  END IF;

  -- [09] TOEIC_P7_MULTIPLE_PASSAGES (Double Passage)
  IF NOT EXISTS (SELECT 1 FROM question_groups WHERE id = g_p7m) THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES (g_p7m, NULL, 'TOEIC', v_author_id);
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES (gv_p7m, g_p7m, NULL, 'TOEIC', 1, 'DRAFT',
      jsonb_build_object(
        'title', 'Part 7 Double Passage: Workshop Schedule & Speaker Email',
        'instructions', 'Refer to the schedule and email below.',
        'passage', E'---[ Passage 1: Creative AI Workshop Tracks (May 18) ]---\n• Track 101 (9:00 A.M. – Room Emerald): Prompt Design for Marketing — Led by Ms. Ha Linh\n• Track 102 (11:00 A.M. – Room Sapphire): Automated QA Pipelines — Led by Mr. David Park\n• Track 103 (2:00 P.M. – Room Coral): Multilingual Voice Agents — Led by Dr. Sofia Rossi\n\n---[ Passage 2: Email ]---\nTo: events@creativesummit.vn\nFrom: d.park@devstream.io\nSubject: Room Equipment Request\nHi Team, My session starts right before the lunch break, and 45 engineers have pre-registered. Could AV please provide a USB-C HDMI adapter in our assigned room by 10:40 A.M.? Thanks, David'
      ), '{}'::jsonb, v_author_id);

    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
    VALUES ('22222222-aaaa-4000-8000-000000000009', NULL, 'TOEIC', 'TOEIC_P7_MULTIPLE_PASSAGES', g_p7m, v_author_id);
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
    VALUES ('22222222-0000-4000-8000-000000000009', '22222222-aaaa-4000-8000-000000000009', NULL, 'TOEIC', 'TOEIC_P7_MULTIPLE_PASSAGES', 1, 'PUBLISHED',
      jsonb_build_object(
        'stem', 'To which room should the AV technician deliver the USB-C adapter?',
        'passageNumbers', jsonb_build_array(1, 2),
        'options', jsonb_build_array(
          jsonb_build_object('key', 'A', 'text', 'Room Emerald'),
          jsonb_build_object('key', 'B', 'text', 'Room Sapphire'),
          jsonb_build_object('key', 'C', 'text', 'Room Coral'),
          jsonb_build_object('key', 'D', 'text', 'The main lobby')
        )
      ),
      jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('B'))),
      'Kết hợp Đoạn 2 (người gửi David Park cần adapter lúc 10:40 A.M.) + Đoạn 1 (phiên của Mr. David Park lúc 11:00 A.M. diễn ra tại Room Sapphire) → chọn B.',
      1, v_author_id);

    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code)
    VALUES (gv_p7m, 1, '22222222-0000-4000-8000-000000000009', NULL, 'TOEIC');
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = gv_p7m;
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = gv_p7m;
  END IF;

  -- [11] TOEIC_P7_TEXT_MESSAGE_CHAIN
  IF NOT EXISTS (SELECT 1 FROM question_groups WHERE id = g_p7chat) THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES (g_p7chat, NULL, 'TOEIC', v_author_id);
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES (gv_p7chat, g_p7chat, NULL, 'TOEIC', 1, 'DRAFT',
      jsonb_build_object(
        'title', 'Part 7 Team Chat: Pop-Up Store Launch',
        'instructions', 'Read the instant-message chain below.',
        'passage', E'Lan Vu [9:42 A.M.]: The courier just dropped off the promotional banners, but the QR code links to our staging URL!\nMinh Tran [9:44 A.M.]: Don''t panic — the QR uses a dynamic short-link on our redirect server.\nMinh Tran [9:45 A.M.]: I''m on it right now.\nLan Vu [9:47 A.M.]: Lifesaver! Let me know once it points to the live landing page so we can set up the entrance stand.'
      ), '{}'::jsonb, v_author_id);

    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
    VALUES ('22222222-aaaa-4000-8000-000000000011', NULL, 'TOEIC', 'TOEIC_P7_TEXT_MESSAGE_CHAIN', g_p7chat, v_author_id);
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
    VALUES ('22222222-0000-4000-8000-000000000011', '22222222-aaaa-4000-8000-000000000011', NULL, 'TOEIC', 'TOEIC_P7_TEXT_MESSAGE_CHAIN', 1, 'PUBLISHED',
      jsonb_build_object(
        'quotedMessage', 'Minh Tran [9:45 A.M.]: "I''m on it right now."',
        'stem', 'At 9:45 A.M., what does Mr. Tran most likely mean when he writes, "I''m on it right now"?',
        'options', jsonb_build_array(
          jsonb_build_object('key', 'A', 'text', 'He is standing on the entrance platform.'),
          jsonb_build_object('key', 'B', 'text', 'He is reprinting the vinyl banners at a print shop.'),
          jsonb_build_object('key', 'C', 'text', 'He is updating the dynamic redirect URL to the live page.'),
          jsonb_build_object('key', 'D', 'text', 'He is calling the courier to return the boxes.')
        )
      ),
      jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('C'))),
      'Ngay ở tin nhắn 9:44 A.M., Minh giải thích mã QR dùng dynamic short-link trên redirect server, nên "I''m on it" nghĩa là anh ấy đang trỏ lại đường dẫn sang trang live (C).',
      1, v_author_id);

    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code)
    VALUES (gv_p7chat, 1, '22222222-0000-4000-8000-000000000011', NULL, 'TOEIC');
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = gv_p7chat;
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = gv_p7chat;
  END IF;

  -- ============================================================================
  -- B. IELTS LISTENING (7 TYPES: 12 .. 18)
  -- ============================================================================

  -- [12] IELTS_L_MULTIPLE_CHOICE_SINGLE (MCQ_SINGLE)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000012', NULL, 'IELTS', 'IELTS_L_MULTIPLE_CHOICE_SINGLE', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000012', '22222222-aaaa-4000-8000-000000000012', NULL, 'IELTS', 'IELTS_L_MULTIPLE_CHOICE_SINGLE', 1, 'PUBLISHED',
    jsonb_build_object(
      'audioMediaId', m_ielts_audio::text,
      'stem', 'Why did the science museum delay the opening of the Robotics Gallery?',
      'options', jsonb_build_array(
        jsonb_build_object('key', 'A', 'text', 'The interactive prototypes were held up during customs inspection.'),
        jsonb_build_object('key', 'B', 'text', 'Ticket reservations fell below the seasonal forecast.'),
        jsonb_build_object('key', 'C', 'text', 'The ceiling acoustic panels needed repainting.')
      )
    ),
    jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('A')),
      'transcript', 'Curator: Although our acoustic lighting was completed ahead of schedule, we had to postpone the Robotics Gallery launch by ten days because three overseas prototypes were held up at customs.'),
    'Người phụ trách nói rõ ánh sáng đã xong sớm (loại C), lý do hoãn thực sự là các mẫu robot bị giữ ở hải quan (A).',
    1, v_author_id) ON CONFLICT (id) DO NOTHING;

  -- [13] IELTS_L_MULTIPLE_CHOICE (MCQ_MULTI)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000013', NULL, 'IELTS', 'IELTS_L_MULTIPLE_CHOICE', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000013', '22222222-aaaa-4000-8000-000000000013', NULL, 'IELTS', 'IELTS_L_MULTIPLE_CHOICE', 1, 'PUBLISHED',
    jsonb_build_object(
      'audioMediaId', m_ielts_audio::text,
      'stem', 'Which TWO facilities are included free of charge with the Student Wellness Pass?',
      'selectCount', 2,
      'options', jsonb_build_array(
        jsonb_build_object('key', 'A', 'text', 'Indoor heated swimming lanes'),
        jsonb_build_object('key', 'B', 'text', 'One-on-one physiotherapy sessions'),
        jsonb_build_object('key', 'C', 'text', 'Evening mindfulness & yoga workshops'),
        jsonb_build_object('key', 'D', 'text', 'Personal nutrition meal boxes'),
        jsonb_build_object('key', 'E', 'text', 'Private locker rental for the year')
      )
    ),
    jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('A', 'C')),
      'transcript', 'Advisor: Your Student Wellness Pass covers unlimited access to the indoor heated pool lanes and all evening mindfulness yoga classes. Physiotherapy, lockers, and meal kits carry a separate fee.'),
    'Cố vấn xác nhận vé bao gồm miễn phí hồ bơi nước ấm trong nhà (A) và lớp yoga buổi tối (C); các dịch vụ B, D, E thu phí riêng.',
    1, v_author_id) ON CONFLICT (id) DO NOTHING;

  -- [14] IELTS_L_MATCHING (MATCHING)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000014', NULL, 'IELTS', 'IELTS_L_MATCHING', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000014', '22222222-aaaa-4000-8000-000000000014', NULL, 'IELTS', 'IELTS_L_MATCHING', 1, 'PUBLISHED',
    jsonb_build_object(
      'audioMediaId', m_ielts_audio::text,
      'instruction', 'What action does the tutor recommend for each student dissertation section?',
      'items', jsonb_build_array(
        jsonb_build_object('text', 'Literature Review'),
        jsonb_build_object('text', 'Survey Methodology')
      ),
      'choices', jsonb_build_array(
        jsonb_build_object('key', 'A', 'text', 'Include more post-2023 journal studies'),
        jsonb_build_object('key', 'B', 'text', 'Clarify how the sample group was selected'),
        jsonb_build_object('key', 'C', 'text', 'Remove redundant pie charts')
      )
    ),
    jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('A'), jsonb_build_array('B')),
      'transcript', 'Tutor: Your Literature Review relies heavily on 2018 papers—add at least four post-2023 studies. For Survey Methodology, explain clearly how you selected the 120 participants.'),
    'Literature Review cần bổ sung nghiên cứu sau 2023 (A); Survey Methodology cần làm rõ cách chọn mẫu khảo sát (B).',
    1, v_author_id) ON CONFLICT (id) DO NOTHING;

  -- [15] IELTS_L_PLAN_MAP_DIAGRAM_LABELLING (LABEL_DIAGRAM)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000015', NULL, 'IELTS', 'IELTS_L_PLAN_MAP_DIAGRAM_LABELLING', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000015', '22222222-aaaa-4000-8000-000000000015', NULL, 'IELTS', 'IELTS_L_PLAN_MAP_DIAGRAM_LABELLING', 1, 'PUBLISHED',
    jsonb_build_object(
      'imageMediaId', m_ielts_map::text,
      'audioMediaId', m_ielts_audio::text,
      'labelNumber', 14,
      'choices', jsonb_build_array(
        jsonb_build_object('key', 'A', 'text', 'North Wing — Digital Media Lab'),
        jsonb_build_object('key', 'B', 'text', 'Central Courtyard — Recording Pod'),
        jsonb_build_object('key', 'C', 'text', 'East Corridor — Robotics Workshop'),
        jsonb_build_object('key', 'D', 'text', 'South Gate — Bicycle Hub')
      )
    ),
    jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('C')),
      'transcript', 'Guide: Walk past the central courtyard towards the tall green block along the East Corridor—that entire wing, marked 14 on your map, is our new Robotics Workshop.'),
    'Hướng dẫn viên chỉ dẫn đi qua sân giữa tới dãy hành lang phía Đông (khối màu xanh lá bên phải sơ đồ) — đáp án C.',
    1, v_author_id) ON CONFLICT (id) DO NOTHING;

  -- [16] IELTS_L_FORM_NOTE_TABLE_FLOW_CHART_SUMMARY_COMPLETION (GAP_TYPED)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000016', NULL, 'IELTS', 'IELTS_L_FORM_NOTE_TABLE_FLOW_CHART_SUMMARY_COMPLETION', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000016', '22222222-aaaa-4000-8000-000000000016', NULL, 'IELTS', 'IELTS_L_FORM_NOTE_TABLE_FLOW_CHART_SUMMARY_COMPLETION', 1, 'PUBLISHED',
    jsonb_build_object(
      'audioMediaId', m_ielts_audio::text,
      'title', 'Coastal Clean-Up Volunteer Form (ONE WORD AND/OR A NUMBER)',
      'text', 'Meeting point: Pier [[1]] — Equipment provided: waterproof [[2]]'
    ),
    jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('7', 'seven'), jsonb_build_array('gloves')),
      'maxWords', 2,
      'transcript', 'Coordinator: Volunteers should gather at Pier 7 by eight-thirty. You don''t need to bring protective gear—we supply heavy-duty waterproof gloves for everyone.'),
    'Điền từ theo giới hạn tối đa 2 từ/số: điểm hẹn là Pier 7, dụng cụ phát sẵn là waterproof gloves.',
    1, v_author_id) ON CONFLICT (id) DO NOTHING;

  -- [17] IELTS_L_SENTENCE_COMPLETION (GAP_TYPED)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000017', NULL, 'IELTS', 'IELTS_L_SENTENCE_COMPLETION', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000017', '22222222-aaaa-4000-8000-000000000017', NULL, 'IELTS', 'IELTS_L_SENTENCE_COMPLETION', 1, 'PUBLISHED',
    jsonb_build_object(
      'audioMediaId', m_ielts_audio::text,
      'text', 'Coral reefs recover fastest when local authorities restrict [[1]] near breeding lagoons.'
    ),
    jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('anchoring', 'boat anchoring')),
      'maxWords', 2,
      'transcript', 'Lecturer: Our five-year reef study showed recovery rates doubled once harbour authorities banned boat anchoring near shallow breeding lagoons.'),
    'Từ khoá "banned" = "restrict" → đáp án là "anchoring" hoặc "boat anchoring".',
    1, v_author_id) ON CONFLICT (id) DO NOTHING;

  -- [18] IELTS_L_SHORT_ANSWER (SHORT_ANSWER)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000018', NULL, 'IELTS', 'IELTS_L_SHORT_ANSWER', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000018', '22222222-aaaa-4000-8000-000000000018', NULL, 'IELTS', 'IELTS_L_SHORT_ANSWER', 1, 'PUBLISHED',
    jsonb_build_object(
      'audioMediaId', m_ielts_audio::text,
      'stem', 'Which material did ancient builders mix with volcanic ash to strengthen harbour walls? (NO MORE THAN TWO WORDS)'
    ),
    jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('lime', 'quicklime')),
      'maxWords', 2,
      'transcript', 'Historian: Roman engineers combined volcanic ash with lime, triggering a mineral reaction that actually grew stronger in seawater.'),
    'Các kỹ sư La Mã trộn tro núi lửa (volcanic ash) với vôi (lime / quicklime).',
    1, v_author_id) ON CONFLICT (id) DO NOTHING;

  -- ============================================================================
  -- C. IELTS READING (13 TYPES: 19 .. 31, linked to Academic Reading Passage)
  -- ============================================================================
  IF NOT EXISTS (SELECT 1 FROM question_groups WHERE id = g_ir) THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES (g_ir, NULL, 'IELTS', v_author_id);
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES (gv_ir, g_ir, NULL, 'IELTS', 1, 'DRAFT',
      jsonb_build_object(
        'title', 'IELTS Academic Reading: Urban Sponge Cities & Solar Desalination',
        'instructions', 'Read the passage carefully and answer the Reading questions.',
        'passage', E'Paragraph A — Across rapidly growing coastal metropolises, civil engineers are replacing impermeable asphalt with porous pavements, bioswales, and sunken pocket parks known collectively as "sponge city" infrastructure. Measurements by Dr. Elena Vance in Rotterdam revealed that permeable brick streets absorb up to 70 percent of intense summer cloudbursts, easing pressure on nineteenth-century storm drains.\n\nParagraph B — Beyond flood control, urban tree canopies and wetland corridors deliver measurable micro-climate cooling. Prof. Kenji Sato''s thermal-imaging survey in Osaka demonstrated that tree-lined avenues lowered peak afternoon road-surface temperatures by 4.5 degrees Celsius and cut surrounding office air-conditioning demand by 18 percent.\n\nParagraph C — Critics occasionally argue that retrofitting sponge parks is prohibitively costly for dense historic districts. Yet municipal budget audits tell a very different story: avoided flood-damage claims outweigh construction expenses within six years, making green drainage one of the most prudent public investments available today.\n\nParagraph D — Coastal cities facing freshwater scarcity are pairing stormwater capture with modular solar desalination. First, seawater passes through a coarse intake mesh to remove marine debris. Next, concentrated solar collectors heat the saline stream inside low-pressure vacuum chambers. As water vapour rises, it cools against angled titanium condenser plates, and finally the condensed freshwater flows into mineral-balanced storage tanks.'
      ), '{}'::jsonb, v_author_id);

    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES
      ('22222222-aaaa-4000-8000-000000000019', NULL, 'IELTS', 'IELTS_R_MULTIPLE_CHOICE_SINGLE', g_ir, v_author_id),
      ('22222222-aaaa-4000-8000-000000000020', NULL, 'IELTS', 'IELTS_R_MULTIPLE_CHOICE', g_ir, v_author_id),
      ('22222222-aaaa-4000-8000-000000000021', NULL, 'IELTS', 'IELTS_R_IDENTIFYING_INFORMATION', g_ir, v_author_id),
      ('22222222-aaaa-4000-8000-000000000022', NULL, 'IELTS', 'IELTS_R_IDENTIFYING_WRITERS_VIEWS', g_ir, v_author_id),
      ('22222222-aaaa-4000-8000-000000000023', NULL, 'IELTS', 'IELTS_R_MATCHING_INFORMATION', g_ir, v_author_id),
      ('22222222-aaaa-4000-8000-000000000024', NULL, 'IELTS', 'IELTS_R_MATCHING_HEADINGS', g_ir, v_author_id),
      ('22222222-aaaa-4000-8000-000000000025', NULL, 'IELTS', 'IELTS_R_MATCHING_FEATURES', g_ir, v_author_id),
      ('22222222-aaaa-4000-8000-000000000026', NULL, 'IELTS', 'IELTS_R_MATCHING_SENTENCE_ENDINGS', g_ir, v_author_id),
      ('22222222-aaaa-4000-8000-000000000027', NULL, 'IELTS', 'IELTS_R_SENTENCE_COMPLETION', g_ir, v_author_id),
      ('22222222-aaaa-4000-8000-000000000028', NULL, 'IELTS', 'IELTS_R_SUMMARY_NOTE_TABLE_FLOW_CHART_COMPLETION', g_ir, v_author_id),
      ('22222222-aaaa-4000-8000-000000000029', NULL, 'IELTS', 'IELTS_R_DIAGRAM_LABEL_COMPLETION', g_ir, v_author_id),
      ('22222222-aaaa-4000-8000-000000000030', NULL, 'IELTS', 'IELTS_R_SHORT_ANSWER', g_ir, v_author_id),
      ('22222222-aaaa-4000-8000-000000000031', NULL, 'IELTS', 'IELTS_R_FLOW_CHART_ORDERING', g_ir, v_author_id);

    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
      -- [19] IELTS_R_MULTIPLE_CHOICE_SINGLE
      ('22222222-0000-4000-8000-000000000019', '22222222-aaaa-4000-8000-000000000019', NULL, 'IELTS', 'IELTS_R_MULTIPLE_CHOICE_SINGLE', 1, 'PUBLISHED',
        jsonb_build_object(
          'stem', 'According to Paragraph B, what effect did tree-lined avenues have in Osaka?',
          'options', jsonb_build_array(
            jsonb_build_object('key', 'A', 'text', 'They eliminated the need for underground storm drains.'),
            jsonb_build_object('key', 'B', 'text', 'They reduced nearby office cooling electricity use by 18 percent.'),
            jsonb_build_object('key', 'C', 'text', 'They lowered winter heating bills across residential suburbs.'),
            jsonb_build_object('key', 'D', 'text', 'They doubled pedestrian retail spending.')
          )
        ),
        jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('B'))),
        'Paragraph B nêu rõ: "cut surrounding office air-conditioning demand by 18 percent" → đáp án B.',
        1, v_author_id),

      -- [20] IELTS_R_MULTIPLE_CHOICE (MCQ_MULTI)
      ('22222222-0000-4000-8000-000000000020', '22222222-aaaa-4000-8000-000000000020', NULL, 'IELTS', 'IELTS_R_MULTIPLE_CHOICE', 1, 'PUBLISHED',
        jsonb_build_object(
          'stem', 'Which TWO components of "sponge city" design are explicitly mentioned in Paragraph A?',
          'selectCount', 2,
          'options', jsonb_build_array(
            jsonb_build_object('key', 'A', 'text', 'Porous pavements'),
            jsonb_build_object('key', 'B', 'text', 'Underground metro tunnels'),
            jsonb_build_object('key', 'C', 'text', 'Sunken pocket parks'),
            jsonb_build_object('key', 'D', 'text', 'Floating wind turbines')
          )
        ),
        jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('A', 'C'))),
        'Paragraph A liệt kê trực tiếp "porous pavements, bioswales, and sunken pocket parks" → chọn A và C.',
        1, v_author_id),

      -- [21] IELTS_R_IDENTIFYING_INFORMATION (TRUE_FALSE_NG)
      ('22222222-0000-4000-8000-000000000021', '22222222-aaaa-4000-8000-000000000021', NULL, 'IELTS', 'IELTS_R_IDENTIFYING_INFORMATION', 1, 'PUBLISHED',
        jsonb_build_object('statement', 'Permeable brick streets in Rotterdam absorbed up to 70 percent of heavy summer rainfall.'),
        jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('TRUE'))),
        'Paragraph A xác nhận: "permeable brick streets absorb up to 70 percent of intense summer cloudbursts" (cloudbursts = heavy rainfall) → TRUE.',
        1, v_author_id),

      -- [22] IELTS_R_IDENTIFYING_WRITERS_VIEWS (YES_NO_NG)
      ('22222222-0000-4000-8000-000000000022', '22222222-aaaa-4000-8000-000000000022', NULL, 'IELTS', 'IELTS_R_IDENTIFYING_WRITERS_VIEWS', 1, 'PUBLISHED',
        jsonb_build_object('statement', 'The writer agrees with critics that sponge-park retrofits are too expensive to justify.'),
        jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('NO'))),
        'Trong Paragraph C, tác giả bác bỏ quan điểm của giới chỉ trích và khẳng định lợi ích chống ngập vượt chi phí chỉ sau 6 năm ("one of the most prudent public investments") → NO.',
        1, v_author_id),

      -- [23] IELTS_R_MATCHING_INFORMATION (MATCHING)
      ('22222222-0000-4000-8000-000000000023', '22222222-aaaa-4000-8000-000000000023', NULL, 'IELTS', 'IELTS_R_MATCHING_INFORMATION', 1, 'PUBLISHED',
        jsonb_build_object(
          'instruction', 'Which paragraph (A–D) contains the following information?',
          'items', jsonb_build_array(
            jsonb_build_object('text', 'A payback timeframe comparing flood-damage savings against build costs'),
            jsonb_build_object('text', 'How heated seawater vapour is condensed into potable water')
          ),
          'choices', jsonb_build_array(
            jsonb_build_object('key', 'A', 'text', 'Paragraph A'),
            jsonb_build_object('key', 'B', 'text', 'Paragraph B'),
            jsonb_build_object('key', 'C', 'text', 'Paragraph C'),
            jsonb_build_object('key', 'D', 'text', 'Paragraph D')
          )
        ),
        jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('C'), jsonb_build_array('D'))),
        'Thời gian hoàn vốn 6 năm nằm ở Paragraph C; quy trình ngưng tụ hơi nước biển khử mặn nằm ở Paragraph D.',
        1, v_author_id),

      -- [24] IELTS_R_MATCHING_HEADINGS (MATCHING)
      ('22222222-0000-4000-8000-000000000024', '22222222-aaaa-4000-8000-000000000024', NULL, 'IELTS', 'IELTS_R_MATCHING_HEADINGS', 1, 'PUBLISHED',
        jsonb_build_object(
          'instruction', 'Choose the correct heading (i–iv) for Paragraphs B and C.',
          'items', jsonb_build_array(
            jsonb_build_object('text', 'Paragraph B'),
            jsonb_build_object('text', 'Paragraph C')
          ),
          'choices', jsonb_build_array(
            jsonb_build_object('key', 'i', 'text', 'Lowering urban heat and building energy consumption'),
            jsonb_build_object('key', 'ii', 'text', 'Financial evidence refuting cost objections'),
            jsonb_build_object('key', 'iii', 'text', 'Historical origins of nineteenth-century brickwork'),
            jsonb_build_object('key', 'iv', 'text', 'Marine wildlife migration patterns')
          )
        ),
        jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('i'), jsonb_build_array('ii'))),
        'Paragraph B tập trung vào làm mát vi khí hậu & giảm điện điều hoà (i); Paragraph C đưa kiểm toán ngân sách bác bỏ lo ngại chi phí (ii).',
        1, v_author_id),

      -- [25] IELTS_R_MATCHING_FEATURES (MATCHING)
      ('22222222-0000-4000-8000-000000000025', '22222222-aaaa-4000-8000-000000000025', NULL, 'IELTS', 'IELTS_R_MATCHING_FEATURES', 1, 'PUBLISHED',
        jsonb_build_object(
          'instruction', 'Match each empirical finding with the researcher who conducted it.',
          'items', jsonb_build_array(
            jsonb_build_object('text', 'Measured storm-cloudburst absorption on permeable brick streets'),
            jsonb_build_object('text', 'Recorded a 4.5 °C drop in peak afternoon road temperatures')
          ),
          'choices', jsonb_build_array(
            jsonb_build_object('key', 'A', 'text', 'Dr. Elena Vance (Rotterdam)'),
            jsonb_build_object('key', 'B', 'text', 'Prof. Kenji Sato (Osaka)'),
            jsonb_build_object('key', 'C', 'text', 'Municipal Budget Auditors')
          )
        ),
        jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('A'), jsonb_build_array('B'))),
        'Dr. Elena Vance đo khả năng thấm nước mưa tại Rotterdam (A); Prof. Kenji Sato khảo sát nhiệt độ mặt đường tại Osaka (B).',
        1, v_author_id),

      -- [26] IELTS_R_MATCHING_SENTENCE_ENDINGS (MATCHING)
      ('22222222-0000-4000-8000-000000000026', '22222222-aaaa-4000-8000-000000000026', NULL, 'IELTS', 'IELTS_R_MATCHING_SENTENCE_ENDINGS', 1, 'PUBLISHED',
        jsonb_build_object(
          'instruction', 'Complete each sentence with the correct ending (A–C) below.',
          'items', jsonb_build_array(
            jsonb_build_object('text', 'Municipal budget audits show that green drainage projects...'),
            jsonb_build_object('text', 'Vacuum chambers in modular desalination units...')
          ),
          'choices', jsonb_build_array(
            jsonb_build_object('key', 'A', 'text', 'pay for themselves in avoided flood claims within six years.'),
            jsonb_build_object('key', 'B', 'text', 'heat saline water using concentrated solar collectors.'),
            jsonb_build_object('key', 'C', 'text', 'replace titanium condensers with asphalt tiles.')
          )
        ),
        jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('A'), jsonb_build_array('B'))),
        'Câu 1 khớp với Paragraph C (hoàn vốn trong 6 năm → A); Câu 2 khớp với Paragraph D (đun nước mặn bằng năng lượng mặt trời → B).',
        1, v_author_id),

      -- [27] IELTS_R_SENTENCE_COMPLETION (GAP_TYPED)
      ('22222222-0000-4000-8000-000000000027', '22222222-aaaa-4000-8000-000000000027', NULL, 'IELTS', 'IELTS_R_SENTENCE_COMPLETION', 1, 'PUBLISHED',
        jsonb_build_object(
          'text', 'In solar desalination, rising water vapour cools against angled [[1]] condenser plates.'
        ),
        jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('titanium')), 'maxWords', 1),
        'Paragraph D viết rõ: "cools against angled titanium condenser plates" → điền "titanium".',
        1, v_author_id),

      -- [28] IELTS_R_SUMMARY_NOTE_TABLE_FLOW_CHART_COMPLETION (GAP_TYPED)
      ('22222222-0000-4000-8000-000000000028', '22222222-aaaa-4000-8000-000000000028', NULL, 'IELTS', 'IELTS_R_SUMMARY_NOTE_TABLE_FLOW_CHART_COMPLETION', 1, 'PUBLISHED',
        jsonb_build_object(
          'title', 'Summary: Sponge City Economics (ONE WORD ONLY)',
          'text', 'Although critics claim retrofitting historic districts is expensive, avoided [[1]] claims exceed construction costs within six [[2]].'
        ),
        jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('flood', 'flood-damage'), jsonb_build_array('years')), 'maxWords', 1),
        'Đối chiếu Paragraph C: "avoided flood-damage claims outweigh construction expenses within six years".',
        1, v_author_id),

      -- [29] IELTS_R_DIAGRAM_LABEL_COMPLETION (LABEL_DIAGRAM)
      ('22222222-0000-4000-8000-000000000029', '22222222-aaaa-4000-8000-000000000029', NULL, 'IELTS', 'IELTS_R_DIAGRAM_LABEL_COMPLETION', 1, 'PUBLISHED',
        jsonb_build_object(
          'imageMediaId', m_ielts_diag::text,
          'labelNumber', 1,
          'marker', jsonb_build_object('x', 0.2, 'y', 0.5)
        ),
        jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('intake mesh', 'coarse intake mesh', 'mesh')), 'maxWords', 3),
        'Theo Paragraph D, bộ phận đầu tiên (Label 1) lọc rác biển ở cửa thu nước là "intake mesh" / "coarse intake mesh".',
        1, v_author_id),

      -- [30] IELTS_R_SHORT_ANSWER (SHORT_ANSWER)
      ('22222222-0000-4000-8000-000000000030', '22222222-aaaa-4000-8000-000000000030', NULL, 'IELTS', 'IELTS_R_SHORT_ANSWER', 1, 'PUBLISHED',
        jsonb_build_object(
          'stem', 'In which Japanese city did Prof. Kenji Sato conduct his thermal-imaging survey? (ONE WORD ONLY)'
        ),
        jsonb_build_object('slots', jsonb_build_array(jsonb_build_array('Osaka')), 'maxWords', 1),
        'Paragraph B nêu trực tiếp: "Prof. Kenji Sato''s thermal-imaging survey in Osaka" → Osaka.',
        1, v_author_id),

      -- [31] IELTS_R_FLOW_CHART_ORDERING (ORDERING)
      ('22222222-0000-4000-8000-000000000031', '22222222-aaaa-4000-8000-000000000031', NULL, 'IELTS', 'IELTS_R_FLOW_CHART_ORDERING', 1, 'PUBLISHED',
        jsonb_build_object(
          'instruction', 'Arrange the four stages of modular solar desalination (Paragraph D) in exact chronological order from 1st to 4th.',
          'items', jsonb_build_array(
            jsonb_build_object('key', 'A', 'text', 'Condensed freshwater flows into mineral-balanced storage tanks.'),
            jsonb_build_object('key', 'B', 'text', 'Seawater passes through a coarse intake mesh to remove marine debris.'),
            jsonb_build_object('key', 'C', 'text', 'Concentrated solar collectors heat the saline stream in vacuum chambers.'),
            jsonb_build_object('key', 'D', 'text', 'Rising water vapour cools against angled titanium condenser plates.')
          )
        ),
        jsonb_build_object('slots', jsonb_build_array(
          jsonb_build_array('B'),
          jsonb_build_array('C'),
          jsonb_build_array('D'),
          jsonb_build_array('A')
        )),
        'Trình tự chuẩn trong Paragraph D: First (B: lọc qua lưới thô) → Next (C: đun nóng trong buồng chân không) → As vapour rises (D: ngưng tụ trên tấm titan) → Finally (A: chảy vào bồn chứa bù khoáng).',
        1, v_author_id);

    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES
      (gv_ir, 1,  '22222222-0000-4000-8000-000000000019', NULL, 'IELTS'),
      (gv_ir, 2,  '22222222-0000-4000-8000-000000000020', NULL, 'IELTS'),
      (gv_ir, 3,  '22222222-0000-4000-8000-000000000021', NULL, 'IELTS'),
      (gv_ir, 4,  '22222222-0000-4000-8000-000000000022', NULL, 'IELTS'),
      (gv_ir, 5,  '22222222-0000-4000-8000-000000000023', NULL, 'IELTS'),
      (gv_ir, 6,  '22222222-0000-4000-8000-000000000024', NULL, 'IELTS'),
      (gv_ir, 7,  '22222222-0000-4000-8000-000000000025', NULL, 'IELTS'),
      (gv_ir, 8,  '22222222-0000-4000-8000-000000000026', NULL, 'IELTS'),
      (gv_ir, 9,  '22222222-0000-4000-8000-000000000027', NULL, 'IELTS'),
      (gv_ir, 10, '22222222-0000-4000-8000-000000000028', NULL, 'IELTS'),
      (gv_ir, 11, '22222222-0000-4000-8000-000000000029', NULL, 'IELTS'),
      (gv_ir, 12, '22222222-0000-4000-8000-000000000030', NULL, 'IELTS'),
      (gv_ir, 13, '22222222-0000-4000-8000-000000000031', NULL, 'IELTS');
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = gv_ir;
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = gv_ir;
  END IF;

  -- ============================================================================
  -- D. IELTS WRITING (3 TYPES: 32 .. 34)
  -- ============================================================================

  -- [32] IELTS_W_AC_TASK1 (ESSAY)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000032', NULL, 'IELTS', 'IELTS_W_AC_TASK1', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000032', '22222222-aaaa-4000-8000-000000000032', NULL, 'IELTS', 'IELTS_W_AC_TASK1', 1, 'PUBLISHED',
    jsonb_build_object(
      'imageMediaId', m_ielts_chart::text,
      'minWords', 150,
      'prompt', 'The bar chart illustrates the share of electricity generated from renewable sources across five Asian economies between 2015 and 2025. Summarise the information by selecting and reporting the main features, and make comparisons where relevant.'
    ),
    jsonb_build_object(
      'sampleAnswer', E'The bar chart compares the percentage of renewable electricity generation in five Asian countries in 2015, 2020, and 2025.\n\nOverall, clean power expanded markedly across all five economies over the decade, with Vietnam and China recording the steepest upward trajectories, whereas Singapore experienced more gradual growth due to land constraints.\n\nIn 2015, hydro-rich countries started from a modest base of roughly 18%–22%. By 2025, rapid utility-scale solar and offshore wind additions propelled top performers past 46%, more than doubling their initial share. Meanwhile, industrialised importers rose steadily from 12% to 29%, narrowing the regional gap.'
    ),
    'Tiêu chí chấm Band 7.5+: Phải có đoạn Overview nêu rõ xu hướng tăng chung + quốc gia tăng nhanh nhất, nhóm số liệu thông minh theo 2 đoạn Body thay vì liệt kê từng cột rời rạc.',
    1, v_author_id) ON CONFLICT (id) DO NOTHING;

  -- [33] IELTS_W_GT_TASK1 (ESSAY)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000033', NULL, 'IELTS', 'IELTS_W_GT_TASK1', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000033', '22222222-aaaa-4000-8000-000000000033', NULL, 'IELTS', 'IELTS_W_GT_TASK1', 1, 'PUBLISHED',
    jsonb_build_object(
      'minWords', 150,
      'prompt', 'You recently attended a weekend coding bootcamp at a local innovation centre, and you left your tablet charger in the workshop room. Write a formal letter to the centre manager: (1) give details of the workshop you attended, (2) describe the charger carefully, and (3) explain how you would like it returned.'
    ),
    jsonb_build_object(
      'sampleAnswer', E'Dear Sir or Madam,\n\nI am writing to inquire about a tablet charger that I inadvertently left behind after attending the Full-Stack Cloud Bootcamp held in Room 3B on Saturday, 14 November.\n\nThe item is a compact 65-watt white USB-C power adapter with a braided navy-blue cable secured by a mint-green velcro strap. A small silver sticker bearing my initials "H.N." is attached near the plug.\n\nIf your housekeeping staff have located it, I would be grateful if it could be held at the ground-floor reception desk so I may collect it tomorrow evening after 6:00 p.m.\n\nYours faithfully,\nHoang Nguyen'
    ),
    'Thư trang trọng (Formal Letter): Mở đầu Dear Sir or Madam → kết thư Yours faithfully, trả lời trọn vẹn cả 3 gạch đầu dòng của đề bài.',
    1, v_author_id) ON CONFLICT (id) DO NOTHING;

  -- [34] IELTS_W_TASK2 (ESSAY)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000034', NULL, 'IELTS', 'IELTS_W_TASK2', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000034', '22222222-aaaa-4000-8000-000000000034', NULL, 'IELTS', 'IELTS_W_TASK2', 1, 'PUBLISHED',
    jsonb_build_object(
      'minWords', 250,
      'prompt', 'Generative AI tools can now draft reports, code, and visual designs in seconds. Some people worry this will erode critical thinking among young professionals, while others believe it frees workers for higher-level creativity. Discuss both views and give your own opinion.'
    ),
    jsonb_build_object(
      'sampleAnswer', E'Few technological shifts have transformed white-collar workflows as swiftly as generative artificial intelligence. While critics rightly warn that uncritical reliance on automated outputs can dull analytical rigour, I contend that purposeful adoption ultimately elevates human creativity when paired with disciplined verification.\n\nOn the one hand, outsourcing first-draft thinking entirely to algorithms risks intellectual complacency. Junior analysts who paste machine-written summaries without scrutinising primary data may struggle to spot subtle logical fallacies or domain-specific nuances.\n\nOn the other hand, automating repetitive boilerplate liberates cognitive bandwidth for strategic synthesis, user empathy, and cross-disciplinary innovation—capabilities machines cannot authentically replicate. Architects and software engineers increasingly use AI to prototype ten variants rapidly, devoting their saved hours to safety auditing and human-centred refinement.\n\nIn conclusion, AI acts as a cognitive amplifier rather than a substitute: organisations that train young staff to interrogate and refine AI drafts will cultivate sharper thinkers, not weaker ones.'
    ),
    'Bài luận Discuss both views & give your opinion (tối thiểu 250 từ): Nêu lập trường rõ ngay từ Introduction, mỗi đoạn Body phân tích sâu 1 chiều bằng cấu trúc PEEL và chốt lại ở Conclusion.',
    1, v_author_id) ON CONFLICT (id) DO NOTHING;

  -- ============================================================================
  -- E. IELTS SPEAKING (3 TYPES: 35 .. 37)
  -- ============================================================================

  -- [35] IELTS_S_PART1 (SPEAKING_RESPONSE)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000035', NULL, 'IELTS', 'IELTS_S_PART1', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000035', '22222222-aaaa-4000-8000-000000000035', NULL, 'IELTS', 'IELTS_S_PART1', 1, 'PUBLISHED',
    jsonb_build_object(
      'topic', 'Digital Habits & Productivity Apps',
      'questions', jsonb_build_array(
        'What app do you rely on most to organise your daily study schedule?',
        'Do you prefer taking handwritten notes or typing on a tablet or laptop?',
        'Have your digital habits changed compared with three years ago?'
      )
    ),
    jsonb_build_object(
      'sampleAnswer', 'Honestly, Notion is the backbone of my daily routine—I map out spaced-repetition flashcards every Sunday evening. That said, when I brainstorm essay outlines, I still reach for a fountain pen and paper because sketching arrows by hand helps ideas stick far better.'
    ),
    'Speaking Part 1: Trả lời tự nhiên 2–3 câu cho mỗi câu hỏi (Direct Answer + Reason/Mini-Example), tránh học thuộc lòng máy móc.',
    1, v_author_id) ON CONFLICT (id) DO NOTHING;

  -- [36] IELTS_S_PART2 (SPEAKING_RESPONSE)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000036', NULL, 'IELTS', 'IELTS_S_PART2', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000036', '22222222-aaaa-4000-8000-000000000036', NULL, 'IELTS', 'IELTS_S_PART2', 1, 'PUBLISHED',
    jsonb_build_object(
      'topic', 'Describe a practical skill you taught yourself using online resources.',
      'bulletPoints', jsonb_build_array(
        'what the skill was and why you wanted to learn it',
        'which online platforms or communities you used',
        'what obstacles you encountered along the way',
        'and explain how mastering this skill has benefited you since then'
      ),
      'prepareSeconds', 60,
      'speakSeconds', 120
    ),
    jsonb_build_object(
      'sampleAnswer', 'Last year I taught myself interactive data visualisation using Python and web charts because static spreadsheets were putting my university project audience to sleep. By combining open-source documentation with short project challenges, I overcame tricky debugging hurdles and eventually built a live climate dashboard that won our faculty showcase.'
    ),
    'Speaking Part 2 (Cue Card 2 phút): Triển khai theo mạch Past Background → Learning Process/Challenge → Present Outcome với từ vựng idiomatic tự nhiên.',
    1, v_author_id) ON CONFLICT (id) DO NOTHING;

  -- [37] IELTS_S_PART3 (SPEAKING_RESPONSE)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000037', NULL, 'IELTS', 'IELTS_S_PART3', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000037', '22222222-aaaa-4000-8000-000000000037', NULL, 'IELTS', 'IELTS_S_PART3', 1, 'PUBLISHED',
    jsonb_build_object(
      'topic', 'Lifelong Learning & University Education',
      'questions', jsonb_build_array(
        'Do you think self-paced online micro-credentials will ever replace traditional university degrees?',
        'Why do some adults find it harder to acquire new technical skills later in their careers?',
        'How should employers encourage continuous upskilling without causing burnout?'
      )
    ),
    jsonb_build_object(
      'sampleAnswer', 'Rather than replacing universities outright, micro-credentials complement them. Degrees cultivate foundational research methodology and peer networks, whereas modular online certificates let practitioners adapt rapidly when industry tools evolve every eighteen months.'
    ),
    'Speaking Part 3: Phân tích góc nhìn xã hội khái quát (tránh chỉ kể chuyện cá nhân), so sánh 2 mặt và nêu lập luận nguyên nhân - hệ quả.',
    1, v_author_id) ON CONFLICT (id) DO NOTHING;

  -- ============================================================================
  -- 8.2 BÀI GIẢNG TƯƠNG TÁC ĐA DẠNG BÀI TẬP CHO KHÓA TOE650 & IEL700
  -- ============================================================================
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE id = v_toe_lesson_v) THEN
    v_toe_lesson := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_toe_lesson, 'TOEIC', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES (v_toe_lesson_v, v_toe_lesson, 'TOEIC', 1, 'DRAFT',
      'Thực chiến Đa dạng bài tập TOEIC Format Mới (Part 5, Part 6 & Part 7 Chat)',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Từ ngữ pháp 5 giây đến chèn câu Part 6 & đọc hiểu chuỗi Chat Part 7'),
        jsonb_build_object('type', 'paragraph', 'text', 'Đề thi TOEIC ETS format mới kiểm tra đồng thời tốc độ nhận diện cấu trúc câu (Part 5), mạch liên kết đoạn văn (Part 6 Sentence Insertion) và hàm ý hội thoại công sở (Part 7 Text Message Chain). Hãy làm trực tiếp 3 bài tập thực tế bên dưới để chấm điểm từ Database!'),
        jsonb_build_object('type', 'callout', 'kind', 'tip', 'text', 'Mẹo chèn câu Part 6/7: Luôn tìm đại từ chỉ định (this, such, instead) hoặc liên từ chuyển ý ở đầu câu cần chèn để móc nối với câu ngay trước lỗ trống.'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000005'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000007'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000011')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES
      (v_toe_lesson_v, 'TOEIC_P5_INCOMPLETE_SENTENCE', 'TOEIC'),
      (v_toe_lesson_v, 'TOEIC_P6_SENTENCE_INSERTION', 'TOEIC'),
      (v_toe_lesson_v, 'TOEIC_P7_TEXT_MESSAGE_CHAIN', 'TOEIC');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = v_toe_lesson_v;
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = v_toe_lesson_v;

    -- Publish upgraded course_version for TOE650 containing this interactive lesson first in Chapter 1
    SELECT id INTO v_c_toe FROM courses WHERE code = 'TOE650' LIMIT 1;
    SELECT id INTO v_cv_toe_old FROM course_versions WHERE course_id = v_c_toe AND status = 'PUBLISHED' LIMIT 1;
    IF v_c_toe IS NOT NULL AND v_cv_toe_old IS NOT NULL THEN
      SELECT COALESCE(MAX(version_no), 1) + 1 INTO v_next_ver FROM course_versions WHERE course_id = v_c_toe;
      SELECT id INTO v_test_ver FROM test_versions WHERE exam_code = 'TOEIC' AND status = 'PUBLISHED' LIMIT 1;
      v_cv_toe_new := gen_random_uuid();
      INSERT INTO course_versions(id, course_id, exam_code, version_no, status, title, description, author_display, unlock_rule, created_by)
      SELECT v_cv_toe_new, course_id, exam_code, v_next_ver, 'DRAFT', title, description, author_display, 'FREE', created_by
        FROM course_versions WHERE id = v_cv_toe_old;
      INSERT INTO course_chapters(course_version_id, position, title, pass_threshold, exam_code)
      SELECT v_cv_toe_new, position, title, pass_threshold, exam_code FROM course_chapters WHERE course_version_id = v_cv_toe_old;
      INSERT INTO course_lessons(course_version_id, chapter_position, position, kind, ref_id, title, exam_code)
      SELECT v_cv_toe_new, chapter_position, position, kind, ref_id, title, exam_code FROM course_lessons WHERE course_version_id = v_cv_toe_old;
      INSERT INTO course_lessons(course_version_id, chapter_position, position, kind, ref_id, title, exam_code)
      VALUES (v_cv_toe_new, 1, 3, 'LESSON', v_toe_lesson_v, 'Bài 3: Thực chiến Đa dạng bài tập TOEIC Format Mới (Live DB)', 'TOEIC');
      UPDATE course_versions SET status = 'ARCHIVED' WHERE id = v_cv_toe_old;
      UPDATE course_versions SET status = 'IN_REVIEW' WHERE id = v_cv_toe_new;
      UPDATE course_versions SET status = 'PUBLISHED' WHERE id = v_cv_toe_new;
    END IF;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE id = v_iel_lesson_v) THEN
    v_iel_lesson := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_iel_lesson, 'IELTS', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES (v_iel_lesson_v, v_iel_lesson, 'IELTS', 1, 'DRAFT',
      'Thực chiến Đa tương tác IELTS Reading (True/False/NG, Gap Completion, Matching & Flow-Chart Ordering)',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Chinh phục 4 kiểu tương tác cốt lõi của IELTS Academic Reading'),
        jsonb_build_object('type', 'paragraph', 'text', 'Đoạn văn mẫu (Sponge Cities & Solar Desalination): Permeable brick streets in Rotterdam absorb up to 70% of summer cloudbursts. Avoided flood-damage claims outweigh build costs within six years. In solar desalination: (1) seawater passes through a coarse intake mesh, (2) solar collectors heat the brine in vacuum chambers, (3) rising water vapour cools against angled titanium condenser plates, and (4) condensed freshwater flows into storage tanks.'),
        jsonb_build_object('type', 'callout', 'kind', 'trap', 'text', 'Bẫy T/F/NG vs Y/N/NG: Luôn phân biệt thông tin trái ngược hoàn toàn (FALSE/NO) với thông tin không hề được nhắc tới (NOT GIVEN).'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000021'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000027'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000026'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000031')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES
      (v_iel_lesson_v, 'IELTS_R_IDENTIFYING_INFORMATION', 'IELTS'),
      (v_iel_lesson_v, 'IELTS_R_SENTENCE_COMPLETION', 'IELTS'),
      (v_iel_lesson_v, 'IELTS_R_MATCHING_SENTENCE_ENDINGS', 'IELTS'),
      (v_iel_lesson_v, 'IELTS_R_FLOW_CHART_ORDERING', 'IELTS');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = v_iel_lesson_v;
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = v_iel_lesson_v;

    -- Publish upgraded course_version for IEL700 containing this multi-kind interactive lesson
    SELECT id INTO v_c_iel FROM courses WHERE code = 'IEL700' LIMIT 1;
    SELECT id INTO v_cv_iel_old FROM course_versions WHERE course_id = v_c_iel AND status = 'PUBLISHED' LIMIT 1;
    IF v_c_iel IS NOT NULL AND v_cv_iel_old IS NOT NULL THEN
      SELECT COALESCE(MAX(version_no), 1) + 1 INTO v_next_ver FROM course_versions WHERE course_id = v_c_iel;
      v_cv_iel_new := gen_random_uuid();
      INSERT INTO course_versions(id, course_id, exam_code, version_no, status, title, description, author_display, unlock_rule, created_by)
      SELECT v_cv_iel_new, course_id, exam_code, v_next_ver, 'DRAFT', title, description, author_display, 'FREE', created_by
        FROM course_versions WHERE id = v_cv_iel_old;
      INSERT INTO course_chapters(course_version_id, position, title, pass_threshold, exam_code)
      SELECT v_cv_iel_new, position, title, pass_threshold, exam_code FROM course_chapters WHERE course_version_id = v_cv_iel_old;
      INSERT INTO course_lessons(course_version_id, chapter_position, position, kind, ref_id, title, exam_code)
      SELECT v_cv_iel_new, chapter_position, position, kind, ref_id, title, exam_code FROM course_lessons WHERE course_version_id = v_cv_iel_old;
      INSERT INTO course_lessons(course_version_id, chapter_position, position, kind, ref_id, title, exam_code)
      VALUES (v_cv_iel_new, 1, 2, 'LESSON', v_iel_lesson_v, 'Bài 2: Thực chiến Đa tương tác Reading (T/F/NG, Điền từ, Ghép nối & Sắp xếp)', 'IELTS');
      UPDATE course_versions SET status = 'ARCHIVED' WHERE id = v_cv_iel_old;
      UPDATE course_versions SET status = 'IN_REVIEW' WHERE id = v_cv_iel_new;
      UPDATE course_versions SET status = 'PUBLISHED' WHERE id = v_cv_iel_new;
    END IF;
  END IF;

  RAISE NOTICE 'Đã nạp thành công đủ 37/37 loại bài tập TOEIC & IELTS cùng bài giảng đa tương tác vào PostgreSQL!';
END $$;

-- ==============================================================================
-- 9. MỞ RỘNG KHO BÀI TẬP LÊN ĐỦ 6 HỆ THỐNG KỲ THI & 90/90 DẠNG BÀI KHẢO THÍ
--    (TOEIC 13 + TOEIC_SW 8 + IELTS 27 + TOEFL iBT 18 + VSTEP 12 + APTIS ESOL 12)
--    + 4 KHÓA HỌC CHÍNH THỨC MỚI (TOESW1, TFL100, VSTB20, APT160 -> TỔNG 8 KHÓA)
-- ==============================================================================
DO $$
DECLARE
  v_admin_id uuid;
  v_author_id uuid;
  v_reviewer_id uuid;
  v_teacher_id uuid;
  v_learner_id uuid;
  v_order_id uuid;
  v_l_sw uuid; v_lv_sw uuid := '44444444-1111-4000-8000-000000000003';
  v_l_tfl uuid; v_lv_tfl uuid := '44444444-1111-4000-8000-000000000004';
  v_l_vst uuid; v_lv_vst uuid := '44444444-1111-4000-8000-000000000005';
  v_l_apt uuid; v_lv_apt uuid := '44444444-1111-4000-8000-000000000006';
  v_c_sw uuid; v_cv_sw uuid;
  v_c_tfl uuid; v_cv_tfl uuid;
  v_c_vst uuid; v_cv_vst uuid;
  v_c_apt uuid; v_cv_apt uuid;
BEGIN
  SELECT id INTO v_admin_id FROM users WHERE email = 'admin@english9x.vn';
  SELECT id INTO v_author_id FROM users WHERE email = 'author@english9x.vn';
  SELECT id INTO v_reviewer_id FROM users WHERE email = 'reviewer@english9x.vn';
  SELECT id INTO v_teacher_id FROM users WHERE email = 'teacher@english9x.vn';
  SELECT id INTO v_learner_id FROM users WHERE email = 'hocvien@english9x.vn';
  IF v_author_id IS NULL THEN v_author_id := v_admin_id; END IF;
  IF v_admin_id IS NULL THEN SELECT id INTO v_admin_id FROM users ORDER BY created_at LIMIT 1; v_author_id := v_admin_id; END IF;
  IF v_author_id IS NULL THEN RETURN; END IF;

  -- 9.1 Cấp quyền AUTHOR / REVIEWER / TEACHER cho đủ 6 kỳ thi
  FOR i IN 1..1 LOOP
    IF v_author_id IS NOT NULL THEN
      INSERT INTO role_grants(user_id, org_id, exam_code, role) VALUES
        (v_author_id, NULL, 'TOEIC_SW', 'AUTHOR'), (v_author_id, NULL, 'TOEFL', 'AUTHOR'),
        (v_author_id, NULL, 'VSTEP', 'AUTHOR'),    (v_author_id, NULL, 'APTIS', 'AUTHOR')
      ON CONFLICT DO NOTHING;
    END IF;
    IF v_reviewer_id IS NOT NULL THEN
      INSERT INTO role_grants(user_id, org_id, exam_code, role) VALUES
        (v_reviewer_id, NULL, 'TOEIC_SW', 'REVIEWER'), (v_reviewer_id, NULL, 'TOEFL', 'REVIEWER'),
        (v_reviewer_id, NULL, 'VSTEP', 'REVIEWER'),    (v_reviewer_id, NULL, 'APTIS', 'REVIEWER')
      ON CONFLICT DO NOTHING;
    END IF;
    IF v_teacher_id IS NOT NULL THEN
      INSERT INTO role_grants(user_id, org_id, exam_code, role) VALUES
        (v_teacher_id, NULL, 'TOEIC_SW', 'TEACHER'), (v_teacher_id, NULL, 'TOEFL', 'TEACHER'),
        (v_teacher_id, NULL, 'VSTEP', 'TEACHER'),    (v_teacher_id, NULL, 'APTIS', 'TEACHER')
      ON CONFLICT DO NOTHING;
    END IF;
  END LOOP;

  -- 9.2 Media Assets cho TOEIC Graphic, TOEIC_SW, TOEFL, VSTEP, APTIS
  INSERT INTO media_assets(id, owner_org_id, exam_code, kind, mime_type, size_bytes, duration_ms, original_filename, uploaded_by) VALUES
    ('11111111-2222-4333-8444-000000000007', NULL, 'TOEIC',    'IMAGE', 'image/png',  19800, NULL, 'toeic-p3-p4-quarterly-graphic.png', v_author_id),
    ('11111111-2222-4333-8444-000000000008',   NULL, 'TOEIC_SW', 'IMAGE', 'image/png',  18400, NULL, 'toeic-sw-workspace-photo.png',      v_author_id),
    ('11111111-2222-4333-8444-000000000009',   NULL, 'TOEFL',    'AUDIO', 'audio/mpeg', 20100, 2500, 'toefl-ibt-lecture-audio.mp3',       v_author_id),
    ('11111111-2222-4333-8444-000000000010',   NULL, 'VSTEP',    'AUDIO', 'audio/mpeg', 20100, 2500, 'vstep-listening-audio.mp3',         v_author_id),
    ('11111111-2222-4333-8444-000000000011',   NULL, 'APTIS',    'AUDIO', 'audio/mpeg', 20100, 2500, 'aptis-esol-listening.mp3',          v_author_id),
    ('11111111-2222-4333-8444-000000000012',     NULL, 'APTIS',    'IMAGE', 'image/png',  18400, NULL, 'aptis-speaking-studio.png',         v_author_id)
  ON CONFLICT (id) DO NOTHING;

  -- 9.3 Stimulus Reading Passages cho TOEFL iBT, VSTEP B1-C1, Aptis ESOL
  IF NOT EXISTS (SELECT 1 FROM question_groups WHERE id = '33333333-0000-4000-8000-000000000006') THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('33333333-0000-4000-8000-000000000006', NULL, 'TOEFL', v_author_id);
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES ('33333333-1111-4000-8000-000000000006', '33333333-0000-4000-8000-000000000006', NULL, 'TOEFL', 1, 'DRAFT', '{"title":"TOEFL iBT Academic Passage: Deep-Sea Hydrothermal Vents & Chemosynthesis","instructions":"Read the academic passage carefully and answer the TOEFL iBT Reading questions.","passage":"Paragraph 1 — Prior to 1977, marine biologists widely assumed that all complex ecosystems ultimately depended on solar energy captured through photosynthesis. [A] Sunlight penetrates no deeper than roughly 200 meters in open ocean waters, leaving the abyssal seafloor cold and pitch-black. [B] Consequently, researchers expected deep-ocean trenches to support only sparse scavengers feeding on organic detritus drifting downward from surface layers. [C] The discovery of hydrothermal vents along the Galápagos Rift overturned this paradigm overnight. [D]\n\nParagraph 2 — Surrounding superheated mineral plumes, scientists observed dense colonies of giant tube worms, clams, and blind shrimp thriving without a trace of sunlight. Instead of photosynthesis, the base of this food web relies on chemosynthetic bacteria that oxidize hydrogen sulfide dissolved in vent fluids to synthesize organic carbon compounds. Notwithstanding initial skepticism from traditional ecologists, isotopic analyses rapidly confirmed that vent symbioses operate independently of surface productivity.\n\nParagraph 3 — Contrastingly, cold-seep communities along continental margins utilize methane rather than superheated sulfide plumes, growing far more slowly over centuries while hydrothermal chimneys collapse and reform within decades."}'::jsonb, '{}'::jsonb, v_author_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM question_groups WHERE id = '33333333-0000-4000-8000-000000000007') THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('33333333-0000-4000-8000-000000000007', NULL, 'VSTEP', v_author_id);
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES ('33333333-1111-4000-8000-000000000007', '33333333-0000-4000-8000-000000000007', NULL, 'VSTEP', 1, 'DRAFT', '{"title":"VSTEP Reading Passage (B1–B2–C1): Mangrove Co-Management in the Mekong Delta","instructions":"Read the passage and answer the VSTEP Reading comprehension questions.","passage":"Paragraph 1 — Stretching across Vietnam’s southern coastline, mangrove forests form an indispensable ecological shield against tropical storm surges and saltwater intrusion. During the late twentieth century, rapid expansion of intensive shrimp ponds cleared nearly half of these coastal buffers. [A] Without tangled prop roots to trap river sediment, tidal erosion accelerated dramatically along vulnerable dykes. [B]\n\nParagraph 2 — Over the past decade, provinces such as Tra Vinh and Ca Mau have pioneered integrated mangrove-aquaculture models. Under co-management charters, coastal households maintain at least 60 percent forest canopy across their allotted plots while raising organic black-tiger shrimp in shaded channels beneath the trees. Fallen mangrove leaves nourish microorganisms that naturally feed the crustaceans, eliminating expensive synthetic feed. Because they earn a price premium from eco-certified exporters, participating families protect mature trees vigilantly. [C] Satellite monitoring confirms that participating communes achieved a 24 percent rebound in dense canopy cover within eight years. [D]"}'::jsonb, '{}'::jsonb, v_author_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM question_groups WHERE id = '33333333-0000-4000-8000-000000000008') THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('33333333-0000-4000-8000-000000000008', NULL, 'APTIS', v_author_id);
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES ('33333333-1111-4000-8000-000000000008', '33333333-0000-4000-8000-000000000008', NULL, 'APTIS', 1, 'DRAFT', '{"title":"Aptis ESOL Multi-Speaker Forum: City-Centre Car-Free Weekends","instructions":"Read the four residents’ viewpoints on closing downtown avenues to cars on Sundays.","passage":"Speaker A (Maya, Café Owner): At first I panicked that regular customers wouldn’t find parking, yet foot traffic outside my bakery jumped 35% once families started strolling down the boulevard.\n\nSpeaker B (Liam, Night-Shift Nurse): While pedestrian plazas look lovely, suburban bus connections on Sunday mornings remain infrequent, adding twenty minutes to my hospital commute.\n\nSpeaker C (Oanh, Urban Planner): Air-quality sensors recorded a 42% drop in nitrogen dioxide every car-free Sunday, proving temporary street closures deliver immediate public-health gains.\n\nSpeaker D (Tariq, Delivery Driver): Loading zones on side streets fill up by 8 a.m., so couriers need dedicated micro-hub passes if the council plans to make the scheme permanent."}'::jsonb, '{}'::jsonb, v_author_id);
  END IF;

  -- 9.4 Nạp 53 dạng bài tập mới (#38 .. #90 -> nâng tổng kho thực hành lên 90/90 dạng bài)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000038', NULL, 'TOEIC', 'TOEIC_P3_GRAPHIC', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000038', '22222222-aaaa-4000-8000-000000000038', NULL, 'TOEIC', 'TOEIC_P3_GRAPHIC', 1, 'PUBLISHED', '{"imageMediaId":"11111111-2222-4333-8444-000000000007","audioMediaId":"11111111-2222-4333-8444-000000000002","stem":"Look at the graphic. Which quarterly bar in the chart are the speakers reviewing for budget reallocation?","options":[{"key":"A","text":"Q1 — Indigo Column (18% share)"},{"key":"B","text":"Q2 — Violet Column (26% share)"},{"key":"C","text":"Q4 — Emerald Column (38% share)"},{"key":"D","text":"Q5 — Berry-Rose Column (45% share)"}]}'::jsonb, '{"slots":[["C"]],"transcript":"M: Look at our renewable-sourcing chart—we jumped to 38 percent right before year-end. W: Yes, that green fourth bar exceeded our target, so let’s shift remaining grant funds to battery storage."}'::jsonb, 'Người đàn ông nhắc tới mức 38% và người phụ nữ xác nhận "that green fourth bar" → khớp với cột màu xanh ngọc thứ 4 (đáp án C).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000039', NULL, 'TOEIC', 'TOEIC_P4_GRAPHIC', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000039', '22222222-aaaa-4000-8000-000000000039', NULL, 'TOEIC', 'TOEIC_P4_GRAPHIC', 1, 'PUBLISHED', '{"imageMediaId":"11111111-2222-4333-8444-000000000007","audioMediaId":"11111111-2222-4333-8444-000000000002","stem":"Look at the graphic. Which performance tier did the Da Nang branch reach this month?","options":[{"key":"A","text":"Tier 1 — Starter (Indigo bar)"},{"key":"B","text":"Tier 3 — Growth (Sky-Blue bar)"},{"key":"C","text":"Tier 4 — Premier (Emerald bar)"},{"key":"D","text":"Tier 5 — Flagship Peak (Tallest Rose bar)"}]}'::jsonb, '{"slots":[["D"]],"transcript":"Speaker: Congratulations to our Da Nang logistics team! As you can see on the slide, their on-time delivery score hit the highest bar on the far right, placing them in our Flagship Peak tier."}'::jsonb, 'Diễn giả chỉ rõ "hit the highest bar on the far right" (cột cao nhất bên phải màu hồng đậm) → Tier 5 Flagship Peak (D).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000040', NULL, 'IELTS', 'IELTS_R_SUMMARY_COMPLETION_FROM_LIST', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000040', '22222222-aaaa-4000-8000-000000000040', NULL, 'IELTS', 'IELTS_R_SUMMARY_COMPLETION_FROM_LIST', 1, 'PUBLISHED', '{"instruction":"Complete the summary on Urban Sponge Cities using the list of words (A–F) in the box below.","items":[{"text":"31. Permeable brick avenues in Rotterdam substantially reduced stormwater ___."},{"text":"32. Thermal surveys in Osaka confirmed that dense tree canopies curbed summer cooling ___."},{"text":"33. Municipal audits concluded that green drainage represents a highly ___ civic investment."}],"choices":[{"key":"A","text":"runoff"},{"key":"B","text":"consumption"},{"key":"C","text":"reckless"},{"key":"D","text":"prudent"},{"key":"E","text":"desalination"},{"key":"F","text":"scarcity"}]}'::jsonb, '{"slots":[["A"],["B"],["D"]]}'::jsonb, 'Dạng Summary Completion with Word Box kiểm tra từ loại + từ đồng nghĩa: stormwater runoff (A), cooling consumption = demand (B), prudent investment (D).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000041', NULL, 'TOEIC_SW', 'TOEIC_SW_S_READ_ALOUD', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000041', '22222222-aaaa-4000-8000-000000000041', NULL, 'TOEIC_SW', 'TOEIC_SW_S_READ_ALOUD', 1, 'PUBLISHED', '{"topic":"TOEIC Speaking Q1–2: Airport Express Shuttle Announcement","readingText":"Attention passengers: Express Shuttle 402 to Terminal B will depart from Curbside Bay 3 in five minutes. Please keep your boarding pass handy, place oversized luggage on the lower rack, and watch your step while boarding.","prepareSeconds":45,"speakSeconds":45}'::jsonb, '{"sampleAnswer":"Đọc rõ ràng với nhịp ngắt nghỉ tại dấu phẩy, nhấn trọng âm thông tin (Express Shuttle 402, Terminal B, Curbside Bay 3, five minutes) và lên giọng tự nhiên ở chuỗi liệt kê."}'::jsonb, 'Tiêu chí chấm ETS Read Aloud (0–3 điểm): Phát âm chuẩn âm cuối (-s/-ed), nối âm mượt và ngữ điệu lên-xuống đúng cấu trúc danh sách.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000042', NULL, 'TOEIC_SW', 'TOEIC_SW_S_DESCRIBE_PICTURE', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000042', '22222222-aaaa-4000-8000-000000000042', NULL, 'TOEIC_SW', 'TOEIC_SW_S_DESCRIBE_PICTURE', 1, 'PUBLISHED', '{"imageMediaId":"11111111-2222-4333-8444-000000000008","topic":"TOEIC Speaking Q3–4: Describe the workspace scene in detail within 30 seconds.","prepareSeconds":45,"speakSeconds":30}'::jsonb, '{"sampleAnswer":"This picture was taken in a bright modern analytics office. On the left, a large indigo presentation screen displays project metrics, while on the right a green collaborative board highlights team milestones. Overall, the workspace looks organized and productive."}'::jsonb, 'Khung 4 câu ăn trọn điểm Q3–4: (1) Bối cảnh tổng quan → (2) Chi tiết bên trái/trung tâm → (3) Chi tiết bên phải/phía sau → (4) Nhận xét không khí chung.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000043', NULL, 'TOEIC_SW', 'TOEIC_SW_S_RESPOND_QUESTIONS', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000043', '22222222-aaaa-4000-8000-000000000043', NULL, 'TOEIC_SW', 'TOEIC_SW_S_RESPOND_QUESTIONS', 1, 'PUBLISHED', '{"topic":"TOEIC Speaking Q5–7: Telephone Survey on Hybrid Work Tools","questions":["Q5 (15s): How often do you participate in video meetings during a typical week, and with whom?","Q6 (15s): What feature do you find most helpful when collaborating online?","Q7 (30s): Would you prefer instant messaging or scheduled video calls for urgent project updates? Why?"]}'::jsonb, '{"sampleAnswer":"For urgent updates, I strongly prefer instant messaging with a tagged thread. First, team members see written action items immediately without waiting for everyone to join a call. Second, a searchable message log prevents misunderstandings about deadlines."}'::jsonb, 'Q5–7 không có thời gian chuẩn bị trước: Mở đầu trả lời trực diện ngay giây đầu tiên, sau đó nêu 1–2 lý do ngắn gọn.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000044', NULL, 'TOEIC_SW', 'TOEIC_SW_S_PROPOSE_USING_INFO', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000044', '22222222-aaaa-4000-8000-000000000044', NULL, 'TOEIC_SW', 'TOEIC_SW_S_PROPOSE_USING_INFO', 1, 'PUBLISHED', '{"referenceSchedule":"=== Asia Fintech Forum — Friday Schedule (Grand Lotus Center) ===\n• 09:00 – 10:15 | Keynote: Cross-Border QR Payments | Speaker: Dr. Minh Le | Ballroom A\n• 10:30 – 11:45 | Workshop: Fraud Detection AI | Speaker: Ms. Clara Tan | Room 204 *(Moved from Room 108)*\n• 13:30 – 15:00 | Panel: Green Digital Banking | Registration Fee: Included with Standard Pass","topic":"TOEIC Speaking Q8–10: Answer three questions from an attendee calling the registration desk.","questions":["Q8 (15s): Who is delivering the morning keynote, and when does it start?","Q9 (15s): My printed flyer says the Fraud Detection AI workshop is in Room 108. Is that still accurate?","Q10 (30s): Could you summarize all sessions related to payments or digital banking on Friday?"]}'::jsonb, '{"sampleAnswer":"Q9: Actually, there has been a room change—Ms. Clara Tan’s Fraud Detection AI workshop at 10:30 has been moved from Room 108 to Room 204. Q10: There are two relevant sessions: at 9:00 a.m. Dr. Minh Le presents Cross-Border QR Payments in Ballroom A, and at 1:30 p.m. we have the Green Digital Banking panel, which is included in your Standard Pass."}'::jsonb, 'Chú ý dấu hoa thị (*Moved from Room 108*) trong Q9 — đây là bẫy bắt buộc phải đính chính lịch trình trên đề thi ETS thật!', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000045', NULL, 'TOEIC_SW', 'TOEIC_SW_S_EXPRESS_OPINION', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000045', '22222222-aaaa-4000-8000-000000000045', NULL, 'TOEIC_SW', 'TOEIC_SW_S_EXPRESS_OPINION', 1, 'PUBLISHED', '{"topic":"TOEIC Speaking Q11: Do you agree or disagree that companies should reimburse employees for professional online courses?","bulletPoints":["impact on technical skill upgrades and innovation","employee loyalty and reduced recruitment costs","specific example from modern workplaces"],"prepareSeconds":45,"speakSeconds":60}'::jsonb, '{"sampleAnswer":"I completely agree that employers should subsidize professional online courses. First, technology evolves rapidly, so upskilling existing staff in cloud security or data analytics boosts team productivity immediately. Second, tuition sponsorship strengthens loyalty, which is far cheaper than recruiting external hires."}'::jsonb, 'Speaking Q11 (60 giây, hệ số điểm cao nhất): Nêu rõ lập trường trong 5 giây đầu + 2 luận điểm có từ nối (First, Second, For instance) + câu kết.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000046', NULL, 'TOEIC_SW', 'TOEIC_SW_W_PICTURE_SENTENCE', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000046', '22222222-aaaa-4000-8000-000000000046', NULL, 'TOEIC_SW', 'TOEIC_SW_W_PICTURE_SENTENCE', 1, 'PUBLISHED', '{"imageMediaId":"11111111-2222-4333-8444-000000000008","keywords":["present","while"],"prompt":"TOEIC Writing Q1–5: Write ONE grammatically complete sentence about the workspace graphic using BOTH required words (you may change verb tenses).","minWords":8}'::jsonb, '{"sampleAnswer":"The project lead is presenting quarterly performance metrics on the wide indigo display while her colleagues review the milestone board."}'::jsonb, 'Tiêu chí 3/3 điểm TOEIC Writing Q1–5: Dùng đủ cả 2 từ khoá ("present" + "while"), đúng ngữ pháp câu phức và sát nội dung bức ảnh.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000047', NULL, 'TOEIC_SW', 'TOEIC_SW_W_EMAIL_RESPONSE', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000047', '22222222-aaaa-4000-8000-000000000047', NULL, 'TOEIC_SW', 'TOEIC_SW_W_EMAIL_RESPONSE', 1, 'PUBLISHED', '{"receivedEmail":"From: K. Watanabe, Operations Director <kwatanabe@pacificretail.jp>\nTo: Customer Onboarding Team\nSubject: Staff Training for Inventory Scanner App\n\nHello, Our 35 warehouse supervisors will switch to your cloud scanner app on June 1. Could you let us know what training options you offer and confirm how technical issues are handled on weekends?","prompt":"TOEIC Writing Q6–7: Respond to the email as a Customer Onboarding Specialist. In your email, give TWO training options, explain weekend support coverage, and ask ONE question about their hardware devices.","minWords":80}'::jsonb, '{"sampleAnswer":"Dear Mr. Watanabe,\n\nThank you for choosing our cloud inventory platform for your June 1 rollout. To prepare your 35 supervisors, we offer both a live two-hour interactive webinar and self-paced video modules with sandbox exercises.\n\nRegarding weekend operations, our 24/7 priority helpdesk responds to live chat and phone tickets within fifteen minutes on Saturdays and Sundays. Could you please confirm whether your warehouses use Android handheld scanners or iOS tablets so we can pre-configure your installer package?\n\nBest regards,\nMinh Pham\nCustomer Onboarding Specialist"}'::jsonb, 'TOEIC Writing Q6–7 (thang 0–4): Bắt buộc hoàn thành đủ 3 yêu cầu trong đề (2 hình thức đào tạo + hỗ trợ cuối tuần + 1 câu hỏi về thiết bị).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000048', NULL, 'TOEIC_SW', 'TOEIC_SW_W_OPINION_ESSAY', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000048', '22222222-aaaa-4000-8000-000000000048', NULL, 'TOEIC_SW', 'TOEIC_SW_W_OPINION_ESSAY', 1, 'PUBLISHED', '{"prompt":"TOEIC Writing Q8 (Opinion Essay): Some managers believe team meetings should be held every morning, whereas others prefer weekly check-ins combined with written daily status updates. Which approach do you prefer? Support your opinion with specific reasons and examples.","minWords":250}'::jsonb, '{"sampleAnswer":"In fast-moving modern organizations, communication cadence directly shapes deep-work productivity. While daily morning meetings can foster camaraderie, I strongly prefer holding one focused weekly strategy meeting supplemented by concise asynchronous written updates each morning.\n\nFirst, uninterrupted morning blocks are essential for complex analytical work. Software engineers, financial analysts, and designers produce their highest-quality output during ninety-minute stretches of deep concentration. Mandatory daily calls fragment the morning schedule and often devolve into repetitive status recitations affecting twenty people when only two need to collaborate.\n\nSecond, written daily check-ins create a transparent, searchable record across time zones. When team members post three bullet points—yesterday’s progress, today’s priority, and any blockers—colleagues can scan the thread in two minutes and offer targeted assistance immediately. Our product division adopted this hybrid rhythm last year and cut total meeting hours by forty percent while shipping releases two weeks ahead of schedule.\n\nIn conclusion, combining weekly live alignment with brief daily written updates respects employees’ focus while maintaining full operational clarity."}'::jsonb, 'TOEIC Writing Q8 yêu cầu tối thiểu 300 từ ở mức điểm tối đa (5/5), lập luận mạch lạc 4 đoạn với ví dụ công sở cụ thể.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000049', NULL, 'TOEFL', 'TOEFL_R_FACTUAL_DETAIL', '33333333-0000-4000-8000-000000000006', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000049', '22222222-aaaa-4000-8000-000000000049', NULL, 'TOEFL', 'TOEFL_R_FACTUAL_DETAIL', 1, 'PUBLISHED', '{"stem":"According to Paragraph 2, how do chemosynthetic bacteria at hydrothermal vents produce organic carbon compounds?","options":[{"key":"A","text":"By absorbing faint ultraviolet rays filtering from surface waters"},{"key":"B","text":"By oxidizing hydrogen sulfide present in superheated vent fluids"},{"key":"C","text":"By decomposing sunken wooden shipwrecks on the abyssal plain"},{"key":"D","text":"By consuming blind shrimp larvae near volcanic craters"}]}'::jsonb, '{"slots":[["B"]]}'::jsonb, 'Paragraph 2 nêu trực tiếp: "chemosynthetic bacteria that oxidize hydrogen sulfide dissolved in vent fluids to synthesize organic carbon compounds" → B.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000050', NULL, 'TOEFL', 'TOEFL_R_VOCABULARY', '33333333-0000-4000-8000-000000000006', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000050', '22222222-aaaa-4000-8000-000000000050', NULL, 'TOEFL', 'TOEFL_R_VOCABULARY', 1, 'PUBLISHED', '{"targetWord":"sparse","stem":"The word \"sparse\" in Paragraph 1 is closest in meaning to:","options":[{"key":"A","text":"aggressive"},{"key":"B","text":"thinly scattered"},{"key":"C","text":"bioluminescent"},{"key":"D","text":"rapidly multiplying"}]}'::jsonb, '{"slots":[["B"]]}'::jsonb, '"sparse scavengers" = sinh vật ăn xác thưa thớt, rải rác ("thinly scattered") do thiếu ánh sáng mặt trời dưới đáy biển sâu.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000051', NULL, 'TOEFL', 'TOEFL_R_INFERENCE_PURPOSE', '33333333-0000-4000-8000-000000000006', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000051', '22222222-aaaa-4000-8000-000000000051', NULL, 'TOEFL', 'TOEFL_R_INFERENCE_PURPOSE', 1, 'PUBLISHED', '{"stem":"Why does the author mention \"isotopic analyses\" at the end of Paragraph 2?","options":[{"key":"A","text":"To explain how oceanographers measure the age of basalt rocks"},{"key":"B","text":"To provide empirical proof overcoming early doubts that vent ecosystems are independent of sunlight"},{"key":"C","text":"To argue that cold seeps are older than hydrothermal vents"},{"key":"D","text":"To show that giant tube worms migrate toward shallower reefs in summer"}]}'::jsonb, '{"slots":[["B"]]}'::jsonb, 'Câu văn nối trực tiếp "Notwithstanding initial skepticism... isotopic analyses rapidly confirmed that vent symbioses operate independently of surface productivity" → mục đích tu từ là cung cấp bằng chứng thực nghiệm xoá bỏ hoài nghi ban đầu (B).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000052', NULL, 'TOEFL', 'TOEFL_R_SENTENCE_SIMPLIFICATION', '33333333-0000-4000-8000-000000000006', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000052', '22222222-aaaa-4000-8000-000000000052', NULL, 'TOEFL', 'TOEFL_R_SENTENCE_SIMPLIFICATION', 1, 'PUBLISHED', '{"highlightedSentence":"Contrastingly, cold-seep communities along continental margins utilize methane rather than superheated sulfide plumes, growing far more slowly over centuries while hydrothermal chimneys collapse and reform within decades.","stem":"Which of the sentences below best expresses the essential information in the highlighted sentence in Paragraph 3?","options":[{"key":"A","text":"Unlike short-lived sulfide vents, methane-based cold-seep ecosystems develop gradually over hundreds of years."},{"key":"B","text":"Continental margins experience frequent volcanic collapses that destroy methane cold seeps every decade."},{"key":"C","text":"Hydrothermal chimneys produce both methane and hydrogen sulfide over several centuries."},{"key":"D","text":"Cold-seep organisms grow slowly because continental waters are warmer than rift zones."}]}'::jsonb, '{"slots":[["A"]]}'::jsonb, 'Câu A giữ trọn 2 mệnh đề đối lập cốt lõi (methane cold seeps phát triển chậm hàng thế kỷ >< sulfide vents sụp đổ/tái tạo trong vài thập kỷ) mà không thêm chi tiết sai.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000053', NULL, 'TOEFL', 'TOEFL_R_INSERT_TEXT', '33333333-0000-4000-8000-000000000006', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000053', '22222222-aaaa-4000-8000-000000000053', NULL, 'TOEFL', 'TOEFL_R_INSERT_TEXT', 1, 'PUBLISHED', '{"targetSentence":"Below this narrow photic zone, photosynthesis becomes biologically impossible.","stem":"Look at the four squares [A], [B], [C], and [D] in Paragraph 1 that indicate where the following sentence could be added. Where would the sentence best fit?","options":[{"key":"A","text":"Position [A]"},{"key":"B","text":"Position [B]"},{"key":"C","text":"Position [C]"},{"key":"D","text":"Position [D]"}]}'::jsonb, '{"slots":[["B"]]}'::jsonb, 'Cụm quy chiếu "Below this narrow photic zone" nối trực tiếp với câu trước [B] ("Sunlight penetrates no deeper than roughly 200 meters...") và dẫn tới hệ quả "Consequently..." ở câu sau [B]!', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000054', NULL, 'TOEFL', 'TOEFL_R_PROSE_SUMMARY', '33333333-0000-4000-8000-000000000006', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000054', '22222222-aaaa-4000-8000-000000000054', NULL, 'TOEFL', 'TOEFL_R_PROSE_SUMMARY', 1, 'PUBLISHED', '{"introductorySentence":"The 1977 exploration of the Galápagos Rift revealed thriving deep-sea ecosystems independent of solar energy.","stem":"Complete the summary by selecting the THREE answer choices that express the most important ideas in the passage.","selectCount":3,"options":[{"key":"A","text":"Before 1977, scientists believed the sunless ocean floor could sustain only minimal scavenger life."},{"key":"B","text":"Sunlight penetrates approximately 200 meters in clear tropical waters."},{"key":"C","text":"Chemosynthetic bacteria oxidize hydrogen sulfide to power dense communities of specialized vent organisms."},{"key":"D","text":"Blind shrimp lack the ocular pigments found in shallow coral-reef crustaceans."},{"key":"E","text":"Related deep-sea cold-seep habitats rely on methane and persist over much longer timescales than hydrothermal vents."},{"key":"F","text":"Galápagos expeditions used titanium submersibles built in Woods Hole."}]}'::jsonb, '{"slots":[["A","C","E"]]}'::jsonb, 'TOEFL Prose Summary (2 điểm): Chọn 3 luận điểm bao quát tương ứng 3 đoạn văn (A = đoạn 1, C = đoạn 2, E = đoạn 3); loại các chi tiết vụn vặt hoặc ngoại suy B, D, F.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000055', NULL, 'TOEFL', 'TOEFL_R_FILL_TABLE', '33333333-0000-4000-8000-000000000006', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000055', '22222222-aaaa-4000-8000-000000000055', NULL, 'TOEFL', 'TOEFL_R_FILL_TABLE', 1, 'PUBLISHED', '{"instruction":"Classify each ecosystem characteristic according to whether it describes Hydrothermal Vents or Cold Seeps.","items":[{"text":"Driven primarily by oxidation of superheated hydrogen sulfide plumes"},{"text":"Fueled by methane seepage along continental margins over centuries"},{"text":"Chimney habitats collapse and rebuild within a few decades"}],"choices":[{"key":"A","text":"Hydrothermal Vents"},{"key":"B","text":"Cold Seeps"}]}'::jsonb, '{"slots":[["A"],["B"],["A"]]}'::jsonb, 'Đối chiếu Paragraph 2 & 3: Sulfide nóng + chu kỳ vài thập kỷ thuộc Hydrothermal Vents (A); rò rỉ methane hàng thế kỷ thuộc Cold Seeps (B).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000056', NULL, 'TOEFL', 'TOEFL_L_GIST', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000056', '22222222-aaaa-4000-8000-000000000056', NULL, 'TOEFL', 'TOEFL_L_GIST', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000009","stem":"What is the main purpose of the astronomy lecture?","options":[{"key":"A","text":"To explain how transit photometry detects exoplanets and estimates their atmospheric composition"},{"key":"B","text":"To compare the ticket prices of public planetariums"},{"key":"C","text":"To biography the inventor of the seventeenth-century brass telescope"},{"key":"D","text":"To persuade students to switch majors from physics to geology"}]}'::jsonb, '{"slots":[["A"]],"transcript":"Professor: Today we’ll examine transit photometry—not only how a tiny dip in starlight reveals an orbiting exoplanet’s radius, but also how transmission spectroscopy lets us read water vapor and methane in its atmosphere."}'::jsonb, 'Ngay câu mở bài giảng, giáo sư nêu rõ trọng tâm kép của phương pháp transit photometry + phổ truyền qua khí quyển ngoại hành tinh → A.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000057', NULL, 'TOEFL', 'TOEFL_L_DETAIL', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000057', '22222222-aaaa-4000-8000-000000000057', NULL, 'TOEFL', 'TOEFL_L_DETAIL', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000009","stem":"According to the professor, which TWO factors make red-dwarf stars attractive targets for exoplanet surveys? Choose 2 answers.","selectCount":2,"options":[{"key":"A","text":"An Earth-sized planet blocks a larger fraction of a small red dwarf’s light."},{"key":"B","text":"Red dwarfs never emit solar flares."},{"key":"C","text":"Habitable-zone planets orbit much closer, producing frequent transits."},{"key":"D","text":"Red dwarfs are brighter than blue supergiants."}]}'::jsonb, '{"slots":[["A","C"]],"transcript":"Professor: Why focus on M-dwarf—red dwarf—stars? First, because the star itself is small, an Earth-sized world produces a deeper, easier-to-measure brightness dip. Second, its habitable zone sits close in, so a year lasts weeks rather than 365 days, giving us repeated transits fast."}'::jsonb, 'Giáo sư nêu rõ 2 lợi thế: độ sụt sáng tương đối lớn hơn (A) và chu kỳ quỹ đạo vùng sống được ngắn nên quan sát được nhiều lần đi ngang qua (C).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000058', NULL, 'TOEFL', 'TOEFL_L_FUNCTION_ATTITUDE', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000058', '22222222-aaaa-4000-8000-000000000058', NULL, 'TOEFL', 'TOEFL_L_FUNCTION_ATTITUDE', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000009","replayExcerpt":"Student: \"So one transit dip tells us the planet’s mass too?\" — Professor: \"Hold on—think about what a shadow actually measures.\"","stem":"Why does the professor say, \"Hold on—think about what a shadow actually measures\"?","options":[{"key":"A","text":"To praise the student for calculating orbital velocity"},{"key":"B","text":"To prompt the student to realize that transit depth indicates size (radius), not mass"},{"key":"C","text":"To announce that the projector bulb has burned out"},{"key":"D","text":"To postpone the question until next semester"}]}'::jsonb, '{"slots":[["B"]],"transcript":"Student: So one transit dip tells us the planet’s mass too? Professor: Hold on—think about what a shadow actually measures. A giant ball of cotton and a cannonball of the same diameter cast the exact same shadow! For mass, we still need radial-velocity wobble."}'::jsonb, 'Câu nhắc Socratic "hãy nghĩ xem cái bóng thực chất đo cái gì" nhằm giúp sinh viên tự nhận ra độ che sáng chỉ đo bán kính/kích thước chứ chưa đo được khối lượng (B).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000059', NULL, 'TOEFL', 'TOEFL_L_ORGANIZATION_CONNECTING', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000059', '22222222-aaaa-4000-8000-000000000059', NULL, 'TOEFL', 'TOEFL_L_ORGANIZATION_CONNECTING', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000009","instruction":"Match each exoplanet detection technique with the physical property it directly measures in the lecture.","items":[{"text":"Transit Photometry (starlight brightness dip)"},{"text":"Radial-Velocity Doppler Shift (stellar wobble)"},{"text":"Transmission Spectroscopy (filtered starlight wavelengths)"}],"choices":[{"key":"A","text":"Planetary radius / physical diameter"},{"key":"B","text":"Minimum planetary mass"},{"key":"C","text":"Atmospheric gas molecules"}]}'::jsonb, '{"slots":[["A"],["B"],["C"]],"transcript":"Professor: Let’s keep the toolkit straight: transit photometry gives you planetary radius; Doppler radial velocity gives you minimum mass; and combining filtered wavelengths in transmission spectroscopy reveals atmospheric gases."}'::jsonb, 'Transit → bán kính (A); Radial-velocity → khối lượng tối thiểu (B); Transmission spectroscopy → phân tử khí quyển (C).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000060', NULL, 'TOEFL', 'TOEFL_L_PROCESS_ORDERING', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000060', '22222222-aaaa-4000-8000-000000000060', NULL, 'TOEFL', 'TOEFL_L_PROCESS_ORDERING', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000009","instruction":"Arrange the four stages of Roman fresco painting in the exact order described by the art-history professor.","items":[{"key":"A","text":"Water-diluted mineral pigments are brushed onto the still-damp lime plaster."},{"key":"B","text":"A coarse scratch coat of sand and lime (arriccio) is troweled onto the brick wall."},{"key":"C","text":"As plaster dries, calcium hydroxide reacts with air to lock pigment into solid limestone."},{"key":"D","text":"A smooth final patch of fine plaster (intonaco) is laid for that single day’s painting."}]}'::jsonb, '{"slots":[["B"],["D"],["A"],["C"]],"transcript":"Professor: Buon fresco is pure chemistry. First, masons apply the rough arriccio base coat over brick. Next, each morning the artist lays only one day’s smooth intonaco patch. Third, while it’s still wet, mineral pigments go on. Finally, carbonation turns the drying surface into solid calcium carbonate crystal."}'::jsonb, 'Trình tự 4 bước vẽ bích hoạ Buon Fresco: Trát lớp nền nhám arriccio (B) → Trát lớp mịn intonaco trong ngày (D) → Vẽ màu khoáng khi vữa còn ướt (A) → Phản ứng cacbonat hoá khoá màu thành đá vôi (C).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000061', NULL, 'TOEFL', 'TOEFL_S_TASK1_INDEPENDENT', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000061', '22222222-aaaa-4000-8000-000000000061', NULL, 'TOEFL', 'TOEFL_S_TASK1_INDEPENDENT', 1, 'PUBLISHED', '{"topic":"TOEFL Speaking Task 1: When working on a university research assignment, do you prefer choosing your own topic freely or selecting from a short list approved by the professor?","questions":["State your preference clearly and support it with specific reasons and examples."],"prepareSeconds":15,"speakSeconds":45}'::jsonb, '{"sampleAnswer":"I prefer selecting from a short list curated by the professor. First, vetted topics guarantee sufficient peer-reviewed sources exist, saving days of dead-end library searches. For example, in my urban economics seminar last term, picking from Dr. Lin’s list let me dive straight into municipal transit data and craft a much deeper analysis."}'::jsonb, 'TOEFL Speaking Task 1 (15s chuẩn bị / 45s nói): Chốt lựa chọn ngay giây thứ 3 + 1 lý do sắc bén kèm ví dụ cá nhân ngắn gọn.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000062', NULL, 'TOEFL', 'TOEFL_S_TASK2_CAMPUS', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000062', '22222222-aaaa-4000-8000-000000000062', NULL, 'TOEFL', 'TOEFL_S_TASK2_CAMPUS', 1, 'PUBLISHED', '{"campusAnnouncement":"Campus Dining Notice: Starting next semester, Oakridge University will eliminate disposable paper coffee cups across all campus cafés; students must bring a reusable mug or pay a $2 refundable smart-cup deposit.","dialogueSummary":"In the conversation, the male student strongly supports the policy: (1) campus trash bins overflow with thousands of non-recyclable plastic-lined cups daily, and (2) tap-to-return stations outside lecture halls refund the $2 deposit onto student ID cards instantly.","topic":"State the man’s opinion about the campus dining policy and explain the reasons he gives for holding that opinion.","prepareSeconds":30,"speakSeconds":60}'::jsonb, '{"sampleAnswer":"The university plans to phase out disposable coffee cups in favor of reusable mugs or a refundable two-dollar smart cup. The man strongly endorses this change. First, he points out that plastic-lined paper cups cannot be recycled and currently overflow campus bins. Second, he explains that automated return kiosks outside lecture buildings credit the deposit back onto student IDs in seconds, keeping the system convenient."}'::jsonb, 'Task 2 Integrated Campus (60s): Tóm tắt thông báo trong 10–12 giây đầu, dành 45 giây tập trung vào 2 lập luận của sinh viên trong đoạn hội thoại.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000063', NULL, 'TOEFL', 'TOEFL_S_TASK3_ACADEMIC_CONCEPT', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000063', '22222222-aaaa-4000-8000-000000000063', NULL, 'TOEFL', 'TOEFL_S_TASK3_ACADEMIC_CONCEPT', 1, 'PUBLISHED', '{"academicDefinition":"Ecology — Ecological Facilitation (Nurse Plants): In harsh environments, established adult plants modify micro-habitats in ways that help vulnerable seedlings of other species survive.","lectureExample":"Professor’s Example: In the Sonoran Desert, young saguaro cactus sprouts die quickly under direct sun and freezing nights, but seeds germinating beneath the shade canopy of mature palo verde trees survive both temperature extremes and hungry rodents.","topic":"Using the saguaro cactus and palo verde example from the lecture, explain the concept of ecological facilitation.","prepareSeconds":30,"speakSeconds":60}'::jsonb, '{"sampleAnswer":"Ecological facilitation occurs when mature nurse plants create protective micro-climates for fragile seedlings of another species. The professor illustrates this with saguaro cacti in the Sonoran Desert. Exposed saguaro sprouts perish from scorching sun and frost, whereas seedlings growing beneath mature palo verde trees are shaded from heat, insulated at night, and hidden from seed-eating rodents until they establish deep roots."}'::jsonb, 'Task 3 Integrated Concept: Định nghĩa khái niệm học thuật trong 1–2 câu, sau đó ánh xạ chi tiết ví dụ thực nghiệm của giáo sư vào định nghĩa đó.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000064', NULL, 'TOEFL', 'TOEFL_S_TASK4_LECTURE_SUMMARY', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000064', '22222222-aaaa-4000-8000-000000000064', NULL, 'TOEFL', 'TOEFL_S_TASK4_LECTURE_SUMMARY', 1, 'PUBLISHED', '{"lectureOutline":"Industrial Design Lecture — Two Psychological Principles of Everyday Affordances:\n1. Visual Signifiers (e.g., a flat metal plate on a door signals \"push,\" whereas a vertical handle signals \"pull\" without text labels).\n2. Physical Constraints (e.g., asymmetrical USB or SIM-card notches physically prevent users from inserting components backward).","topic":"Using the points and examples from the lecture, explain two ways industrial designers prevent user error.","prepareSeconds":20,"speakSeconds":60}'::jsonb, '{"sampleAnswer":"The professor explains two design techniques that guide intuitive product use without manuals. The first is visual signifiers, where form communicates action—for instance, a flat door plate naturally cues pushing while a raised handle cues pulling. The second is physical constraints, such as an asymmetrically notched SIM card that fits into its tray in only one orientation, preventing damage."}'::jsonb, 'Task 4 Lecture Summary (20s chuẩn bị / 60s nói): Chia đều 25 giây cho nhánh 1 + ví dụ và 25 giây cho nhánh 2 + ví dụ.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000065', NULL, 'TOEFL', 'TOEFL_W_INTEGRATED', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000065', '22222222-aaaa-4000-8000-000000000065', NULL, 'TOEFL', 'TOEFL_W_INTEGRATED', 1, 'PUBLISHED', '{"readingPassage":"Reading Claims on Roman Concrete Breakwaters:\n(1) Ancient seawalls survived simply because Mediterranean waves are mild.\n(2) Volcanic ash acted merely as an inexpensive filler to save lime.\n(3) Modern Portland-cement piers are structurally superior in marine settings.","lecturePoints":"Lecture Rebuttals:\n(1) Roman piers at Caesarea endured violent winter storms for 2,000 years.\n(2) Microscopic X-ray studies prove volcanic ash reacts with seawater to grow interlocking aluminum-tobermorite crystals that heal micro-cracks.\n(3) Steel-reinforced Portland concrete corrodes and spalls within 50–80 years in saltwater.","prompt":"Summarise the points made in the lecture, being sure to explain how they cast doubt on the specific claims made in the reading passage.","minWords":150}'::jsonb, '{"sampleAnswer":"The lecturer challenges all three arguments presented in the reading regarding the durability of ancient Roman marine concrete.\n\nFirst, while the reading attributes the survival of Roman breakwaters to calm Mediterranean waters, the professor notes that Roman harbor walls at Caesarea have withstood destructive winter storm swells for two millennia.\n\nSecond, contrary to the claim that volcanic ash served only as cheap inert filler, X-ray diffraction reveals an active chemical benefit: seawater percolating through the ash triggers the growth of aluminum-tobermorite mineral plates that bridge and seal emerging cracks.\n\nFinally, the lecturer refutes the assertion that modern Portland cement is superior offshore, pointing out that saltwater corrodes internal steel rebar within decades, whereas unreinforced Roman concrete strengthens over time."}'::jsonb, 'TOEFL Integrated Writing (150–225 từ): Tuyệt đối KHÔNG nêu ý kiến cá nhân; đối xứng từng cặp luận điểm Reading >< Lecture bằng động từ học thuật (refutes, challenges, contradicts).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000066', NULL, 'TOEFL', 'TOEFL_W_ACADEMIC_DISCUSSION', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000066', '22222222-aaaa-4000-8000-000000000066', NULL, 'TOEFL', 'TOEFL_W_ACADEMIC_DISCUSSION', 1, 'PUBLISHED', '{"professorPrompt":"Prof. Alvarez (Urban Policy): Cities worldwide are debating congestion pricing—charging private cars a fee to enter downtown zones during peak hours. Do you think congestion pricing is an effective policy for growing cities? Why or why not?","studentPosts":["Maya: I strongly support it. In Stockholm and Singapore, peak-hour tolls cut downtown gridlock by over 20% and funded cleaner electric buses for everyone.","Devon: I disagree because flat tolls penalize lower-income service workers who live far from metro lines and have no choice but to drive early shifts."],"prompt":"TOEFL Writing Task 2 (Academic Discussion): Write a post responding to the professor’s question. Express and support your opinion, and make a contribution to the discussion in your own words (at least 100 words).","minWords":100}'::jsonb, '{"sampleAnswer":"While Devon raises a valid equity concern regarding shift workers, I agree with Maya that congestion pricing is one of the most effective tools for curbing urban gridlock, provided cities pair tolls with targeted rebates.\n\nRoad space during rush hour is a scarce public resource; when it is unpriced, solo commuters externalize delay and exhaust emissions onto millions of bus riders. However, municipalities do not have to choose between efficiency and fairness. By dedicating toll revenue directly to 24-hour express bus corridors and offering income-tested transit credits for essential night-shift staff, cities can reduce peak traffic speeds and air pollution without burdening vulnerable commuters."}'::jsonb, 'Dạng bài mới nhất của ETS TOEFL iBT (Writing for an Academic Discussion, ≥ 100 từ): Phản hồi trực tiếp ý của bạn cùng lớp, bổ sung góc nhìn/giải pháp mới chưa ai nêu.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000067', NULL, 'VSTEP', 'VSTEP_L_PART1_ANNOUNCEMENT', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000067', '22222222-aaaa-4000-8000-000000000067', NULL, 'VSTEP', 'VSTEP_L_PART1_ANNOUNCEMENT', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000010","stem":"You hear a campus library announcement. What must students do to borrow multimedia laptops this semester?","options":[{"key":"A","text":"Pay a 500,000 VND cash deposit at the finance office"},{"key":"B","text":"Complete a five-minute equipment care quiz on the library portal"},{"key":"C","text":"Obtain a printed signature from their faculty dean"},{"key":"D","text":"Reserve the device at least two weeks in advance"}]}'::jsonb, '{"slots":[["B"]],"transcript":"Attention students: Multimedia laptops are now available for 48-hour loan on Level 2. No cash deposit is required, but first-time borrowers must pass a brief five-minute equipment care quiz on the library portal."}'::jsonb, 'Thông báo khẳng định "No cash deposit is required" (loại A) và yêu cầu "pass a brief five-minute equipment care quiz on the library portal" → B.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000068', NULL, 'VSTEP', 'VSTEP_L_PART2_CONVERSATION', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000068', '22222222-aaaa-4000-8000-000000000068', NULL, 'VSTEP', 'VSTEP_L_PART2_CONVERSATION', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000010","stem":"Why did Minh decide to switch his graduation internship to the renewable-energy startup?","options":[{"key":"A","text":"It pays double the monthly allowance of the state bank."},{"key":"B","text":"Its office is right next to his dormitory."},{"key":"C","text":"Interns are allowed to build real field-sensor firmware rather than just filing reports."},{"key":"D","text":"His roommate is the company founder."}]}'::jsonb, '{"slots":[["C"]],"transcript":"Lan: You turned down the bank internship? The stipend was great! Minh: True, the startup pays a bit less and takes thirty minutes by bus, but interns actually write firmware for solar micro-grid sensors instead of photocopying spreadsheets."}'::jsonb, 'Minh chấp nhận phụ cấp thấp hơn và đi xe buýt xa hơn vì được trực tiếp lập trình firmware cho cảm biến điện mặt trời (C).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000069', NULL, 'VSTEP', 'VSTEP_L_PART3_LECTURE', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000069', '22222222-aaaa-4000-8000-000000000069', NULL, 'VSTEP', 'VSTEP_L_PART3_LECTURE', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000010","stem":"According to the lecturer, what was the main unanticipated effect of introducing cane toads to Queensland in 1935?","options":[{"key":"A","text":"They eradicated sugarcane beetles within two seasons."},{"key":"B","text":"They failed to reach beetles high on cane stalks and poisoned native Australian predators instead."},{"key":"C","text":"They couldn’t survive Queensland’s humid summers."},{"key":"D","text":"They became a profitable export for leather workshops."}]}'::jsonb, '{"slots":[["B"]],"transcript":"Lecturer: Imported in 1935 to control cane beetles, cane toads proved a textbook ecological miscalculation. Poor climbers, they couldn’t reach beetles high on the stalks; worse, their skin toxins devastated native quolls and lizards."}'::jsonb, 'Cóc mía không leo cao bắt được bọ cánh cứng trên ngọn mía mà độc tố da của chúng lại gây hại nặng cho động vật săn mồi bản địa (B).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000070', NULL, 'VSTEP', 'VSTEP_R_MAIN_IDEA_DETAIL', '33333333-0000-4000-8000-000000000007', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000070', '22222222-aaaa-4000-8000-000000000070', NULL, 'VSTEP', 'VSTEP_R_MAIN_IDEA_DETAIL', 1, 'PUBLISHED', '{"stem":"According to Paragraph 2, why do shrimp farmers in integrated mangrove plots no longer need expensive synthetic feed?","options":[{"key":"A","text":"Provincial authorities distribute imported pellets free of charge."},{"key":"B","text":"Decomposing mangrove leaves sustain natural microorganisms that nourish the shrimp."},{"key":"C","text":"Black-tiger shrimp hibernate without eating during the dry season."},{"key":"D","text":"Tidal waves wash commercial fishmeal into the ponds daily."}]}'::jsonb, '{"slots":[["B"]]}'::jsonb, 'Paragraph 2 viết: "Fallen mangrove leaves nourish microorganisms that naturally feed the crustaceans, eliminating expensive synthetic feed" → B.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000071', NULL, 'VSTEP', 'VSTEP_R_VOCAB_REFERENCE', '33333333-0000-4000-8000-000000000007', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000071', '22222222-aaaa-4000-8000-000000000071', NULL, 'VSTEP', 'VSTEP_R_VOCAB_REFERENCE', 1, 'PUBLISHED', '{"targetWord":"they","stem":"The pronoun \"they\" in Paragraph 2 (\"Because they earn a price premium from eco-certified exporters...\") refers to:","options":[{"key":"A","text":"coastal households participating in mangrove-shrimp co-management"},{"key":"B","text":"microorganisms living on fallen mangrove leaves"},{"key":"C","text":"eco-certified foreign importers"},{"key":"D","text":"earth-observation satellites"}]}'::jsonb, '{"slots":[["A"]]}'::jsonb, 'Trong câu phức "Because they earn a price premium..., participating families protect mature trees vigilantly", đại từ "they" quy chiếu tới chủ ngữ mệnh đề chính "participating families / coastal households" (A).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000072', NULL, 'VSTEP', 'VSTEP_R_INFERENCE_PURPOSE', '33333333-0000-4000-8000-000000000007', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000072', '22222222-aaaa-4000-8000-000000000072', NULL, 'VSTEP', 'VSTEP_R_INFERENCE_PURPOSE', 1, 'PUBLISHED', '{"stem":"What can be inferred about mangrove conservation policies in the Mekong Delta from the passage?","options":[{"key":"A","text":"Strict bans on all aquaculture are the only way to restore coastal forests."},{"key":"B","text":"Aligning household economic incentives with forest canopy targets yields durable restoration."},{"key":"C","text":"Mangrove trees grow faster in freshwater mountain lakes than in brackish estuaries."},{"key":"D","text":"Satellite monitoring has replaced local farmers completely."}]}'::jsonb, '{"slots":[["B"]]}'::jsonb, 'Mô hình tôm-rừng kết hợp thành công (tăng 24% độ phủ rừng trong 8 năm) cho thấy gắn lợi ích kinh tế của hộ dân với chỉ tiêu giữ 60% tán rừng tạo ra hiệu quả bền vững (B).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000073', NULL, 'VSTEP', 'VSTEP_R_SENTENCE_INSERTION', '33333333-0000-4000-8000-000000000007', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000073', '22222222-aaaa-4000-8000-000000000073', NULL, 'VSTEP', 'VSTEP_R_SENTENCE_INSERTION', 1, 'PUBLISHED', '{"targetSentence":"This alarming loss of natural coastline defense prompted provincial planners to rethink single-crop aquaculture.","stem":"In which position marked [A], [B], [C], or [D] in the passage does the sentence best fit?","options":[{"key":"A","text":"Position [A]"},{"key":"B","text":"Position [B]"},{"key":"C","text":"Position [C]"},{"key":"D","text":"Position [D]"}]}'::jsonb, '{"slots":[["B"]]}'::jsonb, 'Câu chèn tóm kết "This alarming loss of natural coastline defense" ngay cuối Paragraph 1 [B] (sau khi mô tả sạt lở đê biển) để làm cầu nối chuyển sang giải pháp tôm-rừng ở đầu Paragraph 2!', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000074', NULL, 'VSTEP', 'VSTEP_W_TASK1_INTERACTION', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000074', '22222222-aaaa-4000-8000-000000000074', NULL, 'VSTEP', 'VSTEP_W_TASK1_INTERACTION', 1, 'PUBLISHED', '{"receivedMessage":"You received an email from your British friend, Helen:\n\"Next month I’m visiting Hue and Hoi An for a week! What weather should I pack for, which local dishes must I try, and would you recommend renting a bicycle to explore the heritage streets?\"","prompt":"VSTEP Writing Task 1 (1/3 weight): Write an email of at least 120 words replying to Helen and answering all three of her questions.","minWords":120}'::jsonb, '{"sampleAnswer":"Hi Helen,\n\nIt is wonderful to hear that you are finally visiting Central Vietnam next month! I would be delighted to share a few tips to help you prepare.\n\nFirst, expect mild sunshine around 25°C during the day with occasional light evening showers, so pack breathable cotton clothes along with a compact foldable raincoat.\n\nSecond, you absolutely cannot miss Hue beef noodle soup (Bun Bo Hue) for breakfast and Hoi An’s famous Cao Lau noodles topped with crispy herbs by the riverside.\n\nFinally, renting a bicycle is hands down the best way to explore—both Hoi An’s Ancient Town and Hue’s tree-lined Citadel lanes are flat, scenic, and closed to heavy traffic at peak hours.\n\nLet me know your flight dates!\n\nWarmly,\nMinh"}'::jsonb, 'VSTEP Writing Task 1 (≥ 120 từ, chiếm 1/3 điểm Writing): Đúng văn phong thư thân mật (Hi Helen / Warmly), chia 3 đoạn ngắn trả lời trọn vẹn cả 3 câu hỏi để đạt B2–C1 Task Fulfillment.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000075', NULL, 'VSTEP', 'VSTEP_W_TASK2_ESSAY', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000075', '22222222-aaaa-4000-8000-000000000075', NULL, 'VSTEP', 'VSTEP_W_TASK2_ESSAY', 1, 'PUBLISHED', '{"prompt":"VSTEP Writing Task 2 (2/3 weight): More and more Vietnamese universities require students to complete industry internships before graduating, while some academics argue that classroom research projects are more valuable. Discuss both views and give your opinion (at least 250 words).","minWords":250}'::jsonb, '{"sampleAnswer":"Higher education across Vietnam is increasingly bridging the gap between lecture halls and modern workplaces. While academic research projects cultivate indispensable theoretical rigor, I firmly believe that mandatory industry internships play a vital complementary role in preparing well-rounded graduates.\n\nOn the one hand, faculty-supervised research sharpens deep analytical and methodological skills. When students design experiments, review scholarly literature, and defend a thesis, they learn how to evaluate evidence critically rather than merely following routine workplace checklists—a foundation especially crucial for postgraduate scholars and R&D engineers.\n\nOn the other hand, real-world internships expose undergraduates to cross-functional teamwork, client deadlines, and production-grade tools that textbooks rarely capture. A computer science student interning at a fintech firm, for instance, quickly masters code reviews, security compliance, and agile communication, dramatically boosting employability upon graduation.\n\nIn conclusion, universities should integrate foundational research training in early years with a structured final-year internship so graduates possess both intellectual depth and practical readiness."}'::jsonb, 'VSTEP Writing Task 2 (≥ 250 từ, hệ số nhân 2 trong công thức `(T1 + 2*T2)/3`): Cần từ nối học thuật rõ ràng, đa dạng mệnh đề quan hệ/nhượng bộ để bứt từ B2 (6.0+) lên C1 (8.5+).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000076', NULL, 'VSTEP', 'VSTEP_S_PART1_SOCIAL', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000076', '22222222-aaaa-4000-8000-000000000076', NULL, 'VSTEP', 'VSTEP_S_PART1_SOCIAL', 1, 'PUBLISHED', '{"topic":"VSTEP Speaking Part 1 — Social Interaction (3 minutes, 2 Topics): Reading Habits & Local Festivals","questions":["Topic 1 — Reading: Do you prefer reading printed books or e-books on a screen? Why?","Topic 1 — Reading: What kind of books are most popular among young people in Vietnam today?","Topic 2 — Festivals: Which traditional festival in your hometown do you enjoy most, and how do families celebrate it?"]}'::jsonb, '{"sampleAnswer":"Between the two, I lean toward e-books on an e-ink reader during my daily bus commute because I can look up English collocations with one tap, though I still collect hardcover art books at home. As for festivals, Mid-Autumn Festival in my neighborhood is magical—families gather on lantern-lit streets sharing baked mooncakes and pomelo tea."}'::jsonb, 'VSTEP Speaking Part 1: Không học vẹt câu đơn cụt ngủn; mở rộng mỗi câu trả lời thành 2–3 câu bằng cấu trúc so sánh hoặc ví dụ văn hoá Việt Nam gần gũi.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000077', NULL, 'VSTEP', 'VSTEP_S_PART2_SOLUTION', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000077', '22222222-aaaa-4000-8000-000000000077', NULL, 'VSTEP', 'VSTEP_S_PART2_SOLUTION', 1, 'PUBLISHED', '{"topic":"VSTEP Speaking Part 2 — Solution Discussion (1m prep, 3m speak): Your younger cousin has just finished final exams and wants a meaningful two-month summer activity. Three options are suggested:","bulletPoints":["Option 1: Joining a community environmental volunteer camp in a coastal province","Option 2: Taking an intensive English & public-speaking course in the city","Option 3: Working part-time as a barista at a busy specialty coffee shop"],"prepareSeconds":60,"speakSeconds":180}'::jsonb, '{"sampleAnswer":"Considering my cousin’s long-term university goals, I believe taking an intensive English and public-speaking course is the optimal choice among the three options. First, strong communication confidence will immediately help him win scholarships and deliver freshman presentations. Second, two summer months offer uninterrupted focus without exam pressure. While a coastal volunteer camp sounds exciting, travel expenses are high; likewise, a busy barista shift can be physically exhausting with limited academic growth."}'::jsonb, 'Công thức vàng ăn điểm B2–C1 VSTEP Speaking Part 2: (1) Chọn rõ 1 phương án tối ưu + 2 lý do thuyết phục → (2) Phản biện khéo léo hạn chế của CẢ 2 phương án còn lại → (3) Tóm lại lựa chọn.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000078', NULL, 'VSTEP', 'VSTEP_S_PART3_TOPIC_DEVELOPMENT', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000078', '22222222-aaaa-4000-8000-000000000078', NULL, 'VSTEP', 'VSTEP_S_PART3_TOPIC_DEVELOPMENT', 1, 'PUBLISHED', '{"topic":"VSTEP Speaking Part 3 — Topic Development (1m prep, 4m speak): Cashless digital payments bring major benefits to modern society.","bulletPoints":["Branch 1: Faster checkout speed & convenience","Branch 2: Transparent personal expense tracking","Branch 3: Safer transactions (no counterfeit bills or theft risk)","Branch 4: [Your own idea — e.g., supporting small street vendors via QR codes]"],"questions":["Follow-up 1: What risks should elderly citizens be cautious of when adopting mobile banking?","Follow-up 2: Do you think physical banknotes will disappear completely within twenty years?"],"prepareSeconds":60,"speakSeconds":240}'::jsonb, '{"sampleAnswer":"Digital QR and mobile payments have reshaped everyday commerce across Vietnam. First, contactless scanning eliminates waiting for small change at supermarkets and toll booths. Second, banking apps automatically categorize spending, helping young workers budget wisely. Third, carrying no bulky cash reduces pickpocketing risks. Additionally, from my own perspective, zero-fee VietQR codes empower micro-entrepreneurs and street-food vendors to join the digital economy effortlessly."}'::jsonb, 'VSTEP Speaking Part 3: Bắt buộc phát triển đủ 3 nhánh gợi ý trong sơ đồ tư duy + bổ sung 1 ý riêng ("[Your own idea]") trước khi trả lời câu hỏi mở rộng của giám khảo.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000079', NULL, 'APTIS', 'APTIS_R_GRAMMAR_VOCAB', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000079', '22222222-aaaa-4000-8000-000000000079', NULL, 'APTIS', 'APTIS_R_GRAMMAR_VOCAB', 1, 'PUBLISHED', '{"stem":"Had the project team backed up the database earlier, they _______ three days of recovery work.","options":[{"key":"A","text":"would have avoided"},{"key":"B","text":"will avoid"},{"key":"C","text":"had avoided"}]}'::jsonb, '{"slots":[["A"]]}'::jsonb, 'Đảo ngữ câu điều kiện loại 3 ("Had + S + V3/ed, S + would have + V3/ed") diễn tả giả định trái với quá khứ → "would have avoided" (A).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000080', NULL, 'APTIS', 'APTIS_R_WORD_DEFINITION_MATCHING', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000080', '22222222-aaaa-4000-8000-000000000080', NULL, 'APTIS', 'APTIS_R_WORD_DEFINITION_MATCHING', 1, 'PUBLISHED', '{"instruction":"Aptis Core Vocabulary: Match each word (1–3) with the word or definition closest in meaning from the list (A–F).","items":[{"text":"meticulous"},{"text":"alleviate"},{"text":"obsolete"}],"choices":[{"key":"A","text":"extremely careful about every small detail"},{"key":"B","text":"no longer used because something newer exists"},{"key":"C","text":"to make pain or a problem less severe"},{"key":"D","text":"wealthy and extravagant"},{"key":"E","text":"sudden and unexpected"},{"key":"F","text":"willing to take reckless risks"}]}'::jsonb, '{"slots":[["A"],["C"],["B"]]}'::jsonb, 'Từ vựng C1 Aptis ESOL: meticulous = tỉ mỉ từng chi tiết (A); alleviate = làm dịu/giảm nhẹ (C); obsolete = lỗi thời (B).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000081', NULL, 'APTIS', 'APTIS_R_SENTENCE_COMPREHENSION', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000081', '22222222-aaaa-4000-8000-000000000081', NULL, 'APTIS', 'APTIS_R_SENTENCE_COMPREHENSION', 1, 'PUBLISHED', '{"gapNumber":1,"stem":"Hi Daniel, Thanks for lending me your camping tent—I cleaned and folded it neatly, so could I [1] it off at your flat tonight?","options":[{"key":"A","text":"drop"},{"key":"B","text":"turn"},{"key":"C","text":"break"}]}'::jsonb, '{"slots":[["A"]]}'::jsonb, 'Cụm động từ (phrasal verb) "drop something off" = ghé mang trả/giao đồ cho ai đó → A.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000082', NULL, 'APTIS', 'APTIS_R_TEXT_COHESION_ORDERING', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000082', '22222222-aaaa-4000-8000-000000000082', NULL, 'APTIS', 'APTIS_R_TEXT_COHESION_ORDERING', 1, 'PUBLISHED', '{"instruction":"Aptis Reading Part 2 (Text Cohesion): Order the four sentences below to form a coherent report on how community book-exchange kiosks spread across Lisbon.","items":[{"key":"A","text":"Within six months, neighbors had donated over four thousand novels, prompting the city council to fund twenty more kiosks."},{"key":"B","text":"Instead of demolishing three disused red telephone boxes, a group of retired carpenters converted one into a weatherproof street library."},{"key":"C","text":"Today, volunteers host Saturday storytelling hours beside those same kiosks in every district of the capital."},{"key":"D","text":"At first, skeptics predicted that borrowers would empty the shelves overnight without leaving any books in return."}]}'::jsonb, '{"slots":[["B"],["D"],["A"],["C"]]}'::jsonb, 'Mạch liên kết Text Cohesion chuẩn Aptis: Khởi nguồn cải tạo bốt điện thoại cũ (B) → Hoài nghi ban đầu "At first..." (D) → Kết quả thực tế sau 6 tháng bác bỏ hoài nghi (A) → Hiện tại mở rộng toàn thủ đô "Today..." (C).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000083', NULL, 'APTIS', 'APTIS_R_OPINION_HEADING_MATCHING', '33333333-0000-4000-8000-000000000008', v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000083', '22222222-aaaa-4000-8000-000000000083', NULL, 'APTIS', 'APTIS_R_OPINION_HEADING_MATCHING', 1, 'PUBLISHED', '{"instruction":"Aptis Reading Part 3 (Opinion Matching): Read the four residents’ posts above. Who expresses each view below?","items":[{"text":"thinks public transport timetables need upgrading for early-morning commuters"},{"text":"was pleasantly surprised by higher customer sales after cars were restricted"},{"text":"relies on scientific air-pollution measurements to justify the closures"}],"choices":[{"key":"A","text":"Speaker A (Maya)"},{"key":"B","text":"Speaker B (Liam)"},{"key":"C","text":"Speaker C (Oanh)"},{"key":"D","text":"Speaker D (Tariq)"}]}'::jsonb, '{"slots":[["B"],["A"],["C"]]}'::jsonb, 'Liam phàn nàn xe buýt sáng Chủ nhật thưa chuyến (B); Maya bất ngờ doanh số tiệm bánh tăng 35% (A); Oanh dẫn số liệu cảm biến NO2 giảm 42% (C).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000084', NULL, 'APTIS', 'APTIS_L_SHORT_MONOLOGUE', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000084', '22222222-aaaa-4000-8000-000000000084', NULL, 'APTIS', 'APTIS_L_SHORT_MONOLOGUE', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000011","stem":"Listen to a voicemail from a dental clinic. At what time is Ms. Parker’s rescheduled check-up on Wednesday?","options":[{"key":"A","text":"9:15 a.m."},{"key":"B","text":"11:30 a.m."},{"key":"C","text":"2:45 p.m."},{"key":"D","text":"4:00 p.m."}]}'::jsonb, '{"slots":[["C"]],"transcript":"Receptionist: Hello Ms. Parker, Dr. Singh has an emergency seminar at 11:30 on Wednesday, so we’ve moved your check-up to 2:45 that afternoon. Call us if 4:00 works better."}'::jsonb, '11:30 là giờ cũ bị huỷ, 4:00 chỉ là gợi ý dự phòng, lịch đã dời chính thức là 2:45 chiều thứ Tư → C.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000085', NULL, 'APTIS', 'APTIS_L_SPEAKER_MATCHING', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000085', '22222222-aaaa-4000-8000-000000000085', NULL, 'APTIS', 'APTIS_L_SPEAKER_MATCHING', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000011","instruction":"Aptis Listening Part 2: Four people talk about learning a foreign language. Match each speaker with their primary motivation.","items":[{"text":"Speaker 1"},{"text":"Speaker 2"},{"text":"Speaker 3"}],"choices":[{"key":"A","text":"reading classic cinema & literature in the original language"},{"key":"B","text":"communicating directly with overseas engineering clients"},{"key":"C","text":"conversing with grandparents about family heritage"},{"key":"D","text":"passing a scuba-diving instructor exam"}]}'::jsonb, '{"slots":[["B"],["C"],["A"]],"transcript":"Speaker 1: Leading video calls with our Munich engineering client pushed me to master technical German. Speaker 2: I wanted to hear my grandmother’s childhood stories in her native Cantonese. Speaker 3: Subtitles never capture poetry, so I studied French to enjoy classic films unfiltered."}'::jsonb, 'Speaker 1 → làm việc với khách hàng kỹ thuật nước ngoài (B); Speaker 2 → trò chuyện cùng bà về ký ức gia đình (C); Speaker 3 → thưởng thức điện ảnh nguyên bản (A).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000086', NULL, 'APTIS', 'APTIS_L_OPINION_INFERENCE', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000086', '22222222-aaaa-4000-8000-000000000086', NULL, 'APTIS', 'APTIS_L_OPINION_INFERENCE', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000011","stem":"In the radio discussion on urban vertical farming, which point do BOTH the agronomist and the economist agree on?","options":[{"key":"A","text":"LED vertical farms will replace outdoor wheat fields within ten years."},{"key":"B","text":"Indoor vertical farms make strong economic sense for fragile leafy greens near winter cities."},{"key":"C","text":"Vertical farms consume more water than open-field irrigation."},{"key":"D","text":"Consumers refuse to buy hydroponic lettuce."}]}'::jsonb, '{"slots":[["B"]],"transcript":"Economist: Look, growing staple grains indoors will never pay off due to electricity bills. Agronomist: Agreed—wheat belongs outdoors. Economist: Where indoor towers shine is perishable herbs and leafy greens right beside cold northern cities, slashing spoilage. Agronomist: Exactly my point."}'::jsonb, 'Cả hai đều bác bỏ việc trồng lúa mì trong nhà (loại A) và đồng thuận rằng nông trại thẳng đứng hiệu quả cao với rau ăn lá dễ hỏng gần các đô thị mùa đông (B).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000087', NULL, 'APTIS', 'APTIS_W_SHORT_TEXT_CHAT', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000087', '22222222-aaaa-4000-8000-000000000087', NULL, 'APTIS', 'APTIS_W_SHORT_TEXT_CHAT', 1, 'PUBLISHED', '{"clubContext":"=== English9x Culinary & Baking Club — Live Member Chat ===\n• Moderator Elena: Welcome to the club! Tell us about the dish you most enjoy cooking at home.\n• Member Kai: We’re planning monthly live cook-alongs—would weekday evenings or Sunday mornings suit you better, and why?","prompt":"Aptis Writing Part 3: Reply naturally to BOTH Elena and Kai in the club chat (30–40 words per reply, at least 50 words total).","minWords":50}'::jsonb, '{"sampleAnswer":"Reply to Elena: Hi Elena! Thrilled to be here. My favorite dish to make from scratch is caramelized lemongrass chicken with jasmine rice—the aroma fills the whole kitchen and it comes together in thirty minutes.\n\nReply to Kai: Sunday mornings around 10 a.m. would be ideal for me! Weekday evenings are often hectic after work, whereas Sundays leave plenty of relaxed time to prep ingredients and bake."}'::jsonb, 'Aptis Writing Part 3 (Chat Room): Ngôn ngữ thân thiện, tự nhiên nhưng đúng ngữ pháp B2–C, trả lời trọn ý mỗi thành viên trong khoảng 30–40 từ/lượt.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000088', NULL, 'APTIS', 'APTIS_W_DUAL_REGISTER_EMAIL', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000088', '22222222-aaaa-4000-8000-000000000088', NULL, 'APTIS', 'APTIS_W_DUAL_REGISTER_EMAIL', 1, 'PUBLISHED', '{"clubNotice":"Notice from City Book Club President:\n\"Due to library renovations, next month’s meetings will move entirely online at 9:30 p.m. on Tuesdays, and annual membership fees will rise by 50% to fund guest speakers.\"","prompt":"Aptis Writing Part 4 (Dual-Register Emails): Write (1) a short INFORMAL email (~50 words) to your friend Ben sharing your reaction, AND (2) a FORMAL email (120–150 words) to the Club President expressing your thoughts and suggesting a practical alternative.","minWords":150}'::jsonb, '{"sampleAnswer":"--- [1. Informal Email to Friend] ---\nHi Ben,\nDid you see the Book Club notice? Moving talks to 9:30 p.m. online plus hiking the fee by 50% feels way too steep! I’m writing to the president to suggest borrowing the community café room instead—hope you’ll back me up!\nCheers,\nLinh\n\n--- [2. Formal Email to Club President] ---\nDear Club President,\n\nI am writing in response to yesterday’s announcement regarding our upcoming meeting schedule and membership fee revision.\n\nWhile I appreciate the committee’s efforts to invite guest authors during the library renovation, a 9:30 p.m. weekday slot is rather late for working members, and a fifty-percent fee increase may discourage students from renewing.\n\nAs a constructive alternative, the Riverside Community Centre offers quiet meeting rooms free of charge on Saturday afternoons, and hosting just two guest speakers per quarter would keep subscriptions affordable.\n\nThank you for considering member feedback.\n\nYours sincerely,\nLinh Nguyen"}'::jsonb, 'Đặc sản ăn điểm C1/C2 của Aptis Writing Part 4 là sự tương phản rõ rệt giữa 2 thanh điệu ngôn ngữ (Register Contrast): Email 1 thân mật (contractions, phrasal verbs) >< Email 2 trang trọng (Dear..., nominalization, câu lịch sự gián tiếp).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000089', NULL, 'APTIS', 'APTIS_S_PERSONAL_PICTURE', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000089', '22222222-aaaa-4000-8000-000000000089', NULL, 'APTIS', 'APTIS_S_PERSONAL_PICTURE', 1, 'PUBLISHED', '{"imageMediaId":"11111111-2222-4333-8444-000000000012","topic":"Aptis Speaking Part 2 (45s x 3 questions): Collaborative Digital Workspaces","questions":["1. Describe what you see in this workspace graphic.","2. Tell me about a place where you feel most focused and creative when studying.","3. Do you think technology has made teamwork easier or more stressful? Why?"]}'::jsonb, '{"sampleAnswer":"1: The image shows a modern studio featuring a wide indigo analytics display beside an emerald milestone board. 2: Personally, I focus best in a sunlit library corner with noise-cancelling headphones. 3: Overall, cloud tools have made teamwork far smoother through real-time co-editing, provided teams respect after-hours boundaries."}'::jsonb, 'Aptis Speaking Part 2 bấm đồng hồ đúng 45 giây cho từng câu — phân bổ ~3 câu chất lượng kèm từ vựng chủ đề cho mỗi câu hỏi.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by)
  VALUES ('22222222-aaaa-4000-8000-000000000090', NULL, 'APTIS', 'APTIS_S_LONG_TURN_POSTER', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
  VALUES ('22222222-0000-4000-8000-000000000090', '22222222-aaaa-4000-8000-000000000090', NULL, 'APTIS', 'APTIS_S_LONG_TURN_POSTER', 1, 'PUBLISHED', '{"topic":"Aptis Speaking Part 4 — Abstract Long Turn (1m prep, 2m continuous monologue): Making an Important Life Decision","bulletPoints":["Tell me about an important academic or career decision you had to make.","How did you weigh the options and who gave you helpful advice?","Why do people often find major life choices more difficult today than in the past?"],"prepareSeconds":60,"speakSeconds":120}'::jsonb, '{"sampleAnswer":"Two years ago I faced a pivotal choice between an immediate marketing job and an intensive software-engineering fellowship. To decide objectively, I listed three-year learning curves and consulted an industry mentor who encouraged investing in foundational technical skills. Looking broadly, young people today wrestle with decision paralysis because globalized career paths offer hundreds of options alongside constant social-media comparison."}'::jsonb, 'Aptis Speaking Part 4 (thước đo phân loại B2 vs C1/C2): Bạn nói liên tục 2 phút cho cả 3 câu hỏi — nhớ dùng cụm chuyển đoạn rõ ràng ("Turning to how I weighed the options...", "On a broader societal level...").', 1, v_author_id) ON CONFLICT (id) DO NOTHING;

  IF EXISTS (SELECT 1 FROM question_group_versions WHERE id = '33333333-1111-4000-8000-000000000006' AND status = 'DRAFT') THEN
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code)
    VALUES ('33333333-1111-4000-8000-000000000006', 1, '22222222-0000-4000-8000-000000000049', NULL, 'TOEFL') ON CONFLICT DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code)
    VALUES ('33333333-1111-4000-8000-000000000006', 2, '22222222-0000-4000-8000-000000000050', NULL, 'TOEFL') ON CONFLICT DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code)
    VALUES ('33333333-1111-4000-8000-000000000006', 3, '22222222-0000-4000-8000-000000000051', NULL, 'TOEFL') ON CONFLICT DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code)
    VALUES ('33333333-1111-4000-8000-000000000006', 4, '22222222-0000-4000-8000-000000000052', NULL, 'TOEFL') ON CONFLICT DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code)
    VALUES ('33333333-1111-4000-8000-000000000006', 5, '22222222-0000-4000-8000-000000000053', NULL, 'TOEFL') ON CONFLICT DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code)
    VALUES ('33333333-1111-4000-8000-000000000006', 6, '22222222-0000-4000-8000-000000000054', NULL, 'TOEFL') ON CONFLICT DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code)
    VALUES ('33333333-1111-4000-8000-000000000006', 7, '22222222-0000-4000-8000-000000000055', NULL, 'TOEFL') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '33333333-1111-4000-8000-000000000006';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '33333333-1111-4000-8000-000000000006';
  END IF;
  IF EXISTS (SELECT 1 FROM question_group_versions WHERE id = '33333333-1111-4000-8000-000000000007' AND status = 'DRAFT') THEN
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code)
    VALUES ('33333333-1111-4000-8000-000000000007', 1, '22222222-0000-4000-8000-000000000070', NULL, 'VSTEP') ON CONFLICT DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code)
    VALUES ('33333333-1111-4000-8000-000000000007', 2, '22222222-0000-4000-8000-000000000071', NULL, 'VSTEP') ON CONFLICT DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code)
    VALUES ('33333333-1111-4000-8000-000000000007', 3, '22222222-0000-4000-8000-000000000072', NULL, 'VSTEP') ON CONFLICT DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code)
    VALUES ('33333333-1111-4000-8000-000000000007', 4, '22222222-0000-4000-8000-000000000073', NULL, 'VSTEP') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '33333333-1111-4000-8000-000000000007';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '33333333-1111-4000-8000-000000000007';
  END IF;
  IF EXISTS (SELECT 1 FROM question_group_versions WHERE id = '33333333-1111-4000-8000-000000000008' AND status = 'DRAFT') THEN
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code)
    VALUES ('33333333-1111-4000-8000-000000000008', 1, '22222222-0000-4000-8000-000000000083', NULL, 'APTIS') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '33333333-1111-4000-8000-000000000008';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '33333333-1111-4000-8000-000000000008';
  END IF;

  -- 9.5 Nạp 4 Khóa học chính thức cho TOEIC_SW, TOEFL iBT, VSTEP B1-C1 và Aptis ESOL
  IF NOT EXISTS (SELECT 1 FROM courses WHERE code = 'TOESW1') THEN
    v_l_sw := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_l_sw, 'TOEIC_SW', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES (v_lv_sw, v_l_sw, 'TOEIC_SW', 1, 'DRAFT', 'Cấu trúc ăn trọn điểm TOEIC Speaking Lịch trình & Email Phản hồi', '[{"type":"heading","level":2,"text":"1. Phương pháp trọng tâm kỳ thi TOEIC_SW"},{"type":"paragraph","text":"Trong đề thi TOEIC Speaking & Writing, thí sinh đạt 160+ mỗi kỹ năng luôn nắm vững 2 dạng bài thực tế nhất: đọc bảng lịch trình hội thảo đính chính thông tin bị thay đổi (Q8–10) và viết Email doanh nghiệp hoàn thành đủ 3 yêu cầu trong 10 phút (Q6–7)."},{"type":"callout","kind":"tip","text":"Hãy hoàn thành trực tiếp các bài tập thực hành bên dưới để kiểm tra kết quả chấm điểm tức thì từ PostgreSQL!"}]'::jsonb, v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES (v_lv_sw, 'TOEIC_SW_S_PROPOSE_USING_INFO', 'TOEIC_SW');
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES (v_lv_sw, 'TOEIC_SW_W_EMAIL_RESPONSE', 'TOEIC_SW');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = v_lv_sw;
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = v_lv_sw;

    v_c_sw := gen_random_uuid(); v_cv_sw := gen_random_uuid();
    INSERT INTO courses(id, exam_code, code, title, status, created_by)
    VALUES (v_c_sw, 'TOEIC_SW', 'TOESW1', 'TOEIC Speaking & Writing 320–400: Toàn Diện 4 Kỹ Năng Doanh Nghiệp', 'DRAFT', v_admin_id);
    INSERT INTO course_versions(id, course_id, exam_code, version_no, status, title, description, author_display, unlock_rule, created_by)
    VALUES (v_cv_sw, v_c_sw, 'TOEIC_SW', 1, 'DRAFT', 'TOEIC Speaking & Writing 320–400: Toàn Diện 4 Kỹ Năng Doanh Nghiệp', 'Chinh phục trọn bộ 11 câu Speaking & 8 câu Writing chuẩn ETS: Read Aloud, Miêu tả tranh, Trả lời lịch trình, Email công sở và Opinion Essay chấm AI 24/7.', 'Cô Ngọc Bích (TOEIC S&W 390/400)', 'FREE', v_admin_id);
    INSERT INTO course_chapters(course_version_id, position, title, pass_threshold, exam_code)
    VALUES (v_cv_sw, 1, 'Chiến thuật Speaking Q1–11 & Email Doanh Nghiệp Q6–8', 0.7, 'TOEIC_SW');
    INSERT INTO course_lessons(course_version_id, chapter_position, position, kind, ref_id, title, exam_code)
    VALUES (v_cv_sw, 1, 1, 'LESSON', v_lv_sw, 'Bài 1: Cấu trúc ăn trọn điểm TOEIC Speaking Lịch trình & Email Phản hồi', 'TOEIC_SW');
    UPDATE course_versions SET status = 'IN_REVIEW' WHERE id = v_cv_sw;
    UPDATE course_versions SET status = 'PUBLISHED' WHERE id = v_cv_sw;
    UPDATE courses SET status = 'PUBLISHED' WHERE id = v_c_sw;
  ELSE
    SELECT id INTO v_c_sw FROM courses WHERE code = 'TOESW1' LIMIT 1;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM courses WHERE code = 'TFL100') THEN
    v_l_tfl := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_l_tfl, 'TOEFL', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES (v_lv_tfl, v_l_tfl, 'TOEFL', 1, 'DRAFT', 'Thực chiến TOEFL iBT Reading Prose Summary (Chọn 3/6) & Lecture Ordering', '[{"type":"heading","level":2,"text":"1. Phương pháp trọng tâm kỳ thi TOEFL"},{"type":"paragraph","text":"Đoạn tóm tắt mẫu (Hydrothermal Vents): Before 1977 scientists thought the dark seafloor held only sparse scavengers. Sunlight stops at 200m; below this photic zone, photosynthesis is impossible [B]. Hydrothermal vents revealed chemosynthetic bacteria oxidizing hydrogen sulfide, while methane cold seeps evolve over centuries. Trong bài giảng Lịch sử nghệ thuật: Bích hoạ La Mã gồm 4 bước B (vữa nhám arriccio) -> D (vữa mịn intonaco) -> A (vẽ màu khoáng ướt) -> C (cacbonat hoá thành đá vôi)."},{"type":"callout","kind":"tip","text":"Hãy hoàn thành trực tiếp các bài tập thực hành bên dưới để kiểm tra kết quả chấm điểm tức thì từ PostgreSQL!"},{"type":"embedded-question","questionVersionId":"22222222-0000-4000-8000-000000000053"},{"type":"embedded-question","questionVersionId":"22222222-0000-4000-8000-000000000054"},{"type":"embedded-question","questionVersionId":"22222222-0000-4000-8000-000000000060"}]'::jsonb, v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES (v_lv_tfl, 'TOEFL_R_INSERT_TEXT', 'TOEFL');
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES (v_lv_tfl, 'TOEFL_R_PROSE_SUMMARY', 'TOEFL');
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES (v_lv_tfl, 'TOEFL_L_PROCESS_ORDERING', 'TOEFL');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = v_lv_tfl;
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = v_lv_tfl;

    v_c_tfl := gen_random_uuid(); v_cv_tfl := gen_random_uuid();
    INSERT INTO courses(id, exam_code, code, title, status, created_by)
    VALUES (v_c_tfl, 'TOEFL', 'TFL100', 'TOEFL iBT 100+: Bứt Phá Học Thuật Format Mới (Academic Discussion)', 'DRAFT', v_admin_id);
    INSERT INTO course_versions(id, course_id, exam_code, version_no, status, title, description, author_display, unlock_rule, created_by)
    VALUES (v_cv_tfl, v_c_tfl, 'TOEFL', 1, 'DRAFT', 'TOEFL iBT 100+: Bứt Phá Học Thuật Format Mới (Academic Discussion)', 'Lộ trình học thuật chuẩn ETS mới nhất cho du học quốc tế: Reading Prose Summary, Lecture Stance & Process Ordering, Integrated Tasks và Writing for an Academic Discussion.', 'Dr. Andrew Miller (TOEFL iBT 118/120)', 'FREE', v_admin_id);
    INSERT INTO course_chapters(course_version_id, position, title, pass_threshold, exam_code)
    VALUES (v_cv_tfl, 1, 'Reading Prose Summary, Insert Text & Lecture Ordering', 0.7, 'TOEFL');
    INSERT INTO course_lessons(course_version_id, chapter_position, position, kind, ref_id, title, exam_code)
    VALUES (v_cv_tfl, 1, 1, 'LESSON', v_lv_tfl, 'Bài 1: Thực chiến TOEFL iBT Reading Prose Summary (Chọn 3/6) & Lecture Ordering', 'TOEFL');
    UPDATE course_versions SET status = 'IN_REVIEW' WHERE id = v_cv_tfl;
    UPDATE course_versions SET status = 'PUBLISHED' WHERE id = v_cv_tfl;
    UPDATE courses SET status = 'PUBLISHED' WHERE id = v_c_tfl;
  ELSE
    SELECT id INTO v_c_tfl FROM courses WHERE code = 'TFL100' LIMIT 1;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM courses WHERE code = 'VSTB20') THEN
    v_l_vst := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_l_vst, 'VSTEP', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES (v_lv_vst, v_l_vst, 'VSTEP', 1, 'DRAFT', 'Thực chiến VSTEP Reading: Chi tiết, Đại từ quy chiếu & Chèn câu [A]–[D]', '[{"type":"heading","level":2,"text":"1. Phương pháp trọng tâm kỳ thi VSTEP"},{"type":"paragraph","text":"Đoạn văn mẫu (Mô hình Tôm - Rừng ngập mặn ĐBSCL): Cuối thế kỷ 20, đầm tôm công nghiệp làm mất gần nửa diện tích rừng phòng hộ khiến đê biển sạt lở [B]. Nhờ mô hình đồng quản lý giữ 60% tán rừng ở Trà Vinh & Cà Mau, lá đước rụng nuôi vi sinh vật làm thức ăn tự nhiên cho tôm sú, còn hộ dân hưởng giá xuất khẩu sinh thái cao nên tích cực bảo vệ rừng."},{"type":"callout","kind":"tip","text":"Hãy hoàn thành trực tiếp các bài tập thực hành bên dưới để kiểm tra kết quả chấm điểm tức thì từ PostgreSQL!"},{"type":"embedded-question","questionVersionId":"22222222-0000-4000-8000-000000000070"},{"type":"embedded-question","questionVersionId":"22222222-0000-4000-8000-000000000071"},{"type":"embedded-question","questionVersionId":"22222222-0000-4000-8000-000000000073"}]'::jsonb, v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES (v_lv_vst, 'VSTEP_R_MAIN_IDEA_DETAIL', 'VSTEP');
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES (v_lv_vst, 'VSTEP_R_VOCAB_REFERENCE', 'VSTEP');
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES (v_lv_vst, 'VSTEP_R_SENTENCE_INSERTION', 'VSTEP');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = v_lv_vst;
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = v_lv_vst;

    v_c_vst := gen_random_uuid(); v_cv_vst := gen_random_uuid();
    INSERT INTO courses(id, exam_code, code, title, status, created_by)
    VALUES (v_c_vst, 'VSTEP', 'VSTB20', 'VSTEP B1 – B2 – C1: Luyện Thi Chuẩn Khung 6 Bậc Bộ GD&ĐT', 'DRAFT', v_admin_id);
    INSERT INTO course_versions(id, course_id, exam_code, version_no, status, title, description, author_display, unlock_rule, created_by)
    VALUES (v_cv_vst, v_c_vst, 'VSTEP', 1, 'DRAFT', 'VSTEP B1 – B2 – C1: Luyện Thi Chuẩn Khung 6 Bậc Bộ GD&ĐT', 'Giáo trình trọng tâm giúp sinh viên, học viên cao học & công chức đạt B1 (4.0), B2 (6.0) và C1 (8.5) với đầy đủ Listening 3 Parts, Reading 4 Passages, Speaking Giải pháp/Mind-map và Writing Thư + Luận.', 'TS. Nguyễn Thu Hà (Chuyên gia Khảo thí VSTEP)', 'FREE', v_admin_id);
    INSERT INTO course_chapters(course_version_id, position, title, pass_threshold, exam_code)
    VALUES (v_cv_vst, 1, 'Reading Chèn Câu, Đại Từ Quy Chiếu & Suy Luận B2–C1', 0.7, 'VSTEP');
    INSERT INTO course_lessons(course_version_id, chapter_position, position, kind, ref_id, title, exam_code)
    VALUES (v_cv_vst, 1, 1, 'LESSON', v_lv_vst, 'Bài 1: Thực chiến VSTEP Reading: Chi tiết, Đại từ quy chiếu & Chèn câu [A]–[D]', 'VSTEP');
    UPDATE course_versions SET status = 'IN_REVIEW' WHERE id = v_cv_vst;
    UPDATE course_versions SET status = 'PUBLISHED' WHERE id = v_cv_vst;
    UPDATE courses SET status = 'PUBLISHED' WHERE id = v_c_vst;
  ELSE
    SELECT id INTO v_c_vst FROM courses WHERE code = 'VSTB20' LIMIT 1;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM courses WHERE code = 'APT160') THEN
    v_l_apt := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_l_apt, 'APTIS', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES (v_lv_apt, v_l_apt, 'APTIS', 1, 'DRAFT', 'Thực chiến Aptis ESOL: Synonym Matching, Text Cohesion & Opinion Matching', '[{"type":"heading","level":2,"text":"1. Phương pháp trọng tâm kỳ thi APTIS"},{"type":"paragraph","text":"Ba dạng bài phân loại điểm B2–C nhanh nhất của Aptis ESOL là: (1) Ghép từ vựng học thuật với định nghĩa chính xác, (2) Sắp xếp 4–6 câu xáo trộn thành mạch truyện Text Cohesion (B -> D -> A -> C), và (3) Ghép quan điểm của 4 cư dân (Maya: doanh số tăng, Liam: xe buýt sáng Chủ nhật thưa, Oanh: NO2 giảm 42%)."},{"type":"callout","kind":"tip","text":"Hãy hoàn thành trực tiếp các bài tập thực hành bên dưới để kiểm tra kết quả chấm điểm tức thì từ PostgreSQL!"},{"type":"embedded-question","questionVersionId":"22222222-0000-4000-8000-000000000080"},{"type":"embedded-question","questionVersionId":"22222222-0000-4000-8000-000000000082"},{"type":"embedded-question","questionVersionId":"22222222-0000-4000-8000-000000000083"}]'::jsonb, v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES (v_lv_apt, 'APTIS_R_WORD_DEFINITION_MATCHING', 'APTIS');
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES (v_lv_apt, 'APTIS_R_TEXT_COHESION_ORDERING', 'APTIS');
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES (v_lv_apt, 'APTIS_R_OPINION_HEADING_MATCHING', 'APTIS');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = v_lv_apt;
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = v_lv_apt;

    v_c_apt := gen_random_uuid(); v_cv_apt := gen_random_uuid();
    INSERT INTO courses(id, exam_code, code, title, status, created_by)
    VALUES (v_c_apt, 'APTIS', 'APT160', 'Aptis ESOL B2–C: Làm Chủ Từ Vựng, Text Cohesion & Dual-Register Email', 'DRAFT', v_admin_id);
    INSERT INTO course_versions(id, course_id, exam_code, version_no, status, title, description, author_display, unlock_rule, created_by)
    VALUES (v_cv_apt, v_c_apt, 'APTIS', 1, 'DRAFT', 'Aptis ESOL B2–C: Làm Chủ Từ Vựng, Text Cohesion & Dual-Register Email', 'Ôn luyện sát 100% cấu trúc Aptis ESOL của Hội Đồng Anh: Ghép từ đồng nghĩa, sắp xếp đoạn văn Text Cohesion, ghép quan điểm nhiều người nói và viết cặp Email Thân mật – Trang trọng.', 'Thầy Oliver Grant (British Council Trainer)', 'FREE', v_admin_id);
    INSERT INTO course_chapters(course_version_id, position, title, pass_threshold, exam_code)
    VALUES (v_cv_apt, 1, 'Core Vocab Matching, Text Cohesion & Multi-Speaker Reading', 0.7, 'APTIS');
    INSERT INTO course_lessons(course_version_id, chapter_position, position, kind, ref_id, title, exam_code)
    VALUES (v_cv_apt, 1, 1, 'LESSON', v_lv_apt, 'Bài 1: Thực chiến Aptis ESOL: Synonym Matching, Text Cohesion & Opinion Matching', 'APTIS');
    UPDATE course_versions SET status = 'IN_REVIEW' WHERE id = v_cv_apt;
    UPDATE course_versions SET status = 'PUBLISHED' WHERE id = v_cv_apt;
    UPDATE courses SET status = 'PUBLISHED' WHERE id = v_c_apt;
  ELSE
    SELECT id INTO v_c_apt FROM courses WHERE code = 'APT160' LIMIT 1;
  END IF;

  IF v_learner_id IS NOT NULL THEN
    SELECT id INTO v_order_id FROM orders WHERE code = 'SAMP26' LIMIT 1;
    IF v_order_id IS NOT NULL THEN
      IF v_c_sw IS NOT NULL AND NOT EXISTS (SELECT 1 FROM entitlements WHERE user_id = v_learner_id AND course_id = v_c_sw) THEN
        INSERT INTO entitlements(user_id, course_id, valid_from, valid_until, source_order_id)
        VALUES (v_learner_id, v_c_sw, now() - interval '9 days', now() + interval '81 days', v_order_id);
      END IF;
      IF v_c_tfl IS NOT NULL AND NOT EXISTS (SELECT 1 FROM entitlements WHERE user_id = v_learner_id AND course_id = v_c_tfl) THEN
        INSERT INTO entitlements(user_id, course_id, valid_from, valid_until, source_order_id)
        VALUES (v_learner_id, v_c_tfl, now() - interval '9 days', now() + interval '81 days', v_order_id);
      END IF;
      IF v_c_vst IS NOT NULL AND NOT EXISTS (SELECT 1 FROM entitlements WHERE user_id = v_learner_id AND course_id = v_c_vst) THEN
        INSERT INTO entitlements(user_id, course_id, valid_from, valid_until, source_order_id)
        VALUES (v_learner_id, v_c_vst, now() - interval '9 days', now() + interval '81 days', v_order_id);
      END IF;
      IF v_c_apt IS NOT NULL AND NOT EXISTS (SELECT 1 FROM entitlements WHERE user_id = v_learner_id AND course_id = v_c_apt) THEN
        INSERT INTO entitlements(user_id, course_id, valid_from, valid_until, source_order_id)
        VALUES (v_learner_id, v_c_apt, now() - interval '9 days', now() + interval '81 days', v_order_id);
      END IF;
    END IF;
  END IF;

  RAISE NOTICE 'Đã nạp thành công đủ 6 hệ thống kỳ thi, 90/90 dạng bài tập và 8 khóa học vào PostgreSQL!';
END $$;

-- ==============================================================================
-- 10. HỆ THỐNG 6 PHÒNG THI ẢO CHÍNH THỨC (FULL MULTI-SECTION VIRTUAL EXAMS)
--     TOEIC (7 Parts), TOEIC_SW (2 Sections), IELTS CDI (4 Sections),
--     TOEFL iBT (4 Sections), VSTEP Bộ GD&ĐT (4 Sections), Aptis ESOL (4 Sections)
-- ==============================================================================
DO $$
DECLARE
  v_author_id uuid;
BEGIN
  SELECT id INTO v_author_id FROM users WHERE email = 'author@english9x.vn';
  IF v_author_id IS NULL THEN SELECT id INTO v_author_id FROM users WHERE email = 'admin@english9x.vn'; END IF;
  IF v_author_id IS NULL THEN SELECT id INTO v_author_id FROM users ORDER BY created_at LIMIT 1; END IF;
  IF v_author_id IS NULL THEN RETURN; END IF;

  -- [1] Virtual Exam: TOEIC — ETS® TOEIC® Listening & Reading Official CBT Simulator 2026 (Full 7 Parts)
  IF NOT EXISTS (SELECT 1 FROM test_versions WHERE id = '88888888-1111-4000-8000-000000000001') THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000001', NULL, 'TOEIC', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000001', '77778888-aaaa-4000-8000-000000000001', NULL, 'TOEIC', 1, 'DRAFT', '{"title":"Part 1: Photographs","instructions":"For each question, listen to four statements about a photograph and select the one statement that best describes what you see."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000001', NULL, 'TOEIC', 'TOEIC_P1_PHOTO', '77778888-aaaa-4000-8000-000000000001', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000001', '77777777-aaaa-4000-8000-000000000001', NULL, 'TOEIC', 'TOEIC_P1_PHOTO', 1, 'PUBLISHED', '{"imageMediaId":"11111111-2222-4333-8444-000000000001","audioMediaId":"11111111-2222-4333-8444-000000000002","options":[{"key":"A","text":"(A)"},{"key":"B","text":"(B)"},{"key":"C","text":"(C)"},{"key":"D","text":"(D)"}]}'::jsonb, '{"slots":[["B"]],"transcript":"(A) Technicians are dismantling the server rack. (B) Analytics charts are displayed on the wide studio monitor. (C) Boxes are stacked across the doorway. (D) Visitors are boarding a shuttle bus."}'::jsonb, 'Statement (B) accurately describes the analytics display in the photograph.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000001', 1, '77777777-0000-4000-8000-000000000001', NULL, 'TOEIC') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000001';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000001';
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000002', NULL, 'TOEIC', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000002', '77778888-aaaa-4000-8000-000000000002', NULL, 'TOEIC', 1, 'DRAFT', '{"title":"Part 2: Question-Response","instructions":"Listen to a question or statement and three responses (A), (B), (C). Select the best response."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000002', NULL, 'TOEIC', 'TOEIC_P2_QUESTION_RESPONSE', '77778888-aaaa-4000-8000-000000000002', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000002', '77777777-aaaa-4000-8000-000000000002', NULL, 'TOEIC', 'TOEIC_P2_QUESTION_RESPONSE', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000002","options":[{"key":"A","text":"(A)"},{"key":"B","text":"(B)"},{"key":"C","text":"(C)"}]}'::jsonb, '{"slots":[["C"]],"transcript":"Q: When will the revised supplier contract be ready for signature? (A) In Conference Room 4B. (B) Yes, I signed up yesterday. (C) Legal will send the final PDF by noon."}'::jsonb, 'Response (C) answers the "When" question with a concrete deadline ("by noon").', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000002', 1, '77777777-0000-4000-8000-000000000002', NULL, 'TOEIC') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000002';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000002';
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000003', NULL, 'TOEIC', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000003', '77778888-aaaa-4000-8000-000000000003', NULL, 'TOEIC', 1, 'DRAFT', '{"title":"Part 3: Conversations (with Visual Graphic)","instructions":"Listen to the workplace conversation and review the accompanying chart to answer the question."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000003', NULL, 'TOEIC', 'TOEIC_P3_GRAPHIC', '77778888-aaaa-4000-8000-000000000003', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000003', '77777777-aaaa-4000-8000-000000000003', NULL, 'TOEIC', 'TOEIC_P3_GRAPHIC', 1, 'PUBLISHED', '{"imageMediaId":"11111111-2222-4333-8444-000000000007","audioMediaId":"11111111-2222-4333-8444-000000000002","stem":"Look at the graphic. Which quarterly column exceeded the division’s 35% clean-energy target first?","options":[{"key":"A","text":"Column 1 — Q1 (18%)"},{"key":"B","text":"Column 2 — Q2 (26%)"},{"key":"C","text":"Column 4 — Q4 Emerald Bar (38%)"},{"key":"D","text":"Column 3 — Q3 (31%)"}]}'::jsonb, '{"slots":[["C"]],"transcript":"W: Did our manufacturing plants cross the 35 percent clean-power milestone? M: Yes—right in the fourth column, that emerald bar hit 38 percent."}'::jsonb, 'The man identifies the fourth emerald bar reaching 38% (C).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000003', 1, '77777777-0000-4000-8000-000000000003', NULL, 'TOEIC') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000003';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000003';
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000004', NULL, 'TOEIC', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000004', '77778888-aaaa-4000-8000-000000000004', NULL, 'TOEIC', 1, 'DRAFT', '{"title":"Part 4: Short Talks","instructions":"Listen to the announcement and choose the best answer."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000004', NULL, 'TOEIC', 'TOEIC_P4_TALK', '77778888-aaaa-4000-8000-000000000004', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000004', '77777777-aaaa-4000-8000-000000000004', NULL, 'TOEIC', 'TOEIC_P4_TALK', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000002","stem":"What are conference attendees asked to do before entering Auditorium C?","options":[{"key":"A","text":"Scan their digital QR badge at the express kiosk"},{"key":"B","text":"Leave laptops at the hotel concierge"},{"key":"C","text":"Pay an extra seating fee in cash"},{"key":"D","text":"Print paper handouts on Floor 5"}]}'::jsonb, '{"slots":[["A"]],"transcript":"Attention delegates: Prior to entering Auditorium C for the keynote, please scan your digital QR badge at one of the express kiosks beside the entrance."}'::jsonb, 'Attendees must scan their digital QR badge at the express kiosk (A).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000004', 1, '77777777-0000-4000-8000-000000000004', NULL, 'TOEIC') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000004';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000004';
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000005', NULL, 'TOEIC', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000005', '77778888-aaaa-4000-8000-000000000005', NULL, 'TOEIC', 1, 'DRAFT', '{"title":"Part 5: Incomplete Sentences","instructions":"Select the word or phrase that best completes each sentence."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000005', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', '77778888-aaaa-4000-8000-000000000005', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000005', '77777777-aaaa-4000-8000-000000000005', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', 1, 'PUBLISHED', '{"stem":"All expense reimbursement claims must be submitted _______ the fifteenth of each month.","options":[{"key":"A","text":"by"},{"key":"B","text":"until"},{"key":"C","text":"while"},{"key":"D","text":"among"}]}'::jsonb, '{"slots":[["A"]]}'::jsonb, '"by" expresses a deadline before or on a specific date.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000005', 1, '77777777-0000-4000-8000-000000000005', NULL, 'TOEIC') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000006', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', '77778888-aaaa-4000-8000-000000000005', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000006', '77777777-aaaa-4000-8000-000000000006', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', 1, 'PUBLISHED', '{"stem":"AuraLogistics upgraded its cold-chain sensors to monitor pharmaceutical shipments more _______.","options":[{"key":"A","text":"precision"},{"key":"B","text":"precise"},{"key":"C","text":"precisely"},{"key":"D","text":"preciseness"}]}'::jsonb, '{"slots":[["C"]]}'::jsonb, 'An adverb ("precisely") modifies the verb "monitor".', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000005', 2, '77777777-0000-4000-8000-000000000006', NULL, 'TOEIC') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000005';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000005';
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000006', NULL, 'TOEIC', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000006', '77778888-aaaa-4000-8000-000000000006', NULL, 'TOEIC', 1, 'DRAFT', '{"title":"Part 6: Text Completion & Sentence Insertion","instructions":"Read the internal memo below and complete each numbered blank.","passage":"MEMORANDUM — To: All Hanoi & Da Nang Engineering Teams | From: Facilities Management\n\nStarting Monday, November 3, smart-card turnstiles in Tower B will undergo firmware modernization. [1] During the 48-hour upgrade window, staff members should enter via the North Atrium reception desk and show photo identification. Full biometric and mobile NFC tap access will resume on Wednesday morning."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000007', NULL, 'TOEIC', 'TOEIC_P6_SENTENCE_INSERTION', '77778888-aaaa-4000-8000-000000000006', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000007', '77777777-aaaa-4000-8000-000000000007', NULL, 'TOEIC', 'TOEIC_P6_SENTENCE_INSERTION', 1, 'PUBLISHED', '{"gapNumber":1,"stem":"Select the best sentence to insert into blank [1] in the memorandum.","options":[{"key":"A","text":"This scheduled upgrade will speed up morning badge recognition by 60 percent."},{"key":"B","text":"The cafeteria menu features three new vegetarian noodle bowls."},{"key":"C","text":"Annual sales quotas were finalized in January."},{"key":"D","text":"Please mail the defective printer cartridge to Osaka."}]}'::jsonb, '{"slots":[["A"]]}'::jsonb, '"This scheduled upgrade" connects directly to "undergo firmware modernization".', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000006', 1, '77777777-0000-4000-8000-000000000007', NULL, 'TOEIC') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000006';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000006';
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000007', NULL, 'TOEIC', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000007', '77778888-aaaa-4000-8000-000000000007', NULL, 'TOEIC', 1, 'DRAFT', '{"title":"Part 7: Reading Comprehension & Workplace Chat Thread","instructions":"Read the team messaging chain carefully and answer the questions.","passage":"=== Slack Workspace: #launch-ops (10:14 a.m. – 10:19 a.m.) ===\n\n• Linh Pham (10:14 a.m.): Morning team! Client demo for VietCloud starts at 11:00 a.m., and the staging dashboard is still showing last quarter’s currency rates.\n• Marcus Chen (10:16 a.m.): Checking the API gateway now—the FX cache didn’t refresh after midnight maintenance.\n• Linh Pham (10:17 a.m.): Can we push a manual cache flush without restarting the container?\n• Marcus Chen (10:18 a.m.): Already triggered it! Refresh your browser in thirty seconds.\n• Elena Vo (10:19 a.m.): Confirmed—live VND/USD rates look spot-on now. Great save, Marcus!"}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000008', NULL, 'TOEIC', 'TOEIC_P7_TEXT_MESSAGE_CHAIN', '77778888-aaaa-4000-8000-000000000007', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000008', '77777777-aaaa-4000-8000-000000000008', NULL, 'TOEIC', 'TOEIC_P7_TEXT_MESSAGE_CHAIN', 1, 'PUBLISHED', '{"stem":"At 10:18 a.m., what does Mr. Chen mean when he writes, \"Already triggered it\"?","options":[{"key":"A","text":"He postponed the 11:00 a.m. client meeting until Friday."},{"key":"B","text":"He manually flushed the currency-rate cache."},{"key":"C","text":"He shut down the entire database server."},{"key":"D","text":"He booked a taxi to the airport."}]}'::jsonb, '{"slots":[["B"]]}'::jsonb, 'He responds directly to Linh’s question ("Can we push a manual cache flush?").', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000007', 1, '77777777-0000-4000-8000-000000000008', NULL, 'TOEIC') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000009', NULL, 'TOEIC', 'TOEIC_P7_SINGLE_PASSAGE', '77778888-aaaa-4000-8000-000000000007', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000009', '77777777-aaaa-4000-8000-000000000009', NULL, 'TOEIC', 'TOEIC_P7_SINGLE_PASSAGE', 1, 'PUBLISHED', '{"stem":"What does Ms. Vo confirm at 10:19 a.m.?","options":[{"key":"A","text":"The updated exchange rates are displaying accurately on the staging dashboard."},{"key":"B","text":"The client canceled their subscription."},{"key":"C","text":"The projector in Room 202 needs a new HDMI cable."},{"key":"D","text":"Lunch catering has arrived."}]}'::jsonb, '{"slots":[["A"]]}'::jsonb, 'Elena confirms "live VND/USD rates look spot-on now" (A).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000007', 2, '77777777-0000-4000-8000-000000000009', NULL, 'TOEIC') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000007';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000007';
    INSERT INTO tests(id, owner_org_id, exam_code, variant, created_by) VALUES ('88888888-aaaa-4000-8000-000000000001', NULL, 'TOEIC', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO test_versions(id, test_id, owner_org_id, exam_code, variant, version_no, status, title, max_resumes, created_by) VALUES ('88888888-1111-4000-8000-000000000001', '88888888-aaaa-4000-8000-000000000001', NULL, 'TOEIC', NULL, 1, 'DRAFT', 'ETS® TOEIC® Listening & Reading Official CBT Simulator 2026 (Full 7 Parts)', 3, v_author_id);
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000001', 1, 'P1', 300, NULL, 'TOEIC');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000001', 1, 1, '77778888-0000-4000-8000-000000000001', NULL, 'TOEIC');
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000001', 2, 'P2', 480, NULL, 'TOEIC');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000001', 2, 1, '77778888-0000-4000-8000-000000000002', NULL, 'TOEIC');
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000001', 3, 'P3', 900, NULL, 'TOEIC');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000001', 3, 1, '77778888-0000-4000-8000-000000000003', NULL, 'TOEIC');
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000001', 4, 'P4', 900, NULL, 'TOEIC');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000001', 4, 1, '77778888-0000-4000-8000-000000000004', NULL, 'TOEIC');
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000001', 5, 'P5', 900, NULL, 'TOEIC');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000001', 5, 1, '77778888-0000-4000-8000-000000000005', NULL, 'TOEIC');
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000001', 6, 'P6', 900, NULL, 'TOEIC');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000001', 6, 1, '77778888-0000-4000-8000-000000000006', NULL, 'TOEIC');
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000001', 7, 'P7', 2100, NULL, 'TOEIC');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000001', 7, 1, '77778888-0000-4000-8000-000000000007', NULL, 'TOEIC');
    UPDATE test_versions SET status = 'IN_REVIEW' WHERE id = '88888888-1111-4000-8000-000000000001';
    UPDATE test_versions SET status = 'PUBLISHED' WHERE id = '88888888-1111-4000-8000-000000000001';
    INSERT INTO score_tables(id, owner_org_id, exam_code, skill, scope, test_id) VALUES ('88889999-aaaa-4000-8000-000000000001', NULL, 'TOEIC', 'LISTENING', 'TEST', '88888888-aaaa-4000-8000-000000000001');
    INSERT INTO score_table_versions(id, score_table_id, owner_org_id, exam_code, version_no, status, entries) VALUES ('88889999-1111-4000-8000-000000000001', '88889999-aaaa-4000-8000-000000000001', NULL, 'TOEIC', 1, 'PUBLISHED', '[{"raw":0,"scaled":5},{"raw":1,"scaled":130},{"raw":2,"scaled":245},{"raw":3,"scaled":370},{"raw":4,"scaled":495}]'::jsonb);
    INSERT INTO score_tables(id, owner_org_id, exam_code, skill, scope, test_id) VALUES ('88889999-aaaa-4000-8000-000000000002', NULL, 'TOEIC', 'READING', 'TEST', '88888888-aaaa-4000-8000-000000000001');
    INSERT INTO score_table_versions(id, score_table_id, owner_org_id, exam_code, version_no, status, entries) VALUES ('88889999-1111-4000-8000-000000000002', '88889999-aaaa-4000-8000-000000000002', NULL, 'TOEIC', 1, 'PUBLISHED', '[{"raw":0,"scaled":5},{"raw":1,"scaled":110},{"raw":2,"scaled":210},{"raw":3,"scaled":310},{"raw":4,"scaled":405},{"raw":5,"scaled":495}]'::jsonb);
  END IF;

  -- [2] Virtual Exam: TOEIC_SW — ETS® TOEIC® Speaking & Writing Official Headset Workstation 2026
  IF NOT EXISTS (SELECT 1 FROM test_versions WHERE id = '88888888-1111-4000-8000-000000000002') THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000008', NULL, 'TOEIC_SW', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000008', '77778888-aaaa-4000-8000-000000000008', NULL, 'TOEIC_SW', 1, 'DRAFT', '{"title":"TOEIC® Speaking Test (Questions 1–11 Representative Tasks)","instructions":"Check your headset microphone before starting each timed task. Preparation and speaking timers run automatically."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000010', NULL, 'TOEIC_SW', 'TOEIC_SW_S_READ_ALOUD', '77778888-aaaa-4000-8000-000000000008', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000010', '77777777-aaaa-4000-8000-000000000010', NULL, 'TOEIC_SW', 'TOEIC_SW_S_READ_ALOUD', 1, 'PUBLISHED', '{"topic":"Questions 1–2: Read an Announcement Aloud","readingText":"Welcome to the Saigon Innovation Summit. Afternoon breakout workshops on cloud cybersecurity, sustainable packaging, and cross-border payments will begin at one-thirty on the mezzanine level.","prepareSeconds":3,"speakSeconds":30}'::jsonb, '{"sampleAnswer":"Read clearly with natural rising intonation across the three workshop topics and crisp word-final consonants."}'::jsonb, 'ETS scores Read Aloud on Pronunciation and Intonation/Stress.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000008', 1, '77777777-0000-4000-8000-000000000010', NULL, 'TOEIC_SW') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000011', NULL, 'TOEIC_SW', 'TOEIC_SW_S_PROPOSE_USING_INFO', '77778888-aaaa-4000-8000-000000000008', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000011', '77777777-aaaa-4000-8000-000000000011', NULL, 'TOEIC_SW', 'TOEIC_SW_S_PROPOSE_USING_INFO', 1, 'PUBLISHED', '{"referenceSchedule":"=== Pacific Tech Training Day — Room B12 ===\n• 09:00 – 10:30 | Data Privacy Compliance | Facilitator: Mr. Hoang\n• 11:00 – 12:30 | AI Prompt Engineering | Facilitator: Ms. Patel *(Moved to Auditorium 1)*\n• 14:00 – 15:30 | Executive Presentation Skills | Lunch voucher included","topic":"Questions 8–10: Respond to three caller questions using the schedule above.","questions":["1. What time does the Data Privacy Compliance session start?","2. My calendar says AI Prompt Engineering is in Room B12—is that still right?","3. What sessions take place from late morning through the afternoon?"],"prepareSeconds":3,"speakSeconds":30}'::jsonb, '{"sampleAnswer":"Data Privacy starts at 9:00 a.m. Note that Ms. Patel’s 11:00 a.m. AI Prompt Engineering workshop has moved from Room B12 to Auditorium 1, followed by Presentation Skills at 2:00 p.m."}'::jsonb, 'Must catch the asterisk note (*Moved to Auditorium 1*).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000008', 2, '77777777-0000-4000-8000-000000000011', NULL, 'TOEIC_SW') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000008';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000008';
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000009', NULL, 'TOEIC_SW', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000009', '77778888-aaaa-4000-8000-000000000009', NULL, 'TOEIC_SW', 1, 'DRAFT', '{"title":"TOEIC® Writing Test (Picture Sentence, Email Response & Opinion Essay)","instructions":"Complete all three writing tasks within 60 minutes. Monitor the word count indicator below each editor."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000012', NULL, 'TOEIC_SW', 'TOEIC_SW_W_PICTURE_SENTENCE', '77778888-aaaa-4000-8000-000000000009', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000012', '77777777-aaaa-4000-8000-000000000012', NULL, 'TOEIC_SW', 'TOEIC_SW_W_PICTURE_SENTENCE', 1, 'PUBLISHED', '{"imageMediaId":"11111111-2222-4333-8444-000000000008","keywords":["collaborate","screen"],"prompt":"Write ONE complete sentence based on the workspace image using BOTH required words: \"collaborate\" and \"screen\".","minWords":8}'::jsonb, '{"sampleAnswer":"Team members collaborate efficiently around the analytics workstation while key performance charts appear on the wide screen."}'::jsonb, 'Uses both mandatory keywords accurately in one grammatical sentence.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000009', 1, '77777777-0000-4000-8000-000000000012', NULL, 'TOEIC_SW') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000013', NULL, 'TOEIC_SW', 'TOEIC_SW_W_EMAIL_RESPONSE', '77778888-aaaa-4000-8000-000000000009', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000013', '77777777-aaaa-4000-8000-000000000013', NULL, 'TOEIC_SW', 'TOEIC_SW_W_EMAIL_RESPONSE', 1, 'PUBLISHED', '{"receivedEmail":"From: H. Lindqvist <hlindqvist@nordichome.se>\nTo: Account Support\nSubject: Bulk Furniture Delivery for New Showroom\n\nHello, We ordered 40 ergonomic desks scheduled for delivery on May 18, but our freight elevator will be under repair that morning. Could we shift delivery to the afternoon or May 19? Also, please let us know assembly options.","prompt":"Respond to Ms. Lindqvist’s email: (1) confirm a new delivery slot, (2) explain two on-site assembly options, and (3) ask one question about loading-dock clearance.","minWords":80}'::jsonb, '{"sampleAnswer":"Dear Ms. Lindqvist, We would be glad to reschedule your 40-desk shipment to May 19 at 9:00 a.m. once your freight elevator is operational. We offer both full white-glove technician assembly and pre-assembled tabletops. Could you confirm the height clearance of your rear loading dock? Best regards, Support Team."}'::jsonb, 'Addresses all three required tasks in professional business register.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000009', 2, '77777777-0000-4000-8000-000000000013', NULL, 'TOEIC_SW') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000014', NULL, 'TOEIC_SW', 'TOEIC_SW_W_OPINION_ESSAY', '77778888-aaaa-4000-8000-000000000009', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000014', '77777777-aaaa-4000-8000-000000000014', NULL, 'TOEIC_SW', 'TOEIC_SW_W_OPINION_ESSAY', 1, 'PUBLISHED', '{"prompt":"Do you agree or disagree that offering a four-day compressed workweek improves long-term company performance? Give specific reasons and examples (at least 250 words).","minWords":250}'::jsonb, '{"sampleAnswer":"A well-structured four-day workweek strengthens focus, cuts burnout, and boosts retention across knowledge-intensive industries."}'::jsonb, 'ETS scores Opinion Essay (0–5) on thesis clarity, concrete workplace examples, and syntactic variety.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000009', 3, '77777777-0000-4000-8000-000000000014', NULL, 'TOEIC_SW') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000009';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000009';
    INSERT INTO tests(id, owner_org_id, exam_code, variant, created_by) VALUES ('88888888-aaaa-4000-8000-000000000002', NULL, 'TOEIC_SW', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO test_versions(id, test_id, owner_org_id, exam_code, variant, version_no, status, title, max_resumes, created_by) VALUES ('88888888-1111-4000-8000-000000000002', '88888888-aaaa-4000-8000-000000000002', NULL, 'TOEIC_SW', NULL, 1, 'DRAFT', 'ETS® TOEIC® Speaking & Writing Official Headset Workstation 2026', 3, v_author_id);
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000002', 1, 'SPEAKING', 1200, NULL, 'TOEIC_SW');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000002', 1, 1, '77778888-0000-4000-8000-000000000008', NULL, 'TOEIC_SW');
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000002', 2, 'WRITING', 3600, NULL, 'TOEIC_SW');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000002', 2, 1, '77778888-0000-4000-8000-000000000009', NULL, 'TOEIC_SW');
    UPDATE test_versions SET status = 'IN_REVIEW' WHERE id = '88888888-1111-4000-8000-000000000002';
    UPDATE test_versions SET status = 'PUBLISHED' WHERE id = '88888888-1111-4000-8000-000000000002';
  END IF;

  -- [3] Virtual Exam: IELTS — IELTS™ Academic Computer-Delivered (CDI) Official Mock Test 2026
  IF NOT EXISTS (SELECT 1 FROM test_versions WHERE id = '88888888-1111-4000-8000-000000000003') THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000010', NULL, 'IELTS', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000010', '77778888-aaaa-4000-8000-000000000010', NULL, 'IELTS', 1, 'DRAFT', '{"title":"IELTS Listening (Computer-Delivered Audio — Single Play)","instructions":"Listen to the campus orientation recording and answer Questions 1–3. Audio plays once automatically.","audioMediaId":"11111111-2222-4333-8444-000000000005"}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000015', NULL, 'IELTS', 'IELTS_L_PLAN_MAP_DIAGRAM_LABELLING', '77778888-aaaa-4000-8000-000000000010', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000015', '77777777-aaaa-4000-8000-000000000015', NULL, 'IELTS', 'IELTS_L_PLAN_MAP_DIAGRAM_LABELLING', 1, 'PUBLISHED', '{"imageMediaId":"11111111-2222-4333-8444-000000000003","audioMediaId":"11111111-2222-4333-8444-000000000005","labelNumber":11,"choices":[{"key":"A","text":"West Pavilion — Acoustic Studio"},{"key":"B","text":"Central Courtyard — Solar Cafe"},{"key":"C","text":"East Wing — Marine Robotics Lab"},{"key":"D","text":"South Entrance — Visitor Lockers"}]}'::jsonb, '{"slots":[["C"]],"transcript":"Advisor: Passing the courtyard fountain, head straight to the green East Wing marked 11—that houses our Marine Robotics Lab."}'::jsonb, 'East Wing marked 11 corresponds to C.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000010', 1, '77777777-0000-4000-8000-000000000015', NULL, 'IELTS') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000016', NULL, 'IELTS', 'IELTS_L_FORM_NOTE_TABLE_FLOW_CHART_SUMMARY_COMPLETION', '77778888-aaaa-4000-8000-000000000010', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000016', '77777777-aaaa-4000-8000-000000000016', NULL, 'IELTS', 'IELTS_L_FORM_NOTE_TABLE_FLOW_CHART_SUMMARY_COMPLETION', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000005","title":"Marine Fieldwork Registration Notes (ONE WORD AND/OR A NUMBER)","text":"Departure gate: Gate [[1]] — Mandatory safety item: life [[2]]"}'::jsonb, '{"slots":[["4","four"],["jacket","vest"]],"maxWords":1,"transcript":"Advisor: Coaches leave from Gate 4 sharp at seven, and every student must wear an approved life jacket on deck."}'::jsonb, 'Gate 4 and life jacket/vest.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000010', 2, '77777777-0000-4000-8000-000000000016', NULL, 'IELTS') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000017', NULL, 'IELTS', 'IELTS_L_MULTIPLE_CHOICE', '77778888-aaaa-4000-8000-000000000010', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000017', '77777777-aaaa-4000-8000-000000000017', NULL, 'IELTS', 'IELTS_L_MULTIPLE_CHOICE', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000005","stem":"Which TWO datasets will first-year students collect during Saturday’s bay survey?","selectCount":2,"options":[{"key":"A","text":"Dissolved oxygen levels"},{"key":"B","text":"Deep-trench volcanic lava samples"},{"key":"C","text":"Microplastic filter counts"},{"key":"D","text":"Commercial airline radar logs"}]}'::jsonb, '{"slots":[["A","C"]],"transcript":"Advisor: Your team will log dissolved oxygen readings every kilometer and count surface microplastic particles in fine-mesh filters."}'::jsonb, 'Dissolved oxygen (A) and microplastic filter counts (C).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000010', 3, '77777777-0000-4000-8000-000000000017', NULL, 'IELTS') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000010';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000010';
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000011', NULL, 'IELTS', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000011', '77778888-aaaa-4000-8000-000000000011', NULL, 'IELTS', 1, 'DRAFT', '{"title":"Academic Reading Passage: Tidal Lagoon Batteries & Coastal Micro-Grids","instructions":"Read the passage on the left pane (use Highlight & Notes tools freely) and answer Questions 1–4.","passage":"Paragraph A — While wind and solar photovoltaic farms now generate the cheapest bulk electricity in history, both sources fluctuate with weather and daylight. Island municipalities across Scotland and northern Japan are turning to predictable lunar tides to anchor 24-hour renewable micro-grids. Measurements on Orkney revealed that bidirectional tidal turbines achieved an 84 percent capacity availability across winter storms.\n\nParagraph B — Engineers have also paired tidal barrages with seawater pumped-hydro storage. During off-peak midnight hours, surplus turbine power pumps seawater into cliff-top basalt reservoirs. When evening household demand surges, water cascades back through reversible Francis runners, restoring grid frequency within twelve seconds.\n\nParagraph C — Critics once warned that fast-spinning blades would endanger migrating harbour seals. However, acoustic-camera monitoring by Dr. Fiona MacLeod demonstrated that slow-rotation rim-driven rotors emit a clear low-frequency hum, allowing marine mammals to detect and detour safely around turbine arrays.\n\nParagraph D — Constructing a coastal pumped-storage loop follows four disciplined engineering phases: first, geological coring verifies impermeable basalt bedrock on the cliff plateau; second, crews line the upper basin with flexible polymer membranes; third, high-pressure composite penstocks are trenched down the slope; and finally, reversible turbine-generators are synchronized with the local substation."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000018', NULL, 'IELTS', 'IELTS_R_IDENTIFYING_INFORMATION', '77778888-aaaa-4000-8000-000000000011', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000018', '77777777-aaaa-4000-8000-000000000018', NULL, 'IELTS', 'IELTS_R_IDENTIFYING_INFORMATION', 1, 'PUBLISHED', '{"statement":"Bidirectional tidal turbines on Orkney maintained 84 percent availability during winter storm periods."}'::jsonb, '{"slots":[["TRUE"]]}'::jsonb, 'Explicitly confirmed at the end of Paragraph A.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000011', 1, '77777777-0000-4000-8000-000000000018', NULL, 'IELTS') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000019', NULL, 'IELTS', 'IELTS_R_MATCHING_HEADINGS', '77778888-aaaa-4000-8000-000000000011', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000019', '77777777-aaaa-4000-8000-000000000019', NULL, 'IELTS', 'IELTS_R_MATCHING_HEADINGS', 1, 'PUBLISHED', '{"instruction":"Choose the correct heading (i–iv) for Paragraphs B and C.","items":[{"text":"Paragraph B"},{"text":"Paragraph C"}],"choices":[{"key":"i","text":"Cliff-top seawater storage for rapid peak-hour balancing"},{"key":"ii","text":"Empirical wildlife tracking dispelling safety fears"},{"key":"iii","text":"Taxation disputes over offshore oil rigs"},{"key":"iv","text":"Declining rainfall across desert basins"}]}'::jsonb, '{"slots":[["i"],["ii"]]}'::jsonb, 'Paragraph B covers cliff-top pumped storage (i); Paragraph C covers seal acoustic-camera evidence (ii).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000011', 2, '77777777-0000-4000-8000-000000000019', NULL, 'IELTS') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000020', NULL, 'IELTS', 'IELTS_R_SENTENCE_COMPLETION', '77778888-aaaa-4000-8000-000000000011', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000020', '77777777-aaaa-4000-8000-000000000020', NULL, 'IELTS', 'IELTS_R_SENTENCE_COMPLETION', 1, 'PUBLISHED', '{"text":"Reversible runners restore micro-grid frequency within [[1]] seconds during evening demand spikes."}'::jsonb, '{"slots":[["12","twelve"]],"maxWords":1}'::jsonb, 'Paragraph B states "within twelve seconds".', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000011', 3, '77777777-0000-4000-8000-000000000020', NULL, 'IELTS') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000021', NULL, 'IELTS', 'IELTS_R_FLOW_CHART_ORDERING', '77778888-aaaa-4000-8000-000000000011', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000021', '77777777-aaaa-4000-8000-000000000021', NULL, 'IELTS', 'IELTS_R_FLOW_CHART_ORDERING', 1, 'PUBLISHED', '{"instruction":"Arrange the four construction stages of a coastal pumped-storage loop (Paragraph D) in order.","items":[{"key":"A","text":"Synchronize reversible turbine-generators with the local substation."},{"key":"B","text":"Conduct geological coring to confirm impermeable basalt bedrock."},{"key":"C","text":"Line the upper cliff basin with flexible polymer membranes."},{"key":"D","text":"Trench high-pressure composite penstocks down the coastal slope."}]}'::jsonb, '{"slots":[["B"],["C"],["D"],["A"]]}'::jsonb, 'Paragraph D order: B -> C -> D -> A.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000011', 4, '77777777-0000-4000-8000-000000000021', NULL, 'IELTS') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000011';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000011';
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000012', NULL, 'IELTS', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000012', '77778888-aaaa-4000-8000-000000000012', NULL, 'IELTS', 1, 'DRAFT', '{"title":"IELTS Academic Writing (Task 1 & Task 2)","instructions":"You have 60 minutes for both tasks. Spend about 20 minutes on Task 1 (≥150 words) and 40 minutes on Task 2 (≥250 words)."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000022', NULL, 'IELTS', 'IELTS_W_AC_TASK1', '77778888-aaaa-4000-8000-000000000012', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000022', '77777777-aaaa-4000-8000-000000000022', NULL, 'IELTS', 'IELTS_W_AC_TASK1', 1, 'PUBLISHED', '{"imageMediaId":"11111111-2222-4333-8444-000000000006","minWords":150,"prompt":"Writing Task 1: The chart compares the share of zero-emission public buses across five metropolitan areas between 2018 and 2026. Summarise the main features and make relevant comparisons."}'::jsonb, '{"sampleAnswer":"The bar chart illustrates the rapid transition toward zero-emission transit fleets across five major cities from 2018 to 2026."}'::jsonb, 'Include an overview paragraph and grouped quantitative comparisons.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000012', 1, '77777777-0000-4000-8000-000000000022', NULL, 'IELTS') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000023', NULL, 'IELTS', 'IELTS_W_TASK2', '77778888-aaaa-4000-8000-000000000012', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000023', '77777777-aaaa-4000-8000-000000000023', NULL, 'IELTS', 'IELTS_W_TASK2', 1, 'PUBLISHED', '{"minWords":250,"prompt":"Writing Task 2: Some educators argue that university assessments should shift away from timed written exams toward collaborative real-world projects. Discuss both views and give your own opinion."}'::jsonb, '{"sampleAnswer":"Balanced university assessment combines proctored individual mastery checks with authentic team-based engineering and research projects."}'::jsonb, 'Task 2 carries twice the weight of Task 1 in IELTS Writing.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000012', 2, '77777777-0000-4000-8000-000000000023', NULL, 'IELTS') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000012';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000012';
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000013', NULL, 'IELTS', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000013', '77778888-aaaa-4000-8000-000000000013', NULL, 'IELTS', 1, 'DRAFT', '{"title":"IELTS Speaking (Parts 1, 2 & 3 Recorded Assessment)","instructions":"Verify your microphone level, review the Cue Card during preparation countdown, and speak clearly."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000024', NULL, 'IELTS', 'IELTS_S_PART2', '77778888-aaaa-4000-8000-000000000013', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000024', '77777777-aaaa-4000-8000-000000000024', NULL, 'IELTS', 'IELTS_S_PART2', 1, 'PUBLISHED', '{"topic":"Describe an innovative public space or green park in a city you have visited.","bulletPoints":["where the public space is located","what architectural or ecological features make it distinctive","how local residents use the area throughout the day","and explain why you think other cities should adopt similar designs"],"prepareSeconds":3,"speakSeconds":30}'::jsonb, '{"sampleAnswer":"One memorable urban oasis I visited is the revitalized waterfront park along Da Nang’s Han River..."}'::jsonb, 'Cover all four cue-card prompts with natural discourse markers.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000013', 1, '77777777-0000-4000-8000-000000000024', NULL, 'IELTS') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000013';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000013';
    INSERT INTO tests(id, owner_org_id, exam_code, variant, created_by) VALUES ('88888888-aaaa-4000-8000-000000000003', NULL, 'IELTS', 'AC', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO test_versions(id, test_id, owner_org_id, exam_code, variant, version_no, status, title, max_resumes, created_by) VALUES ('88888888-1111-4000-8000-000000000003', '88888888-aaaa-4000-8000-000000000003', NULL, 'IELTS', 'AC', 1, 'DRAFT', 'IELTS™ Academic Computer-Delivered (CDI) Official Mock Test 2026', 3, v_author_id);
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000003', 1, 'LISTENING', 1800, NULL, 'IELTS');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000003', 1, 1, '77778888-0000-4000-8000-000000000010', NULL, 'IELTS');
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000003', 2, 'READING', 3600, NULL, 'IELTS');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000003', 2, 1, '77778888-0000-4000-8000-000000000011', NULL, 'IELTS');
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000003', 3, 'WRITING', 3600, NULL, 'IELTS');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000003', 3, 1, '77778888-0000-4000-8000-000000000012', NULL, 'IELTS');
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000003', 4, 'SPEAKING', 840, NULL, 'IELTS');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000003', 4, 1, '77778888-0000-4000-8000-000000000013', NULL, 'IELTS');
    UPDATE test_versions SET status = 'IN_REVIEW' WHERE id = '88888888-1111-4000-8000-000000000003';
    UPDATE test_versions SET status = 'PUBLISHED' WHERE id = '88888888-1111-4000-8000-000000000003';
    INSERT INTO score_tables(id, owner_org_id, exam_code, skill, scope, test_id) VALUES ('88889999-aaaa-4000-8000-000000000003', NULL, 'IELTS', 'LISTENING', 'TEST', '88888888-aaaa-4000-8000-000000000003');
    INSERT INTO score_table_versions(id, score_table_id, owner_org_id, exam_code, version_no, status, entries) VALUES ('88889999-1111-4000-8000-000000000003', '88889999-aaaa-4000-8000-000000000003', NULL, 'IELTS', 1, 'PUBLISHED', '[{"raw":0,"scaled":0},{"raw":1,"scaled":5.5},{"raw":2,"scaled":7},{"raw":3,"scaled":8.5}]'::jsonb);
    INSERT INTO score_tables(id, owner_org_id, exam_code, skill, scope, test_id) VALUES ('88889999-aaaa-4000-8000-000000000004', NULL, 'IELTS', 'READING_AC', 'TEST', '88888888-aaaa-4000-8000-000000000003');
    INSERT INTO score_table_versions(id, score_table_id, owner_org_id, exam_code, version_no, status, entries) VALUES ('88889999-1111-4000-8000-000000000004', '88889999-aaaa-4000-8000-000000000004', NULL, 'IELTS', 1, 'PUBLISHED', '[{"raw":0,"scaled":0},{"raw":1,"scaled":5},{"raw":2,"scaled":6.5},{"raw":3,"scaled":7.5},{"raw":4,"scaled":9}]'::jsonb);
  END IF;

  -- [4] Virtual Exam: TOEFL — ETS® TOEFL iBT® Full Academic Simulator (New 116-Min TestReady Edition)
  IF NOT EXISTS (SELECT 1 FROM test_versions WHERE id = '88888888-1111-4000-8000-000000000004') THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000014', NULL, 'TOEFL', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000014', '77778888-aaaa-4000-8000-000000000014', NULL, 'TOEFL', 1, 'DRAFT', '{"title":"TOEFL iBT Reading Passage: Ancient Mayan Zeolite Water Filtration at Tikal","instructions":"Read the academic passage in the left column and answer Questions 1–4 using the Back / Next buttons.","passage":"Paragraph 1 — Thriving in a seasonal tropical forest devoid of permanent rivers, the Classic Mayan metropolis of Tikal sustained tens of thousands of inhabitants through an intricate network of plastered reservoirs. [A] For decades, archaeologists puzzled over how stagnant dry-season impoundments remained potable rather than breeding lethal cyanobacteria blooms. [B] Recent mineralogical excavations at the Corriental reservoir uncovered a sophisticated answer: imported quartz sand mixed with volcanic zeolite crystals. [C] Because zeolites were absent from local limestone ridges, Mayan hydraulic engineers must have quarried and transported them nearly thirty kilometers overland. [D]\n\nParagraph 2 — Zeolite is a microporous aluminosilicate whose honeycombed crystal lattice traps heavy metals, nitrogen compounds, and waterborne microbes down to the molecular scale. Until Corriental was dated to roughly 2,185 years ago, historians credited nineteenth-century European waterworks with pioneering zeolite filtration.\n\nParagraph 3 — Following catastrophic ninth-century droughts and trade disruptions that cut access to fresh volcanic filter media, reservoir sediment cores show rising mercury and algal toxin levels that hastened urban abandonment."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000025', NULL, 'TOEFL', 'TOEFL_R_FACTUAL_DETAIL', '77778888-aaaa-4000-8000-000000000014', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000025', '77777777-aaaa-4000-8000-000000000025', NULL, 'TOEFL', 'TOEFL_R_FACTUAL_DETAIL', 1, 'PUBLISHED', '{"stem":"According to Paragraph 2, what physical property enables zeolite to purify drinking water?","options":[{"key":"A","text":"Its honeycombed microporous lattice captures microbes and heavy metals."},{"key":"B","text":"It boils reservoir water using geothermal heat."},{"key":"C","text":"It releases chlorine gas when exposed to sunlight."},{"key":"D","text":"It dissolves limestone bedrock into fresh springs."}]}'::jsonb, '{"slots":[["A"]]}'::jsonb, 'Paragraph 2 describes zeolite’s microporous honeycombed crystal lattice trapping microbes and heavy metals.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000014', 1, '77777777-0000-4000-8000-000000000025', NULL, 'TOEFL') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000026', NULL, 'TOEFL', 'TOEFL_R_VOCABULARY', '77778888-aaaa-4000-8000-000000000014', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000026', '77777777-aaaa-4000-8000-000000000026', NULL, 'TOEFL', 'TOEFL_R_VOCABULARY', 1, 'PUBLISHED', '{"targetWord":"devoid of","stem":"The phrase \"devoid of\" in Paragraph 1 is closest in meaning to:","options":[{"key":"A","text":"flooded by"},{"key":"B","text":"completely lacking"},{"key":"C","text":"famous for"},{"key":"D","text":"mapped alongside"}]}'::jsonb, '{"slots":[["B"]]}'::jsonb, '"devoid of permanent rivers" = completely lacking permanent rivers.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000014', 2, '77777777-0000-4000-8000-000000000026', NULL, 'TOEFL') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000027', NULL, 'TOEFL', 'TOEFL_R_INSERT_TEXT', '77778888-aaaa-4000-8000-000000000014', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000027', '77777777-aaaa-4000-8000-000000000027', NULL, 'TOEFL', 'TOEFL_R_INSERT_TEXT', 1, 'PUBLISHED', '{"targetSentence":"This deliberate long-distance sourcing underscores that Mayan builders understood the mineral’s purifying value.","stem":"Look at the four squares [A], [B], [C], and [D] in Paragraph 1. Where would the highlighted sentence best fit?","options":[{"key":"A","text":"Position [A]"},{"key":"B","text":"Position [B]"},{"key":"C","text":"Position [C]"},{"key":"D","text":"Position [D]"}]}'::jsonb, '{"slots":[["D"]]}'::jsonb, '"This deliberate long-distance sourcing" refers directly to transporting zeolites 30 kilometers overland right before [D].', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000014', 3, '77777777-0000-4000-8000-000000000027', NULL, 'TOEFL') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000028', NULL, 'TOEFL', 'TOEFL_R_PROSE_SUMMARY', '77778888-aaaa-4000-8000-000000000014', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000028', '77777777-aaaa-4000-8000-000000000028', NULL, 'TOEFL', 'TOEFL_R_PROSE_SUMMARY', 1, 'PUBLISHED', '{"introductorySentence":"Archaeological evidence at Tikal reveals an advanced ancient water-purification system using volcanic minerals.","stem":"Select the THREE answer choices that express the most important ideas in the passage.","selectCount":3,"options":[{"key":"A","text":"Mayan engineers hauled quartz and zeolite thirty kilometers to filter dry-season rainwater in Corriental reservoir."},{"key":"B","text":"Limestone ridges around Tikal were formed during the Cretaceous period."},{"key":"C","text":"Zeolite’s molecular lattice removed toxins and pathogens millennia before modern European zeolite filters."},{"key":"D","text":"Nineteenth-century European cities built cast-iron aqueducts."},{"key":"E","text":"Disrupted mineral supply lines during ninth-century droughts degraded water quality and contributed to Tikal’s decline."},{"key":"F","text":"Cyanobacteria turn shallow ponds bright green in July."}]}'::jsonb, '{"slots":[["A","C","E"]]}'::jsonb, 'A (Paragraph 1), C (Paragraph 2), and E (Paragraph 3) synthesize the passage’s three core arguments.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000014', 4, '77777777-0000-4000-8000-000000000028', NULL, 'TOEFL') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000014';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000014';
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000015', NULL, 'TOEFL', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000015', '77778888-aaaa-4000-8000-000000000015', NULL, 'TOEFL', 1, 'DRAFT', '{"title":"TOEFL iBT Listening: Environmental Engineering Lecture","instructions":"Listen to the university lecture (plays once) and answer Questions 1–3.","audioMediaId":"11111111-2222-4333-8444-000000000009"}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000029', NULL, 'TOEFL', 'TOEFL_L_GIST', '77778888-aaaa-4000-8000-000000000015', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000029', '77777777-aaaa-4000-8000-000000000029', NULL, 'TOEFL', 'TOEFL_L_GIST', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000009","stem":"What is the lecture mainly about?","options":[{"key":"A","text":"How mycelium fungal networks transform agricultural waste into biodegradable packaging foam"},{"key":"B","text":"How to price supermarket mushrooms"},{"key":"C","text":"The history of glass bottle recycling in 1920"},{"key":"D","text":"Why cardboard boxes cannot be printed in color"}]}'::jsonb, '{"slots":[["A"]],"transcript":"Professor: Today we’re looking at mycelium composites—how fungal root threads bind corn husks into shock-absorbing packaging that decomposes in backyard soil within forty days."}'::jsonb, 'The lecture focuses on mycelium composite biodegradable packaging (A).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000015', 1, '77777777-0000-4000-8000-000000000029', NULL, 'TOEFL') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000030', NULL, 'TOEFL', 'TOEFL_L_FUNCTION_ATTITUDE', '77778888-aaaa-4000-8000-000000000015', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000030', '77777777-aaaa-4000-8000-000000000030', NULL, 'TOEFL', 'TOEFL_L_FUNCTION_ATTITUDE', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000009","replayExcerpt":"Professor: \"Styrofoam cushions a laptop for forty-eight hours in transit, then sits in a landfill for five centuries. Talk about a mismatch!\"","stem":"Why does the professor say, \"Talk about a mismatch!\"?","options":[{"key":"A","text":"To criticize the extreme disproportion between polystyrene’s brief useful life and its environmental persistence"},{"key":"B","text":"To complain that laptop screens have mismatched dimensions"},{"key":"C","text":"To praise polystyrene durability for bridge construction"},{"key":"D","text":"To announce a change in exam grading weights"}]}'::jsonb, '{"slots":[["A"]],"transcript":"Professor: Styrofoam cushions a laptop for forty-eight hours in transit, then sits in a landfill for five centuries. Talk about a mismatch!"}'::jsonb, 'Highlights the stark mismatch between 48 hours of utility and 500 years of waste (A).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000015', 2, '77777777-0000-4000-8000-000000000030', NULL, 'TOEFL') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000031', NULL, 'TOEFL', 'TOEFL_L_PROCESS_ORDERING', '77778888-aaaa-4000-8000-000000000015', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000031', '77777777-aaaa-4000-8000-000000000031', NULL, 'TOEFL', 'TOEFL_L_PROCESS_ORDERING', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000009","instruction":"Order the four steps of manufacturing mycelium protective packaging from 1st to 4th.","items":[{"key":"A","text":"Kiln-bake the molded part briefly to halt further fungal growth."},{"key":"B","text":"Pasteurize chopped agricultural husks and inoculate them with mycelium spores."},{"key":"C","text":"Pack the inoculated substrate into custom corner-cushion molds for five days in the dark."},{"key":"D","text":"Demold the dense white fiber block once hyphae bind all husks solidly."}]}'::jsonb, '{"slots":[["B"],["C"],["D"],["A"]],"transcript":"Professor: First we pasteurize farm husks and add spores. Next it grows inside dark molds for five days. Third, workers pop out the bound block, and finally a gentle kiln bake stops growth permanently."}'::jsonb, 'Chronological sequence: B -> C -> D -> A.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000015', 3, '77777777-0000-4000-8000-000000000031', NULL, 'TOEFL') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000015';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000015';
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000016', NULL, 'TOEFL', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000016', '77778888-aaaa-4000-8000-000000000016', NULL, 'TOEFL', 1, 'DRAFT', '{"title":"TOEFL iBT Speaking (Independent & Integrated Campus Task)","instructions":"Prepare during the countdown and record your spoken response automatically."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000032', NULL, 'TOEFL', 'TOEFL_S_TASK2_CAMPUS', '77778888-aaaa-4000-8000-000000000016', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000032', '77777777-aaaa-4000-8000-000000000032', NULL, 'TOEFL', 'TOEFL_S_TASK2_CAMPUS', 1, 'PUBLISHED', '{"campusAnnouncement":"Library Notice: Beginning next month, the Science Library will convert its fourth-floor silent reading hall into twenty glass-walled group collaboration pods.","dialogueSummary":"The female physics major opposes the plan: (1) existing first-floor cafés already accommodate group study, whereas quiet exam-prep seats are overcrowded, and (2) glass pods do not block corridor footstep noise.","topic":"State the woman’s opinion about the library renovation plan and explain her reasons.","prepareSeconds":3,"speakSeconds":30}'::jsonb, '{"sampleAnswer":"The woman disagrees with converting the fourth floor into group pods because silent study space is already scarce and glass walls fail to block hallway noise."}'::jsonb, 'Summarize the notice briefly, then detail both of the student’s objections.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000016', 1, '77777777-0000-4000-8000-000000000032', NULL, 'TOEFL') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000016';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000016';
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000017', NULL, 'TOEFL', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000017', '77778888-aaaa-4000-8000-000000000017', NULL, 'TOEFL', 1, 'DRAFT', '{"title":"TOEFL iBT Writing (Integrated Synthesis & Academic Discussion)","instructions":"Complete Task 1 (Integrated) and Task 2 (Writing for an Academic Discussion, ≥100 words)."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000033', NULL, 'TOEFL', 'TOEFL_W_INTEGRATED', '77778888-aaaa-4000-8000-000000000017', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000033', '77777777-aaaa-4000-8000-000000000033', NULL, 'TOEFL', 'TOEFL_W_INTEGRATED', 1, 'PUBLISHED', '{"readingPassage":"Reading Passage — Three Proposed Benefits of Cloud Seeding with Silver Iodide:\n(1) Reliably increases mountain snowpack by 30% during severe droughts.\n(2) Completely harmless to alpine watersheds.\n(3) Far cheaper than municipal water-recycling plants.","lecturePoints":"Lecture Rebuttals:\n(1) Seeding cannot create clouds during dry high-pressure droughts when moisture is absent.\n(2) Repeated silver iodide accumulation in closed alpine lakes can harm sensitive amphibians.\n(3) Uncertain rainfall gains make permanent water-recycling plants more cost-effective per cubic meter.","prompt":"Summarise the points made in the lecture, explaining how they challenge the specific claims in the reading passage.","minWords":150}'::jsonb, '{"sampleAnswer":"The lecturer casts doubt on all three claims supporting silver-iodide cloud seeding..."}'::jsonb, 'Contrast all three Reading vs. Lecture point pairs objectively.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000017', 1, '77777777-0000-4000-8000-000000000033', NULL, 'TOEFL') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000034', NULL, 'TOEFL', 'TOEFL_W_ACADEMIC_DISCUSSION', '77778888-aaaa-4000-8000-000000000017', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000034', '77777777-aaaa-4000-8000-000000000034', NULL, 'TOEFL', 'TOEFL_W_ACADEMIC_DISCUSSION', 1, 'PUBLISHED', '{"professorPrompt":"Prof. Chen (Education Policy): Many high schools are considering replacing early 7:30 a.m. start times with an 8:45 a.m. schedule to match adolescent sleep biology. Should school districts adopt later morning start times? Why or why not?","studentPosts":["Liam: Definitely yes. Medical studies show teenagers experience a natural melatonin shift, and districts that moved to 8:45 a.m. saw higher math grades and fewer morning traffic accidents.","Sofia: It sounds appealing, but shifting dismissal to 4:00 p.m. disrupts after-school sports, part-time jobs, and parents’ early commute schedules."],"prompt":"Write a post responding to Prof. Chen’s discussion forum (at least 100 words). Contribute a fresh argument or practical solution.","minWords":100}'::jsonb, '{"sampleAnswer":"While Sofia rightly points out logistical challenges for working parents, I agree with Liam that aligning high-school schedules with adolescent circadian biology delivers lasting academic and public-safety dividends..."}'::jsonb, 'Engage with classmates’ points and add original reasoning in ≥100 words.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000017', 2, '77777777-0000-4000-8000-000000000034', NULL, 'TOEFL') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000017';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000017';
    INSERT INTO tests(id, owner_org_id, exam_code, variant, created_by) VALUES ('88888888-aaaa-4000-8000-000000000004', NULL, 'TOEFL', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO test_versions(id, test_id, owner_org_id, exam_code, variant, version_no, status, title, max_resumes, created_by) VALUES ('88888888-1111-4000-8000-000000000004', '88888888-aaaa-4000-8000-000000000004', NULL, 'TOEFL', NULL, 1, 'DRAFT', 'ETS® TOEFL iBT® Full Academic Simulator (New 116-Min TestReady Edition)', 3, v_author_id);
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000004', 1, 'READING', 2100, NULL, 'TOEFL');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000004', 1, 1, '77778888-0000-4000-8000-000000000014', NULL, 'TOEFL');
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000004', 2, 'LISTENING', 2160, NULL, 'TOEFL');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000004', 2, 1, '77778888-0000-4000-8000-000000000015', NULL, 'TOEFL');
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000004', 3, 'SPEAKING', 960, NULL, 'TOEFL');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000004', 3, 1, '77778888-0000-4000-8000-000000000016', NULL, 'TOEFL');
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000004', 4, 'WRITING', 1740, NULL, 'TOEFL');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000004', 4, 1, '77778888-0000-4000-8000-000000000017', NULL, 'TOEFL');
    UPDATE test_versions SET status = 'IN_REVIEW' WHERE id = '88888888-1111-4000-8000-000000000004';
    UPDATE test_versions SET status = 'PUBLISHED' WHERE id = '88888888-1111-4000-8000-000000000004';
    INSERT INTO score_tables(id, owner_org_id, exam_code, skill, scope, test_id) VALUES ('88889999-aaaa-4000-8000-000000000005', NULL, 'TOEFL', 'READING', 'TEST', '88888888-aaaa-4000-8000-000000000004');
    INSERT INTO score_table_versions(id, score_table_id, owner_org_id, exam_code, version_no, status, entries) VALUES ('88889999-1111-4000-8000-000000000005', '88889999-aaaa-4000-8000-000000000005', NULL, 'TOEFL', 1, 'PUBLISHED', '[{"raw":0,"scaled":0},{"raw":1,"scaled":10},{"raw":2,"scaled":18},{"raw":3,"scaled":25},{"raw":4,"scaled":30}]'::jsonb);
    INSERT INTO score_tables(id, owner_org_id, exam_code, skill, scope, test_id) VALUES ('88889999-aaaa-4000-8000-000000000006', NULL, 'TOEFL', 'LISTENING', 'TEST', '88888888-aaaa-4000-8000-000000000004');
    INSERT INTO score_table_versions(id, score_table_id, owner_org_id, exam_code, version_no, status, entries) VALUES ('88889999-1111-4000-8000-000000000006', '88889999-aaaa-4000-8000-000000000006', NULL, 'TOEFL', 1, 'PUBLISHED', '[{"raw":0,"scaled":0},{"raw":1,"scaled":11},{"raw":2,"scaled":21},{"raw":3,"scaled":30}]'::jsonb);
  END IF;

  -- [5] Virtual Exam: VSTEP — Đề Thi Chính Thức VSTEP B1–B2–C1 — Phần Mềm Thi Trên Máy Tính Chuẩn Bộ GD&ĐT
  IF NOT EXISTS (SELECT 1 FROM test_versions WHERE id = '88888888-1111-4000-8000-000000000005') THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000018', NULL, 'VSTEP', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000018', '77778888-aaaa-4000-8000-000000000018', NULL, 'VSTEP', 1, 'DRAFT', '{"title":"Kỹ năng 1: NGHE HIỂU (Listening — Part 1, Part 2 & Part 3)","instructions":"Nghe đoạn ghi âm (phát 1 lần duy nhất chuẩn phòng thi Bộ GD&ĐT) và chọn đáp án đúng A, B, C hoặc D.","audioMediaId":"11111111-2222-4333-8444-000000000010"}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000035', NULL, 'VSTEP', 'VSTEP_L_PART1_ANNOUNCEMENT', '77778888-aaaa-4000-8000-000000000018', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000035', '77777777-aaaa-4000-8000-000000000035', NULL, 'VSTEP', 'VSTEP_L_PART1_ANNOUNCEMENT', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000010","stem":"[Part 1] You hear a railway station notice. Which platform will the 8:15 express train to Hue depart from today?","options":[{"key":"A","text":"Platform 1"},{"key":"B","text":"Platform 3"},{"key":"C","text":"Platform 5"},{"key":"D","text":"Platform 7"}]}'::jsonb, '{"slots":[["C"]],"transcript":"Announcement: Passengers travelling on the 8:15 express service to Hue, please note a platform alteration: the train will now depart from Platform 5 instead of Platform 1."}'::jsonb, 'Đổi từ sân ga số 1 sang sân ga số 5 (C).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000018', 1, '77777777-0000-4000-8000-000000000035', NULL, 'VSTEP') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000036', NULL, 'VSTEP', 'VSTEP_L_PART2_CONVERSATION', '77778888-aaaa-4000-8000-000000000018', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000036', '77777777-aaaa-4000-8000-000000000036', NULL, 'VSTEP', 'VSTEP_L_PART2_CONVERSATION', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000010","stem":"[Part 2] Why does Lan recommend booking the Da Lat eco-homestay early?","options":[{"key":"A","text":"Only six wooden cabins overlook the pine valley and fill up weeks before Flower Festival."},{"key":"B","text":"The train ticket is included free."},{"key":"C","text":"The homestay closes permanently next month."},{"key":"D","text":"Guests must mail a paper application."}]}'::jsonb, '{"slots":[["A"]],"transcript":"Lan: If you’re heading to Da Lat during the Flower Festival, reserve that pine-valley homestay now—they only have six cabins and every single one books out three weeks ahead."}'::jsonb, 'Homestay chỉ có 6 cabin nhìn ra thung lũng thông nên hết chỗ rất sớm (A).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000018', 2, '77777777-0000-4000-8000-000000000036', NULL, 'VSTEP') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000037', NULL, 'VSTEP', 'VSTEP_L_PART3_LECTURE', '77778888-aaaa-4000-8000-000000000018', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000037', '77777777-aaaa-4000-8000-000000000037', NULL, 'VSTEP', 'VSTEP_L_PART3_LECTURE', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000010","stem":"[Part 3] According to the urban planner, how do elevated metro lines reduce flood-related commuter delays in tropical cities?","options":[{"key":"A","text":"Viaduct tracks operate safely above street-level monsoon waterlogging while cutting surface car congestion."},{"key":"B","text":"Metro trains pump rainwater directly into rivers."},{"key":"C","text":"Stations forbid passengers from carrying umbrellas."},{"key":"D","text":"Trains run only during dry winter months."}]}'::jsonb, '{"slots":[["A"]],"transcript":"Planner: During heavy monsoon downpours when low-lying avenues flood, elevated viaduct rail keeps tens of thousands of commuters moving on schedule completely above street water."}'::jsonb, 'Đường sắt trên cao chạy tách biệt hoàn toàn khỏi mặt đường ngập nước mùa mưa (A).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000018', 3, '77777777-0000-4000-8000-000000000037', NULL, 'VSTEP') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000018';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000018';
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000019', NULL, 'VSTEP', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000019', '77778888-aaaa-4000-8000-000000000019', NULL, 'VSTEP', 1, 'DRAFT', '{"title":"Kỹ năng 2: ĐỌC HIỂU — Vietnamese Specialty Coffee & Agroforestry Shade Canopies","instructions":"Đọc văn bản học thuật bên trái (hỗ trợ Tô sáng & Cỡ chữ) và trả lời các câu hỏi 1–4 bên phải.","passage":"Paragraph 1 — Over the past fifteen years, smallholder farmers across Vietnam’s Central Highlands have begun transitioning from sun-exposed monoculture coffee plots toward diversified shade-grown agroforestry. [A] Planting macadamia, avocado, and native leguminous trees between Arabica and Robusta rows shields delicate coffee blossoms from scorching dry-season heatwaves. [B]\n\nParagraph 2 — Shade canopies deliver measurable hydrological and soil benefits. Deep tree roots anchor volcanic basalt topsoil during torrential autumn typhoons, while fallen leaf litter boosts moisture retention and cuts irrigation pumping by nearly 30 percent. Furthermore, insectivorous birds nesting in upper branches naturally suppress berry-borer beetles without heavy chemical spraying.\n\nParagraph 3 — Although shade plots yield slightly fewer raw cherries per hectare in their first two years, specialty roasters in Tokyo, Berlin, and Ho Chi Minh City pay substantial quality premiums for slow-ripened beans rich in natural sugars. [C] Cooperative audits in Dak Lak show that intercropped farms earned **35 percent higher net household income** and withstood volatile global commodity swings far better than single-crop neighbors. [D]"}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000038', NULL, 'VSTEP', 'VSTEP_R_MAIN_IDEA_DETAIL', '77778888-aaaa-4000-8000-000000000019', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000038', '77777777-aaaa-4000-8000-000000000038', NULL, 'VSTEP', 'VSTEP_R_MAIN_IDEA_DETAIL', 1, 'PUBLISHED', '{"stem":"According to Paragraph 2, how much irrigation water do intercropped shade canopies help farmers save?","options":[{"key":"A","text":"Around 10 percent"},{"key":"B","text":"Nearly 30 percent"},{"key":"C","text":"Exactly 65 percent"},{"key":"D","text":"Over 90 percent"}]}'::jsonb, '{"slots":[["B"]]}'::jsonb, 'Paragraph 2 nêu rõ: "cuts irrigation pumping by nearly 30 percent" (B).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000019', 1, '77777777-0000-4000-8000-000000000038', NULL, 'VSTEP') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000039', NULL, 'VSTEP', 'VSTEP_R_VOCAB_REFERENCE', '77778888-aaaa-4000-8000-000000000019', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000039', '77777777-aaaa-4000-8000-000000000039', NULL, 'VSTEP', 'VSTEP_R_VOCAB_REFERENCE', 1, 'PUBLISHED', '{"targetWord":"suppress","stem":"The word \"suppress\" in Paragraph 2 is closest in meaning to:","options":[{"key":"A","text":"keep under control"},{"key":"B","text":"multiply rapidly"},{"key":"C","text":"import from abroad"},{"key":"D","text":"photograph clearly"}]}'::jsonb, '{"slots":[["A"]]}'::jsonb, '"suppress berry-borer beetles" = kiềm chế / kiểm soát sâu đục quả (A).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000019', 2, '77777777-0000-4000-8000-000000000039', NULL, 'VSTEP') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000040', NULL, 'VSTEP', 'VSTEP_R_INFERENCE_PURPOSE', '77778888-aaaa-4000-8000-000000000019', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000040', '77777777-aaaa-4000-8000-000000000040', NULL, 'VSTEP', 'VSTEP_R_INFERENCE_PURPOSE', 1, 'PUBLISHED', '{"stem":"Why are specialty coffee roasters willing to pay higher prices for shade-grown beans?","options":[{"key":"A","text":"Slower berry maturation under shade concentrates natural sugars and enhances cup flavor."},{"key":"B","text":"Shade beans require no roasting machines."},{"key":"C","text":"Shade farms are located inside international airports."},{"key":"D","text":"Avocado trees dye the coffee beans green."}]}'::jsonb, '{"slots":[["A"]]}'::jsonb, 'Paragraph 3 giải thích hạt chín chậm dưới tán cây tích luỹ lượng đường tự nhiên cao hơn (A).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000019', 3, '77777777-0000-4000-8000-000000000040', NULL, 'VSTEP') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000041', NULL, 'VSTEP', 'VSTEP_R_SENTENCE_INSERTION', '77778888-aaaa-4000-8000-000000000019', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000041', '77777777-aaaa-4000-8000-000000000041', NULL, 'VSTEP', 'VSTEP_R_SENTENCE_INSERTION', 1, 'PUBLISHED', '{"targetSentence":"Micro-climate sensors confirm that afternoon leaf temperatures sit up to four degrees cooler beneath such mixed canopies.","stem":"In which position marked [A], [B], [C], or [D] does the sentence above best fit?","options":[{"key":"A","text":"Position [A]"},{"key":"B","text":"Position [B]"},{"key":"C","text":"Position [C]"},{"key":"D","text":"Position [D]"}]}'::jsonb, '{"slots":[["B"]]}'::jsonb, '"beneath such mixed canopies" nối trực tiếp với câu trồng xen mắc-ca, bơ che nắng ngay trước vị trí [B].', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000019', 4, '77777777-0000-4000-8000-000000000041', NULL, 'VSTEP') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000019';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000019';
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000020', NULL, 'VSTEP', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000020', '77778888-aaaa-4000-8000-000000000020', NULL, 'VSTEP', 1, 'DRAFT', '{"title":"Kỹ năng 3: VIẾT (Writing — Task 1 Thư/Email hệ số 1/3 & Task 2 Bài luận hệ số 2/3)","instructions":"Hoàn thành cả 2 bài viết trong 60 phút. Hệ thống tự động lưu bài và đếm số từ theo thời gian thực."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000042', NULL, 'VSTEP', 'VSTEP_W_TASK1_INTERACTION', '77778888-aaaa-4000-8000-000000000020', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000042', '77777777-aaaa-4000-8000-000000000042', NULL, 'VSTEP', 'VSTEP_W_TASK1_INTERACTION', 1, 'PUBLISHED', '{"receivedMessage":"You received an email from Dr. Rachel Green, Coordinator of the ASEAN Youth Green Tech Exchange:\n\"Congratulations on being shortlisted! Could you write back telling us about your academic background, explaining which sustainability workshop you want to join, and letting us know whether you need campus accommodation in Hanoi?\"","prompt":"Task 1 (Trọng số 1/3 • Tối thiểu 120 từ): Write a semi-formal reply email to Dr. Rachel Green answering all three questions.","minWords":120}'::jsonb, '{"sampleAnswer":"Dear Dr. Green, Thank you sincerely for shortlisting my application for the ASEAN Youth Green Tech Exchange..."}'::jsonb, 'Văn phong trang trọng vừa phải (Dear Dr. Green / Sincerely), đủ 3 ý, ≥120 từ.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000020', 1, '77777777-0000-4000-8000-000000000042', NULL, 'VSTEP') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000043', NULL, 'VSTEP', 'VSTEP_W_TASK2_ESSAY', '77778888-aaaa-4000-8000-000000000020', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000043', '77777777-aaaa-4000-8000-000000000043', NULL, 'VSTEP', 'VSTEP_W_TASK2_ESSAY', 1, 'PUBLISHED', '{"prompt":"Task 2 (Trọng số 2/3 • Tối thiểu 250 từ): Public electric buses and metro lines are expanding in major Vietnamese cities, yet many young commuters still prefer private motorbikes. Discuss the reasons behind this trend and propose practical measures to encourage public transit adoption.","minWords":250}'::jsonb, '{"sampleAnswer":"Rapid urbanization across Hanoi and Ho Chi Minh City has placed sustainable mobility at the center of civic planning..."}'::jsonb, 'Bài luận Causes & Solutions chuẩn B2–C1: 2 đoạn thân bài cân đối (Nguyên nhân & Giải pháp đồng bộ).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000020', 2, '77777777-0000-4000-8000-000000000043', NULL, 'VSTEP') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000020';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000020';
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000021', NULL, 'VSTEP', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000021', '77778888-aaaa-4000-8000-000000000021', NULL, 'VSTEP', 1, 'DRAFT', '{"title":"Kỹ năng 4: NÓI (Speaking — Part 2 Thảo luận giải pháp & Part 3 Phát triển chủ đề)","instructions":"Kiểm tra Micro, xem thời gian chuẩn bị và thu âm trực tiếp trên trình duyệt."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000044', NULL, 'VSTEP', 'VSTEP_S_PART2_SOLUTION', '77778888-aaaa-4000-8000-000000000021', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000044', '77777777-aaaa-4000-8000-000000000044', NULL, 'VSTEP', 'VSTEP_S_PART2_SOLUTION', 1, 'PUBLISHED', '{"topic":"Part 2 — Solution Discussion: Your university club wants to raise awareness about reducing plastic waste among freshmen. Three activities are proposed:","bulletPoints":["Option 1: Distributing free stainless-steel tumblers at an interactive refill booth","Option 2: Hosting a poster & short-video competition on social media","Option 3: Organizing a mandatory two-hour lecture in the main hall"],"prepareSeconds":3,"speakSeconds":30}'::jsonb, '{"sampleAnswer":"In my view, setting up an interactive water-refill booth with reusable tumblers is the most impactful option because it builds daily habits immediately..."}'::jsonb, 'Chọn 1 giải pháp tối ưu và phân tích điểm hạn chế của 2 phương án còn lại.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000021', 1, '77777777-0000-4000-8000-000000000044', NULL, 'VSTEP') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000021';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000021';
    INSERT INTO tests(id, owner_org_id, exam_code, variant, created_by) VALUES ('88888888-aaaa-4000-8000-000000000005', NULL, 'VSTEP', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO test_versions(id, test_id, owner_org_id, exam_code, variant, version_no, status, title, max_resumes, created_by) VALUES ('88888888-1111-4000-8000-000000000005', '88888888-aaaa-4000-8000-000000000005', NULL, 'VSTEP', NULL, 1, 'DRAFT', 'Đề Thi Chính Thức VSTEP B1–B2–C1 — Phần Mềm Thi Trên Máy Tính Chuẩn Bộ GD&ĐT', 3, v_author_id);
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000005', 1, 'LISTENING', 2400, NULL, 'VSTEP');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000005', 1, 1, '77778888-0000-4000-8000-000000000018', NULL, 'VSTEP');
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000005', 2, 'READING', 3600, NULL, 'VSTEP');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000005', 2, 1, '77778888-0000-4000-8000-000000000019', NULL, 'VSTEP');
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000005', 3, 'WRITING', 3600, NULL, 'VSTEP');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000005', 3, 1, '77778888-0000-4000-8000-000000000020', NULL, 'VSTEP');
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000005', 4, 'SPEAKING', 720, NULL, 'VSTEP');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000005', 4, 1, '77778888-0000-4000-8000-000000000021', NULL, 'VSTEP');
    UPDATE test_versions SET status = 'IN_REVIEW' WHERE id = '88888888-1111-4000-8000-000000000005';
    UPDATE test_versions SET status = 'PUBLISHED' WHERE id = '88888888-1111-4000-8000-000000000005';
    INSERT INTO score_tables(id, owner_org_id, exam_code, skill, scope, test_id) VALUES ('88889999-aaaa-4000-8000-000000000007', NULL, 'VSTEP', 'LISTENING', 'TEST', '88888888-aaaa-4000-8000-000000000005');
    INSERT INTO score_table_versions(id, score_table_id, owner_org_id, exam_code, version_no, status, entries) VALUES ('88889999-1111-4000-8000-000000000007', '88889999-aaaa-4000-8000-000000000007', NULL, 'VSTEP', 1, 'PUBLISHED', '[{"raw":0,"scaled":0},{"raw":1,"scaled":4},{"raw":2,"scaled":7},{"raw":3,"scaled":10}]'::jsonb);
    INSERT INTO score_tables(id, owner_org_id, exam_code, skill, scope, test_id) VALUES ('88889999-aaaa-4000-8000-000000000008', NULL, 'VSTEP', 'READING', 'TEST', '88888888-aaaa-4000-8000-000000000005');
    INSERT INTO score_table_versions(id, score_table_id, owner_org_id, exam_code, version_no, status, entries) VALUES ('88889999-1111-4000-8000-000000000008', '88889999-aaaa-4000-8000-000000000008', NULL, 'VSTEP', 1, 'PUBLISHED', '[{"raw":0,"scaled":0},{"raw":1,"scaled":2.5},{"raw":2,"scaled":5},{"raw":3,"scaled":7.5},{"raw":4,"scaled":10}]'::jsonb);
  END IF;

  -- [6] Virtual Exam: APTIS — British Council Aptis ESOL Computer Assessment Simulator (B1–C)
  IF NOT EXISTS (SELECT 1 FROM test_versions WHERE id = '88888888-1111-4000-8000-000000000006') THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000022', NULL, 'APTIS', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000022', '77778888-aaaa-4000-8000-000000000022', NULL, 'APTIS', 1, 'DRAFT', '{"title":"Aptis ESOL — Core Grammar/Vocabulary & Reading Comprehension","instructions":"Complete the Core Vocabulary matching, Text Cohesion sentence ordering, and 4-Speaker Opinion matching tasks.","passage":"=== Four Colleagues Discuss Flexible Morning Work Hours ===\n\nPerson A (Nadia): Starting at 7:00 a.m. lets me finish deep coding tasks in total quiet before client calls begin, and I beat evening rush-hour traffic completely.\n\nPerson B (Owen): Flexible windows sound great on paper, yet cross-team decisions stall whenever half the department logs on three hours later than everyone else.\n\nPerson C (Priya): Being able to drop my twins at primary school at 8:30 without stress has transformed my wellbeing and loyalty to this firm.\n\nPerson D (Samir): Flexibility works smoothly only when teams establish two fixed core collaboration hours—say 10:00 to 12:00—that everyone commits to."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000045', NULL, 'APTIS', 'APTIS_R_WORD_DEFINITION_MATCHING', '77778888-aaaa-4000-8000-000000000022', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000045', '77777777-aaaa-4000-8000-000000000045', NULL, 'APTIS', 'APTIS_R_WORD_DEFINITION_MATCHING', 1, 'PUBLISHED', '{"instruction":"Match each academic word with its closest synonym or definition.","items":[{"text":"resilient"},{"text":"scrutinize"},{"text":"feasible"}],"choices":[{"key":"A","text":"able to recover quickly from difficulty"},{"key":"B","text":"practical and possible to achieve"},{"key":"C","text":"examine very closely and critically"},{"key":"D","text":"outdated and forgotten"},{"key":"E","text":"careless with money"}]}'::jsonb, '{"slots":[["A"],["C"],["B"]]}'::jsonb, 'resilient -> A, scrutinize -> C, feasible -> B.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000022', 1, '77777777-0000-4000-8000-000000000045', NULL, 'APTIS') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000046', NULL, 'APTIS', 'APTIS_R_TEXT_COHESION_ORDERING', '77778888-aaaa-4000-8000-000000000022', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000046', '77777777-aaaa-4000-8000-000000000046', NULL, 'APTIS', 'APTIS_R_TEXT_COHESION_ORDERING', 1, 'PUBLISHED', '{"instruction":"Order the four sentences below to form a coherent story about Rotterdam’s floating dairy pavilion.","items":[{"key":"A","text":"Consequently, urban planners from three continents visited the harbor to study how buoyant agriculture adapts to rising sea levels."},{"key":"B","text":"When storms flooded low-lying pastures in 2016, Dutch engineers proposed anchoring a solar-powered farm platform inside Merwehaven port."},{"key":"C","text":"Within its first year of operation, the three-deck structure produced fresh yogurt daily using rainwater and stadium grass clippings."},{"key":"D","text":"Critics initially doubted whether livestock could remain comfortable on gentle harbor waves."}]}'::jsonb, '{"slots":[["B"],["D"],["C"],["A"]]}'::jsonb, 'Cohesive sequence: B (2016 proposal) -> D (initial doubts) -> C (first year output) -> A (global planners visiting).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000022', 2, '77777777-0000-4000-8000-000000000046', NULL, 'APTIS') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000047', NULL, 'APTIS', 'APTIS_R_OPINION_HEADING_MATCHING', '77778888-aaaa-4000-8000-000000000022', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000047', '77777777-aaaa-4000-8000-000000000047', NULL, 'APTIS', 'APTIS_R_OPINION_HEADING_MATCHING', 1, 'PUBLISHED', '{"instruction":"Read the four colleagues’ views on flexible work hours in the left pane. Who expresses each opinion?","items":[{"text":"worries that staggered schedules slow down joint decision-making"},{"text":"recommends setting mandatory overlap hours for the whole team"},{"text":"values balancing morning family responsibilities without anxiety"}],"choices":[{"key":"A","text":"Person A (Nadia)"},{"key":"B","text":"Person B (Owen)"},{"key":"C","text":"Person C (Priya)"},{"key":"D","text":"Person D (Samir)"}]}'::jsonb, '{"slots":[["B"],["D"],["C"]]}'::jsonb, 'Owen -> B, Samir -> D, Priya -> C.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000022', 3, '77777777-0000-4000-8000-000000000047', NULL, 'APTIS') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000022';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000022';
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000023', NULL, 'APTIS', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000023', '77778888-aaaa-4000-8000-000000000023', NULL, 'APTIS', 1, 'DRAFT', '{"title":"Aptis ESOL — Listening Component","instructions":"Listen to each recording and select or match the correct option.","audioMediaId":"11111111-2222-4333-8444-000000000011"}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000048', NULL, 'APTIS', 'APTIS_L_SHORT_MONOLOGUE', '77778888-aaaa-4000-8000-000000000023', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000048', '77777777-aaaa-4000-8000-000000000048', NULL, 'APTIS', 'APTIS_L_SHORT_MONOLOGUE', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000011","stem":"Listen to a museum recorded message. How much is a student ticket for the special astronomy exhibition?","options":[{"key":"A","text":"£6.50"},{"key":"B","text":"£9.00"},{"key":"C","text":"£14.00"},{"key":"D","text":"Free on Saturdays"}]}'::jsonb, '{"slots":[["A"]],"transcript":"Museum Line: General admission is free, while the special Astronomy Dome exhibition costs fourteen pounds for adults, nine pounds for seniors, and six pounds fifty with a valid student card."}'::jsonb, '£6.50 with a valid student card (A).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000023', 1, '77777777-0000-4000-8000-000000000048', NULL, 'APTIS') ON CONFLICT DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000049', NULL, 'APTIS', 'APTIS_L_OPINION_INFERENCE', '77778888-aaaa-4000-8000-000000000023', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000049', '77777777-aaaa-4000-8000-000000000049', NULL, 'APTIS', 'APTIS_L_OPINION_INFERENCE', 1, 'PUBLISHED', '{"audioMediaId":"11111111-2222-4333-8444-000000000011","stem":"In the interview about community repair cafés, what surprised the organizer most?","options":[{"key":"A","text":"Teenagers eagerly attended to learn soldering and electronics troubleshooting from retired engineers."},{"key":"B","text":"Nobody brought broken toasters."},{"key":"C","text":"Local shops filed complaints."},{"key":"D","text":"Volunteers charged high hourly fees."}]}'::jsonb, '{"slots":[["A"]],"transcript":"Organizer: I expected mostly older residents trying to save an heirloom radio, so seeing dozens of teenagers lining up to learn circuit soldering from retired engineers was a wonderful surprise."}'::jsonb, 'High teenager turnout learning electronics repair from retirees (A).', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000023', 2, '77777777-0000-4000-8000-000000000049', NULL, 'APTIS') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000023';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000023';
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000024', NULL, 'APTIS', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000024', '77778888-aaaa-4000-8000-000000000024', NULL, 'APTIS', 1, 'DRAFT', '{"title":"Aptis ESOL — Writing Component (Part 4 Dual-Register Emails)","instructions":"Demonstrate clear register control between your informal friend email and your formal coordinator email."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000050', NULL, 'APTIS', 'APTIS_W_DUAL_REGISTER_EMAIL', '77778888-aaaa-4000-8000-000000000024', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000050', '77777777-aaaa-4000-8000-000000000050', NULL, 'APTIS', 'APTIS_W_DUAL_REGISTER_EMAIL', 1, 'PUBLISHED', '{"clubNotice":"Notice from City Photography Society Coordinator:\n\"Next month’s coastal sunrise field trip has been cancelled due to minibus costs. Instead, we will hold a two-hour indoor slide lecture on Saturday afternoon, and the annual equipment deposit will double.\"","prompt":"Part 4: Write (1) an INFORMAL email (~50 words) to your club friend Alex sharing how you feel, AND (2) a FORMAL email (120–150 words) to the Society Coordinator expressing member concerns and proposing carpooling or train travel to save the coastal trip.","minWords":150}'::jsonb, '{"sampleAnswer":"[Informal] Hi Alex, Gutted about the sunrise shoot cancellation! Doubling the deposit feels unfair too—I’m emailing the coordinator to suggest taking the early coastal train instead.\n\n[Formal] Dear Coordinator, I am writing regarding yesterday’s notice cancelling our coastal photography excursion..."}'::jsonb, 'British Council examiners award C1/C2 for sharp register contrast between Email 1 and Email 2.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000024', 1, '77777777-0000-4000-8000-000000000050', NULL, 'APTIS') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000024';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000024';
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000025', NULL, 'APTIS', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by) VALUES ('77778888-0000-4000-8000-000000000025', '77778888-aaaa-4000-8000-000000000025', NULL, 'APTIS', 1, 'DRAFT', '{"title":"Aptis ESOL — Speaking Component (Picture Description & Abstract Long Turn)","instructions":"Test your microphone and respond continuously for the timed duration."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000051', NULL, 'APTIS', 'APTIS_S_LONG_TURN_POSTER', '77778888-aaaa-4000-8000-000000000025', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES ('77777777-0000-4000-8000-000000000051', '77777777-aaaa-4000-8000-000000000051', NULL, 'APTIS', 'APTIS_S_LONG_TURN_POSTER', 1, 'PUBLISHED', '{"topic":"Part 4 — Abstract Long Turn: Balancing Digital Connectivity & Personal Quiet Time","bulletPoints":["Describe a time when unplugging from digital screens helped you recharge or think clearly.","How did people around you react?","Why is protecting uninterrupted quiet time becoming essential in modern society?"],"prepareSeconds":3,"speakSeconds":30}'::jsonb, '{"sampleAnswer":"Last autumn I spent a weekend trekking in Pu Luong without mobile data, which completely refreshed my concentration..."}'::jsonb, 'Address all three bullets smoothly in a cohesive monologue.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES ('77778888-0000-4000-8000-000000000025', 1, '77777777-0000-4000-8000-000000000051', NULL, 'APTIS') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000025';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000025';
    INSERT INTO tests(id, owner_org_id, exam_code, variant, created_by) VALUES ('88888888-aaaa-4000-8000-000000000006', NULL, 'APTIS', 'GENERAL', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO test_versions(id, test_id, owner_org_id, exam_code, variant, version_no, status, title, max_resumes, created_by) VALUES ('88888888-1111-4000-8000-000000000006', '88888888-aaaa-4000-8000-000000000006', NULL, 'APTIS', 'GENERAL', 1, 'DRAFT', 'British Council Aptis ESOL Computer Assessment Simulator (B1–C)', 3, v_author_id);
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000006', 1, 'READING', 2100, NULL, 'APTIS');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000006', 1, 1, '77778888-0000-4000-8000-000000000022', NULL, 'APTIS');
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000006', 2, 'LISTENING', 2400, NULL, 'APTIS');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000006', 2, 1, '77778888-0000-4000-8000-000000000023', NULL, 'APTIS');
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000006', 3, 'WRITING', 3000, NULL, 'APTIS');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000006', 3, 1, '77778888-0000-4000-8000-000000000024', NULL, 'APTIS');
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000006', 4, 'SPEAKING', 720, NULL, 'APTIS');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES ('88888888-1111-4000-8000-000000000006', 4, 1, '77778888-0000-4000-8000-000000000025', NULL, 'APTIS');
    UPDATE test_versions SET status = 'IN_REVIEW' WHERE id = '88888888-1111-4000-8000-000000000006';
    UPDATE test_versions SET status = 'PUBLISHED' WHERE id = '88888888-1111-4000-8000-000000000006';
    INSERT INTO score_tables(id, owner_org_id, exam_code, skill, scope, test_id) VALUES ('88889999-aaaa-4000-8000-000000000009', NULL, 'APTIS', 'READING', 'TEST', '88888888-aaaa-4000-8000-000000000006');
    INSERT INTO score_table_versions(id, score_table_id, owner_org_id, exam_code, version_no, status, entries) VALUES ('88889999-1111-4000-8000-000000000009', '88889999-aaaa-4000-8000-000000000009', NULL, 'APTIS', 1, 'PUBLISHED', '[{"raw":0,"scaled":0},{"raw":1,"scaled":14},{"raw":2,"scaled":28},{"raw":3,"scaled":40},{"raw":4,"scaled":50}]'::jsonb);
    INSERT INTO score_tables(id, owner_org_id, exam_code, skill, scope, test_id) VALUES ('88889999-aaaa-4000-8000-000000000010', NULL, 'APTIS', 'LISTENING', 'TEST', '88888888-aaaa-4000-8000-000000000006');
    INSERT INTO score_table_versions(id, score_table_id, owner_org_id, exam_code, version_no, status, entries) VALUES ('88889999-1111-4000-8000-000000000010', '88889999-aaaa-4000-8000-000000000010', NULL, 'APTIS', 1, 'PUBLISHED', '[{"raw":0,"scaled":0},{"raw":1,"scaled":18},{"raw":2,"scaled":34},{"raw":3,"scaled":50}]'::jsonb);
  END IF;

  RAISE NOTICE 'Đã nạp thành công 6 Phòng Thi Ảo chính thức (TOEIC 7 Parts, TOEIC_SW, IELTS CDI, TOEFL iBT, VSTEP Bộ GD&ĐT, Aptis ESOL) vào PostgreSQL!';
END $$;


-- ==============================================================================
-- PHẦN MỞ RỘNG: GÓI AI GẮN THEO USER (USER-SCOPED AI PACKAGES), BẢNG QUY ĐỔI
-- TỔNG ĐIỂM 6 KỲ THI, VÀ 23 RUBRIC CHẤM AI WRITING & SPEAKING (PUBLISHED)
-- ==============================================================================
DO $$
DECLARE
  v_admin_id uuid;
  v_author_id uuid;
  v_learner_id uuid;
  r record;
  v_skill_id uuid;
  v_ver_id uuid;
  v_is_speaking boolean;
  v_criteria jsonb;
  v_schema jsonb;
  v_rubric text;
  v_samples jsonb;
  v_table_id uuid;
  v_tver_id uuid;
BEGIN
  SELECT id INTO v_admin_id FROM users WHERE email = 'admin@english9x.vn';
  SELECT id INTO v_author_id FROM users WHERE email = 'author@english9x.vn';
  SELECT id INTO v_learner_id FROM users WHERE email = 'hocvien@english9x.vn';
  IF v_author_id IS NULL THEN v_author_id := v_admin_id; END IF;
  IF v_admin_id IS NULL THEN
    SELECT id INTO v_admin_id FROM users ORDER BY created_at LIMIT 1;
    v_author_id := v_admin_id;
  END IF;

  -- 1. Đảm bảo đầy đủ 8 EXAM-scope Aggregate Score Tables (PUBLISHED) cho cả 6 kỳ thi
  FOR r IN
    SELECT * FROM (VALUES
      ('IELTS',    'WRITING', 'IELTS_WRITING_WEIGHTED'),
      ('IELTS',    'OVERALL', 'IELTS_OVERALL'),
      ('TOEIC',    'TOTAL',   'SUM'),
      ('TOEIC_SW', 'TOTAL',   'SUM'),
      ('TOEFL',    'TOTAL',   'SUM'),
      ('VSTEP',    'WRITING', 'VSTEP_WRITING_WEIGHTED'),
      ('VSTEP',    'OVERALL', 'VSTEP_OVERALL'),
      ('APTIS',    'TOTAL',   'SUM')
    ) AS t(exam_code, skill, fn)
  LOOP
    SELECT id INTO v_table_id
      FROM score_tables
     WHERE scope = 'EXAM' AND owner_org_id IS NULL AND exam_code = r.exam_code AND skill = r.skill;

    IF v_table_id IS NULL THEN
      v_table_id := gen_random_uuid();
      INSERT INTO score_tables(id, owner_org_id, exam_code, skill, scope, function)
      VALUES (v_table_id, NULL, r.exam_code, r.skill, 'EXAM', r.fn);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM score_table_versions WHERE score_table_id = v_table_id AND status = 'PUBLISHED') THEN
      v_tver_id := gen_random_uuid();
      INSERT INTO score_table_versions(id, score_table_id, owner_org_id, exam_code, version_no, status, entries, created_by)
      VALUES (v_tver_id, v_table_id, NULL, r.exam_code,
              COALESCE((SELECT max(version_no) FROM score_table_versions WHERE score_table_id = v_table_id), 0) + 1,
              'DRAFT', '[]'::jsonb, v_author_id);
      UPDATE score_table_versions SET status = 'IN_REVIEW' WHERE id = v_tver_id;
      UPDATE score_table_versions SET status = 'PUBLISHED' WHERE id = v_tver_id;
    END IF;
  END LOOP;

  -- 2. Xuất bản toàn bộ 23 AI Grading Skills (Writing & Speaking) cho 5 kỳ thi tự luận/nói
  FOR r IN
    SELECT qt.code, qt.exam_code, qt.name, qt.interaction_kind
      FROM question_types qt
      JOIN interaction_kinds ik ON ik.code = qt.interaction_kind
     WHERE ik.auto_scored = false
     ORDER BY qt.exam_code, qt.code
  LOOP
    v_is_speaking := (r.interaction_kind = 'SPEAKING_RESPONSE');

    IF r.exam_code = 'IELTS' THEN
      -- Khớp 100% chuẩn IELTS Band 0..9 (step 0.5) và E2E F34/F36
      v_criteria := '[
        {"code":"task_response","name":"Task response","min":0,"max":9,"step":0.5},
        {"code":"coherence","name":"Coherence and cohesion","min":0,"max":9,"step":0.5}
      ]'::jsonb;
      v_schema := CASE WHEN v_is_speaking THEN
        '{"type":"object","properties":{"task_response":{"type":"number"},"coherence":{"type":"number"},"feedback":{"type":"string"},"transcript":{"type":"string"}},"required":["task_response","coherence","feedback","transcript"]}'::jsonb
      ELSE
        '{"type":"object","properties":{"task_response":{"type":"number"},"coherence":{"type":"number"},"feedback":{"type":"string"}},"required":["task_response","coherence","feedback"]}'::jsonb
      END;
      v_rubric := '## Task response (Band 0-9)\nBand 7+: Addresses all parts of the prompt with clear progression and relevant examples.\n\n## Coherence and cohesion (Band 0-9)\nBand 7+: Logically organises information, cohesive devices used naturally.';
      v_samples := '[{"band":7.0,"text":"In contemporary society, technological innovation transforms how communities collaborate...","commentary":"Clear thesis, well-developed arguments, accurate academic register."}]'::jsonb;

    ELSIF r.exam_code = 'VSTEP' THEN
      -- Thang điểm VSTEP Bộ GD&ĐT 0..10 (step 0.5)
      v_criteria := '[
        {"code":"task_fulfillment","name":"Task Fulfillment (Mức độ hoàn thành yêu cầu)","min":0,"max":10,"step":0.5},
        {"code":"organization_language","name":"Organization, Vocabulary & Grammar","min":0,"max":10,"step":0.5}
      ]'::jsonb;
      v_schema := CASE WHEN v_is_speaking THEN
        '{"type":"object","properties":{"task_fulfillment":{"type":"number","minimum":4,"maximum":10},"organization_language":{"type":"number","minimum":4,"maximum":10},"feedback":{"type":"string"},"transcript":{"type":"string"}},"required":["task_fulfillment","organization_language","feedback","transcript"]}'::jsonb
      ELSE
        '{"type":"object","properties":{"task_fulfillment":{"type":"number","minimum":4,"maximum":10},"organization_language":{"type":"number","minimum":4,"maximum":10},"feedback":{"type":"string"}},"required":["task_fulfillment","organization_language","feedback"]}'::jsonb
      END;
      v_rubric := '## Tiêu chí chấm VSTEP Bộ GD&ĐT (Thang 0–10, bước 0.5)\n- Bậc 3 (B1: 4.0–5.5): Đáp ứng ý chính, bố cục rõ.\n- Bậc 4 (B2: 6.0–8.0): Lập luận chặt chẽ, từ vựng học thuật đa dạng.\n- Bậc 5 (C1: 8.5–10.0): Sắc sảo, chính xác và tự nhiên.';
      v_samples := '[{"band":7.5,"text":"From my perspective, investing in public green infrastructure brings sustainable benefits to urban residents...","commentary":"Đạt chuẩn B2-C1 VSTEP, liên kết mạch lạc."}]'::jsonb;

    ELSIF r.exam_code = 'TOEFL' THEN
      -- Thang điểm ETS TOEFL iBT 0..30 (số nguyên)
      v_criteria := '[
        {"code":"development","name":"Topic Development & Synthesis","min":0,"max":30,"step":1},
        {"code":"language_use","name":"Academic Language Use & Delivery","min":0,"max":30,"step":1}
      ]'::jsonb;
      v_schema := CASE WHEN v_is_speaking THEN
        '{"type":"object","properties":{"development":{"type":"integer","minimum":16,"maximum":30},"language_use":{"type":"integer","minimum":16,"maximum":30},"feedback":{"type":"string"},"transcript":{"type":"string"}},"required":["development","language_use","feedback","transcript"]}'::jsonb
      ELSE
        '{"type":"object","properties":{"development":{"type":"integer","minimum":16,"maximum":30},"language_use":{"type":"integer","minimum":16,"maximum":30},"feedback":{"type":"string"}},"required":["development","language_use","feedback"]}'::jsonb
      END;
      v_rubric := '## ETS TOEFL iBT Official Section Scale (0–30)\n- 24–30 (Advanced / C1): Synthesizes lecture and reading points accurately with idiomatic academic prose.\n- 18–23 (High-Intermediate / B2): Clear contribution with minor grammatical lapses.';
      v_samples := '[{"band":25,"text":"While the reading passage posits that remote collaboration reduces overhead, the professor counters this claim by citing longitudinal productivity data...","commentary":"Strong academic synthesis (25/30)."}]'::jsonb;

    ELSIF r.exam_code = 'TOEIC_SW' THEN
      -- Thang điểm ETS TOEIC Speaking & Writing 0..200 (bước 10)
      v_criteria := '[
        {"code":"delivery_organization","name":"Delivery & Workplace Organization","min":0,"max":200,"step":10},
        {"code":"language_content","name":"Business Vocabulary, Grammar & Completeness","min":0,"max":200,"step":10}
      ]'::jsonb;
      v_schema := CASE WHEN v_is_speaking THEN
        '{"type":"object","properties":{"delivery_organization":{"type":"integer","minimum":120,"maximum":200},"language_content":{"type":"integer","minimum":120,"maximum":200},"feedback":{"type":"string"},"transcript":{"type":"string"}},"required":["delivery_organization","language_content","feedback","transcript"]}'::jsonb
      ELSE
        '{"type":"object","properties":{"delivery_organization":{"type":"integer","minimum":120,"maximum":200},"language_content":{"type":"integer","minimum":120,"maximum":200},"feedback":{"type":"string"}},"required":["delivery_organization","language_content","feedback"]}'::jsonb
      END;
      v_rubric := '## ETS TOEIC Speaking & Writing Scale (0–200, step 10)\n- 160–200: Highly intelligible business communication, fulfills all action items and polite corporate tone.\n- 120–150: Appropriate workplace response with minor grammatical errors.';
      v_samples := '[{"band":170,"text":"Dear Mr. Tanaka, Thank you for reaching out regarding the Q4 logistics schedule. We can certainly expedite shipment by Friday...","commentary":"Professional business register (170/200)."}]'::jsonb;

    ELSE
      -- British Council Aptis ESOL 0..50 (số nguyên)
      v_criteria := '[
        {"code":"task_register","name":"Task Fulfillment & Register Control","min":0,"max":50,"step":1},
        {"code":"accuracy_cohesion","name":"Grammatical Range, Lexis & Cohesion","min":0,"max":50,"step":1}
      ]'::jsonb;
      v_schema := CASE WHEN v_is_speaking THEN
        '{"type":"object","properties":{"task_register":{"type":"integer","minimum":26,"maximum":50},"accuracy_cohesion":{"type":"integer","minimum":26,"maximum":50},"feedback":{"type":"string"},"transcript":{"type":"string"}},"required":["task_register","accuracy_cohesion","feedback","transcript"]}'::jsonb
      ELSE
        '{"type":"object","properties":{"task_register":{"type":"integer","minimum":26,"maximum":50},"accuracy_cohesion":{"type":"integer","minimum":26,"maximum":50},"feedback":{"type":"string"}},"required":["task_register","accuracy_cohesion","feedback"]}'::jsonb
      END;
      v_rubric := '## British Council Aptis ESOL Scale (0–50)\n- 42–50 (CEFR C): Natural shift between informal friend register and formal manager register.\n- 32–41 (CEFR B2): Clear control of tone, cohesive paragraphing.';
      v_samples := '[{"band":40,"text":"Dear Club Coordinator, I am writing to express my concern regarding the recent rescheduling of the photography workshop...","commentary":"Accurate formal register for Aptis Part 4 (40/50)."}]'::jsonb;
    END IF;

    SELECT id INTO v_skill_id
      FROM grading_skills
     WHERE owner_org_id IS NULL AND question_type_code = r.code;

    IF v_skill_id IS NULL THEN
      v_skill_id := gen_random_uuid();
      INSERT INTO grading_skills(id, owner_org_id, exam_code, question_type_code)
      VALUES (v_skill_id, NULL, r.exam_code, r.code);
    END IF;

    IF NOT EXISTS (SELECT 1 FROM grading_skill_versions WHERE grading_skill_id = v_skill_id AND status = 'PUBLISHED') THEN
      v_ver_id := gen_random_uuid();
      INSERT INTO grading_skill_versions(
        id, grading_skill_id, owner_org_id, exam_code, version_no, status,
        rubric, criteria, prompt_template, samples, result_schema, created_by
      ) VALUES (
        v_ver_id, v_skill_id, NULL, r.exam_code,
        COALESCE((SELECT max(version_no) FROM grading_skill_versions WHERE grading_skill_id = v_skill_id), 0) + 1,
        'DRAFT',
        v_rubric,
        v_criteria,
        'Rubric:\n{{rubric}}\n\nScored examples:\n{{samples}}\n\nQuestion (' || r.name || '):\n{{task}}\n\nLearner answer:\n{{response}}',
        v_samples,
        v_schema,
        v_author_id
      );
      UPDATE grading_skill_versions SET status = 'IN_REVIEW' WHERE id = v_ver_id;
      UPDATE grading_skill_versions SET status = 'PUBLISHED' WHERE id = v_ver_id;
    END IF;
  END LOOP;

  -- 3. Cấu hình Rule mặc định (1-3 tháng: tối đa 3 khoá • 4-6 tháng: 5 khoá đồng thời • 12+ tháng: Toàn bộ khoá học)
  INSERT INTO plan_course_rules (min_months, max_months, all_courses, max_courses)
  VALUES
    (1,  3,    false, 3),
    (4,  6,    false, 5),
    (12, NULL, true,  NULL)
  ON CONFLICT (min_months) DO UPDATE
    SET max_months  = EXCLUDED.max_months,
        all_courses = EXCLUDED.all_courses,
        max_courses = EXCLUDED.max_courses,
        updated_at  = now();

  -- Đồng bộ các gói cũ nếu đã tồn tại từ bản seed trước sang đúng Rule mới
  UPDATE plans
     SET name = 'Gói Combo Đa Kỳ Thi 5 Khoá Đồng Thời (6 Tháng)',
         price_vnd = 1190000,
         max_courses = 5,
         all_courses = false,
         updated_at = now()
   WHERE name = 'Gói Combo Đa Kỳ Thi 3 Khoá (6 Tháng)';

  UPDATE plans
     SET name = 'Gói All-Access Toàn Bộ Khoá Học • 6 Kỳ Thi (12 Tháng)',
         max_courses = 0,
         all_courses = true,
         updated_at = now()
   WHERE name = 'Gói All-Access Toàn Bộ 8 Khoá • 6 Kỳ Thi (12 Tháng)';

  -- Nạp đầy đủ các Gói Khoá Học theo từng bậc thời hạn & Gói AI Gắn Theo User
  IF NOT EXISTS (SELECT 1 FROM plans WHERE name = 'Gói Luyện 1 Khoá Tự Chọn (3 Tháng)') THEN
    INSERT INTO plans(name, price_vnd, months, max_courses, kind, all_courses, active)
    VALUES ('Gói Luyện 1 Khoá Tự Chọn (3 Tháng)', 499000, 3, 1, 'COURSE', false, true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM plans WHERE name = 'Gói Combo Linh Hoạt 3 Khoá (3 Tháng)') THEN
    INSERT INTO plans(name, price_vnd, months, max_courses, kind, all_courses, active)
    VALUES ('Gói Combo Linh Hoạt 3 Khoá (3 Tháng)', 799000, 3, 3, 'COURSE', false, true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM plans WHERE name = 'Gói Combo Đa Kỳ Thi 5 Khoá Đồng Thời (6 Tháng)') THEN
    INSERT INTO plans(name, price_vnd, months, max_courses, kind, all_courses, active)
    VALUES ('Gói Combo Đa Kỳ Thi 5 Khoá Đồng Thời (6 Tháng)', 1190000, 6, 5, 'COURSE', false, true);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM plans WHERE name = 'Gói All-Access Toàn Bộ Khoá Học • 6 Kỳ Thi (12 Tháng)') THEN
    INSERT INTO plans(name, price_vnd, months, max_courses, kind, all_courses, active)
    VALUES ('Gói All-Access Toàn Bộ Khoá Học • 6 Kỳ Thi (12 Tháng)', 1990000, 12, 0, 'COURSE', true, true);
  END IF;

  -- Cấu hình đơn giá Gói AI 100.000 đ / tháng (theo số tháng học còn lại dài nhất của User)
  INSERT INTO ai_pricing_settings (singleton, monthly_price_vnd, updated_at)
  VALUES (true, 100000, now())
  ON CONFLICT (singleton) DO UPDATE
    SET monthly_price_vnd = 100000,
        updated_at = now();

  -- Ẩn các khoá nháp 'E2E course' sinh từ các test E2E trước để danh mục khoá học hiển thị chuẩn 8 khoá chính thức 6 kỳ thi
  UPDATE courses
     SET status = 'ARCHIVED'
   WHERE owner_org_id IS NULL
     AND title = 'E2E course'
     AND status = 'PUBLISHED';

  -- Ẩn các gói AI cố định cũ (vì AI nay đăng ký linh hoạt 1..N tháng × 100k/tháng theo khoá còn dài nhất) và các gói nháp tự sinh từ test cũ
  UPDATE plans
     SET active = false, updated_at = now()
   WHERE active = true
     AND (kind = 'AI'
          OR name LIKE 'Gói F39%' OR name LIKE 'Gói F40%' OR name LIKE 'Gói F57%' OR name LIKE 'Gói F58%'
          OR name IN ('Gói Toàn Diện 12 Tháng (Không giới hạn)', 'Gói Bứt Phá 3 Tháng (3 Khóa học)', 'Gói Luyện 1 Khoá Tự Chọn (3 Tháng)'));

  -- 4. Đảm bảo có tài khoản ngân hàng nhận tiền VietQR đang hoạt động
  IF NOT EXISTS (SELECT 1 FROM payment_accounts WHERE active = true) THEN
    INSERT INTO payment_accounts(bank_bin, account_no, account_name, active)
    VALUES ('970436', '1039888899', 'CONG TY CP GIAO DUC ENGLISH9X', true);
  END IF;

  -- 5. Cấp quyền đa khoá học + Gói AI mẫu cho tài khoản demo hocvien@english9x.vn
  IF v_learner_id IS NOT NULL THEN
    FOR r IN SELECT id FROM courses WHERE owner_org_id IS NULL AND status = 'PUBLISHED' LOOP
      IF NOT EXISTS (SELECT 1 FROM entitlements WHERE user_id = v_learner_id AND course_id = r.id AND valid_until > now()) THEN
        INSERT INTO entitlements(user_id, course_id, valid_from, valid_until, source_order_id)
        VALUES (v_learner_id, r.id, now() - interval '5 days', now() + interval '180 days', gen_random_uuid());
      END IF;
    END LOOP;

    IF NOT EXISTS (SELECT 1 FROM ai_entitlements WHERE user_id = v_learner_id AND valid_until > now()) THEN
      INSERT INTO ai_entitlements(user_id, valid_from, valid_until, source_order_id)
      VALUES (v_learner_id, now() - interval '5 days', now() + interval '180 days', gen_random_uuid());
    END IF;
  END IF;

  RAISE NOTICE 'Đã nạp thành công Gói Khoá Học, Gói AI gắn theo User, 8 bảng tổng điểm & 23 Rubric AI Writing/Speaking!';
END $$;


-- ==============================================================================
-- 12. NÂNG CẤP TOÀN DIỆN HỌC & THI TOEIC CHUẨN ETS 2026:
--     (A) Chùm câu hỏi thực chiến 3–4 câu/đoạn cho Practice Bank (Part 3, Part 4, Part 6, Part 7)
--     (B) Đề kiểm tra chương chuyên biệt (Chapter Mini-Tests cho Listening P1–P2 & Reading P6–P7)
--     (C) Phòng thi ảo TOEIC chuẩn ETS 2-Block 120 Phút (LISTENING 45′ [P1–4] + READING 75′ [P5–6–7 tự phân bổ])
--     (D) Giáo trình TOE650 (5 Chương phủ đủ 7 Parts), TOE850 (3 Chương nâng cao), TOESW1 (3 Chương Speaking & Writing)
--         với Bảng công thức từ vựng/ngữ pháp, Mẹo & Bẫy ETS, Ví dụ giải chi tiết và 2–3 câu hỏi nhúng chấm Live DB!
-- ==============================================================================
DO $$
DECLARE
  v_admin_id   uuid;
  v_author_id  uuid;
  v_learner_id uuid;

  m_toeic_photo   uuid := '11111111-2222-4333-8444-000000000001';
  m_toeic_audio   uuid := '11111111-2222-4333-8444-000000000002';
  m_toeic_graphic uuid := '11111111-2222-4333-8444-000000000007';
  m_sw_photo      uuid := '11111111-2222-4333-8444-000000000008';

  v_p5_minitest_ver uuid;
  v_ch_l_test_ver   uuid := '66668888-1111-4000-8000-000000000001';
  v_ch_r_test_ver   uuid := '66668888-1111-4000-8000-000000000002';
  v_ets_2block_ver  uuid := '88888888-1111-4000-8000-000000000011';
  v_ets_7part_ver   uuid := '88888888-1111-4000-8000-000000000001';
  v_sw_mock_ver     uuid := '88888888-1111-4000-8000-000000000002';

  v_course_id  uuid;
  v_old_ver_id uuid;
  v_new_ver_id uuid;
  v_next_ver   int;
  v_chap_cnt   int;
  v_lid        uuid;
BEGIN
  SELECT id INTO v_admin_id   FROM users WHERE email = 'admin@english9x.vn';
  SELECT id INTO v_author_id  FROM users WHERE email = 'author@english9x.vn';
  SELECT id INTO v_learner_id FROM users WHERE email = 'hocvien@english9x.vn';
  IF v_author_id IS NULL THEN v_author_id := v_admin_id; END IF;
  IF v_admin_id IS NULL THEN
    SELECT id INTO v_admin_id FROM users ORDER BY created_at LIMIT 1;
    v_author_id := v_admin_id;
  END IF;
  IF v_author_id IS NULL THEN RETURN; END IF;

  -- ============================================================================
  -- 12.1 CHÙM CÂU HỎI LUYỆN TẬP PRACTICE BANK (3–4 CÂU/ĐOẠN — KHÔNG GẮN TEST_VERSION)
  -- ============================================================================

  -- [A1] Practice Set Part 3: 3-Question Workplace Conversation + Chart
  IF NOT EXISTS (SELECT 1 FROM question_groups WHERE id = '33333333-0000-4000-8000-000000000103') THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by)
    VALUES ('33333333-0000-4000-8000-000000000103', NULL, 'TOEIC', v_author_id);
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES ('33333333-1111-4000-8000-000000000103', '33333333-0000-4000-8000-000000000103', NULL, 'TOEIC', 1, 'DRAFT',
      jsonb_build_object(
        'title', 'Part 3 Conversation Set (3 Questions): Quarterly Freight Contract & Chart',
        'instructions', 'Listen to the workplace conversation and refer to the shipping chart to answer all 3 questions.',
        'audioMediaId', m_toeic_audio::text,
        'imageMediaId', m_toeic_graphic::text
      ), '{}'::jsonb, v_author_id);

    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES
      ('22222222-aaaa-4000-8000-000000000101', NULL, 'TOEIC', 'TOEIC_P3_CONVERSATION', '33333333-0000-4000-8000-000000000103', v_author_id),
      ('22222222-aaaa-4000-8000-000000000102', NULL, 'TOEIC', 'TOEIC_P3_CONVERSATION', '33333333-0000-4000-8000-000000000103', v_author_id),
      ('22222222-aaaa-4000-8000-000000000103', NULL, 'TOEIC', 'TOEIC_P3_CONVERSATION', '33333333-0000-4000-8000-000000000103', v_author_id);

    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
      ('22222222-0000-4000-8000-000000000101', '22222222-aaaa-4000-8000-000000000101', NULL, 'TOEIC', 'TOEIC_P3_CONVERSATION', 1, 'PUBLISHED',
        '{"stem":"Why is the woman calling the regional logistics coordinator?","options":[{"key":"A","text":"To upgrade Q4 cold-chain deliveries after export volume rose"},{"key":"B","text":"To cancel an annual warehouse lease in Hai Phong"},{"key":"C","text":"To report a lost employee security badge"},{"key":"D","text":"To apply for an accounting supervisor position"}]}'::jsonb,
        '{"slots":[["A"]],"transcript":"W: Hi Daniel, our Q4 seafood export orders jumped by 38 percent, so standard two-day freight won’t keep up. M: Looking at our performance chart, that fourth emerald tier—Priority Cold-Chain—guarantees next-morning port clearance. W: Perfect. Could you send over the revised rate addendum today? M: I’ll e-mail the PDF before 3:00 P.M."}'::jsonb,
        'Người phụ nữ nêu rõ đơn hàng xuất khẩu Q4 tăng 38% nên cần nâng cấp gói vận chuyển lạnh (A).', 1, v_author_id),
      ('22222222-0000-4000-8000-000000000102', '22222222-aaaa-4000-8000-000000000102', NULL, 'TOEIC', 'TOEIC_P3_CONVERSATION', 1, 'PUBLISHED',
        '{"stem":"Look at the graphic. Which column represents the Priority Cold-Chain tier recommended by the man?","options":[{"key":"A","text":"Column 1 — Indigo (18%)"},{"key":"B","text":"Column 2 — Violet (26%)"},{"key":"C","text":"Column 3 — Sky Blue (31%)"},{"key":"D","text":"Column 4 — Emerald (38%)"}]}'::jsonb,
        '{"slots":[["D"]],"transcript":"W: Hi Daniel, our Q4 seafood export orders jumped by 38 percent, so standard two-day freight won’t keep up. M: Looking at our performance chart, that fourth emerald tier—Priority Cold-Chain—guarantees next-morning port clearance. W: Perfect. Could you send over the revised rate addendum today? M: I’ll e-mail the PDF before 3:00 P.M."}'::jsonb,
        'Người đàn ông chỉ rõ "that fourth emerald tier" ứng với mức 38% ở cột 4 màu xanh ngọc (D).', 1, v_author_id),
      ('22222222-0000-4000-8000-000000000103', '22222222-aaaa-4000-8000-000000000103', NULL, 'TOEIC', 'TOEIC_P3_CONVERSATION', 1, 'PUBLISHED',
        '{"stem":"What does the man promise to do before 3:00 P.M.?","options":[{"key":"A","text":"Inspect the loading dock in person"},{"key":"B","text":"E-mail the updated pricing addendum PDF"},{"key":"C","text":"Refund a customs brokerage fee"},{"key":"D","text":"Schedule a fork-lift safety drill"}]}'::jsonb,
        '{"slots":[["B"]],"transcript":"W: Hi Daniel, our Q4 seafood export orders jumped by 38 percent, so standard two-day freight won’t keep up. M: Looking at our performance chart, that fourth emerald tier—Priority Cold-Chain—guarantees next-morning port clearance. W: Perfect. Could you send over the revised rate addendum today? M: I’ll e-mail the PDF before 3:00 P.M."}'::jsonb,
        'Câu chốt hội thoại: "I’ll e-mail the PDF before 3:00 P.M." = gửi phụ lục biểu phí qua email (B).', 1, v_author_id);

    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES
      ('33333333-1111-4000-8000-000000000103', 1, '22222222-0000-4000-8000-000000000101', NULL, 'TOEIC'),
      ('33333333-1111-4000-8000-000000000103', 2, '22222222-0000-4000-8000-000000000102', NULL, 'TOEIC'),
      ('33333333-1111-4000-8000-000000000103', 3, '22222222-0000-4000-8000-000000000103', NULL, 'TOEIC');
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '33333333-1111-4000-8000-000000000103';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '33333333-1111-4000-8000-000000000103';
  END IF;

  -- [A2] Practice Set Part 4: 3-Question Factory Safety Briefing Talk
  IF NOT EXISTS (SELECT 1 FROM question_groups WHERE id = '33333333-0000-4000-8000-000000000104') THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by)
    VALUES ('33333333-0000-4000-8000-000000000104', NULL, 'TOEIC', v_author_id);
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES ('33333333-1111-4000-8000-000000000104', '33333333-0000-4000-8000-000000000104', NULL, 'TOEIC', 1, 'DRAFT',
      jsonb_build_object(
        'title', 'Part 4 Short Talk Set (3 Questions): Automated Warehouse Orientation',
        'instructions', 'Listen to the shift supervisor’s briefing and answer all 3 questions.',
        'audioMediaId', m_toeic_audio::text
      ), '{}'::jsonb, v_author_id);

    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES
      ('22222222-aaaa-4000-8000-000000000104', NULL, 'TOEIC', 'TOEIC_P4_TALK', '33333333-0000-4000-8000-000000000104', v_author_id),
      ('22222222-aaaa-4000-8000-000000000105', NULL, 'TOEIC', 'TOEIC_P4_TALK', '33333333-0000-4000-8000-000000000104', v_author_id),
      ('22222222-aaaa-4000-8000-000000000106', NULL, 'TOEIC', 'TOEIC_P4_TALK', '33333333-0000-4000-8000-000000000104', v_author_id);

    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
      ('22222222-0000-4000-8000-000000000104', '22222222-aaaa-4000-8000-000000000104', NULL, 'TOEIC', 'TOEIC_P4_TALK', 1, 'PUBLISHED',
        '{"stem":"Who most likely are the listeners?","options":[{"key":"A","text":"Commercial airline passengers"},{"key":"B","text":"Distribution center floor staff"},{"key":"C","text":"Restaurant kitchen apprentices"},{"key":"D","text":"Retail banking tellers"}]}'::jsonb,
        '{"slots":[["B"]],"transcript":"Good morning, fulfillment team. Starting tomorrow, six autonomous pallet robots will operate along Zones C and D. Remember, our storage aisles aren’t getting any wider, so please keep empty crates strictly inside the yellow staging squares. Finally, everyone must complete the ten-minute sensor safety module on the staff tablet before Friday’s shift."}'::jsonb,
        'Các từ khóa "fulfillment team", "autonomous pallet robots", "storage aisles" cho biết người nghe là nhân viên kho vận (B).', 1, v_author_id),
      ('22222222-0000-4000-8000-000000000105', '22222222-aaaa-4000-8000-000000000105', NULL, 'TOEIC', 'TOEIC_P4_TALK', 1, 'PUBLISHED',
        '{"stem":"What does the speaker imply when saying, \"our storage aisles aren’t getting any wider\"?","options":[{"key":"A","text":"The company plans to buy a neighboring building next month."},{"key":"B","text":"Unattended boxes could block the new robots’ path."},{"key":"C","text":"Forklifts will be banned permanently."},{"key":"D","text":"Inventory levels have dropped sharply."}]}'::jsonb,
        '{"slots":[["B"]],"transcript":"Good morning, fulfillment team. Starting tomorrow, six autonomous pallet robots will operate along Zones C and D. Remember, our storage aisles aren’t getting any wider, so please keep empty crates strictly inside the yellow staging squares. Finally, everyone must complete the ten-minute sensor safety module on the staff tablet before Friday’s shift."}'::jsonb,
        'Câu hàm ý (Implied Meaning): lối đi không rộng thêm nên để thùng rỗng bừa bãi sẽ cản đường robot tự hành (B).', 1, v_author_id),
      ('22222222-0000-4000-8000-000000000106', '22222222-aaaa-4000-8000-000000000106', NULL, 'TOEIC', 'TOEIC_P4_TALK', 1, 'PUBLISHED',
        '{"stem":"What are listeners required to finish before Friday’s shift?","options":[{"key":"A","text":"Submit paper overtime vouchers"},{"key":"B","text":"Repaint the yellow loading lines"},{"key":"C","text":"Complete a ten-minute safety quiz on the staff tablet"},{"key":"D","text":"Attend an off-site banquet"}]}'::jsonb,
        '{"slots":[["C"]],"transcript":"Good morning, fulfillment team. Starting tomorrow, six autonomous pallet robots will operate along Zones C and D. Remember, our storage aisles aren’t getting any wider, so please keep empty crates strictly inside the yellow staging squares. Finally, everyone must complete the ten-minute sensor safety module on the staff tablet before Friday’s shift."}'::jsonb,
        'Yêu cầu cuối bài nói: "complete the ten-minute sensor safety module on the staff tablet before Friday’s shift" (C).', 1, v_author_id);

    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES
      ('33333333-1111-4000-8000-000000000104', 1, '22222222-0000-4000-8000-000000000104', NULL, 'TOEIC'),
      ('33333333-1111-4000-8000-000000000104', 2, '22222222-0000-4000-8000-000000000105', NULL, 'TOEIC'),
      ('33333333-1111-4000-8000-000000000104', 3, '22222222-0000-4000-8000-000000000106', NULL, 'TOEIC');
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '33333333-1111-4000-8000-000000000104';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '33333333-1111-4000-8000-000000000104';
  END IF;

  -- [A3] Practice Set Part 7 Double Passage (3 Questions: Purchase Invoice + Customer Claim Email)
  IF NOT EXISTS (SELECT 1 FROM question_groups WHERE id = '33333333-0000-4000-8000-000000000107') THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by)
    VALUES ('33333333-0000-4000-8000-000000000107', NULL, 'TOEIC', v_author_id);
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES ('33333333-1111-4000-8000-000000000107', '33333333-0000-4000-8000-000000000107', NULL, 'TOEIC', 1, 'DRAFT',
      jsonb_build_object(
        'title', 'Part 7 Double Passage Set (3 Questions): Commercial Espresso Invoice & Warranty Email',
        'instructions', 'Refer to the invoice and customer service email below to answer all 3 questions.',
        'passage', E'---[ Passage 1: VeroRoast Equipment — Invoice #INV-4082 ]---\nCustomer: Horizon Specialty Café (Da Nang) | Delivery Date: October 14\n• Item BR-10 | Dual-Boiler Espresso Machine (Qty: 1) .......... $4,200\n• Item GR-22 | Burr Conical Grinder (Qty: 2 @ $650) ........... $1,300\n• Item FL-05 | Water Filtration Cartridge Pack (Qty: 4 @ $45) ... $180\n• Express Curbside Freight ...................................... $120\nPolicy Note: Claims reported within 48 hours of delivery qualify for free replacement parts plus a full freight fee waiver.\n\n---[ Passage 2: Email ]---\nTo: claims@veroroast.com | From: minh.le@horizoncafe.vn | Date: October 15\nSubject: Damaged Hopper on Yesterday’s Shipment (#INV-4082)\n\nHello Support Team,\nOur barista team unpacked yesterday’s pallet and tested the dual-boiler machine and filtration cartridges—both work wonderfully. However, one of the two $650 units arrived with a cracked bean hopper lid. I have attached photos taken at unpacking. Could you ship a replacement lid and apply our eligible policy credit to next month’s bean order?\nBest regards,\nMinh Le'
      ), '{}'::jsonb, v_author_id);

    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES
      ('22222222-aaaa-4000-8000-000000000111', NULL, 'TOEIC', 'TOEIC_P7_MULTIPLE_PASSAGES', '33333333-0000-4000-8000-000000000107', v_author_id),
      ('22222222-aaaa-4000-8000-000000000112', NULL, 'TOEIC', 'TOEIC_P7_MULTIPLE_PASSAGES', '33333333-0000-4000-8000-000000000107', v_author_id),
      ('22222222-aaaa-4000-8000-000000000113', NULL, 'TOEIC', 'TOEIC_P7_MULTIPLE_PASSAGES', '33333333-0000-4000-8000-000000000107', v_author_id);

    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
      ('22222222-0000-4000-8000-000000000111', '22222222-aaaa-4000-8000-000000000111', NULL, 'TOEIC', 'TOEIC_P7_MULTIPLE_PASSAGES', 1, 'PUBLISHED',
        '{"stem":"Which product code on Invoice #INV-4082 arrived with a damaged component?","passageNumbers":[1,2],"options":[{"key":"A","text":"Item BR-10"},{"key":"B","text":"Item GR-22"},{"key":"C","text":"Item FL-05"},{"key":"D","text":"All three items"}]}'::jsonb,
        '{"slots":[["B"]]}'::jsonb,
        'Nối thông tin: Email báo hỏng "one of the two $650 units" → đối chiếu Hóa đơn #INV-4082 dòng đơn giá $650 (Qty: 2) chính là Item GR-22 Burr Conical Grinder (B).', 1, v_author_id),
      ('22222222-0000-4000-8000-000000000112', '22222222-aaaa-4000-8000-000000000112', NULL, 'TOEIC', 'TOEIC_P7_MULTIPLE_PASSAGES', 1, 'PUBLISHED',
        '{"stem":"Why does Horizon Specialty Café qualify for a $120 account credit?","passageNumbers":[1,2],"options":[{"key":"A","text":"Mr. Le submitted the damage claim within 48 hours of October 14 delivery."},{"key":"B","text":"The espresso machine arrived three weeks late."},{"key":"C","text":"Horizon Café ordered more than ten grinders."},{"key":"D","text":"The café picked up the pallet at the factory."}]}'::jsonb,
        '{"slots":[["A"]]}'::jsonb,
        'Giao hàng ngày Oct 14, ông Minh gửi email khiếu nại ngày Oct 15 (trong vòng 24h < 48h) nên theo Policy Note được miễn/hoàn 100% phí vận chuyển $120 (full freight fee waiver) (A).', 1, v_author_id),
      ('22222222-0000-4000-8000-000000000113', '22222222-aaaa-4000-8000-000000000113', NULL, 'TOEIC', 'TOEIC_P7_MULTIPLE_PASSAGES', 1, 'PUBLISHED',
        '{"stem":"What can be inferred about Horizon Specialty Café from Mr. Le’s email?","passageNumbers":[1,2],"options":[{"key":"A","text":"It plans to close its Da Nang branch next month."},{"key":"B","text":"It regularly purchases roasted coffee beans from VeroRoast."},{"key":"C","text":"It returned the Dual-Boiler Espresso Machine for a cash refund."},{"key":"D","text":"It does not serve espresso drinks."}]}'::jsonb,
        '{"slots":[["B"]]}'::jsonb,
        'Ông Minh đề nghị "apply our eligible policy credit to next month’s bean order" → suy ra quán đặt mua hạt cà phê định kỳ từ VeroRoast (B).', 1, v_author_id);

    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES
      ('33333333-1111-4000-8000-000000000107', 1, '22222222-0000-4000-8000-000000000111', NULL, 'TOEIC'),
      ('33333333-1111-4000-8000-000000000107', 2, '22222222-0000-4000-8000-000000000112', NULL, 'TOEIC'),
      ('33333333-1111-4000-8000-000000000107', 3, '22222222-0000-4000-8000-000000000113', NULL, 'TOEIC');
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '33333333-1111-4000-8000-000000000107';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '33333333-1111-4000-8000-000000000107';
  END IF;

  -- [A4] Các câu hỏi luyện tập & nhúng bài giảng TOEIC bổ sung (Part 1, Part 2, Part 5 650+ & 850+)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, created_by) VALUES
    ('22222222-aaaa-4000-8000-000000000114', NULL, 'TOEIC', 'TOEIC_P1_PHOTO', v_author_id),
    ('22222222-aaaa-4000-8000-000000000115', NULL, 'TOEIC', 'TOEIC_P2_QUESTION_RESPONSE', v_author_id),
    ('22222222-aaaa-4000-8000-000000000116', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', v_author_id),
    ('22222222-aaaa-4000-8000-000000000117', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', v_author_id),
    ('22222222-aaaa-4000-8000-000000000118', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', v_author_id),
    ('22222222-aaaa-4000-8000-000000000119', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', v_author_id)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
    ('22222222-0000-4000-8000-000000000114', '22222222-aaaa-4000-8000-000000000114', NULL, 'TOEIC', 'TOEIC_P1_PHOTO', 1, 'PUBLISHED',
      jsonb_build_object('imageMediaId', m_toeic_photo::text, 'audioMediaId', m_toeic_audio::text,
        'stem', 'Empty Meeting Room Trap Check: Which passive statement is valid when NO person is visible near the chairs?',
        'options', jsonb_build_array(
          jsonb_build_object('key', 'A', 'text', '(A) Chairs are being arranged around the table.'),
          jsonb_build_object('key', 'B', 'text', '(B) Chairs have been positioned neatly around the conference table.'),
          jsonb_build_object('key', 'C', 'text', '(C) A presenter is plugging in the projector.'),
          jsonb_build_object('key', 'D', 'text', '(D) Employees are putting on safety vests.')
        )),
      '{"slots":[["B"]],"transcript":"(A) Chairs are being arranged around the table. (B) Chairs have been positioned neatly around the conference table. (C) A presenter is plugging in the projector. (D) Employees are putting on safety vests."}'::jsonb,
      'Tranh tĩnh không có người tác động lên ghế → loại ngay "are being arranged" (A); chọn trạng thái hoàn thành "have been positioned" (B).', 1, v_author_id),
    ('22222222-0000-4000-8000-000000000115', '22222222-aaaa-4000-8000-000000000115', NULL, 'TOEIC', 'TOEIC_P2_QUESTION_RESPONSE', 1, 'PUBLISHED',
      jsonb_build_object('audioMediaId', m_toeic_audio::text,
        'stem', 'Question: "Who authorized the rush courier shipment to Osaka?" — Choose the authentic ETS indirect response.',
        'options', jsonb_build_array(
          jsonb_build_object('key', 'A', 'text', '(A) Yes, the author signed fifty copies.'),
          jsonb_build_object('key', 'B', 'text', '(B) About three hundred kilograms.'),
          jsonb_build_object('key', 'C', 'text', '(C) Let me check the purchase log on my terminal.')
        )),
      '{"slots":[["C"]],"transcript":"Q: Who authorized the rush courier shipment to Osaka? — (A) Yes, the author signed fifty copies. (B) About three hundred kilograms. (C) Let me check the purchase log on my terminal."}'::jsonb,
      'Đáp án gián tiếp kinh điển của ETS Part 2: không nêu tên ngay mà trả lời "Để tôi tra nhật ký mua hàng trên máy" (C); (A) bẫy đồng âm authorize/author + Yes cho câu Wh-.', 1, v_author_id),
    ('22222222-0000-4000-8000-000000000116', '22222222-aaaa-4000-8000-000000000116', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', 1, 'PUBLISHED',
      '{"stem":"Delaying preventative turbine maintenance could prove far more _______ than replacing worn bearings today.","options":[{"key":"A","text":"costly"},{"key":"B","text":"cost"},{"key":"C","text":"costs"},{"key":"D","text":"costing"}]}'::jsonb,
      '{"slots":[["A"]]}'::jsonb,
      'Bẫy đuôi -ly kinh điển của TOEIC Part 5: "costly" (= đắt đỏ/tốn kém) là TÍNH TỪ (Noun + ly → Adj) đứng sau động từ nối "prove more ___"!', 1, v_author_id),
    ('22222222-0000-4000-8000-000000000117', '22222222-aaaa-4000-8000-000000000117', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', 1, 'PUBLISHED',
      '{"stem":"_______ stringent customs inspections at the port, all refrigerated containers arrived ahead of schedule.","options":[{"key":"A","text":"Even though"},{"key":"B","text":"Notwithstanding"},{"key":"C","text":"Whereas"},{"key":"D","text":"Provided that"}]}'::jsonb,
      '{"slots":[["B"]]}'::jsonb,
      'Phía sau chỗ trống là cụm danh từ "stringent customs inspections at the port" (không có động từ chia thì) → chọn giới từ nhượng bộ "Notwithstanding" (= Despite), loại 3 liên từ A/C/D.', 1, v_author_id),
    ('22222222-0000-4000-8000-000000000118', '22222222-aaaa-4000-8000-000000000118', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', 1, 'PUBLISHED',
      '{"stem":"The audit committee stipulated that every overseas subsidiary _______ reconciled tax ledgers prior to May 10.","options":[{"key":"A","text":"submits"},{"key":"B","text":"submitted"},{"key":"C","text":"submit"},{"key":"D","text":"submitting"}]}'::jsonb,
      '{"slots":[["C"]]}'::jsonb,
      'Thức giả định (Mandative Subjunctive 800+): Sau động từ "stipulated / recommended / insisted + that + S + (should) + V-nguyên thể" → dùng "submit" không chia -s dù chủ ngữ số ít!', 1, v_author_id),
    ('22222222-0000-4000-8000-000000000119', '22222222-aaaa-4000-8000-000000000119', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', 1, 'PUBLISHED',
      '{"stem":"_______ difficulties accessing the new payroll portal should contact Human Resources at extension 218.","options":[{"key":"A","text":"Whoever"},{"key":"B","text":"Anyone experiencing"},{"key":"C","text":"Those who is experiencing"},{"key":"D","text":"Employees experienced"}]}'::jsonb,
      '{"slots":[["B"]]}'::jsonb,
      'Mệnh đề quan hệ rút gọn chủ động: "Anyone [who is] experiencing difficulties..." → rút thành V-ing "Anyone experiencing" (B).', 1, v_author_id)
  ON CONFLICT (id) DO NOTHING;

  -- ============================================================================
  -- 12.2 BÀI KIỂM TRA CHƯƠNG CHUYÊN BIỆT CHO TOEIC (CHAPTER MINI-TESTS)
  --      (1 Part riêng biệt -> chỉ dùng trong ChapterTestPage, không làm rác /mock-exams)
  -- ============================================================================
  IF NOT EXISTS (SELECT 1 FROM test_versions WHERE id = v_ch_l_test_ver) THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by)
    VALUES ('66667888-aaaa-4000-8000-000000000001', NULL, 'TOEIC', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES ('66667888-0000-4000-8000-000000000001', '66667888-aaaa-4000-8000-000000000001', NULL, 'TOEIC', 1, 'DRAFT',
      '{"title":"Chapter 1 Checkpoint: Listening Part 1 & Part 2 Traps","instructions":"Select the best statement or response. Detailed transcripts and trap explanations unlock immediately once you pass!"}'::jsonb,
      '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;

    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES
      ('66667777-aaaa-4000-8000-000000000001', NULL, 'TOEIC', 'TOEIC_P1_PHOTO', '66667888-aaaa-4000-8000-000000000001', v_author_id),
      ('66667777-aaaa-4000-8000-000000000002', NULL, 'TOEIC', 'TOEIC_P2_QUESTION_RESPONSE', '66667888-aaaa-4000-8000-000000000001', v_author_id),
      ('66667777-aaaa-4000-8000-000000000003', NULL, 'TOEIC', 'TOEIC_P2_QUESTION_RESPONSE', '66667888-aaaa-4000-8000-000000000001', v_author_id)
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
      ('66667777-0000-4000-8000-000000000001', '66667777-aaaa-4000-8000-000000000001', NULL, 'TOEIC', 'TOEIC_P1_PHOTO', 1, 'PUBLISHED',
        jsonb_build_object('imageMediaId', m_toeic_photo::text, 'audioMediaId', m_toeic_audio::text,
          'stem', 'Listen and choose the statement that accurately describes the analytics office photo.',
          'options', jsonb_build_array(
            jsonb_build_object('key', 'A', 'text', '(A) Workers are loading crates onto a truck.'),
            jsonb_build_object('key', 'B', 'text', '(B) Performance charts are displayed on a wall-mounted screen.'),
            jsonb_build_object('key', 'C', 'text', '(C) The conference room is being demolished.'),
            jsonb_build_object('key', 'D', 'text', '(D) Everyone is putting on winter coats.')
          )),
        '{"slots":[["B"]],"transcript":"(A) Workers are loading crates onto a truck. (B) Performance charts are displayed on a wall-mounted screen. (C) The conference room is being demolished. (D) Everyone is putting on winter coats."}'::jsonb,
        'Đáp án (B) mô tả đúng trạng thái biểu đồ đang hiển thị trên màn hình lớn; (C) bẫy being + V3 sai, (D) bẫy hành động putting on.', 1, v_author_id),
      ('66667777-0000-4000-8000-000000000002', '66667777-aaaa-4000-8000-000000000002', NULL, 'TOEIC', 'TOEIC_P2_QUESTION_RESPONSE', 1, 'PUBLISHED',
        jsonb_build_object('audioMediaId', m_toeic_audio::text,
          'stem', 'Question: "Where should we store the extra exhibition brochures?"',
          'options', jsonb_build_array(
            jsonb_build_object('key', 'A', 'text', '(A) Put them in the supply cabinet behind reception.'),
            jsonb_build_object('key', 'B', 'text', '(B) Yes, the store opens at nine.'),
            jsonb_build_object('key', 'C', 'text', '(C) Every Tuesday morning.')
          )),
        '{"slots":[["A"]],"transcript":"Q: Where should we store the extra exhibition brochures? — (A) Put them in the supply cabinet behind reception. (B) Yes, the store opens at nine. (C) Every Tuesday morning."}'::jsonb,
        'Câu hỏi Where hỏi vị trí cất brochure → chọn (A) "in the supply cabinet behind reception"; (B) bẫy lặp từ "store" (cất giữ vs cửa hàng) + Yes/No.', 1, v_author_id),
      ('66667777-0000-4000-8000-000000000003', '66667777-aaaa-4000-8000-000000000003', NULL, 'TOEIC', 'TOEIC_P2_QUESTION_RESPONSE', 1, 'PUBLISHED',
        jsonb_build_object('audioMediaId', m_toeic_audio::text,
          'stem', 'Question: "Didn’t Ms. Sato approve the travel budget yesterday?"',
          'options', jsonb_build_array(
            jsonb_build_object('key', 'A', 'text', '(A) By direct train from Tokyo.'),
            jsonb_build_object('key', 'B', 'text', '(B) Actually, she asked for one minor revision first.'),
            jsonb_build_object('key', 'C', 'text', '(C) About forty-five minutes.')
          )),
        '{"slots":[["B"]],"transcript":"Q: Didn’t Ms. Sato approve the travel budget yesterday? — (A) By direct train from Tokyo. (B) Actually, she asked for one minor revision first. (C) About forty-five minutes."}'::jsonb,
        'Câu hỏi phủ định (Negative Yes/No Question): mở đầu bằng "Actually,..." để đính chính lịch sự là dấu hiệu đáp án đúng cực cao trong TOEIC Part 2 (B).', 1, v_author_id)
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES
      ('66667888-0000-4000-8000-000000000001', 1, '66667777-0000-4000-8000-000000000001', NULL, 'TOEIC'),
      ('66667888-0000-4000-8000-000000000001', 2, '66667777-0000-4000-8000-000000000002', NULL, 'TOEIC'),
      ('66667888-0000-4000-8000-000000000001', 3, '66667777-0000-4000-8000-000000000003', NULL, 'TOEIC')
    ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '66667888-0000-4000-8000-000000000001';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '66667888-0000-4000-8000-000000000001';

    INSERT INTO tests(id, owner_org_id, exam_code, variant, created_by)
    VALUES ('66668888-aaaa-4000-8000-000000000001', NULL, 'TOEIC', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO test_versions(id, test_id, owner_org_id, exam_code, variant, version_no, status, title, max_resumes, created_by)
    VALUES (v_ch_l_test_ver, '66668888-aaaa-4000-8000-000000000001', NULL, 'TOEIC', NULL, 1, 'DRAFT',
      'Kiểm tra Chương 1: Mini-Test Listening Part 1 & Part 2', 3, v_author_id);
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code)
    VALUES (v_ch_l_test_ver, 1, 'P2', 480, NULL, 'TOEIC');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code)
    VALUES (v_ch_l_test_ver, 1, 1, '66667888-0000-4000-8000-000000000001', NULL, 'TOEIC');
    UPDATE test_versions SET status = 'IN_REVIEW' WHERE id = v_ch_l_test_ver;
    UPDATE test_versions SET status = 'PUBLISHED' WHERE id = v_ch_l_test_ver;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM test_versions WHERE id = v_ch_r_test_ver) THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by)
    VALUES ('66667888-aaaa-4000-8000-000000000002', NULL, 'TOEIC', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES ('66667888-0000-4000-8000-000000000002', '66667888-aaaa-4000-8000-000000000002', NULL, 'TOEIC', 1, 'DRAFT',
      '{"title":"Chapter 5 Checkpoint: Part 6–7 Cross-Reference Reading","instructions":"Read the conference shuttle schedule and email to answer Questions 1–3.","passage":"---[ Notice: Mekong Tech Expo Shuttle Timetable ]---\n• Route Blue (07:45 A.M. — Pick-up: Riverside Hotel) -> Hall A Main Gate\n• Route Silver (08:15 A.M. — Pick-up: Central Metro Exit 3) -> Hall B Exhibitor Dock\n\n---[ Email ]---\nTo: booth-team@aurasoft.vn | From: h.nguyen@aurasoft.vn\nTeam, Since we carry three boxed demo monitors, security requires us to check in at the Exhibitor Dock rather than the Main Gate. [1] Let’s meet ten minutes before departure at the metro exit."}'::jsonb,
      '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;

    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES
      ('66667777-aaaa-4000-8000-000000000004', NULL, 'TOEIC', 'TOEIC_P6_SENTENCE_INSERTION', '66667888-aaaa-4000-8000-000000000002', v_author_id),
      ('66667777-aaaa-4000-8000-000000000005', NULL, 'TOEIC', 'TOEIC_P7_MULTIPLE_PASSAGES', '66667888-aaaa-4000-8000-000000000002', v_author_id),
      ('66667777-aaaa-4000-8000-000000000006', NULL, 'TOEIC', 'TOEIC_P7_MULTIPLE_PASSAGES', '66667888-aaaa-4000-8000-000000000002', v_author_id)
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
      ('66667777-0000-4000-8000-000000000004', '66667777-aaaa-4000-8000-000000000004', NULL, 'TOEIC', 'TOEIC_P6_SENTENCE_INSERTION', 1, 'PUBLISHED',
        '{"gapNumber":1,"stem":"Which sentence best fits blank [1] in the email?","options":[{"key":"A","text":"Therefore, we will take the Route Silver shuttle instead of Route Blue."},{"key":"B","text":"The hotel swimming pool closes at 10:00 P.M."},{"key":"C","text":"Last year’s expo took place in Singapore."},{"key":"D","text":"Please cancel our booth reservation immediately."}]}'::jsonb,
        '{"slots":[["A"]]}'::jsonb,
        'Câu trước nêu phải vào cổng "Exhibitor Dock", đối chiếu bảng giờ xe chỉ có Route Silver tới Exhibitor Dock → "Therefore, we will take the Route Silver shuttle..." (A).', 1, v_author_id),
      ('66667777-0000-4000-8000-000000000005', '66667777-aaaa-4000-8000-000000000005', NULL, 'TOEIC', 'TOEIC_P7_MULTIPLE_PASSAGES', 1, 'PUBLISHED',
        '{"stem":"At what time does Mr. Nguyen ask his team to gather at Central Metro Exit 3?","options":[{"key":"A","text":"07:35 A.M."},{"key":"B","text":"07:45 A.M."},{"key":"C","text":"08:05 A.M."},{"key":"D","text":"08:15 A.M."}]}'::jsonb,
        '{"slots":[["C"]]}'::jsonb,
        'Nối thông tin + tính giờ: Route Silver khởi hành lúc 08:15 A.M., ông Nguyên dặn có mặt trước 10 phút ("ten minutes before departure") → 08:05 A.M. (C)!', 1, v_author_id),
      ('66667777-0000-4000-8000-000000000006', '66667777-aaaa-4000-8000-000000000006', NULL, 'TOEIC', 'TOEIC_P7_MULTIPLE_PASSAGES', 1, 'PUBLISHED',
        '{"stem":"Why must the AuraSoft team enter through Hall B Exhibitor Dock?","options":[{"key":"A","text":"They are transporting boxed display monitors."},{"key":"B","text":"Hall A is closed for painting."},{"key":"C","text":"They lost their visitor tickets."},{"key":"D","text":"They are catering lunch for 500 guests."}]}'::jsonb,
        '{"slots":[["A"]]}'::jsonb,
        'Email nêu rõ: "Since we carry three boxed demo monitors, security requires us to check in at the Exhibitor Dock" (A).', 1, v_author_id)
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES
      ('66667888-0000-4000-8000-000000000002', 1, '66667777-0000-4000-8000-000000000004', NULL, 'TOEIC'),
      ('66667888-0000-4000-8000-000000000002', 2, '66667777-0000-4000-8000-000000000005', NULL, 'TOEIC'),
      ('66667888-0000-4000-8000-000000000002', 3, '66667777-0000-4000-8000-000000000006', NULL, 'TOEIC')
    ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '66667888-0000-4000-8000-000000000002';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '66667888-0000-4000-8000-000000000002';

    INSERT INTO tests(id, owner_org_id, exam_code, variant, created_by)
    VALUES ('66668888-aaaa-4000-8000-000000000002', NULL, 'TOEIC', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO test_versions(id, test_id, owner_org_id, exam_code, variant, version_no, status, title, max_resumes, created_by)
    VALUES (v_ch_r_test_ver, '66668888-aaaa-4000-8000-000000000002', NULL, 'TOEIC', NULL, 1, 'DRAFT',
      'Kiểm tra Chương 5: Mini-Test Đọc Hiểu Liên Đoạn Part 6 & Part 7', 3, v_author_id);
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code)
    VALUES (v_ch_r_test_ver, 1, 'P7', 600, NULL, 'TOEIC');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code)
    VALUES (v_ch_r_test_ver, 1, 1, '66667888-0000-4000-8000-000000000002', NULL, 'TOEIC');
    UPDATE test_versions SET status = 'IN_REVIEW' WHERE id = v_ch_r_test_ver;
    UPDATE test_versions SET status = 'PUBLISHED' WHERE id = v_ch_r_test_ver;
  END IF;

  -- ============================================================================
  -- 12.3 PHÒNG THI ẢO TOEIC CHUẨN ETS 2-BLOCK 120 PHÚT
  --      Block 1: LISTENING (45 phút = 2700s, gộp Part 1 + Part 2 + Part 3 [3c] + Part 4 [3c])
  --      Block 2: READING   (75 phút = 4500s, gộp Part 5 [4c] + Part 6 [4c] + Part 7 [3c] tự nhảy qua lại!)
  -- ============================================================================
  IF NOT EXISTS (SELECT 1 FROM test_versions WHERE id = v_ets_2block_ver) THEN
    -- Group 101: Part 1 Photo (1 question)
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000101', NULL, 'TOEIC', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES ('77778888-0000-4000-8000-000000000101', '77778888-aaaa-4000-8000-000000000101', NULL, 'TOEIC', 1, 'DRAFT',
      '{"title":"Part 1: Photographs","instructions":"Listen to four statements about the photograph and choose the statement that best describes what you see."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES ('77777777-aaaa-4000-8000-000000000101', NULL, 'TOEIC', 'TOEIC_P1_PHOTO', '77778888-aaaa-4000-8000-000000000101', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by)
    VALUES ('77777777-0000-4000-8000-000000000101', '77777777-aaaa-4000-8000-000000000101', NULL, 'TOEIC', 'TOEIC_P1_PHOTO', 1, 'PUBLISHED',
      jsonb_build_object('imageMediaId', m_toeic_photo::text, 'audioMediaId', m_toeic_audio::text,
        'options', '[{"key":"A","text":"(A)"},{"key":"B","text":"(B)"},{"key":"C","text":"(C)"},{"key":"D","text":"(D)"}]'::jsonb),
      '{"slots":[["C"]],"transcript":"(A) The monitors are being packed into cardboard boxes. (B) Pedestrians are crossing a suspension bridge. (C) Colleagues are reviewing data on a wide display screen. (D) Ladder racks are leaning against a brick wall."}'::jsonb,
      'Câu (C) miêu tả chuẩn xác nhóm nhân viên đang xem dữ liệu trên màn hình lớn.', 1, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code)
    VALUES ('77778888-0000-4000-8000-000000000101', 1, '77777777-0000-4000-8000-000000000101', NULL, 'TOEIC') ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000101';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000101';

    -- Group 102: Part 2 Question-Response (2 questions)
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000102', NULL, 'TOEIC', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES ('77778888-0000-4000-8000-000000000102', '77778888-aaaa-4000-8000-000000000102', NULL, 'TOEIC', 1, 'DRAFT',
      '{"title":"Part 2: Question-Response","instructions":"Listen to a question or statement and three responses (A), (B), (C). Select the best response."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES
      ('77777777-aaaa-4000-8000-000000000102', NULL, 'TOEIC', 'TOEIC_P2_QUESTION_RESPONSE', '77778888-aaaa-4000-8000-000000000102', v_author_id),
      ('77777777-aaaa-4000-8000-000000000103', NULL, 'TOEIC', 'TOEIC_P2_QUESTION_RESPONSE', '77778888-aaaa-4000-8000-000000000102', v_author_id)
    ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
      ('77777777-0000-4000-8000-000000000102', '77777777-aaaa-4000-8000-000000000102', NULL, 'TOEIC', 'TOEIC_P2_QUESTION_RESPONSE', 1, 'PUBLISHED',
        jsonb_build_object('audioMediaId', m_toeic_audio::text, 'options', '[{"key":"A","text":"(A)"},{"key":"B","text":"(B)"},{"key":"C","text":"(C)"}]'::jsonb),
        '{"slots":[["B"]],"transcript":"Q: Would you prefer the window booth or the terrace table? — (A) Yes, I booked a flight. (B) Either is fine as long as there’s a power outlet. (C) At 7:30 last night."}'::jsonb,
        'Câu hỏi lựa chọn (Choice Question với "or"): loại "Yes", chọn đáp án linh hoạt kinh điển "Either is fine..." (B).', 1, v_author_id),
      ('77777777-0000-4000-8000-000000000103', '77777777-aaaa-4000-8000-000000000103', NULL, 'TOEIC', 'TOEIC_P2_QUESTION_RESPONSE', 1, 'PUBLISHED',
        jsonb_build_object('audioMediaId', m_toeic_audio::text, 'options', '[{"key":"A","text":"(A)"},{"key":"B","text":"(B)"},{"key":"C","text":"(C)"}]'::jsonb),
        '{"slots":[["A"]],"transcript":"Statement: The projector bulb in Room 304 just burned out. — (A) I’ll call IT Maintenance right away. (B) No, thirty-four pages. (C) Yesterday morning."}'::jsonb,
        'Phát biểu nêu sự cố công sở (Statement) → đáp án đúng thường là lời đề nghị hỗ trợ ngay lập tức "I’ll call IT Maintenance right away" (A).', 1, v_author_id)
    ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES
      ('77778888-0000-4000-8000-000000000102', 1, '77777777-0000-4000-8000-000000000102', NULL, 'TOEIC'),
      ('77778888-0000-4000-8000-000000000102', 2, '77777777-0000-4000-8000-000000000103', NULL, 'TOEIC')
    ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000102';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000102';

    -- Group 103: Part 3 Conversation Set (3 questions together + Visual Graphic!)
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000103', NULL, 'TOEIC', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES ('77778888-0000-4000-8000-000000000103', '77778888-aaaa-4000-8000-000000000103', NULL, 'TOEIC', 1, 'DRAFT',
      jsonb_build_object(
        'title', 'Part 3: Conversation Set (Questions 4–6 with Graphic)',
        'instructions', 'Listen to the conversation and review the chart to answer Questions 4–6 together.',
        'audioMediaId', m_toeic_audio::text,
        'imageMediaId', m_toeic_graphic::text
      ), '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES
      ('77777777-aaaa-4000-8000-000000000104', NULL, 'TOEIC', 'TOEIC_P3_CONVERSATION', '77778888-aaaa-4000-8000-000000000103', v_author_id),
      ('77777777-aaaa-4000-8000-000000000105', NULL, 'TOEIC', 'TOEIC_P3_GRAPHIC',      '77778888-aaaa-4000-8000-000000000103', v_author_id),
      ('77777777-aaaa-4000-8000-000000000106', NULL, 'TOEIC', 'TOEIC_P3_CONVERSATION', '77778888-aaaa-4000-8000-000000000103', v_author_id)
    ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
      ('77777777-0000-4000-8000-000000000104', '77777777-aaaa-4000-8000-000000000104', NULL, 'TOEIC', 'TOEIC_P3_CONVERSATION', 1, 'PUBLISHED',
        '{"stem":"What project are the speakers preparing to present to the board?","options":[{"key":"A","text":"A solar roof expansion across regional factories"},{"key":"B","text":"A downtown retail clothing pop-up"},{"key":"C","text":"A company picnic menu"},{"key":"D","text":"An international airline merger"}]}'::jsonb,
        '{"slots":[["A"]],"transcript":"M: Hi Mai, are the slides ready for Friday’s board pitch on our factory solar-roof expansion? W: Almost! Look at the bar chart—our pilot plant already reached 38 percent clean power in the fourth emerald column. M: Impressive. Let’s add one slide estimating payback time before we rehearse at four."}'::jsonb,
        'Hai người đang chuẩn bị bài trình bày mở rộng điện mặt trời áp mái cho nhà máy (A).', 1, v_author_id),
      ('77777777-0000-4000-8000-000000000105', '77777777-aaaa-4000-8000-000000000105', NULL, 'TOEIC', 'TOEIC_P3_GRAPHIC', 1, 'PUBLISHED',
        '{"stem":"Look at the graphic. Which bar shows the pilot plant’s latest clean-power share?","options":[{"key":"A","text":"Bar 1 — 18%"},{"key":"B","text":"Bar 2 — 26%"},{"key":"C","text":"Bar 3 — 31%"},{"key":"D","text":"Bar 4 — 38% (Emerald)"}]}'::jsonb,
        '{"slots":[["D"]],"transcript":"M: Hi Mai, are the slides ready for Friday’s board pitch on our factory solar-roof expansion? W: Almost! Look at the bar chart—our pilot plant already reached 38 percent clean power in the fourth emerald column. M: Impressive. Let’s add one slide estimating payback time before we rehearse at four."}'::jsonb,
        'Người phụ nữ chỉ rõ mức 38% tại cột xanh ngọc thứ 4 (D).', 1, v_author_id),
      ('77777777-0000-4000-8000-000000000106', '77777777-aaaa-4000-8000-000000000106', NULL, 'TOEIC', 'TOEIC_P3_CONVERSATION', 1, 'PUBLISHED',
        '{"stem":"What will the speakers add before their 4:00 P.M. rehearsal?","options":[{"key":"A","text":"A payback-period estimate slide"},{"key":"B","text":"A video interview with customers"},{"key":"C","text":"A list of catering vendors"},{"key":"D","text":"A parking map for visitors"}]}'::jsonb,
        '{"slots":[["A"]],"transcript":"M: Hi Mai, are the slides ready for Friday’s board pitch on our factory solar-roof expansion? W: Almost! Look at the bar chart—our pilot plant already reached 38 percent clean power in the fourth emerald column. M: Impressive. Let’s add one slide estimating payback time before we rehearse at four."}'::jsonb,
        'Người đàn ông đề xuất bổ sung 1 slide ước tính thời gian hoàn vốn ("estimating payback time") (A).', 1, v_author_id)
    ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES
      ('77778888-0000-4000-8000-000000000103', 1, '77777777-0000-4000-8000-000000000104', NULL, 'TOEIC'),
      ('77778888-0000-4000-8000-000000000103', 2, '77777777-0000-4000-8000-000000000105', NULL, 'TOEIC'),
      ('77778888-0000-4000-8000-000000000103', 3, '77777777-0000-4000-8000-000000000106', NULL, 'TOEIC')
    ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000103';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000103';

    -- Group 104: Part 4 Short Talk Set (3 questions together)
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000104', NULL, 'TOEIC', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES ('77778888-0000-4000-8000-000000000104', '77778888-aaaa-4000-8000-000000000104', NULL, 'TOEIC', 1, 'DRAFT',
      jsonb_build_object(
        'title', 'Part 4: Short Talk Set (Questions 7–9)',
        'instructions', 'Listen to the airport gate announcement and answer Questions 7–9 together.',
        'audioMediaId', m_toeic_audio::text
      ), '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES
      ('77777777-aaaa-4000-8000-000000000107', NULL, 'TOEIC', 'TOEIC_P4_TALK', '77778888-aaaa-4000-8000-000000000104', v_author_id),
      ('77777777-aaaa-4000-8000-000000000108', NULL, 'TOEIC', 'TOEIC_P4_TALK', '77778888-aaaa-4000-8000-000000000104', v_author_id),
      ('77777777-aaaa-4000-8000-000000000109', NULL, 'TOEIC', 'TOEIC_P4_TALK', '77778888-aaaa-4000-8000-000000000104', v_author_id)
    ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
      ('77777777-0000-4000-8000-000000000107', '77777777-aaaa-4000-8000-000000000107', NULL, 'TOEIC', 'TOEIC_P4_TALK', 1, 'PUBLISHED',
        '{"stem":"What change is being announced for Flight VN-218 to Seoul?","options":[{"key":"A","text":"Its departure gate has moved from B14 to B22."},{"key":"B","text":"It has been canceled until tomorrow."},{"key":"C","text":"In-flight meals will require cash payment."},{"key":"D","text":"It will make a stopover in Taipei."}]}'::jsonb,
        '{"slots":[["A"]],"transcript":"May I have your attention, passengers booked on Flight VN-218 to Seoul: due to an incoming wide-body aircraft occupying Gate B14, boarding has been relocated down the concourse to Gate B22. Overhead bins on tonight’s full flight will fill quickly, so our gate agents are checking carry-on suitcases to Seoul free of charge."}'::jsonb,
        'Thông báo đổi cửa khởi hành từ B14 sang B22 (A).', 1, v_author_id),
      ('77777777-0000-4000-8000-000000000108', '77777777-aaaa-4000-8000-000000000108', NULL, 'TOEIC', 'TOEIC_P4_TALK', 1, 'PUBLISHED',
        '{"stem":"Why is the airline offering complimentary carry-on baggage check?","options":[{"key":"A","text":"The aircraft’s cargo hold is completely empty."},{"key":"B","text":"Tonight’s flight is full and overhead cabin space is limited."},{"key":"C","text":"Airport security banned wheeled bags."},{"key":"D","text":"The baggage carousel is broken."}]}'::jsonb,
        '{"slots":[["B"]],"transcript":"May I have your attention, passengers booked on Flight VN-218 to Seoul: due to an incoming wide-body aircraft occupying Gate B14, boarding has been relocated down the concourse to Gate B22. Overhead bins on tonight’s full flight will fill quickly, so our gate agents are checking carry-on suitcases to Seoul free of charge."}'::jsonb,
        'Chuyến bay kín chỗ nên ngăn hành lý xách tay phía trên sẽ nhanh đầy (B).', 1, v_author_id),
      ('77777777-0000-4000-8000-000000000109', '77777777-aaaa-4000-8000-000000000109', NULL, 'TOEIC', 'TOEIC_P4_TALK', 1, 'PUBLISHED',
        '{"stem":"Where does this announcement take place?","options":[{"key":"A","text":"At an international airport terminal"},{"key":"B","text":"Inside a railway dining car"},{"key":"C","text":"At a downtown ferry pier"},{"key":"D","text":"At a hotel check-in lobby"}]}'::jsonb,
        '{"slots":[["A"]],"transcript":"May I have your attention, passengers booked on Flight VN-218 to Seoul: due to an incoming wide-body aircraft occupying Gate B14, boarding has been relocated down the concourse to Gate B22. Overhead bins on tonight’s full flight will fill quickly, so our gate agents are checking carry-on suitcases to Seoul free of charge."}'::jsonb,
        'Flight VN-218, Gate B14/B22, wide-body aircraft → nhà ga sân bay quốc tế (A).', 1, v_author_id)
    ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES
      ('77778888-0000-4000-8000-000000000104', 1, '77777777-0000-4000-8000-000000000107', NULL, 'TOEIC'),
      ('77778888-0000-4000-8000-000000000104', 2, '77777777-0000-4000-8000-000000000108', NULL, 'TOEIC'),
      ('77778888-0000-4000-8000-000000000104', 3, '77777777-0000-4000-8000-000000000109', NULL, 'TOEIC')
    ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000104';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000104';

    -- Group 105: Part 5 Incomplete Sentences (4 questions inside unified 75m READING block)
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000105', NULL, 'TOEIC', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES ('77778888-0000-4000-8000-000000000105', '77778888-aaaa-4000-8000-000000000105', NULL, 'TOEIC', 1, 'DRAFT',
      '{"title":"Part 5: Incomplete Sentences","instructions":"Choose the word or phrase that best completes each sentence. Target pacing: ≤ 20 seconds per sentence."}'::jsonb, '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES
      ('77777777-aaaa-4000-8000-000000000110', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', '77778888-aaaa-4000-8000-000000000105', v_author_id),
      ('77777777-aaaa-4000-8000-000000000111', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', '77778888-aaaa-4000-8000-000000000105', v_author_id),
      ('77777777-aaaa-4000-8000-000000000112', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', '77778888-aaaa-4000-8000-000000000105', v_author_id),
      ('77777777-aaaa-4000-8000-000000000113', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', '77778888-aaaa-4000-8000-000000000105', v_author_id)
    ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
      ('77777777-0000-4000-8000-000000000110', '77777777-aaaa-4000-8000-000000000110', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', 1, 'PUBLISHED',
        '{"stem":"NovaMed’s quarterly revenue rose _______ after its portable ultrasound device received regulatory approval.","options":[{"key":"A","text":"substantial"},{"key":"B","text":"substantially"},{"key":"C","text":"substantiate"},{"key":"D","text":"substance"}]}'::jsonb,
        '{"slots":[["B"]]}'::jsonb, 'Sau nội động từ "rose" cần trạng từ "substantially" (= đáng kể).', 1, v_author_id),
      ('77777777-0000-4000-8000-000000000111', '77777777-aaaa-4000-8000-000000000111', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', 1, 'PUBLISHED',
        '{"stem":"_______ raw silicon prices stabilized in Q3, operating margins across our chip division improved.","options":[{"key":"A","text":"Because of"},{"key":"B","text":"Once"},{"key":"C","text":"Despite"},{"key":"D","text":"Prior to"}]}'::jsonb,
        '{"slots":[["B"]]}'::jsonb, '"raw silicon prices stabilized" là mệnh đề hoàn chỉnh (S + V) → dùng liên từ "Once" (= Ngay khi), loại 3 giới từ A/C/D.', 1, v_author_id),
      ('77777777-0000-4000-8000-000000000112', '77777777-aaaa-4000-8000-000000000112', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', 1, 'PUBLISHED',
        '{"stem":"All laboratory visitors must wear protective goggles in _______ with national occupational safety standards.","options":[{"key":"A","text":"accordance"},{"key":"B","text":"permission"},{"key":"C","text":"obligation"},{"key":"D","text":"signature"}]}'::jsonb,
        '{"slots":[["A"]]}'::jsonb, 'Collocation vàng trong TOEIC: "in accordance with" = tuân theo / phù hợp với quy định.', 1, v_author_id),
      ('77777777-0000-4000-8000-000000000113', '77777777-aaaa-4000-8000-000000000113', NULL, 'TOEIC', 'TOEIC_P5_INCOMPLETE_SENTENCE', 1, 'PUBLISHED',
        '{"stem":"By the time the keynote speaker arrives at 9:00 A.M., the AV crew _______ testing every wireless microphone.","options":[{"key":"A","text":"finishes"},{"key":"B","text":"finished"},{"key":"C","text":"will have finished"},{"key":"D","text":"had been finished"}]}'::jsonb,
        '{"slots":[["C"]]}'::jsonb, 'Cấu trúc "By the time + S + V(hiện tại đơn), S + will have + V3/ed" (Tương lai hoàn thành) → C.', 1, v_author_id)
    ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES
      ('77778888-0000-4000-8000-000000000105', 1, '77777777-0000-4000-8000-000000000110', NULL, 'TOEIC'),
      ('77778888-0000-4000-8000-000000000105', 2, '77777777-0000-4000-8000-000000000111', NULL, 'TOEIC'),
      ('77778888-0000-4000-8000-000000000105', 3, '77777777-0000-4000-8000-000000000112', NULL, 'TOEIC'),
      ('77778888-0000-4000-8000-000000000105', 4, '77777777-0000-4000-8000-000000000113', NULL, 'TOEIC')
    ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000105';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000105';

    -- Group 106: Part 6 Complete 4-Blank Business Memo (Questions 14–17 together!)
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000106', NULL, 'TOEIC', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES ('77778888-0000-4000-8000-000000000106', '77778888-aaaa-4000-8000-000000000106', NULL, 'TOEIC', 1, 'DRAFT',
      '{"title":"Part 6: Text Completion Set (4 Blanks — Questions 14–17)","instructions":"Read the corporate policy notice and select the best word, phrase, or sentence for each numbered blank.","passage":"MEMORANDUM\nTo: All Regional Sales Consultants\nFrom: Finance & Travel Operations\nSubject: Automated Expense Reimbursement App\n\nEffective December 1, paper taxi receipts will [131] be accepted for domestic client trips. Instead, consultants should photograph meal and transit invoices directly inside the SpendFlow mobile app. [132] Once a supervisor approves your trip folder, accounting will transfer funds within two business days. [133] receipts must remain legible and display the vendor’s tax code. If you need assistance pairing your corporate card, please join Friday’s [134] webinar at 2:00 P.M."}'::jsonb,
      '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES
      ('77777777-aaaa-4000-8000-000000000114', NULL, 'TOEIC', 'TOEIC_P6_TEXT_COMPLETION',    '77778888-aaaa-4000-8000-000000000106', v_author_id),
      ('77777777-aaaa-4000-8000-000000000115', NULL, 'TOEIC', 'TOEIC_P6_SENTENCE_INSERTION', '77778888-aaaa-4000-8000-000000000106', v_author_id),
      ('77777777-aaaa-4000-8000-000000000116', NULL, 'TOEIC', 'TOEIC_P6_TEXT_COMPLETION',    '77778888-aaaa-4000-8000-000000000106', v_author_id),
      ('77777777-aaaa-4000-8000-000000000117', NULL, 'TOEIC', 'TOEIC_P6_TEXT_COMPLETION',    '77778888-aaaa-4000-8000-000000000106', v_author_id)
    ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
      ('77777777-0000-4000-8000-000000000114', '77777777-aaaa-4000-8000-000000000114', NULL, 'TOEIC', 'TOEIC_P6_TEXT_COMPLETION', 1, 'PUBLISHED',
        '{"gapNumber":131,"stem":"Blank [131]: paper taxi receipts will [131] be accepted for domestic client trips.","options":[{"key":"A","text":"no longer"},{"key":"B","text":"any more"},{"key":"C","text":"so far"},{"key":"D","text":"as soon as"}]}'::jsonb,
        '{"slots":[["A"]]}'::jsonb, 'Câu sau mở đầu bằng "Instead,..." (Thay vào đó, chụp trên app) → hóa đơn giấy sẽ KHÔNG CÒN được chấp nhận: "will no longer be accepted" (A).', 1, v_author_id),
      ('77777777-0000-4000-8000-000000000115', '77777777-aaaa-4000-8000-000000000115', NULL, 'TOEIC', 'TOEIC_P6_SENTENCE_INSERTION', 1, 'PUBLISHED',
        '{"gapNumber":132,"stem":"Blank [132]: Choose the sentence that best fits blank [132].","options":[{"key":"A","text":"This digital workflow cuts average reimbursement turnaround in half."},{"key":"B","text":"The company cafeteria closes at 7:00 P.M. on weekdays."},{"key":"C","text":"Several manufacturing plants are located near Hai Phong."},{"key":"D","text":"Please return the borrowed projector cable to Room 105."}]}'::jsonb,
        '{"slots":[["A"]]}'::jsonb, 'Đại từ chỉ định "This digital workflow" quy chiếu trực tiếp tới việc chụp hóa đơn trên SpendFlow ở câu trước và mở đường cho câu sau nói về chuyển khoản trong 2 ngày (A).', 1, v_author_id),
      ('77777777-0000-4000-8000-000000000116', '77777777-aaaa-4000-8000-000000000116', NULL, 'TOEIC', 'TOEIC_P6_TEXT_COMPLETION', 1, 'PUBLISHED',
        '{"gapNumber":133,"stem":"Blank [133]: [133] receipts must remain legible and display the vendor’s tax code.","options":[{"key":"A","text":"Upload"},{"key":"B","text":"Uploaded"},{"key":"C","text":"Uploading"},{"key":"D","text":"Uploads"}]}'::jsonb,
        '{"slots":[["B"]]}'::jsonb, 'Quá khứ phân từ "Uploaded" đóng vai trò tính từ bị động bổ nghĩa cho "receipts" (= Các hóa đơn được tải lên) (B).', 1, v_author_id),
      ('77777777-0000-4000-8000-000000000117', '77777777-aaaa-4000-8000-000000000117', NULL, 'TOEIC', 'TOEIC_P6_TEXT_COMPLETION', 1, 'PUBLISHED',
        '{"gapNumber":134,"stem":"Blank [134]: please join Friday’s [134] webinar at 2:00 P.M.","options":[{"key":"A","text":"briefing"},{"key":"B","text":"onboarding"},{"key":"C","text":"vacant"},{"key":"D","text":"fragile"}]}'::jsonb,
        '{"slots":[["B"]]}'::jsonb, '"onboarding webinar" = buổi hướng dẫn làm quen hệ thống/ứng dụng mới (B).', 1, v_author_id)
    ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES
      ('77778888-0000-4000-8000-000000000106', 1, '77777777-0000-4000-8000-000000000114', NULL, 'TOEIC'),
      ('77778888-0000-4000-8000-000000000106', 2, '77777777-0000-4000-8000-000000000115', NULL, 'TOEIC'),
      ('77778888-0000-4000-8000-000000000106', 3, '77777777-0000-4000-8000-000000000116', NULL, 'TOEIC'),
      ('77778888-0000-4000-8000-000000000106', 4, '77777777-0000-4000-8000-000000000117', NULL, 'TOEIC')
    ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000106';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000106';

    -- Group 107: Part 7 Double Passage Cross-Reference Set (Questions 18–20 together!)
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('77778888-aaaa-4000-8000-000000000107', NULL, 'TOEIC', v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES ('77778888-0000-4000-8000-000000000107', '77778888-aaaa-4000-8000-000000000107', NULL, 'TOEIC', 1, 'DRAFT',
      '{"title":"Part 7: Double Passage Cross-Reference (Questions 18–20)","instructions":"Refer to the hotel conference package rates and follow-up client email below.","passage":"---[ Passage 1: Lotus Grand Hotel — Corporate Seminar Packages ]---\n• Lotus Silver (Up to 40 guests) ... $1,200/day | Includes projector + morning coffee\n• Lotus Gold   (Up to 90 guests) ... $2,400/day | Includes dual LED walls + buffet lunch\n• Lotus Royal  (Up to 200 guests) .. $4,500/day | Includes simultaneous translation booths\nNote: Non-profit associations receive a 15% discount when booking at least 30 days in advance.\n\n---[ Passage 2: Email ]---\nTo: events@lotusgrand.vn | From: director@vietnamgreenarch.org | Date: March 1\nSubject: Annual Green Architecture Workshop — April 12\n\nDear Events Team,\nOur non-profit architectural association expects 75 registered delegates for our one-day workshop on April 12. We definitely need the buffet lunch included, though translation booths are unnecessary. Please send a pro-forma invoice reflecting any applicable early-booking discount.\nSincerely,\nTran Quoc Bao"}'::jsonb,
      '{}'::jsonb, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES
      ('77777777-aaaa-4000-8000-000000000118', NULL, 'TOEIC', 'TOEIC_P7_MULTIPLE_PASSAGES', '77778888-aaaa-4000-8000-000000000107', v_author_id),
      ('77777777-aaaa-4000-8000-000000000119', NULL, 'TOEIC', 'TOEIC_P7_MULTIPLE_PASSAGES', '77778888-aaaa-4000-8000-000000000107', v_author_id),
      ('77777777-aaaa-4000-8000-000000000120', NULL, 'TOEIC', 'TOEIC_P7_MULTIPLE_PASSAGES', '77778888-aaaa-4000-8000-000000000107', v_author_id)
    ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
      ('77777777-0000-4000-8000-000000000118', '77777777-aaaa-4000-8000-000000000118', NULL, 'TOEIC', 'TOEIC_P7_MULTIPLE_PASSAGES', 1, 'PUBLISHED',
        '{"stem":"Which seminar package best matches Mr. Tran’s requirements?","passageNumbers":[1,2],"options":[{"key":"A","text":"Lotus Silver"},{"key":"B","text":"Lotus Gold"},{"key":"C","text":"Lotus Royal"},{"key":"D","text":"Two separate Lotus Silver rooms"}]}'::jsonb,
        '{"slots":[["B"]]}'::jsonb, '75 đại biểu (> 40 nên loại Silver) + cần buffet lunch + không cần cabin dịch → khớp hoàn toàn gói Lotus Gold (tối đa 90 khách, $2,400) (B).', 1, v_author_id),
      ('77777777-0000-4000-8000-000000000119', '77777777-aaaa-4000-8000-000000000119', NULL, 'TOEIC', 'TOEIC_P7_MULTIPLE_PASSAGES', 1, 'PUBLISHED',
        '{"stem":"What total daily rate should appear on the association’s pro-forma invoice?","passageNumbers":[1,2],"options":[{"key":"A","text":"$1,200"},{"key":"B","text":"$2,040"},{"key":"C","text":"$2,400"},{"key":"D","text":"$3,825"}]}'::jsonb,
        '{"slots":[["B"]]}'::jsonb, 'Nối 2 đoạn + tính chiết khấu: Tổ chức phi lợi nhuận (non-profit) đặt ngày March 1 cho sự kiện April 12 (trước 42 ngày ≥ 30 ngày) → giảm 15% trên $2,400 = $2,040 (B)!', 1, v_author_id),
      ('77777777-0000-4000-8000-000000000120', '77777777-aaaa-4000-8000-000000000120', NULL, 'TOEIC', 'TOEIC_P7_MULTIPLE_PASSAGES', 1, 'PUBLISHED',
        '{"stem":"Which feature is included in Mr. Tran’s selected package according to Passage 1?","passageNumbers":[1,2],"options":[{"key":"A","text":"Simultaneous translation booths"},{"key":"B","text":"Dual LED presentation walls"},{"key":"C","text":"Airport limousine transfers"},{"key":"D","text":"Overnight guest suites"}]}'::jsonb,
        '{"slots":[["B"]]}'::jsonb, 'Gói Lotus Gold bao gồm "dual LED walls + buffet lunch" (B).', 1, v_author_id)
    ON CONFLICT (id) DO NOTHING;
    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES
      ('77778888-0000-4000-8000-000000000107', 1, '77777777-0000-4000-8000-000000000118', NULL, 'TOEIC'),
      ('77778888-0000-4000-8000-000000000107', 2, '77777777-0000-4000-8000-000000000119', NULL, 'TOEIC'),
      ('77778888-0000-4000-8000-000000000107', 3, '77777777-0000-4000-8000-000000000120', NULL, 'TOEIC')
    ON CONFLICT DO NOTHING;
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '77778888-0000-4000-8000-000000000107';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '77778888-0000-4000-8000-000000000107';

    -- Create & Publish Official 2-Block 120-Minute ETS TOEIC Simulator
    INSERT INTO tests(id, owner_org_id, exam_code, variant, created_by)
    VALUES ('88888888-aaaa-4000-8000-000000000011', NULL, 'TOEIC', NULL, v_author_id) ON CONFLICT (id) DO NOTHING;
    INSERT INTO test_versions(id, test_id, owner_org_id, exam_code, variant, version_no, status, title, max_resumes, created_by)
    VALUES (v_ets_2block_ver, '88888888-aaaa-4000-8000-000000000011', NULL, 'TOEIC', NULL, 1, 'DRAFT',
      'ETS® TOEIC® Official 2-Block Simulator 2026 (Listening 45′ + Reading 75′ Tự Phân Bổ P5–6–7)', 3, v_author_id);

    -- Block 1: LISTENING (45 minutes = 2700s — Parts 1, 2, 3, 4)
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code)
    VALUES (v_ets_2block_ver, 1, 'LISTENING', 2700, NULL, 'TOEIC');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES
      (v_ets_2block_ver, 1, 1, '77778888-0000-4000-8000-000000000101', NULL, 'TOEIC'),
      (v_ets_2block_ver, 1, 2, '77778888-0000-4000-8000-000000000102', NULL, 'TOEIC'),
      (v_ets_2block_ver, 1, 3, '77778888-0000-4000-8000-000000000103', NULL, 'TOEIC'),
      (v_ets_2block_ver, 1, 4, '77778888-0000-4000-8000-000000000104', NULL, 'TOEIC');

    -- Block 2: READING (75 minutes = 4500s unified — Candidate jumps freely across Part 5, Part 6 & Part 7!)
    INSERT INTO test_parts(test_version_id, position, section_code, duration_sec, owner_org_id, exam_code)
    VALUES (v_ets_2block_ver, 2, 'READING', 4500, NULL, 'TOEIC');
    INSERT INTO test_part_groups(test_version_id, part_position, position, group_version_id, owner_org_id, exam_code) VALUES
      (v_ets_2block_ver, 2, 1, '77778888-0000-4000-8000-000000000105', NULL, 'TOEIC'),
      (v_ets_2block_ver, 2, 2, '77778888-0000-4000-8000-000000000106', NULL, 'TOEIC'),
      (v_ets_2block_ver, 2, 3, '77778888-0000-4000-8000-000000000107', NULL, 'TOEIC');

    UPDATE test_versions SET status = 'IN_REVIEW' WHERE id = v_ets_2block_ver;
    UPDATE test_versions SET status = 'PUBLISHED' WHERE id = v_ets_2block_ver;

    -- Official ETS Scaled Score Conversion Tables (Listening 5–495 + Reading 5–495 = Total 10–990)
    INSERT INTO score_tables(id, owner_org_id, exam_code, skill, scope, test_id)
    VALUES ('88889999-aaaa-4000-8000-000000000011', NULL, 'TOEIC', 'LISTENING', 'TEST', '88888888-aaaa-4000-8000-000000000011');
    INSERT INTO score_table_versions(id, score_table_id, owner_org_id, exam_code, version_no, status, entries)
    VALUES ('88889999-1111-4000-8000-000000000011', '88889999-aaaa-4000-8000-000000000011', NULL, 'TOEIC', 1, 'PUBLISHED',
      '[{"raw":0,"scaled":5},{"raw":1,"scaled":65},{"raw":2,"scaled":120},{"raw":3,"scaled":180},{"raw":4,"scaled":240},{"raw":5,"scaled":300},{"raw":6,"scaled":355},{"raw":7,"scaled":410},{"raw":8,"scaled":455},{"raw":9,"scaled":495}]'::jsonb);

    INSERT INTO score_tables(id, owner_org_id, exam_code, skill, scope, test_id)
    VALUES ('88889999-aaaa-4000-8000-000000000012', NULL, 'TOEIC', 'READING', 'TEST', '88888888-aaaa-4000-8000-000000000011');
    INSERT INTO score_table_versions(id, score_table_id, owner_org_id, exam_code, version_no, status, entries)
    VALUES ('88889999-1111-4000-8000-000000000012', '88889999-aaaa-4000-8000-000000000012', NULL, 'TOEIC', 1, 'PUBLISHED',
      '[{"raw":0,"scaled":5},{"raw":1,"scaled":55},{"raw":2,"scaled":105},{"raw":3,"scaled":155},{"raw":4,"scaled":205},{"raw":5,"scaled":255},{"raw":6,"scaled":305},{"raw":7,"scaled":355},{"raw":8,"scaled":400},{"raw":9,"scaled":440},{"raw":10,"scaled":470},{"raw":11,"scaled":495}]'::jsonb);
  END IF;

  -- ============================================================================
  -- 12.4 HỆ THỐNG 13 BÀI GIẢNG CHIẾN THUẬT TOEIC L&R VÀ S&W CHUYÊN SÂU
  --      (Mỗi bài có Bảng tổng hợp từ vựng/ngữ pháp, Mẹo & Bẫy ETS, Worked Example & 2–3 câu hỏi nhúng Live DB!)
  -- ============================================================================

  -- [L101] TOEIC Part 1: Tranh Tả Người vs Tả Vật & Bẫy Being + V3/ed
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE id = '44444444-1111-4000-8000-000000000101') THEN
    v_lid := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_lid, 'TOEIC', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES ('44444444-1111-4000-8000-000000000101', v_lid, 'TOEIC', 1, 'DRAFT',
      'Part 1: Chiến Thuật Tranh Tả Người vs Tả Vật & Bẫy Bị Động Tiếp Diễn (being + V3)',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Phân biệt Hành động đang diễn ra vs Trạng thái hoàn tất'),
        jsonb_build_object('type', 'paragraph', 'text', 'Trong 6 câu đầu đề thi TOEIC Listening, 70% bẫy nằm ở việc tráo đổi giữa hành động đang thao tác (putting on, picking up, boarding) và trạng thái tĩnh đã hoàn thành (wearing, holding, seated) hoặc dùng bị động tiếp diễn (is/are being + V3) cho bức tranh không hề có bóng người.'),
        jsonb_build_object('type', 'image', 'imageMediaId', m_toeic_photo::text, 'alt', 'Minh hoạ tranh công sở TOEIC Part 1', 'caption', 'Quan sát 3 giây trước băng phát: Chủ thể (Nhân viên) + Hành động mắt/tay + Đồ vật nền (Màn hình biểu đồ).'),
        jsonb_build_object('type', 'table', 'caption', 'Bảng đối chiếu cặp động từ & cấu trúc bẫy kinh điển TOEIC Part 1',
          'header', jsonb_build_array('Loại tranh', 'Cấu trúc ĐÚNG thường gặp', 'Bẫy ETS PHẢI LOẠI NGAY'),
          'rows', jsonb_build_array(
            jsonb_build_array('Tranh 1 người / nhóm người', 'is/are examining, reviewing, pointing at, wearing', 'putting on / plugging in khi tay đã đặt yên trên bàn'),
            jsonb_build_array('Tranh đồ vật / phòng trống', 'have been arranged / are displayed / is mounted on', 'is/are BEING arranged / being painted (bắt buộc có người đang làm!)'),
            jsonb_build_array('Tranh cảnh quan / bến cảng', 'are docked along / overlook the courtyard / cast shadows', 'Passengers are boarding (khi cầu thang trống không có người)')
          )),
        jsonb_build_object('type', 'callout', 'kind', 'tip', 'text', 'Quy tắc vàng 5 giây: Nếu bức ảnh hoàn toàn KHÔNG CÓ NGƯỜI, hãy gạch bỏ ngay mọi phương án chứa từ "being" ngay khi vừa nghe thấy!'),
        jsonb_build_object('type', 'callout', 'kind', 'trap', 'text', 'Bẫy danh từ vô hình: Câu nghe rất hợp ngữ cảnh văn phòng ("A printer is being repaired in the corner") nhưng góc phòng trong ảnh không hề có máy in.'),
        jsonb_build_object('type', 'worked-example', 'title', 'Phân tích loại trừ nhanh Part 1',
          'problem', 'Tranh chụp phòng họp trống, ghế xếp ngay ngắn quanh bàn dài và màn hình đang bật biểu đồ.',
          'steps', jsonb_build_array('Nghe (A) "Chairs are being arranged" -> Có từ BEING trong phòng trống -> Loại ngay!', 'Nghe (B) "Chairs have been positioned neatly around the conference table" -> Hiện tại hoàn thành bị động tả trạng thái tĩnh -> Giữ lại!', 'Nghe (C), (D) nhắc tới presenter / employees -> Loại!'),
          'answer', 'Chọn (B) — Trạng thái hoàn tất chuẩn xác 100%.'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000001'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000114')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES ('44444444-1111-4000-8000-000000000101', 'TOEIC_P1_PHOTO', 'TOEIC');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = '44444444-1111-4000-8000-000000000101';
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = '44444444-1111-4000-8000-000000000101';
  END IF;

  -- [L102] TOEIC Part 2: Phản Xạ Từ Để Hỏi & Đáp Án Gián Tiếp (25 câu)
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE id = '44444444-1111-4000-8000-000000000102') THEN
    v_lid := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_lid, 'TOEIC', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES ('44444444-1111-4000-8000-000000000102', v_lid, 'TOEIC', 1, 'DRAFT',
      'Part 2: Phản Xạ 3 Từ Đầu Câu Hỏi & Giải Mã Đáp Án Gián Tiếp Chuẩn ETS',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Tại sao Part 2 chiếm 25 câu nhưng chỉ in 3 đáp án (A)(B)(C)?'),
        jsonb_build_object('type', 'paragraph', 'text', 'Part 2 không in bất kỳ chữ nào trên đề thi. Trong format ETS hiện hành, khoảng 10/25 câu không còn trả lời trực diện (When -> mốc giờ) mà trả lời GIÁN TIẾP ("Let me check the schedule", "Ask Ms. Park in Accounting", "It hasn’t been decided yet").'),
        jsonb_build_object('type', 'audio', 'audioMediaId', m_toeic_audio::text, 'caption', 'Băng mẫu luyện bắt 2 từ đầu câu hỏi Part 2 (When / Who / Didn’t / Would you prefer...)'),
        jsonb_build_object('type', 'table', 'caption', 'Ma trận 5 nhóm câu hỏi & dấu hiệu đáp án ăn điểm ngay Part 2',
          'header', jsonb_build_array('Nhóm câu hỏi', 'Dấu hiệu đáp án ĐÚNG cao', 'Bẫy loại trừ tức thì'),
          'rows', jsonb_build_array(
            jsonb_build_array('Wh- Questions (When/Where/Who/Why)', 'Mốc thời gian/vị trí/chức danh HOẶC "I’m not sure / Let me check..."', 'Mọi đáp án mở đầu bằng Yes / No / Sure!'),
            jsonb_build_array('Choice Question (A or B?)', '"Either works for me" / "Neither, actually" / Chọn lại 1 vế bằng từ đồng nghĩa', 'Trả lời Yes / No'),
            jsonb_build_array('Negative / Tag (Didn’t you...? / ..., isn’t it?)', '"Actually,..." (đính chính lịch sự)', 'Bẫy đồng âm (approve -> prove, patch -> cotton patch)'),
            jsonb_build_array('Statement (Câu trần thuật nêu vấn đề)', 'Lời đề nghị giúp đỡ: "I’ll call IT right away" / Câu hỏi ngược liên quan', 'Lặp nguyên văn danh từ cuối câu hỏi nhưng sai nghĩa')
          )),
        jsonb_build_object('type', 'callout', 'kind', 'tip', 'text', 'Kỹ thuật giữ ngón tay (Finger-Tracking): Đặt nhẹ đầu bút/chuột theo A-B-C; hễ câu Wh- mà nghe Yes/No hoặc đồng âm là loại dứt khoát không tiếc!'),
        jsonb_build_object('type', 'callout', 'kind', 'trap', 'text', 'Bẫy lặp âm (Homophone/Root Repeat): Câu hỏi có "authorize shipment" -> Đáp án bẫy sẽ đọc "the author signed books" để lừa thí sinh nghe loáng thoáng.'),
        jsonb_build_object('type', 'worked-example', 'title', 'Giải mã câu trả lời gián tiếp 750+',
          'problem', 'Q: "Who authorized the rush courier shipment to Osaka?"',
          'steps', jsonb_build_array('Bắt từ đầu tiên: WHO (hỏi người phê duyệt).', 'Loại (A) "Yes, the author..." (bẫy Yes cho câu Wh- + lặp âm author).', 'Loại (B) "About 300 kg" (trả lời How heavy).', 'Chọn (C) "Let me check the purchase log on my terminal" (trả lời gián tiếp tự nhiên).'),
          'answer', '(C) Let me check the purchase log on my terminal.'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000002'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000115')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES ('44444444-1111-4000-8000-000000000102', 'TOEIC_P2_QUESTION_RESPONSE', 'TOEIC');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = '44444444-1111-4000-8000-000000000102';
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = '44444444-1111-4000-8000-000000000102';
  END IF;

  -- [L103] TOEIC Part 3: Nhịp Đọc Trước 3-2-1, Paraphrase & Chùm 3 Câu Hội Thoại
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE id = '44444444-1111-4000-8000-000000000103') THEN
    v_lid := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_lid, 'TOEIC', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES ('44444444-1111-4000-8000-000000000103', v_lid, 'TOEIC', 1, 'DRAFT',
      'Part 3: Nhịp Đọc Trước Chùm 3 Câu (Previewing 3-2-1) & Từ Điển Paraphrase Công Sở',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Quy trình làm chủ 13 đoạn hội thoại (39 câu Part 3)'),
        jsonb_build_object('type', 'paragraph', 'text', 'Mỗi đoạn hội thoại Part 3 gồm đúng 3 câu hỏi đi theo trật tự thời gian của băng: Câu 1 (Mục đích/Vấn đề ở 2 lượt thoại đầu) -> Câu 2 (Chi tiết/Khó khăn phát sinh ở giữa) -> Câu 3 (Hành động tiếp theo ở lượt thoại cuối). Tuyệt đối phải đọc trước cả 3 stem câu hỏi trong 8 giây nghỉ giữa 2 đoạn!'),
        jsonb_build_object('type', 'table', 'caption', 'Top cặp Paraphrase xuất hiện lặp đi lặp lại trong TOEIC Part 3 & Part 4',
          'header', jsonb_build_array(' Cụm từ nghe trong Băng (Audio)', 'Cụm từ viết lại trên Đáp án (Answer Option)'),
          'rows', jsonb_build_array(
            jsonb_build_array('Finance hasn’t signed off on the sheet yet', 'Awaiting budget / financial approval'),
            jsonb_build_array('I’ll send a calendar invite / move Thursday’s call', 'Reschedule an upcoming meeting'),
            jsonb_build_array('We’re short-staffed at the front desk this week', 'Hire temporary reception personnel'),
            jsonb_build_array('The express turnstile scans your mobile QR pass', 'Use a digital badge on a smartphone'),
            jsonb_build_array('We’ll waive the two-day shipping charge', 'Offer complimentary express delivery')
          )),
        jsonb_build_object('type', 'callout', 'kind', 'tip', 'text', 'Không bao giờ nuối tiếc câu cũ: Khi băng đọc sangคำ "Questions 35 through 37 refer to...", dù câu 34 chưa chắc cũng phải chọn ngay rồi dùng 8 giây vàng đọc trước 3 câu 35–36–37!'),
        jsonb_build_object('type', 'callout', 'kind', 'trap', 'text', 'Bẫy đổi người nói (Speaker Trap): Câu hỏi hỏi "What will the MAN do next?" nhưng phương án (A) lại nêu việc người PHỤ NỮ nhận làm.'),
        jsonb_build_object('type', 'worked-example', 'title', 'Thực hành bắt Paraphrase hội thoại',
          'problem', 'Audio: "W: Could we move Thursday’s vendor call to Friday? Finance hasn’t signed off on the unit-cost sheet yet." — Hỏi: Why reschedule?',
          'steps', jsonb_build_array('Tách động từ khóa: "hasn’t signed off" = chưa phê duyệt.', '"unit-cost sheet" = bảng tính chi phí.', 'Khớp với đáp án: "The updated cost spreadsheet is still awaiting finance approval."'),
          'answer', 'Chọn đáp án paraphrase "awaiting finance approval".'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000003'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000101'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000103')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES ('44444444-1111-4000-8000-000000000103', 'TOEIC_P3_CONVERSATION', 'TOEIC');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = '44444444-1111-4000-8000-000000000103';
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = '44444444-1111-4000-8000-000000000103';
  END IF;

  -- [L104] TOEIC Part 3 & Part 4: Câu Hỏi Hàm Ý & Kết Hợp Biểu Đồ Graphic
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE id = '44444444-1111-4000-8000-000000000104') THEN
    v_lid := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_lid, 'TOEIC', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES ('44444444-1111-4000-8000-000000000104', v_lid, 'TOEIC', 1, 'DRAFT',
      'Part 3 & Part 4: Chiến Thuật Bài Độc Thoại, Câu Hàm Ý & Biểu Đồ Trực Quan (Graphic)',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Quy tắc "Nghe cột A – Chọn cột B" cho 5 câu Graphic cuối Part 3 & Part 4'),
        jsonb_build_object('type', 'paragraph', 'text', 'Ở các câu Look at the graphic, ETS KHÔNG BAO GIỜ đọc trực tiếp đáp án in trên A/B/C/D! Nếu đáp án là tên Cột/Phòng/Mã chuyến bay, thì trong băng người nói sẽ đọc CON SỐ hoặc CHI TIẾT ở cột bên cạnh để bạn gióng ngang sang.'),
        jsonb_build_object('type', 'image', 'imageMediaId', m_toeic_graphic::text, 'alt', 'Biểu đồ cột TOEIC Part 3-4 Graphic', 'caption', 'Ví dụ Graphic: Nếu đáp án hỏi Cột Quý mấy (Q1..Q5), băng sẽ đọc con số phần trăm (38%) hoặc vị trí ("tallest bar on the far right").'),
        jsonb_build_object('type', 'table', 'caption', 'Cấu trúc 4 loại bài độc thoại phổ biến nhất trong TOEIC Part 4 (30 câu)',
          'header', jsonb_build_array('Thể loại bài nói', 'Câu 1 (Ngữ cảnh / Ai nói?)', 'Câu 3 (Yêu cầu người nghe làm gì?)'),
          'rows', jsonb_build_array(
            jsonb_build_array('Airport / Train Announcement', 'Tại nhà ga / Cổng khởi hành (Gate change / Delay)', 'Quét thẻ QR / Ký gửi hành lý miễn phí / Đổi sang Gate mới'),
            jsonb_build_array('Voicemail (Tin nhắn thoại)', 'Khách hàng / Nhà cung cấp / Phòng khám gọi báo đổi lịch', 'Gọi lại theo số máy lẻ / Xác nhận qua email trước hạn chót'),
            jsonb_build_array('Factory / Tour Briefing', 'Quản đốc kho / Hướng dẫn viên bảo tàng', 'Đội đồ bảo hộ / Hoàn thành bài quiz an toàn trên tablet'),
            jsonb_build_array('Radio Broadcast / Product Promo', 'Phát thanh viên giao thông / Quảng cáo khai trương', 'Nhập mã giảm giá trên website / Đi tuyến đường vòng')
          )),
        jsonb_build_object('type', 'callout', 'kind', 'tip', 'text', 'Mẹo xử lý câu Graphic trong 3 giây: Nhìn ngay 4 đáp án A/B/C/D xem chúng thuộc CỘT NÀO của bảng, sau đó đặt mắt chờ sẵn ở CỘT ĐỐI DIỆN để nghe băng đọc!'),
        jsonb_build_object('type', 'callout', 'kind', 'trap', 'text', 'Bẫy con số bị loại bỏ: Người nói thường nhắc 1 con số cũ trước ("Originally we booked Room B12, however...") rồi mới chốt thông tin cập nhật.'),
        jsonb_build_object('type', 'worked-example', 'title', 'Giải câu hỏi Hàm ý (Implied Meaning)',
          'problem', 'Quản đốc nói: "Six autonomous robots start tomorrow, and remember—our storage aisles aren’t getting any wider!"',
          'steps', jsonb_build_array('Nghĩa đen: Lối đi trong kho không hề rộng thêm.', 'Đặt vào ngữ cảnh có robot tự hành chạy ngày mai.', 'Hàm ý thực tế: Nếu để thùng hàng lấn ra lối đi sẽ chặn đường di chuyển của robot.'),
          'answer', 'Unattended boxes could block the new robots’ path.'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000038'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000039'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000105')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES
      ('44444444-1111-4000-8000-000000000104', 'TOEIC_P3_GRAPHIC', 'TOEIC'),
      ('44444444-1111-4000-8000-000000000104', 'TOEIC_P4_GRAPHIC', 'TOEIC'),
      ('44444444-1111-4000-8000-000000000104', 'TOEIC_P4_TALK', 'TOEIC');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = '44444444-1111-4000-8000-000000000104';
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = '44444444-1111-4000-8000-000000000104';
  END IF;

  -- [L105] TOEIC Part 5 (Bài 1): Từ Loại 5 Giây & Bẫy Tính Từ Đuôi -ly
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE id = '44444444-1111-4000-8000-000000000105') THEN
    v_lid := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_lid, 'TOEIC', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES ('44444444-1111-4000-8000-000000000105', v_lid, 'TOEIC', 1, 'DRAFT',
      'Part 5 (Trọng Tâm 1): Quy Tắc Từ Loại 5 Giây & 10 Tính Từ Đuôi -ly Kinh Điển',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Chốt 12/30 câu Từ loại Part 5 không cần dịch cả câu'),
        jsonb_build_object('type', 'paragraph', 'text', 'Để dư tối thiểu 55 phút cho Part 7 trong khung 75 phút Reading, bạn bắt buộc phải giải xong 30 câu Part 5 trong ≤ 10 phút (~20 giây/câu). Với dạng 4 đáp án cùng gốc từ (Word Family), chỉ cần nhìn từ đứng ngay TRƯỚC và ngay SAU chỗ trống!'),
        jsonb_build_object('type', 'table', 'caption', 'Công thức định vị nhanh Danh – Tính – Trạng & Ngoại lệ đuôi -ly',
          'header', jsonb_build_array('Vị trí chỗ trống', 'Từ loại cần điền', 'Hậu tố nhận diện & Ngoại lệ bẫy ETS'),
          'rows', jsonb_build_array(
            jsonb_build_array('a/an/the / tính từ sở hữu (our, their) + [___] + giới từ', 'DANH TỪ (Noun)', '-tion, -ment, -ity, -ance | Bẫy tính từ giả danh: proposal, approval, arrival, renewal LÀ DANH TỪ!'),
            jsonb_build_array('a/an/the + [___] + Danh từ HOẶC be/become/prove/remain + [___]', 'TÍNH TỪ (Adjective)', '-ive, -able, -ous, -al | Bẫy Danh từ + ly = TÍNH TỪ: costly, timely, orderly, friendly, quarterly!'),
            jsonb_build_array('be + [___] + V3/ed / Adj HOẶC Động từ thường + [___]', 'TRẠNG TỪ (Adverb)', 'Adj + -ly (substantially, flawlessly, automatically, promptly)'),
            jsonb_build_array('Danh từ + Danh từ ghép (Compound Noun)', 'DANH TỪ đứng cuối', 'safety regulations, expense reimbursement, customer satisfaction, performance appraisal')
          )),
        jsonb_build_object('type', 'callout', 'kind', 'tip', 'text', 'Mẹo 3 giây nhìn 4 đáp án trước: Nếu A/B/C/D chỉ khác đuôi (-tion, -tive, -tively, -te), ĐỪNG DỊCH ĐỀ — khoanh ngay biên giới cụm danh từ trước và sau chỗ trống!'),
        jsonb_build_object('type', 'callout', 'kind', 'trap', 'text', 'Tuyệt đối ghi nhớ công thức: Adj + ly = Trạng từ (quick -> quickly), NHƯNG Noun + ly = Tính từ (cost -> costly, time -> timely, order -> orderly)!'),
        jsonb_build_object('type', 'worked-example', 'title', 'Bắt bẫy "prove more ___" trong 5 giây',
          'problem', 'Delaying preventative turbine maintenance could prove far more _______ than replacing worn bearings today. (A) costly (B) cost (C) costs (D) costing',
          'steps', jsonb_build_array('Xác định động từ nối (Linking verb): "prove" (= tỏ ra / hóa ra) + more + TÍNH TỪ.', 'Nhìn 4 đáp án: cost là danh/động từ, còn "cost + ly" = costly là TÍNH TỪ (= tốn kém/đắt đỏ).', 'Chọn ngay (A) trong 5 giây!'),
          'answer', '(A) costly'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000116'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000006')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES ('44444444-1111-4000-8000-000000000105', 'TOEIC_P5_INCOMPLETE_SENTENCE', 'TOEIC');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = '44444444-1111-4000-8000-000000000105';
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = '44444444-1111-4000-8000-000000000105';
  END IF;

  -- [L106] TOEIC Part 5 (Bài 2): Ma Trận Liên Từ vs Giới Từ & Collocation Thương Mại
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE id = '44444444-1111-4000-8000-000000000106') THEN
    v_lid := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_lid, 'TOEIC', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES ('44444444-1111-4000-8000-000000000106', v_lid, 'TOEIC', 1, 'DRAFT',
      'Part 5 (Trọng Tâm 2): Ma Trận Liên Từ vs Giới Từ & Cụm Từ Vựng Thương Mại',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Bước kiểm tra động từ chia thì (Finite Verb Check)'),
        jsonb_build_object('type', 'paragraph', 'text', 'Mỗi đề thi TOEIC luôn có 4–6 câu bắt phân biệt Liên từ (+ Mệnh đề S + V chia thì) với Giới từ (+ Cụm Danh từ / V-ing). Lưu ý cực quan trọng: V-ing hoặc V-ed rút gọn KHÔNG PHẢI là động từ chia thì!'),
        jsonb_build_object('type', 'table', 'caption', 'Bảng đối xứng Liên từ (S + V) >< Giới từ (Noun Phrase / V-ing) chuẩn ETS',
          'header', jsonb_build_array('Ý nghĩa logic', 'LIÊN TỪ (+ S + V chia thì)', 'GIỚI TỪ (+ Cụm danh từ / V-ing)'),
          'rows', jsonb_build_array(
            jsonb_build_array('Nhượng bộ (Mặc dù)', 'Although / Even though / Whereas / While', 'Despite / In spite of / Notwithstanding'),
            jsonb_build_array('Nguyên nhân (Bởi vì / Xét thấy)', 'Because / Since / Now that / As', 'Because of / Due to / Owing to / Given'),
            jsonb_build_array('Thời gian (Trong khi / Trước khi)', 'While (+ S + V) / Before / Once / As soon as', 'During (+ Noun) / Prior to / Ahead of / Within'),
            jsonb_build_array('Điều kiện & Ngoại trừ', 'Provided that / Unless / As long as', 'In the event of / Subject to / Except for / Barring')
          )),
        jsonb_build_object('type', 'callout', 'kind', 'tip', 'text', 'Ghi nhớ giới từ "vàng" của đề thi TOEIC mới: "Given + Cụm danh từ" (= Xét thấy / Dựa trên...) và "Notwithstanding + Cụm danh từ" (= Bất chấp...).'),
        jsonb_build_object('type', 'callout', 'kind', 'trap', 'text', 'Bẫy phân từ dài: "_______ strong demand rising across Southeast Asia,..." -> "rising" chỉ là V-ing rút gọn bổ nghĩa cho "demand", KHÔNG có động từ chính chia thì -> vẫn phải chọn Giới từ (Given)!'),
        jsonb_build_object('type', 'worked-example', 'title', 'Phân tích Liên từ vs Giới từ thực chiến',
          'problem', '_______ stringent customs inspections at the port, all refrigerated containers arrived ahead of schedule. (A) Even though (B) Notwithstanding (C) Whereas (D) Provided that',
          'steps', jsonb_build_array('Quét vế trước dấu phẩy: "stringent customs inspections at the port" -> Hoàn toàn là Cụm danh từ, không có động từ chia thì.', 'Loại cả 3 liên từ (A), (C), (D).', 'Chọn giới từ nhượng bộ (B) Notwithstanding (= Mặc dù).'),
          'answer', '(B) Notwithstanding'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000005'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000117')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES ('44444444-1111-4000-8000-000000000106', 'TOEIC_P5_INCOMPLETE_SENTENCE', 'TOEIC');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = '44444444-1111-4000-8000-000000000106';
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = '44444444-1111-4000-8000-000000000106';
  END IF;

  -- [L107] TOEIC Part 6: Điền Đoạn Văn & Chiến Thuật Móc Xích Chèn Câu
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE id = '44444444-1111-4000-8000-000000000107') THEN
    v_lid := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_lid, 'TOEIC', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES ('44444444-1111-4000-8000-000000000107', v_lid, 'TOEIC', 1, 'DRAFT',
      'Part 6: Quản Lý 8 Phút Cho 16 Câu & Chìa Khoá Móc Xích Chèn Câu (Sentence Insertion)',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Sự khác biệt sống còn giữa Part 5 và Part 6'),
        jsonb_build_object('type', 'paragraph', 'text', 'Part 6 gồm 4 văn bản ngắn (Email, Memo, Notice, Article), mỗi văn bản có đúng 4 chỗ trống (tổng 16 câu — mục tiêu giải trong 8 phút). Khác với Part 5 chỉ xét trong 1 câu, mỗi bài Part 6 luôn có 1 câu Chia thì theo mạch văn trước/sau và 1 câu CHÈN NGUYÊN CÂU vào lỗ trống!'),
        jsonb_build_object('type', 'table', 'caption', '4 Móc xích vàng giải câu Sentence Insertion trong Part 6 & Part 7',
          'header', jsonb_build_array('Loại móc xích ở câu chèn', 'Từ khóa nhận diện', 'Yêu cầu ở câu ngay TRƯỚC lỗ trống'),
          'rows', jsonb_build_array(
            jsonb_build_array('Đại từ chỉ định (Demonstratives)', 'This upgrade / Such delays / Those applicants', 'Phải vừa nhắc tới một sự việc/nhóm người cụ thể tương ứng'),
            jsonb_build_array('Trạng từ thay thế / chuyển hướng', 'Instead, / For this reason, / Nevertheless,', 'Câu trước vừa nêu một hạn chế, sự cố hoặc quy định bị hủy bỏ'),
            jsonb_build_array('Mạch thời gian (Timeline Shift)', 'Previously,... -> Now,... -> Starting Monday,...', 'Thì động từ phải khớp trục quá khứ - hiện tại - tương lai của đoạn'),
            jsonb_build_array('Câu bổ sung điều kiện / ngoại lệ', 'Reservations can be modified up to 30 minutes...', 'Câu trước vừa giới thiệu tính năng đặt chỗ / đăng ký chính')
          )),
        jsonb_build_object('type', 'callout', 'kind', 'tip', 'text', 'Loại nhanh 2 đáp án lạc chủ đề (Off-Topic): Trong 4 câu A/B/C/D của Part 6 Sentence Insertion, ETS luôn cài 2 câu đúng ngữ pháp nhưng lạc hẳn sang chủ đề khác (căng-tin, tiệc năm ngoái...).'),
        jsonb_build_object('type', 'callout', 'kind', 'trap', 'text', 'Bẫy chia thì Part 6: Đừng vội chia thì chỉ dựa vào 1 câu chứa lỗ trống — hãy liếc dòng Subject và câu đầu tiên xem sự kiện ĐÃ DIỄN RA tuần trước hay SẼ ÁP DỤNG tháng sau!'),
        jsonb_build_object('type', 'worked-example', 'title', 'Thực hành chèn câu vào Email nội bộ',
          'problem', 'Câu trước: "Unfortunately, paper receipts from single-trip ticket machines can fade quickly." -> Chèn câu nào vào ngay sau?',
          'steps', jsonb_build_array('Vấn đề ở câu trước: hóa đơn giấy dễ bị phai mực.', 'Tìm móc xích nhân quả + giải pháp thay thế: "For this reason,... upload digital screenshots... instead."', 'Khớp hoàn hảo cả nguyên nhân ("For this reason") lẫn đối lập ("digital screenshots... instead" >< "paper receipts").'),
          'answer', 'For this reason, applicants should upload digital screenshots from the MetroPass app instead.'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000007'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000010')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES
      ('44444444-1111-4000-8000-000000000107', 'TOEIC_P6_TEXT_COMPLETION', 'TOEIC'),
      ('44444444-1111-4000-8000-000000000107', 'TOEIC_P6_SENTENCE_INSERTION', 'TOEIC');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = '44444444-1111-4000-8000-000000000107';
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = '44444444-1111-4000-8000-000000000107';
  END IF;

  -- [L108] TOEIC Part 7: Chuỗi Chat Công Sở & Kỹ Thuật Cầu Nối Đoạn Đôi / Đoạn Ba
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE id = '44444444-1111-4000-8000-000000000108') THEN
    v_lid := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_lid, 'TOEIC', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES ('44444444-1111-4000-8000-000000000108', v_lid, 'TOEIC', 1, 'DRAFT',
      'Part 7: Giải Mã Chuỗi Tin Nhắn Chat & Kỹ Thuật Nối Thông Tin Đoạn Đôi / Đoạn Ba',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Chinh phục 54 câu Part 7 trong 55 phút mà không bị đuối giờ cuối bài'),
        jsonb_build_object('type', 'paragraph', 'text', 'Part 7 quyết định hơn một nửa tổng điểm Reading (29 câu Single Passage + 25 câu Double & Triple Passages). Thay vì đọc dịch từ đầu đến cuối rồi mới xem câu hỏi, hãy đọc Câu hỏi trước -> định vị Từ khóa neo (Tên riêng, Mã đơn #INV-4082, Mốc giờ 9:45 A.M.) -> nối cầu thông tin giữa Đoạn 1 và Đoạn 2!'),
        jsonb_build_object('type', 'table', 'caption', 'Công thức nối cầu thông tin (Bridge Key) cho 3 mô típ Double/Triple Passages phổ biến nhất',
          'header', jsonb_build_array('Cặp văn bản Part 7', 'Mảnh ghép ở Đoạn 1', 'Mảnh ghép nối ở Đoạn 2 -> Kết luận Đáp án'),
          'rows', jsonb_build_array(
            jsonb_build_array('Lịch trình + Email diễn giả', 'Track 102 (11:00 A.M. – Room Sapphire): Mr. David Park', 'Email từ d.park: "phiên của tôi ngay trước giờ trưa cần HDMI adapter" -> Giao tới Room Sapphire!'),
            jsonb_build_array('Hóa đơn (Invoice) + Email khiếu nại', 'Item GR-22 ($650, Qty 2) | Policy: Báo trong 48h miễn phí ship $120', 'Email ngày hôm sau: "1 trong 2 máy giá $650 bị nứt nắp" -> Mã hỏng là GR-22 & được hoàn $120!'),
            jsonb_build_array('Chuỗi Chat nhóm (3–4 người)', 'Tin nhắn trước [9:44]: "QR dùng dynamic short-link trên server"', 'Tin nhắn [9:45]: "I’m on it right now" -> Đang cập nhật đường dẫn redirect sang trang thật!')
          )),
        jsonb_build_object('type', 'callout', 'kind', 'tip', 'text', 'Chiến thuật đảo thứ tự trong phòng thi 75 phút: Nhờ khung thời gian gộp chung Reading của English9x, bạn có thể làm nhanh Part 5 (10′) -> nhảy sang hái trọn điểm 3 bài Double/Triple Passages khi đầu óc còn tỉnh táo nhất -> quay lại gom các bài Single ngắn!'),
        jsonb_build_object('type', 'callout', 'kind', 'trap', 'text', 'Với câu hỏi "At 9:45 A.M., what does Mr. Tran mean when he writes...", đáp án đúng gần như luôn nằm ở TIN NHẮN NGAY TRƯỚC ĐÓ (9:44 A.M.) và tin nhắn xác nhận ngay sau đó!'),
        jsonb_build_object('type', 'worked-example', 'title', 'Thực chiến nối Invoice + Email trong 30 giây',
          'problem', 'Invoice #INV-4082 ghi: BR-10 ($4,200), GR-22 (Qty 2 @ $650), FL-05 ($45). Email khách báo: "one of the two $650 units arrived with a cracked hopper lid." Hỏi mã sản phẩm nào bị hỏng?',
          'steps', jsonb_build_array('Bắt từ khóa số tiền trong Email: "$650 units" (số lượng 2 chiếc).', 'Quét cột đơn giá trên Invoice #INV-4082 tìm "$650" -> gióng sang trái thấy mã "Item GR-22".', 'Chọn ngay Item GR-22 không cần đọc lại phần mô tả máy pha!'),
          'answer', 'Item GR-22'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000011'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000009'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000111')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES
      ('44444444-1111-4000-8000-000000000108', 'TOEIC_P7_TEXT_MESSAGE_CHAIN', 'TOEIC'),
      ('44444444-1111-4000-8000-000000000108', 'TOEIC_P7_MULTIPLE_PASSAGES', 'TOEIC');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = '44444444-1111-4000-8000-000000000108';
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = '44444444-1111-4000-8000-000000000108';
  END IF;

  -- [L109] TOEIC 850+ Advanced Grammar: Thức Giả Định, Mệnh Đề Rút Gọn & Đảo Ngữ
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE id = '44444444-1111-4000-8000-000000000109') THEN
    v_lid := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_lid, 'TOEIC', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES ('44444444-1111-4000-8000-000000000109', v_lid, 'TOEIC', 1, 'DRAFT',
      'Chuyên Đề 850+: Thức Giả Định (Subjunctive), Rút Gọn Mệnh Đề Quan Hệ & Đảo Ngữ',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Ba chuyên đề ngữ pháp phân loại mức điểm 800 – 990 trong Part 5 & Part 6'),
        jsonb_build_object('type', 'paragraph', 'text', 'Ở nhóm 5 câu khó nhất của Part 5, thí sinh mức 650 thường mất điểm vì chia động từ theo quán tính chủ ngữ số ít (-s) hoặc nhầm lẫn giữa phân từ chủ động (V-ing) và bị động (V3/ed) khi mệnh đề quan hệ bị rút gọn.'),
        jsonb_build_object('type', 'table', 'caption', 'Công thức nhận diện tức thì 3 bẫy ngữ pháp 850+',
          'header', jsonb_build_array('Chuyên đề 850+', 'Dấu hiệu kích hoạt', 'Công thức bắt buộc chọn'),
          'rows', jsonb_build_array(
            jsonb_build_array('Thức giả định (Subjunctive)', 'insist / recommend / stipulate / imperative / vital + THAT + S', 'V-nguyên thể không chia (be / submit / remain) bất kể chủ ngữ số ít hay thì quá khứ!'),
            jsonb_build_array('Rút gọn MĐQH chủ động vs bị động', 'Anyone / Employees / Packages + [___] + tân ngữ / giới từ', 'Có tân ngữ phía sau -> V-ing (experiencing issues); Không có tân ngữ + bởi giới từ -> V3/ed (attached hereto)'),
            jsonb_build_array('Đảo ngữ câu điều kiện thương mại', 'Đầu câu không có If mà đảo trợ động từ lên trước chủ ngữ', 'Should you have questions... (Loại 1) | Had the vendor shipped earlier... (Loại 3)')
          )),
        jsonb_build_object('type', 'callout', 'kind', 'tip', 'text', 'Thấy "Anyone / Those + [___]" đứng đầu câu làm chủ ngữ cho động từ "should contact / must register" ở phía sau -> 95% điền V-ing (Anyone experiencing / Those wishing)!'),
        jsonb_build_object('type', 'callout', 'kind', 'trap', 'text', 'Bẫy thì quá khứ trong giả định: "The board STIPULATED yesterday that every subsidiary [___]..." -> Thấy "stipulated" ở quá khứ mà chọn "submitted" là trúng bẫy ngay; phải chọn "submit"!'),
        jsonb_build_object('type', 'worked-example', 'title', 'Giải câu Subjunctive 850+ trong 6 giây',
          'problem', 'The audit committee stipulated that every overseas subsidiary _______ reconciled tax ledgers prior to May 10.',
          'steps', jsonb_build_array('Nhận diện động từ giả định: "stipulated that" (= quy định rằng).', 'Bỏ qua chủ ngữ số ít "every overseas subsidiary".', 'Áp dụng công thức (should) + V-bare -> chọn "submit".'),
          'answer', '(C) submit'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000118'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000119')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES ('44444444-1111-4000-8000-000000000109', 'TOEIC_P5_INCOMPLETE_SENTENCE', 'TOEIC');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = '44444444-1111-4000-8000-000000000109';
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = '44444444-1111-4000-8000-000000000109';
  END IF;

  -- [L110] TOEIC 850+ Reading Pacing & Triple-Passage Inference
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE id = '44444444-1111-4000-8000-000000000110') THEN
    v_lid := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_lid, 'TOEIC', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES ('44444444-1111-4000-8000-000000000110', v_lid, 'TOEIC', 1, 'DRAFT',
      'Chuyên Đề 850+: Phân Bổ 75 Phút Reading (10′–8′–57′) & Suy Luận Định Lượng Part 7',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Kỷ luật đồng hồ 75 phút để cán mốc 450+/495 điểm Reading'),
        jsonb_build_object('type', 'paragraph', 'text', 'Khác với người học mức 550 thường mất 25 phút cho Part 5–6 và bỏ lụi 15 câu cuối Part 7, thí sinh 850+ tuân thủ nghiêm ngặt các mốc đồng hồ đếm ngược 75 phút trên thanh điều hướng Reading.'),
        jsonb_build_object('type', 'table', 'caption', 'Kịch bản phân bổ đồng hồ đếm ngược 75 phút chuẩn 900+ TOEIC',
          'header', jsonb_build_array('Phần bài làm', 'Số câu', 'Thời gian tối đa', 'Mốc đồng hồ còn lại phải đạt'),
          'rows', jsonb_build_array(
            jsonb_build_array('Part 5 (Incomplete Sentences)', '30 câu (101–130)', '10 phút (20s/câu)', 'Đồng hồ còn ≥ 65:00'),
            jsonb_build_array('Part 6 (Text Completion)', '16 câu (131–146)', '08 phút (2 phút/bài)', 'Đồng hồ còn ≥ 57:00'),
            jsonb_build_array('Part 7 Single Passages (10 đoạn đơn)', '29 câu (147–175)', '27 phút (< 1 phút/câu)', 'Đồng hồ còn ≥ 30:00'),
            jsonb_build_array('Part 7 Double & Triple Passages (5 cụm)', '25 câu (176–200)', '28 phút + 2 phút soát câu gắn cờ ⚑', 'Nộp bài ở 00:00 trọn 100/100 câu')
          )),
        jsonb_build_object('type', 'callout', 'kind', 'tip', 'text', 'Trong các câu hỏi suy luận chi phí / chiết khấu của Double & Triple Passages, hãy luôn kiểm tra dòng chữ nhỏ cuối bảng (Footnote / Policy Note) về điều kiện đặt sớm (30 days in advance) hoặc miễn phí vận chuyển ( within 48 hours)!'),
        jsonb_build_object('type', 'callout', 'kind', 'trap', 'text', 'Bẫy câu NOT ("What is NOT mentioned as a requirement?"): Đừng tìm thông tin sai, hãy gạch nhanh 3 phương án CÓ xuất hiện dưới dạng từ đồng nghĩa trong đoạn văn.'),
        jsonb_build_object('type', 'worked-example', 'title', 'Suy luận điều kiện Footnote liên đoạn',
          'problem', 'Invoice ngày Oct 14 ghi Policy: "Claims reported within 48 hours qualify for a full freight fee waiver ($120)." Khách gửi email khiếu nại ngày Oct 15 và đề nghị trừ khoản credit vào đơn mua cà phê tháng tới.',
          'steps', jsonb_build_array('Kiểm tra mốc thời gian: Oct 15 cách Oct 14 đúng 24 giờ (< 48 giờ) -> Đủ điều kiện miễn phí ship $120.', 'Kiểm tra câu suy luận: Đề nghị trừ vào "next month’s bean order" -> Suy ra quán nhập hạt cà phê thường xuyên từ nhà cung cấp này.'),
          'answer', 'Đủ điều kiện nhận $120 credit do báo trong 48h & là khách mua hạt cà phê định kỳ.'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000112'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000113')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES ('44444444-1111-4000-8000-000000000110', 'TOEIC_P7_MULTIPLE_PASSAGES', 'TOEIC');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = '44444444-1111-4000-8000-000000000110';
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = '44444444-1111-4000-8000-000000000110';
  END IF;

  -- [L111] TOEIC Speaking & Writing (Chương 1): Speaking Q1–4 Read Aloud & Describe a Picture
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE id = '44444444-1111-4000-8000-000000000111') THEN
    v_lid := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_lid, 'TOEIC_SW', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES ('44444444-1111-4000-8000-000000000111', v_lid, 'TOEIC_SW', 1, 'DRAFT',
      'TOEIC Speaking Q1–4: Ngữ Điệu Read Aloud & Khung 4 Câu Miêu Tả Tranh Công Sở',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Ăn trọn điểm mở màn Speaking Q1–2 (Read a Text Aloud) & Q3–4 (Describe a Picture)'),
        jsonb_build_object('type', 'paragraph', 'text', 'Bốn câu đầu tiên của bài thi TOEIC Speaking giúp bạn làm nóng giọng và lấy đà tự tin cho mốc 160–200/200. Q1–2 có 45 giây chuẩn bị + 45 giây đọc to; Q3–4 có 45 giây chuẩn bị + 30 giây miêu tả một bức ảnh thực tế.'),
        jsonb_build_object('type', 'image', 'imageMediaId', m_sw_photo::text, 'alt', 'Tranh mẫu TOEIC Speaking Q3-4', 'caption', 'Áp dụng quy tắc quét ảnh từ Tổng quan -> Bên trái/Trung tâm -> Bên phải/Phía sau -> Ấn tượng chung.'),
        jsonb_build_object('type', 'table', 'caption', 'Khung 4 câu (30 giây) đạt điểm tối đa TOEIC Speaking Q3–4',
          'header', jsonb_build_array('Thứ tự câu (Thời lượng)', 'Mẫu câu khung chuẩn ETS', 'Ví dụ áp dụng thực tế'),
          'rows', jsonb_build_array(
            jsonb_build_array('Câu 1 — Bối cảnh (5s)', 'This picture was taken in / shows a modern [địa điểm]...', 'This picture was taken in a bright modern analytics office.'),
            jsonb_build_array('Câu 2 — Tiêu điểm chính (10s)', 'In the foreground / On the left, [chủ thể] is V-ing...', 'On the left, a large display screen presents key quarterly metrics.'),
            jsonb_build_array('Câu 3 — Chi tiết phụ (10s)', 'Meanwhile, on the right / in the background, there is/are...', 'Meanwhile, on the right, a green collaborative board highlights team milestones.'),
            jsonb_build_array('Câu 4 — Kết luận không khí (5s)', 'Overall, the scene looks organized, focused, and productive.', 'Overall, the workspace looks organized and productive.')
          )),
        jsonb_build_object('type', 'callout', 'kind', 'tip', 'text', 'Mẹo ngữ điệu Q1–2 Read Aloud: Với chuỗi liệt kê "A, B, and C", bắt buộc LÊN GIỌNG nhẹ ở A và B, sau đó XUỐNG GIỌNG dứt khoát ở C!'),
        jsonb_build_object('type', 'callout', 'kind', 'trap', 'text', 'Đừng cố dùng từ vựng quá phức tạp ở Q3–4 mà bị ngập ngừng "uhm... er..." — giám khảo ETS ưu tiên độ trôi chảy và giới từ chỉ vị trí rõ ràng (on the left, in the background).'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000041'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000042')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES
      ('44444444-1111-4000-8000-000000000111', 'TOEIC_SW_S_READ_ALOUD', 'TOEIC_SW'),
      ('44444444-1111-4000-8000-000000000111', 'TOEIC_SW_S_DESCRIBE_PICTURE', 'TOEIC_SW');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = '44444444-1111-4000-8000-000000000111';
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = '44444444-1111-4000-8000-000000000111';
  END IF;

  -- [L112] TOEIC Speaking & Writing (Chương 2): Speaking Q5–11 Lịch Trình Dấu Sao (*) & Express Opinion
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE id = '44444444-1111-4000-8000-000000000112') THEN
    v_lid := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_lid, 'TOEIC_SW', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES ('44444444-1111-4000-8000-000000000112', v_lid, 'TOEIC_SW', 1, 'DRAFT',
      'TOEIC Speaking Q5–11: Phản Xạ Phỏng Vấn, Bẫy Dấu Sao (*) Lịch Trình & Nêu Quan Điểm 60s',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Bí quyết xử lý Q8–10 (Respond Using Information) & Q11 (Express an Opinion)'),
        jsonb_build_object('type', 'paragraph', 'text', 'Ở Q8–10, màn hình hiển thị một Lịch trình sự kiện / Bảng giá vé trong 45 giây rồi người gọi hỏi liên tiếp 3 câu (15s – 15s – 30s). Đặc biệt, câu số 9 LUÔN LUÔN là câu gài bẫy thông tin bị hủy/đổi phòng đánh dấu hoa thị (*). Câu Q11 cuối bài yêu cầu lập luận quan điểm cá nhân trong 60 giây.'),
        jsonb_build_object('type', 'table', 'caption', 'Chiến lược phân bổ thời gian & mẫu câu ăn điểm Q5–11',
          'header', jsonb_build_array('Câu hỏi', 'Thời gian chuẩn bị / nói', 'Mẫu câu mở đầu phản xạ 0 giây'),
          'rows', jsonb_build_array(
            jsonb_build_array('Q5–7 (Respond to Questions)', '3s chuẩn bị • 15s / 15s / 30s nói', 'Trả lời trực tiếp câu 1 ngay giây đầu -> thêm 1 lý do ngắn "because it saves commuting time..."'),
            jsonb_build_array('Q9 (Bẫy dấu sao * trên bảng)', '3s chuẩn bị • 15s nói', '"Actually, I’m afraid there has been a change. According to the updated schedule, [phiên X] has been moved to..."'),
            jsonb_build_array('Q10 (Tổng hợp 2–3 dòng trong bảng)', '3s chuẩn bị • 30s nói', '"Sure! There are two options matching your request. First, at [giờ]... Second, at [giờ]..."'),
            jsonb_build_array('Q11 (Express an Opinion — 0..5 điểm)', '30s chuẩn bị • 60s nói', 'Thesis (10s) -> Reason 1 + Workplace Example (22s) -> Reason 2 + Contrast (20s) -> Wrap-up (8s)')
          )),
        jsonb_build_object('type', 'callout', 'kind', 'tip', 'text', 'Trong 45 giây đọc bảng biểu Q8–10, việc ĐẦU TIÊN phải làm là tìm dấu hoa thị (*), chữ in nghiêng "Canceled" hoặc "Moved to..." ở cuối bảng vì chắc chắn câu 9 sẽ hỏi đúng dòng đó!'),
        jsonb_build_object('type', 'callout', 'kind', 'trap', 'text', 'Ở Q10, nếu người gọi hỏi "các phiên buổi chiều", đừng đọc nhầm luôn phiên 11:00 A.M. buổi sáng!'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000044'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000045')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES
      ('44444444-1111-4000-8000-000000000112', 'TOEIC_SW_S_PROPOSE_USING_INFO', 'TOEIC_SW'),
      ('44444444-1111-4000-8000-000000000112', 'TOEIC_SW_S_EXPRESS_OPINION', 'TOEIC_SW');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = '44444444-1111-4000-8000-000000000112';
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = '44444444-1111-4000-8000-000000000112';
  END IF;

  -- [L113] TOEIC Speaking & Writing (Chương 3): Writing Q1–8 (Picture Sentence, Business Email, Opinion Essay)
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE id = '44444444-1111-4000-8000-000000000113') THEN
    v_lid := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_lid, 'TOEIC_SW', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES ('44444444-1111-4000-8000-000000000113', v_lid, 'TOEIC_SW', 1, 'DRAFT',
      'TOEIC Writing Q1–8: Viết Câu Theo Từ Khoá, Email Phản Hồi 10 Phút & Opinion Essay 300 Từ',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Công thức đạt 180–200/200 trong 60 phút TOEIC Writing'),
        jsonb_build_object('type', 'paragraph', 'text', 'Bài thi TOEIC Writing gồm 3 phần rõ rệt: Q1–5 (8 phút cho 5 bức ảnh, mỗi ảnh viết ĐÚNG 1 CÂU chứa cặp 2 từ khóa bắt buộc), Q6–7 (20 phút viết 2 Email công sở hoàn thành đủ 3 yêu cầu trong đề), và Q8 (30 phút viết bài luận nêu quan điểm ≥ 250–300 từ).'),
        jsonb_build_object('type', 'table', 'caption', 'Checklist chấm điểm chuẩn ETS cho 3 phần TOEIC Writing',
          'header', jsonb_build_array('Phần thi', 'Thời gian & Độ dài chuẩn', 'Quy tắc bắt buộc để đạt điểm tối đa'),
          'rows', jsonb_build_array(
            jsonb_build_array('Q1–5: Write a Sentence Based on a Picture', '8 phút / 5 câu (12–18 từ/câu)', 'Chỉ viết 1 câu duy nhất (1 dấu chấm), dùng ĐỦ cả 2 từ khóa (được phép chia thì/số nhiều hoặc đổi từ loại nếu cần).'),
            jsonb_build_array('Q6–7: Respond to a Written Request (Email)', '10 phút / mỗi email (90–130 từ)', 'Chia 3 đoạn ngắn ứng với đúng 3 nhiệm vụ (e.g., Give 2 reasons + Explain 1 policy + Ask 1 question). Có Dear... & Best regards.'),
            jsonb_build_array('Q8: Write an Opinion Essay', '30 phút / 1 bài luận (260–320 từ)', 'Bố cục 4 đoạn: Intro (Thesis rõ ràng) -> Body 1 (Luận điểm 1 + Ví dụ doanh nghiệp) -> Body 2 (Luận điểm 2) -> Conclusion.')
          )),
        jsonb_build_object('type', 'callout', 'kind', 'tip', 'text', 'Nếu cặp từ khóa Q1–5 chứa 1 liên từ (while, although, because, so that), hãy đặt liên từ đó nối 2 mệnh đề S1 + V1 [liên từ] S2 + V2 — vừa tự nhiên vừa ăn trọn 3/3 điểm!'),
        jsonb_build_object('type', 'callout', 'kind', 'trap', 'text', 'Trong Email Q6–7, thí sinh hay quên nhiệm vụ thứ 3 ("ask ONE question"). Hãy luôn tách riêng câu hỏi lịch sự "Could you please confirm whether...?" thành dòng riêng trước lời chào kết thư!'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000046'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000047'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000048')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES
      ('44444444-1111-4000-8000-000000000113', 'TOEIC_SW_W_PICTURE_SENTENCE', 'TOEIC_SW'),
      ('44444444-1111-4000-8000-000000000113', 'TOEIC_SW_W_EMAIL_RESPONSE', 'TOEIC_SW'),
      ('44444444-1111-4000-8000-000000000113', 'TOEIC_SW_W_OPINION_ESSAY', 'TOEIC_SW');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = '44444444-1111-4000-8000-000000000113';
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = '44444444-1111-4000-8000-000000000113';
  END IF;

  -- ============================================================================
  -- 12.5 XUẤT BẢN GIÁO TRÌNH HOÀN CHỈNH CHO TOE650 (5 CHƯƠNG ĐỦ 7 PARTS),
  --      TOE850 (3 CHƯƠNG CHUYÊN SÂU 850+) & TOESW1 (3 CHƯƠNG SPEAKING & WRITING)
  -- ============================================================================
  SELECT id INTO v_p5_minitest_ver FROM test_versions WHERE title LIKE '%TOEIC Mini-Test%' AND status = 'PUBLISHED' LIMIT 1;
  IF v_p5_minitest_ver IS NULL THEN v_p5_minitest_ver := v_ch_r_test_ver; END IF;

  -- [1] Nâng cấp khoá TOE650 lên đủ 5 Chương bao phủ trọn vẹn Part 1 -> Part 7 + Chapter Tests + Phòng thi 2-Block 120 phút
  SELECT id INTO v_course_id FROM courses WHERE code = 'TOE650' LIMIT 1;
  SELECT id INTO v_old_ver_id FROM course_versions WHERE course_id = v_course_id AND status = 'PUBLISHED' ORDER BY version_no DESC LIMIT 1;
  IF v_course_id IS NOT NULL AND v_old_ver_id IS NOT NULL THEN
    SELECT COUNT(*) INTO v_chap_cnt FROM course_chapters WHERE course_version_id = v_old_ver_id;
    IF v_chap_cnt < 5 OR EXISTS (SELECT 1 FROM course_chapters WHERE course_version_id = v_old_ver_id AND title LIKE 'Chương %') THEN
      DELETE FROM course_lessons  WHERE course_version_id IN (SELECT id FROM course_versions WHERE course_id = v_course_id AND status IN ('DRAFT', 'CHANGES_REQUESTED'));
      DELETE FROM course_chapters WHERE course_version_id IN (SELECT id FROM course_versions WHERE course_id = v_course_id AND status IN ('DRAFT', 'CHANGES_REQUESTED'));
      DELETE FROM course_versions WHERE course_id = v_course_id AND status IN ('DRAFT', 'CHANGES_REQUESTED');

      SELECT COALESCE(MAX(version_no), 1) + 1 INTO v_next_ver FROM course_versions WHERE course_id = v_course_id;
      v_new_ver_id := gen_random_uuid();
      INSERT INTO course_versions(id, course_id, exam_code, version_no, status, title, description, author_display, unlock_rule, created_by)
      VALUES (v_new_ver_id, v_course_id, 'TOEIC', v_next_ver, 'DRAFT',
        'TOEIC 450 – 650+: Lộ Trình Toàn Diện 7 Parts Chuẩn ETS (Listening & Reading)',
        'Giáo trình bài bản bao phủ trọn vẹn 7 Parts TOEIC (Part 1–4 Listening & Part 5–7 Reading): bảng công thức từ loại 5 giây, từ điển paraphrase hội thoại, kiểm tra cuối chương giải thích chi tiết và phòng thi 2-Block 120 phút giống thật 100%.',
        'Đội ngũ Học thuật English9x (990 TOEIC)', 'FREE', v_admin_id);

      INSERT INTO course_chapters(course_version_id, position, title, pass_threshold, exam_code) VALUES
        (v_new_ver_id, 1, 'Listening Part 1 & Part 2 — Bẫy Hình Ảnh & Câu Trả Lời Gián Tiếp', 0.66, 'TOEIC'),
        (v_new_ver_id, 2, 'Listening Part 3 & Part 4 — Kỹ Thuật Đọc Trước 3-2-1 & Biểu Đồ Graphic', 0.70, 'TOEIC'),
        (v_new_ver_id, 3, 'Reading Part 5 — Từ Loại 5 Giây, Liên Từ/Giới Từ & Từ Vựng Thương Mại', 0.70, 'TOEIC'),
        (v_new_ver_id, 4, 'Reading Part 6 — Điền Đoạn Văn & Móc Xích Chèn Câu (Sentence Insertion)', 0.70, 'TOEIC'),
        (v_new_ver_id, 5, 'Reading Part 7 & Phòng Thi Thử Chuẩn ETS 120 Phút (Listening 45′ + Reading 75′)', 0.66, 'TOEIC');

      INSERT INTO course_lessons(course_version_id, chapter_position, position, kind, ref_id, title, max_attempts, exam_code) VALUES
        (v_new_ver_id, 1, 1, 'LESSON',       '44444444-1111-4000-8000-000000000101', 'Bài 1: Part 1 — Tranh tả người vs tả vật & Bẫy bị động being + V3', NULL, 'TOEIC'),
        (v_new_ver_id, 1, 2, 'LESSON',       '44444444-1111-4000-8000-000000000102', 'Bài 2: Part 2 — Phản xạ 3 từ đầu câu hỏi & Giải mã đáp án gián tiếp', NULL, 'TOEIC'),
        (v_new_ver_id, 1, 3, 'CHAPTER_TEST', v_ch_l_test_ver,                        'Kiểm tra Chương 1: Mini-Test Listening Part 1 & Part 2 (Có giải thích sau khi đạt)', 3, 'TOEIC'),
        (v_new_ver_id, 2, 1, 'LESSON',       '44444444-1111-4000-8000-000000000103', 'Bài 3: Part 3 — Nhịp đọc trước chùm 3 câu (3-2-1) & Từ điển Paraphrase', NULL, 'TOEIC'),
        (v_new_ver_id, 2, 2, 'LESSON',       '44444444-1111-4000-8000-000000000104', 'Bài 4: Part 3 & 4 — Độc thoại công sở, Câu hàm ý & Biểu đồ Graphic', NULL, 'TOEIC'),
        (v_new_ver_id, 3, 1, 'LESSON',       '44444444-1111-4000-8000-000000000105', 'Bài 5: Part 5 — Quy tắc Từ loại 5 giây & 10 Tính từ đuôi -ly kinh điển', NULL, 'TOEIC'),
        (v_new_ver_id, 3, 2, 'LESSON',       '44444444-1111-4000-8000-000000000106', 'Bài 6: Part 5 — Ma trận Liên từ vs Giới từ & Cụm từ thương mại', NULL, 'TOEIC'),
        (v_new_ver_id, 3, 3, 'CHAPTER_TEST', v_p5_minitest_ver,                      'Kiểm tra Chương 3: Mini-Test Ngữ pháp & Từ loại Part 5', 3, 'TOEIC'),
        (v_new_ver_id, 4, 1, 'LESSON',       '44444444-1111-4000-8000-000000000107', 'Bài 7: Part 6 — Quản lý 8 phút & 4 Móc xích chèn câu vào đoạn văn', NULL, 'TOEIC'),
        (v_new_ver_id, 5, 1, 'LESSON',       '44444444-1111-4000-8000-000000000108', 'Bài 8: Part 7 — Chuỗi Chat công sở & Kỹ thuật nối cầu Đoạn đôi / Đoạn ba', NULL, 'TOEIC'),
        (v_new_ver_id, 5, 2, 'CHAPTER_TEST', v_ch_r_test_ver,                        'Kiểm tra Chương 5: Mini-Test Đọc hiểu Liên đoạn Part 6 & Part 7', 3, 'TOEIC'),
        (v_new_ver_id, 5, 3, 'MOCK_TEST',    v_ets_2block_ver,                       'Thi thử Chuẩn ETS 120 Phút (2-Block: Listening 45′ + Reading 75′ Tự Phân Bổ P5–6–7)', NULL, 'TOEIC'),
        (v_new_ver_id, 5, 4, 'MOCK_TEST',    v_ets_7part_ver,                        'Thi thử CBT Chia Từng Part (Luyện Tốc Độ Riêng Part 1 → Part 7)', NULL, 'TOEIC');

      UPDATE course_versions SET status = 'ARCHIVED'  WHERE id = v_old_ver_id;
      UPDATE course_versions SET status = 'IN_REVIEW' WHERE id = v_new_ver_id;
      UPDATE course_versions SET status = 'PUBLISHED' WHERE id = v_new_ver_id;

      IF v_learner_id IS NOT NULL THEN
        INSERT INTO lesson_progress(user_id, course_id, ref_id, kind, completed, completed_at) VALUES
          (v_learner_id, v_course_id, '44444444-1111-4000-8000-000000000101', 'LESSON', true, now() - interval '2 days'),
          (v_learner_id, v_course_id, '44444444-1111-4000-8000-000000000102', 'LESSON', true, now() - interval '1 day')
        ON CONFLICT (user_id, course_id, ref_id) DO NOTHING;
      END IF;
    END IF;
  END IF;

  -- [2] Nâng cấp khoá TOE850 lên 3 Chương chuyên sâu (Ngữ pháp 850+ -> Reading Pacing & Suy luận -> Phòng thi 2-Block 120 phút)
  SELECT id INTO v_course_id FROM courses WHERE code = 'TOE850' LIMIT 1;
  SELECT id INTO v_old_ver_id FROM course_versions WHERE course_id = v_course_id AND status = 'PUBLISHED' ORDER BY version_no DESC LIMIT 1;
  IF v_course_id IS NOT NULL AND v_old_ver_id IS NOT NULL THEN
    SELECT COUNT(*) INTO v_chap_cnt FROM course_chapters WHERE course_version_id = v_old_ver_id;
    IF v_chap_cnt < 3 OR EXISTS (SELECT 1 FROM course_chapters WHERE course_version_id = v_old_ver_id AND title LIKE 'Chương %') THEN
      DELETE FROM course_lessons  WHERE course_version_id IN (SELECT id FROM course_versions WHERE course_id = v_course_id AND status IN ('DRAFT', 'CHANGES_REQUESTED'));
      DELETE FROM course_chapters WHERE course_version_id IN (SELECT id FROM course_versions WHERE course_id = v_course_id AND status IN ('DRAFT', 'CHANGES_REQUESTED'));
      DELETE FROM course_versions WHERE course_id = v_course_id AND status IN ('DRAFT', 'CHANGES_REQUESTED');

      SELECT COALESCE(MAX(version_no), 1) + 1 INTO v_next_ver FROM course_versions WHERE course_id = v_course_id;
      v_new_ver_id := gen_random_uuid();
      INSERT INTO course_versions(id, course_id, exam_code, version_no, status, title, description, author_display, unlock_rule, created_by)
      VALUES (v_new_ver_id, v_course_id, 'TOEIC', v_next_ver, 'DRAFT',
        'TOEIC 650 – 850+: Luyện Đề Chuyên Sâu & Bẫy Suy Luận Chuẩn ETS 2026',
        'Chinh phục nhóm câu phân loại 800–990: Thức giả định, Rút gọn mệnh đề quan hệ, Kỷ luật phân bổ 75 phút Reading (10′–8′–57′) và giải đề 2-Block 120 phút thực chiến.',
        'Cô Lan Hương (990/990 TOEIC)', 'COMPLETION', v_admin_id);

      INSERT INTO course_chapters(course_version_id, position, title, pass_threshold, exam_code) VALUES
        (v_new_ver_id, 1, 'Ngữ Pháp Phân Loại 850+ (Giả Định, Rút Gọn Mệnh Đề & Liên Từ Học Thuật)', 0.75, 'TOEIC'),
        (v_new_ver_id, 2, 'Kỷ Luật 75 Phút Reading & Suy Luận Liên Đoạn Đôi / Đoạn Ba', 0.75, 'TOEIC'),
        (v_new_ver_id, 3, 'Thực Chiến Đề Thi Chuẩn ETS 2-Block 120 Phút (Mục Tiêu 850–990)', 0.75, 'TOEIC');

      INSERT INTO course_lessons(course_version_id, chapter_position, position, kind, ref_id, title, max_attempts, exam_code) VALUES
        (v_new_ver_id, 1, 1, 'LESSON',       '44444444-1111-4000-8000-000000000109', 'Bài 1: Thức giả định (Subjunctive), Mệnh đề quan hệ rút gọn & Đảo ngữ', NULL, 'TOEIC'),
        (v_new_ver_id, 1, 2, 'LESSON',       '44444444-1111-4000-8000-000000000106', 'Bài 2: Phân biệt sâu Notwithstanding / Given & Collocation hợp đồng', NULL, 'TOEIC'),
        (v_new_ver_id, 1, 3, 'CHAPTER_TEST', v_p5_minitest_ver,                      'Kiểm tra Chương 1: Chốt tốc độ 20 giây/câu Part 5', 3, 'TOEIC'),
        (v_new_ver_id, 2, 1, 'LESSON',       '44444444-1111-4000-8000-000000000110', 'Bài 3: Phân bổ 75 phút Reading (10′–8′–57′) & Bẫy Footnote chiết khấu', NULL, 'TOEIC'),
        (v_new_ver_id, 2, 2, 'LESSON',       '44444444-1111-4000-8000-000000000108', 'Bài 4: Nối cầu thông tin Double/Triple Passages & Hàm ý chuỗi Chat', NULL, 'TOEIC'),
        (v_new_ver_id, 2, 3, 'CHAPTER_TEST', v_ch_r_test_ver,                        'Kiểm tra Chương 2: Mini-Test Suy luận Liên đoạn Part 6 & Part 7', 3, 'TOEIC'),
        (v_new_ver_id, 3, 1, 'MOCK_TEST',    v_ets_2block_ver,                       'Đề Thi Thử Chuẩn ETS 2-Block 120 Phút (Listening 45′ + Reading 75′)', NULL, 'TOEIC');

      UPDATE course_versions SET status = 'ARCHIVED'  WHERE id = v_old_ver_id;
      UPDATE course_versions SET status = 'IN_REVIEW' WHERE id = v_new_ver_id;
      UPDATE course_versions SET status = 'PUBLISHED' WHERE id = v_new_ver_id;
    END IF;
  END IF;

  -- [3] Nâng cấp khoá TOESW1 (TOEIC Speaking & Writing) từ 1 bài lẻ lên đủ 3 Chương + Phòng thi Headset Workstation
  SELECT id INTO v_course_id FROM courses WHERE code = 'TOESW1' LIMIT 1;
  SELECT id INTO v_old_ver_id FROM course_versions WHERE course_id = v_course_id AND status = 'PUBLISHED' ORDER BY version_no DESC LIMIT 1;
  IF v_course_id IS NOT NULL AND v_old_ver_id IS NOT NULL THEN
    SELECT COUNT(*) INTO v_chap_cnt FROM course_chapters WHERE course_version_id = v_old_ver_id;
    IF v_chap_cnt < 3 OR EXISTS (SELECT 1 FROM course_chapters WHERE course_version_id = v_old_ver_id AND title LIKE 'Chương %') THEN
      DELETE FROM course_lessons  WHERE course_version_id IN (SELECT id FROM course_versions WHERE course_id = v_course_id AND status IN ('DRAFT', 'CHANGES_REQUESTED'));
      DELETE FROM course_chapters WHERE course_version_id IN (SELECT id FROM course_versions WHERE course_id = v_course_id AND status IN ('DRAFT', 'CHANGES_REQUESTED'));
      DELETE FROM course_versions WHERE course_id = v_course_id AND status IN ('DRAFT', 'CHANGES_REQUESTED');

      SELECT COALESCE(MAX(version_no), 1) + 1 INTO v_next_ver FROM course_versions WHERE course_id = v_course_id;
      v_new_ver_id := gen_random_uuid();
      INSERT INTO course_versions(id, course_id, exam_code, version_no, status, title, description, author_display, unlock_rule, created_by)
      VALUES (v_new_ver_id, v_course_id, 'TOEIC_SW', v_next_ver, 'DRAFT',
        'TOEIC Speaking & Writing 320–400: Toàn Diện Giao Tiếp & Viết Doanh Nghiệp Chuẩn ETS',
        'Làm chủ trọn bộ 11 câu Speaking (Read Aloud, Tranh công sở, Lịch trình dấu sao *, Opinion 60s) và 8 câu Writing (Câu từ khóa, Email 3 yêu cầu, Opinion Essay 300 từ) kèm phòng thi Headset Workstation chấm AI 24/7.',
        'Cô Ngọc Bích (TOEIC S&W 390/400)', 'FREE', v_admin_id);

      INSERT INTO course_chapters(course_version_id, position, title, pass_threshold, exam_code) VALUES
        (v_new_ver_id, 1, 'TOEIC Speaking Q1–4 — Ngữ Điệu Read Aloud & Khung 4 Câu Miêu Tả Tranh', 0.70, 'TOEIC_SW'),
        (v_new_ver_id, 2, 'TOEIC Speaking Q5–11 — Bẫy Dấu Sao (*) Lịch Trình & Lập Luận Quan Điểm 60s', 0.70, 'TOEIC_SW'),
        (v_new_ver_id, 3, 'TOEIC Writing Q1–8 & Phòng Thi Thử Headset Workstation Chấm AI', 0.70, 'TOEIC_SW');

      INSERT INTO course_lessons(course_version_id, chapter_position, position, kind, ref_id, title, max_attempts, exam_code) VALUES
        (v_new_ver_id, 1, 1, 'LESSON',    '44444444-1111-4000-8000-000000000111', 'Bài 1: Ngữ điệu danh sách Read Aloud & Khung 4 câu tả tranh công sở (Q1–4)', NULL, 'TOEIC_SW'),
        (v_new_ver_id, 2, 1, 'LESSON',    '44444444-1111-4000-8000-000000000112', 'Bài 2: Phản xạ phỏng vấn, Bẫy hoa thị (*) bảng biểu & Opinion 60 giây (Q5–11)', NULL, 'TOEIC_SW'),
        (v_new_ver_id, 3, 1, 'LESSON',    '44444444-1111-4000-8000-000000000113', 'Bài 3: Viết câu cặp từ khóa, Email 3 đoạn & Opinion Essay 300 từ (Writing Q1–8)', NULL, 'TOEIC_SW'),
        (v_new_ver_id, 3, 2, 'MOCK_TEST', v_sw_mock_ver,                          'Thi thử TOEIC Speaking & Writing Headset Workstation (Chấm AI Thang 0–200)', NULL, 'TOEIC_SW');

      UPDATE course_versions SET status = 'ARCHIVED'  WHERE id = v_old_ver_id;
      UPDATE course_versions SET status = 'IN_REVIEW' WHERE id = v_new_ver_id;
      UPDATE course_versions SET status = 'PUBLISHED' WHERE id = v_new_ver_id;
    END IF;
  END IF;

  RAISE NOTICE 'Đã nâng cấp toàn diện hệ thống học & thi TOEIC (TOE650 5 chương 7 Parts, TOE850 3 chương, TOESW1 3 chương, Chùm câu hỏi P3/P4/P6/P7 & Phòng thi ETS 2-Block 120 phút)!';
END $$;



-- ==============================================================================
-- 13. TỐI ƯU TOÀN DIỆN MEDIA GIỌNG ĐỌC TIẾNG ANH THẬT (NAM & NỮ), ẢNH/BIỂU ĐỒ NÉT CAO 2X,
--     CỤM ĐOẠN BA 5 CÂU (PART 7 TRIPLE PASSAGE), CÂU HỎI HÀM Ý (IMPLIED MEANING P3/P4)
--     VÀ LÀM DÀY TOÀN BỘ 24/24 DẠNG BÀI TOEIC L&R + TOEIC S&W
-- ==============================================================================
DO $$
DECLARE
  v_admin_id   uuid;
  v_author_id  uuid;
  v_learner_id uuid;
  v_lid        uuid;
  v_course_id  uuid;
  v_old_ver_id uuid;
  v_new_ver_id uuid;
  v_next_ver   int;
BEGIN
  SELECT id INTO v_admin_id   FROM users WHERE email = 'admin@english9x.vn';
  SELECT id INTO v_author_id  FROM users WHERE email = 'author@english9x.vn';
  SELECT id INTO v_learner_id FROM users WHERE email = 'hocvien@english9x.vn';
  IF v_author_id IS NULL THEN v_author_id := v_admin_id; END IF;
  IF v_admin_id IS NULL THEN
    SELECT id INTO v_admin_id FROM users ORDER BY created_at LIMIT 1;
    v_author_id := v_admin_id;
  END IF;
  IF v_author_id IS NULL THEN RETURN; END IF;

  -- 13.1 Đăng ký 27 file MP3 giọng người đọc tiếng Anh thật (Microsoft David + Zira) & 7 ảnh PNG Retina 2x
  INSERT INTO media_assets(id, owner_org_id, exam_code, kind, mime_type, size_bytes, duration_ms, original_filename, uploaded_by) VALUES
    ('11111111-2222-4333-8444-000000000201', NULL, 'TOEIC',    'IMAGE', 'image/png',   67288,  NULL, 'toeic-p1-empty-boardroom.png',              v_author_id),
    ('11111111-2222-4333-8444-000000000202', NULL, 'TOEIC',    'IMAGE', 'image/png',   22662,  NULL, 'toeic-p1-warehouse-barcode-scan.png',       v_author_id),
    ('11111111-2222-4333-8444-000000000203', NULL, 'TOEIC',    'IMAGE', 'image/png',  110013,  NULL, 'toeic-p4-airport-shuttle-timetable.png',    v_author_id),
    ('11111111-2222-4333-8444-000000000204', NULL, 'TOEIC_SW', 'IMAGE', 'image/png',   67807,  NULL, 'toeic-sw-cafe-patio-barista.png',           v_author_id),
    ('11111111-2222-4333-8444-000000000101', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 190317, 23721, 'toeic-p1-office-analytics-photo.mp3',       v_author_id),
    ('11111111-2222-4333-8444-000000000102', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 172653, 21506, 'toeic-p1-empty-room-trap.mp3',              v_author_id),
    ('11111111-2222-4333-8444-000000000103', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 171117, 21321, 'toeic-p1-warehouse-barcode.mp3',            v_author_id),
    ('11111111-2222-4333-8444-000000000104', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 134637, 16758, 'toeic-p2-when-software-patch.mp3',          v_author_id),
    ('11111111-2222-4333-8444-000000000105', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 135405, 16853, 'toeic-p2-who-authorized-indirect.mp3',      v_author_id),
    ('11111111-2222-4333-8444-000000000106', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 159789, 19912, 'toeic-p2-sales-forecast-tag.mp3',           v_author_id),
    ('11111111-2222-4333-8444-000000000107', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 146733, 18273, 'toeic-p3-vendor-reschedule-dialogue.mp3',   v_author_id),
    ('11111111-2222-4333-8444-000000000108', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 255405, 31869, 'toeic-p3-coldchain-chart-set.mp3',          v_author_id),
    ('11111111-2222-4333-8444-000000000109', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 117741, 14659, 'toeic-p3-renewable-graphic-dialogue.mp3',   v_author_id),
    ('11111111-2222-4333-8444-000000000110', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 220077, 27431, 'toeic-p3-implied-meaning-courier.mp3',      v_author_id),
    ('11111111-2222-4333-8444-000000000111', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 104493, 12985, 'toeic-p4-techsummit-qr-badge.mp3',          v_author_id),
    ('11111111-2222-4333-8444-000000000112', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 193005, 24048, 'toeic-p4-warehouse-robots-set.mp3',         v_author_id),
    ('11111111-2222-4333-8444-000000000113', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 145773, 18163, 'toeic-p4-danang-flagship-graphic.mp3',      v_author_id),
    ('11111111-2222-4333-8444-000000000114', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 189933, 23668, 'toeic-p4-implied-meaning-voicemail.mp3',    v_author_id),
    ('11111111-2222-4333-8444-000000000115', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 134637, 16763, 'toeic-ch1-test-q1-photo.mp3',               v_author_id),
    ('11111111-2222-4333-8444-000000000116', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 129069, 16063, 'toeic-ch1-test-q2-where-brochures.mp3',     v_author_id),
    ('11111111-2222-4333-8444-000000000117', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 132333, 16473, 'toeic-ch1-test-q3-negative-sato.mp3',       v_author_id),
    ('11111111-2222-4333-8444-000000000118', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 176109, 21946, 'toeic-2block-exam-p1-q1.mp3',               v_author_id),
    ('11111111-2222-4333-8444-000000000119', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 137709, 17158, 'toeic-2block-exam-p2-q2.mp3',               v_author_id),
    ('11111111-2222-4333-8444-000000000120', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 132909, 16553, 'toeic-2block-exam-p2-q3.mp3',               v_author_id),
    ('11111111-2222-4333-8444-000000000121', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 228909, 28546, 'toeic-2block-exam-p3-q4-6-solar.mp3',       v_author_id),
    ('11111111-2222-4333-8444-000000000122', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 223149, 27826, 'toeic-2block-exam-p4-q7-9-airport.mp3',     v_author_id),
    ('11111111-2222-4333-8444-000000000123', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 168237, 20971, 'toeic-7part-cbt-p1.mp3',                    v_author_id),
    ('11111111-2222-4333-8444-000000000124', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 133677, 16653, 'toeic-7part-cbt-p2.mp3',                    v_author_id),
    ('11111111-2222-4333-8444-000000000125', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg',  94317, 11729, 'toeic-7part-cbt-p3-graphic.mp3',            v_author_id),
    ('11111111-2222-4333-8444-000000000126', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg',  84141, 10449, 'toeic-7part-cbt-p4-talk.mp3',               v_author_id),
    ('11111111-2222-4333-8444-000000000127', NULL, 'TOEIC',    'AUDIO', 'audio/mpeg', 197613, 24631, 'toeic-p4-shuttle-timetable-graphic.mp3',    v_author_id)
  ON CONFLICT (id) DO UPDATE
    SET size_bytes = EXCLUDED.size_bytes,
        duration_ms = EXCLUDED.duration_ms,
        original_filename = EXCLUDED.original_filename;

  UPDATE media_assets SET size_bytes = 205101, duration_ms = 25575 WHERE id = '11111111-2222-4333-8444-000000000002';
  UPDATE media_assets SET size_bytes =  89197 WHERE id = '11111111-2222-4333-8444-000000000001';
  UPDATE media_assets SET size_bytes =  74223 WHERE id = '11111111-2222-4333-8444-000000000007';
  UPDATE media_assets SET size_bytes =  77393 WHERE id = '11111111-2222-4333-8444-000000000008';

  -- 13.2 Gắn file MP3 giọng đọc riêng & Ảnh minh hoạ riêng cho từng câu hỏi TOEIC đã xuất bản
  --      (Không còn bất kỳ 2 câu hỏi/nhóm nào trong cùng đề thi bị đụng chung 1 audioMediaId!)
  ALTER TABLE question_versions DISABLE TRIGGER question_versions_lifecycle;
  ALTER TABLE question_group_versions DISABLE TRIGGER question_group_versions_lifecycle;

  -- Practice Bank & Embedded Lesson Questions
  UPDATE question_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000101"') WHERE id = '22222222-0000-4000-8000-000000000001';
  UPDATE question_versions SET content = jsonb_set(jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000102"'), '{imageMediaId}', '"11111111-2222-4333-8444-000000000201"') WHERE id = '22222222-0000-4000-8000-000000000114';
  UPDATE question_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000104"') WHERE id = '22222222-0000-4000-8000-000000000002';
  UPDATE question_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000105"') WHERE id = '22222222-0000-4000-8000-000000000115';
  UPDATE question_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000107"') WHERE id = '22222222-0000-4000-8000-000000000003';
  UPDATE question_group_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000108"') WHERE id = '33333333-1111-4000-8000-000000000103';
  UPDATE question_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000108"') WHERE id IN ('22222222-0000-4000-8000-000000000101', '22222222-0000-4000-8000-000000000103');
  UPDATE question_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000109"') WHERE id = '22222222-0000-4000-8000-000000000038';
  UPDATE question_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000111"') WHERE id = '22222222-0000-4000-8000-000000000004';
  UPDATE question_group_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000112"') WHERE id = '33333333-1111-4000-8000-000000000104';
  UPDATE question_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000112"') WHERE id = '22222222-0000-4000-8000-000000000105';
  UPDATE question_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000113"') WHERE id = '22222222-0000-4000-8000-000000000039';

  -- Chapter 1 Mini-Test Dedicated Per-Question Audio
  UPDATE question_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000115"') WHERE id = '66667777-0000-4000-8000-000000000001';
  UPDATE question_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000116"') WHERE id = '66667777-0000-4000-8000-000000000002';
  UPDATE question_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000117"') WHERE id = '66667777-0000-4000-8000-000000000003';

  -- Official 2-Block 120-Minute ETS Simulator Dedicated Per-Track Audio (5 separate audio recordings!)
  UPDATE question_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000118"') WHERE id = '77777777-0000-4000-8000-000000000101';
  UPDATE question_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000119"') WHERE id = '77777777-0000-4000-8000-000000000102';
  UPDATE question_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000120"') WHERE id = '77777777-0000-4000-8000-000000000103';
  UPDATE question_group_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000121"') WHERE id = '77778888-0000-4000-8000-000000000103';
  UPDATE question_group_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000122"') WHERE id = '77778888-0000-4000-8000-000000000104';

  -- Official 7-Part CBT Simulator Dedicated Per-Part Audio
  UPDATE question_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000123"') WHERE id = '77777777-0000-4000-8000-000000000001';
  UPDATE question_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000124"') WHERE id = '77777777-0000-4000-8000-000000000002';
  UPDATE question_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000125"') WHERE id = '77777777-0000-4000-8000-000000000003';
  UPDATE question_versions SET content = jsonb_set(content, '{audioMediaId}', '"11111111-2222-4333-8444-000000000126"') WHERE id = '77777777-0000-4000-8000-000000000004';

  ALTER TABLE question_group_versions ENABLE TRIGGER question_group_versions_lifecycle;
  ALTER TABLE question_versions ENABLE TRIGGER question_versions_lifecycle;

  -- ============================================================================
  -- 13.3 BỔ SUNG ĐẦY ĐỦ 3 DẠNG BÀI MỚI (IMPLIED MEANING P3/P4 + TRIPLE PASSAGE 5 CÂU)
  --      VÀ LÀM DÀY TOÀN BỘ NGÂN HÀNG 24 DẠNG BÀI TOEIC L&R + TOEIC S&W
  -- ============================================================================

  -- [1] Extra Part 1 Warehouse Barcode Photo (0201) & Part 2 Tag Question (0202)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, created_by) VALUES
    ('22222222-aaaa-4000-8000-000000000201', NULL, 'TOEIC', 'TOEIC_P1_PHOTO', v_author_id),
    ('22222222-aaaa-4000-8000-000000000202', NULL, 'TOEIC', 'TOEIC_P2_QUESTION_RESPONSE', v_author_id)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
    ('22222222-0000-4000-8000-000000000201', '22222222-aaaa-4000-8000-000000000201', NULL, 'TOEIC', 'TOEIC_P1_PHOTO', 1, 'PUBLISHED',
      '{"imageMediaId":"11111111-2222-4333-8444-000000000202","audioMediaId":"11111111-2222-4333-8444-000000000103","stem":"Listen to four statements about the warehouse photograph.","options":[{"key":"A","text":"(A) A worker is scanning a label on a stacked carton."},{"key":"B","text":"(B) Forklifts are being repaired in an outdoor parking lot."},{"key":"C","text":"(C) All of the storage shelves are completely empty."},{"key":"D","text":"(D) Customers are paying at a supermarket register."}]}'::jsonb,
      '{"slots":[["A"]],"transcript":"(A) A worker is scanning a label on a stacked carton. (B) Forklifts are being repaired in an outdoor parking lot. (C) All of the storage shelves are completely empty. (D) Customers are paying at a supermarket register."}'::jsonb,
      'Nhân viên đội mũ bảo hộ đang cầm máy quét mã vạch trên thùng hàng xếp chồng (A); các kệ hàng phía sau đều đầy thùng carton nên (C) sai.', 1, v_author_id),
    ('22222222-0000-4000-8000-000000000202', '22222222-aaaa-4000-8000-000000000202', NULL, 'TOEIC', 'TOEIC_P2_QUESTION_RESPONSE', 1, 'PUBLISHED',
      '{"audioMediaId":"11111111-2222-4333-8444-000000000106","stem":"Question: \"The quarterly sales forecast has already been uploaded to the shared drive, hasn’t it?\"","options":[{"key":"A","text":"(A) It takes about twenty minutes to drive there."},{"key":"B","text":"(B) Actually, I’m still waiting for the Hanoi branch figures."},{"key":"C","text":"(C) A sunny forecast for the weekend."}]}'::jsonb,
      '{"slots":[["B"]],"transcript":"Q: The quarterly sales forecast has already been uploaded to the shared drive, hasn’t it? — (A) It takes about twenty minutes to drive there. (B) Actually, I’m still waiting for the Hanoi branch figures. (C) A sunny forecast for the weekend."}'::jsonb,
      'Câu hỏi đuôi (Tag Question): (A) bẫy đa nghĩa từ "drive" (ổ đĩa mạng vs lái xe), (C) bẫy lặp từ "forecast" (dự báo doanh số vs dự báo thời tiết); (B) mở đầu bằng "Actually,..." giải thích lý do chưa tải lên là đáp án chuẩn ETS.', 1, v_author_id)
  ON CONFLICT (id) DO NOTHING;

  -- [2] TOEIC_P3_IMPLIED_MEANING 3-Question Dual-Voice Set (33333333-...0203)
  IF NOT EXISTS (SELECT 1 FROM question_groups WHERE id = '33333333-0000-4000-8000-000000000203') THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('33333333-0000-4000-8000-000000000203', NULL, 'TOEIC', v_author_id);
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES ('33333333-1111-4000-8000-000000000203', '33333333-0000-4000-8000-000000000203', NULL, 'TOEIC', 1, 'DRAFT',
      '{"title":"Part 3 Implied Meaning Set (3 Questions): Trade-Show Catalog Delay","instructions":"Listen to the dual-voice workplace conversation and answer all 3 questions.","audioMediaId":"11111111-2222-4333-8444-000000000110"}'::jsonb,
      '{}'::jsonb, v_author_id);

    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES
      ('22222222-aaaa-4000-8000-000000000203', NULL, 'TOEIC', 'TOEIC_P3_IMPLIED_MEANING', '33333333-0000-4000-8000-000000000203', v_author_id),
      ('22222222-aaaa-4000-8000-000000000204', NULL, 'TOEIC', 'TOEIC_P3_CONVERSATION',    '33333333-0000-4000-8000-000000000203', v_author_id),
      ('22222222-aaaa-4000-8000-000000000205', NULL, 'TOEIC', 'TOEIC_P3_CONVERSATION',    '33333333-0000-4000-8000-000000000203', v_author_id);

    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
      ('22222222-0000-4000-8000-000000000203', '22222222-aaaa-4000-8000-000000000203', NULL, 'TOEIC', 'TOEIC_P3_IMPLIED_MEANING', 1, 'PUBLISHED',
        '{"audioMediaId":"11111111-2222-4333-8444-000000000110","quotedMessage":"Woman: \"I wouldn’t count on the courier arriving before five.\"","stem":"What does the woman imply when she says, \"I wouldn’t count on the courier arriving before five\"?","options":[{"key":"A","text":"She forgot to count the number of boxes."},{"key":"B","text":"Heavy traffic will likely delay the catalog delivery."},{"key":"C","text":"The courier company closes at 5:00 A.M."},{"key":"D","text":"The booth setup has been postponed until next week."}]}'::jsonb,
        '{"slots":[["B"]],"transcript":"M: Elena, we still need the printed product catalogs before we set up our trade-show booth at six. W: Well, downtown traffic is backed up past the river bridge, so I wouldn’t count on the courier arriving before five. M: Good point. Let’s print fifty emergency copies at the hotel business center right beside the convention hall."}'::jsonb,
        'Cụm thành ngữ "I wouldn’t count on..." (= Tôi không dám chắc / đừng trông cậy vào việc đó) đặt ngay sau câu kẹt xe qua cầu -> hàm ý tài xế giao hàng nhiều khả năng sẽ bị trễ (B).', 1, v_author_id),
      ('22222222-0000-4000-8000-000000000204', '22222222-aaaa-4000-8000-000000000204', NULL, 'TOEIC', 'TOEIC_P3_CONVERSATION', 1, 'PUBLISHED',
        '{"stem":"What are the speakers preparing to do at 6:00 P.M.?","options":[{"key":"A","text":"Board an international flight"},{"key":"B","text":"Set up an exhibition booth at a trade show"},{"key":"C","text":"Interview job candidates"},{"key":"D","text":"Host a retirement dinner"}]}'::jsonb,
        '{"slots":[["B"]],"transcript":"M: Elena, we still need the printed product catalogs before we set up our trade-show booth at six. W: Well, downtown traffic is backed up past the river bridge, so I wouldn’t count on the courier arriving before five. M: Good point. Let’s print fifty emergency copies at the hotel business center right beside the convention hall."}'::jsonb,
        'Người đàn ông mở đầu: "before we set up our trade-show booth at six" (B).', 1, v_author_id),
      ('22222222-0000-4000-8000-000000000205', '22222222-aaaa-4000-8000-000000000205', NULL, 'TOEIC', 'TOEIC_P3_CONVERSATION', 1, 'PUBLISHED',
        '{"stem":"How do the speakers decide to solve the problem?","options":[{"key":"A","text":"By printing fifty backup copies at a nearby hotel business center"},{"key":"B","text":"By walking across the river bridge to meet the driver"},{"key":"C","text":"By canceling their trade-show participation"},{"key":"D","text":"By displaying only digital tablets without brochures"}]}'::jsonb,
        '{"slots":[["A"]],"transcript":"M: Elena, we still need the printed product catalogs before we set up our trade-show booth at six. W: Well, downtown traffic is backed up past the river bridge, so I wouldn’t count on the courier arriving before five. M: Good point. Let’s print fifty emergency copies at the hotel business center right beside the convention hall."}'::jsonb,
        'Giải pháp chốt ở cuối hội thoại: in 50 bản dự phòng tại trung tâm dịch vụ doanh nhân của khách sạn cạnh hội trường (A).', 1, v_author_id);

    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES
      ('33333333-1111-4000-8000-000000000203', 1, '22222222-0000-4000-8000-000000000203', NULL, 'TOEIC'),
      ('33333333-1111-4000-8000-000000000203', 2, '22222222-0000-4000-8000-000000000204', NULL, 'TOEIC'),
      ('33333333-1111-4000-8000-000000000203', 3, '22222222-0000-4000-8000-000000000205', NULL, 'TOEIC');
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '33333333-1111-4000-8000-000000000203';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '33333333-1111-4000-8000-000000000203';
  END IF;

  -- [3] TOEIC_P4_IMPLIED_MEANING 3-Question Client Voicemail Set (33333333-...0204)
  IF NOT EXISTS (SELECT 1 FROM question_groups WHERE id = '33333333-0000-4000-8000-000000000204') THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('33333333-0000-4000-8000-000000000204', NULL, 'TOEIC', v_author_id);
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES ('33333333-1111-4000-8000-000000000204', '33333333-0000-4000-8000-000000000204', NULL, 'TOEIC', 1, 'DRAFT',
      '{"title":"Part 4 Implied Meaning Set (3 Questions): Urgent Bakery Countertop Voicemail","instructions":"Listen to the client voicemail and answer all 3 questions.","audioMediaId":"11111111-2222-4333-8444-000000000114"}'::jsonb,
      '{}'::jsonb, v_author_id);

    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES
      ('22222222-aaaa-4000-8000-000000000207', NULL, 'TOEIC', 'TOEIC_P4_IMPLIED_MEANING', '33333333-0000-4000-8000-000000000204', v_author_id),
      ('22222222-aaaa-4000-8000-000000000208', NULL, 'TOEIC', 'TOEIC_P4_TALK',            '33333333-0000-4000-8000-000000000204', v_author_id),
      ('22222222-aaaa-4000-8000-000000000209', NULL, 'TOEIC', 'TOEIC_P4_TALK',            '33333333-0000-4000-8000-000000000204', v_author_id);

    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
      ('22222222-0000-4000-8000-000000000207', '22222222-aaaa-4000-8000-000000000207', NULL, 'TOEIC', 'TOEIC_P4_IMPLIED_MEANING', 1, 'PUBLISHED',
        '{"audioMediaId":"11111111-2222-4333-8444-000000000114","quotedMessage":"Speaker: \"Look, our grand-opening banner is already hanging right above the front entrance for Saturday morning!\"","stem":"What does the speaker imply when mentioning the grand-opening banner?","options":[{"key":"A","text":"He wants to order a larger vinyl banner."},{"key":"B","text":"Waiting until Monday for the countertops is unacceptable."},{"key":"C","text":"The bakery has already been open for five years."},{"key":"D","text":"He needs help painting the front entrance."}]}'::jsonb,
        '{"slots":[["B"]],"transcript":"Hello Ms. Pham, this is Victor from Lotus Bakery Café. You mentioned yesterday that our espresso counter countertops might be delayed until Monday. Look, our grand-opening banner is already hanging right above the front entrance for Saturday morning! Please call me back at extension 409 within the hour so we can arrange rush installation tonight."}'::jsonb,
        'Khách nhấn mạnh băng-rôn khai trương sáng thứ Bảy đã treo ngay trước cửa -> hàm ý không thể chấp nhận việc dời lắp mặt quầy sang thứ Hai tuần sau (B).', 1, v_author_id),
      ('22222222-0000-4000-8000-000000000208', '22222222-aaaa-4000-8000-000000000208', NULL, 'TOEIC', 'TOEIC_P4_TALK', 1, 'PUBLISHED',
        '{"stem":"Who most likely is Ms. Pham?","options":[{"key":"A","text":"A commercial interior contractor or supplier"},{"key":"B","text":"A pastry chef trainee"},{"key":"C","text":"A newspaper food critic"},{"key":"D","text":"A municipal parking inspector"}]}'::jsonb,
        '{"slots":[["A"]],"transcript":"Hello Ms. Pham, this is Victor from Lotus Bakery Café. You mentioned yesterday that our espresso counter countertops might be delayed until Monday. Look, our grand-opening banner is already hanging right above the front entrance for Saturday morning! Please call me back at extension 409 within the hour so we can arrange rush installation tonight."}'::jsonb,
        'Ms. Pham là bên cung cấp/lắp đặt mặt quầy pha chế espresso cho quán Lotus Bakery Café (A).', 1, v_author_id),
      ('22222222-0000-4000-8000-000000000209', '22222222-aaaa-4000-8000-000000000209', NULL, 'TOEIC', 'TOEIC_P4_TALK', 1, 'PUBLISHED',
        '{"stem":"What does Victor ask Ms. Pham to do within the hour?","options":[{"key":"A","text":"Mail a printed catalog"},{"key":"B","text":"Return his call at extension 409 to schedule tonight’s rush installation"},{"key":"C","text":"Cancel the countertop purchase order"},{"key":"D","text":"Deliver coffee beans on Monday afternoon"}]}'::jsonb,
        '{"slots":[["B"]],"transcript":"Hello Ms. Pham, this is Victor from Lotus Bakery Café. You mentioned yesterday that our espresso counter countertops might be delayed until Monday. Look, our grand-opening banner is already hanging right above the front entrance for Saturday morning! Please call me back at extension 409 within the hour so we can arrange rush installation tonight."}'::jsonb,
        'Yêu cầu cuối tin nhắn thoại: gọi lại số máy lẻ 409 trong vòng 1 giờ để sắp xếp lắp gấp tối nay (B).', 1, v_author_id);

    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES
      ('33333333-1111-4000-8000-000000000204', 1, '22222222-0000-4000-8000-000000000207', NULL, 'TOEIC'),
      ('33333333-1111-4000-8000-000000000204', 2, '22222222-0000-4000-8000-000000000208', NULL, 'TOEIC'),
      ('33333333-1111-4000-8000-000000000204', 3, '22222222-0000-4000-8000-000000000209', NULL, 'TOEIC');
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '33333333-1111-4000-8000-000000000204';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '33333333-1111-4000-8000-000000000204';
  END IF;

  -- [4] TOEIC_P4_GRAPHIC 3-Question Airport Shuttle Timetable & Terminal Map Set (33333333-...0205)
  IF NOT EXISTS (SELECT 1 FROM question_groups WHERE id = '33333333-0000-4000-8000-000000000205') THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('33333333-0000-4000-8000-000000000205', NULL, 'TOEIC', v_author_id);
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES ('33333333-1111-4000-8000-000000000205', '33333333-0000-4000-8000-000000000205', NULL, 'TOEIC', 1, 'DRAFT',
      '{"title":"Part 4 Graphic Set (3 Questions): Express Airport Shuttle Timetable & Map","instructions":"Listen to the transit hub announcement and review the shuttle timetable graphic.","audioMediaId":"11111111-2222-4333-8444-000000000127","imageMediaId":"11111111-2222-4333-8444-000000000203"}'::jsonb,
      '{}'::jsonb, v_author_id);

    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES
      ('22222222-aaaa-4000-8000-000000000210', NULL, 'TOEIC', 'TOEIC_P4_GRAPHIC', '33333333-0000-4000-8000-000000000205', v_author_id),
      ('22222222-aaaa-4000-8000-000000000211', NULL, 'TOEIC', 'TOEIC_P4_GRAPHIC', '33333333-0000-4000-8000-000000000205', v_author_id),
      ('22222222-aaaa-4000-8000-000000000212', NULL, 'TOEIC', 'TOEIC_P4_GRAPHIC', '33333333-0000-4000-8000-000000000205', v_author_id);

    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
      ('22222222-0000-4000-8000-000000000210', '22222222-aaaa-4000-8000-000000000210', NULL, 'TOEIC', 'TOEIC_P4_GRAPHIC', 1, 'PUBLISHED',
        '{"stem":"Look at the graphic. Which shuttle line has had its boarding bay relocated due to repaving work?","options":[{"key":"A","text":"Shuttle S-10"},{"key":"B","text":"Shuttle S-25"},{"key":"C","text":"Shuttle S-40"},{"key":"D","text":"Shuttle S-55"}]}'::jsonb,
        '{"slots":[["B"]],"transcript":"Attention Pacific Convention delegates traveling to the international airport terminal. Due to repaving work closing Boarding Bay 2 today, our 8:30 express coach to International Concourse B will now depart from East Bay 4 at the end of the main skywalk. Also, remember that delegates wearing a VIP summit badge may ride the 9:15 shuttle to Expo Center Hall C free of charge."}'::jsonb,
        'Băng nhắc chuyến 8:30 đi International Concourse B dời sang East Bay 4 -> gióng sang cột Line Code trên bảng là Shuttle S-25 (B).', 1, v_author_id),
      ('22222222-0000-4000-8000-000000000211', '22222222-aaaa-4000-8000-000000000211', NULL, 'TOEIC', 'TOEIC_P4_GRAPHIC', 1, 'PUBLISHED',
        '{"stem":"Look at the graphic. From which boarding bay does the complimentary VIP shuttle depart at 9:15 A.M.?","options":[{"key":"A","text":"North Bay 1"},{"key":"B","text":"East Bay 4"},{"key":"C","text":"South Bay 6"},{"key":"D","text":"West Bay 8"}]}'::jsonb,
        '{"slots":[["C"]],"transcript":"Attention Pacific Convention delegates traveling to the international airport terminal. Due to repaving work closing Boarding Bay 2 today, our 8:30 express coach to International Concourse B will now depart from East Bay 4 at the end of the main skywalk. Also, remember that delegates wearing a VIP summit badge may ride the 9:15 shuttle to Expo Center Hall C free of charge."}'::jsonb,
        'Chuyến 9:15 A.M. (Free with VIP Badge) trên bảng khởi hành từ South Bay 6 (C).', 1, v_author_id),
      ('22222222-0000-4000-8000-000000000212', '22222222-aaaa-4000-8000-000000000212', NULL, 'TOEIC', 'TOEIC_P4_GRAPHIC', 1, 'PUBLISHED',
        '{"stem":"How should passengers reach East Bay 4 according to the announcement and terminal map?","options":[{"key":"A","text":"By following the Main Skywalk past closed Bay 2"},{"key":"B","text":"By taking an underground subway train"},{"key":"C","text":"By exiting through West Bay 8"},{"key":"D","text":"By boarding a harbor ferry"}]}'::jsonb,
        '{"slots":[["A"]],"transcript":"Attention Pacific Convention delegates traveling to the international airport terminal. Due to repaving work closing Boarding Bay 2 today, our 8:30 express coach to International Concourse B will now depart from East Bay 4 at the end of the main skywalk. Also, remember that delegates wearing a VIP summit badge may ride the 9:15 shuttle to Expo Center Hall C free of charge."}'::jsonb,
        'Kết hợp sơ đồ cuối ảnh ([North Bay 1] -- Main Skywalk --> [Bay 2 CLOSED] --> [East Bay 4]) và lời thông báo "at the end of the main skywalk" (A).', 1, v_author_id);

    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES
      ('33333333-1111-4000-8000-000000000205', 1, '22222222-0000-4000-8000-000000000210', NULL, 'TOEIC'),
      ('33333333-1111-4000-8000-000000000205', 2, '22222222-0000-4000-8000-000000000211', NULL, 'TOEIC'),
      ('33333333-1111-4000-8000-000000000205', 3, '22222222-0000-4000-8000-000000000212', NULL, 'TOEIC');
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '33333333-1111-4000-8000-000000000205';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '33333333-1111-4000-8000-000000000205';
  END IF;

  -- [5] TOEIC_P7_TRIPLE_PASSAGE — Full 5-Question ETS Triple Passage Cluster (Questions 196–200!)
  IF NOT EXISTS (SELECT 1 FROM question_groups WHERE id = '33333333-0000-4000-8000-000000000207') THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('33333333-0000-4000-8000-000000000207', NULL, 'TOEIC', v_author_id);
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES ('33333333-1111-4000-8000-000000000207', '33333333-0000-4000-8000-000000000207', NULL, 'TOEIC', 1, 'DRAFT',
      jsonb_build_object(
        'title', 'Part 7 Triple Passage Set (5 Questions — Q196–200): Job Posting, Candidate Email & HR Evaluation',
        'instructions', 'Refer to the job advertisement, application email, and HR interview evaluation memo below to answer all 5 questions.',
        'passage', E'---[ Passage 1: KovaTech Medical Devices — Career Opening ]---\nPosition: Senior Supply-Chain Analyst (Hanoi R&D Hub) | Job Code: #SC-308\n• Base Requirements: Bachelor’s degree in Logistics or Industrial Engineering + minimum 4 years of ERP inventory forecasting.\n• Preferred Bonus Qualification: Candidates holding a Certified Customs Specialist (CCS) license qualify for an automatic Tier-2 signing bonus ($1,500).\n• Relocation Policy: Up to $2,000 moving reimbursement for hires relocating from outside Northern Vietnam.\nApplication Deadline: November 20 | Contact: careers@kovatech.vn\n\n---[ Passage 2: Email ]---\nTo: careers@kovatech.vn | From: lananh.hoang@pacificfreight.vn | Date: November 14\nSubject: Application for Job #SC-308 — Lan-Anh Hoang\n\nDear Hiring Committee,\nI am writing to apply for the Senior Supply-Chain Analyst opening. Over the past five years at Pacific Freight in Ho Chi Minh City, I have managed SAP ERP demand planning across twelve regional depots. I also earned my Certified Customs Specialist credential last June and am eager to relocate to Hanoi next month. My portfolio and references are attached.\nSincerely,\nLan-Anh Hoang\n\n---[ Passage 3: Internal HR Interview Summary ]---\nCandidate: Lan-Anh Hoang | Role: #SC-308 | Interview Date: November 22\n• Technical Panel Score: 94/100 — Demonstrated exceptional mastery of SAP cold-chain forecasting.\n• Offer Decision: APPROVED for immediate offer letter.\n• Compensation Note: Base salary Grade B7 + all eligible bonus and relocation allowances per posting #SC-308. Start date set for January 6.'
      ), '{}'::jsonb, v_author_id);

    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES
      ('22222222-aaaa-4000-8000-000000000213', NULL, 'TOEIC', 'TOEIC_P7_TRIPLE_PASSAGE', '33333333-0000-4000-8000-000000000207', v_author_id),
      ('22222222-aaaa-4000-8000-000000000214', NULL, 'TOEIC', 'TOEIC_P7_TRIPLE_PASSAGE', '33333333-0000-4000-8000-000000000207', v_author_id),
      ('22222222-aaaa-4000-8000-000000000215', NULL, 'TOEIC', 'TOEIC_P7_TRIPLE_PASSAGE', '33333333-0000-4000-8000-000000000207', v_author_id),
      ('22222222-aaaa-4000-8000-000000000216', NULL, 'TOEIC', 'TOEIC_P7_TRIPLE_PASSAGE', '33333333-0000-4000-8000-000000000207', v_author_id),
      ('22222222-aaaa-4000-8000-000000000217', NULL, 'TOEIC', 'TOEIC_P7_TRIPLE_PASSAGE', '33333333-0000-4000-8000-000000000207', v_author_id);

    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
      ('22222222-0000-4000-8000-000000000213', '22222222-aaaa-4000-8000-000000000213', NULL, 'TOEIC', 'TOEIC_P7_TRIPLE_PASSAGE', 1, 'PUBLISHED',
        '{"stem":"What minimum ERP forecasting experience does KovaTech require for Job #SC-308?","passageNumbers":[1],"options":[{"key":"A","text":"Two years"},{"key":"B","text":"Four years"},{"key":"C","text":"Five years"},{"key":"D","text":"Twelve years"}]}'::jsonb,
        '{"slots":[["B"]]}'::jsonb, 'Đoạn 1 nêu rõ Base Requirements: "minimum 4 years of ERP inventory forecasting" (B).', 1, v_author_id),
      ('22222222-0000-4000-8000-000000000214', '22222222-aaaa-4000-8000-000000000214', NULL, 'TOEIC', 'TOEIC_P7_TRIPLE_PASSAGE', 1, 'PUBLISHED',
        '{"stem":"Why does Ms. Hoang qualify for the $1,500 Tier-2 signing bonus?","passageNumbers":[1,2],"options":[{"key":"A","text":"She holds a Certified Customs Specialist (CCS) credential."},{"key":"B","text":"She previously interned at KovaTech in Hanoi."},{"key":"C","text":"She speaks four European languages."},{"key":"D","text":"She submitted her application after November 20."}]}'::jsonb,
        '{"slots":[["A"]]}'::jsonb, 'Nối Đoạn 1 (có chứng chỉ CCS được thưởng $1,500) + Đoạn 2 (cô Hoàng đã đạt Certified Customs Specialist tháng 6) -> (A).', 1, v_author_id),
      ('22222222-0000-4000-8000-000000000215', '22222222-aaaa-4000-8000-000000000215', NULL, 'TOEIC', 'TOEIC_P7_TRIPLE_PASSAGE', 1, 'PUBLISHED',
        '{"stem":"Why is Ms. Hoang eligible for up to $2,000 in moving reimbursement?","passageNumbers":[1,2,3],"options":[{"key":"A","text":"She is relocating to Hanoi from Ho Chi Minh City (outside Northern Vietnam)."},{"key":"B","text":"She scored 100/100 on the technical panel."},{"key":"C","text":"She owns twelve regional warehouses."},{"key":"D","text":"She will work remotely without moving."}]}'::jsonb,
        '{"slots":[["A"]]}'::jsonb, 'Nối cả 3 đoạn: Đoạn 1 hỗ trợ tối đa $2,000 khi chuyển từ ngoài miền Bắc + Đoạn 2 cô đang làm tại TP.HCM muốn chuyển ra Hà Nội + Đoạn 3 phê duyệt toàn bộ phụ cấp đủ điều kiện -> (A).', 1, v_author_id),
      ('22222222-0000-4000-8000-000000000216', '22222222-aaaa-4000-8000-000000000216', NULL, 'TOEIC', 'TOEIC_P7_TRIPLE_PASSAGE', 1, 'PUBLISHED',
        '{"stem":"In Passage 3, what is indicated about Ms. Hoang’s interview performance?","passageNumbers":[3],"options":[{"key":"A","text":"She asked to postpone her start date until March."},{"key":"B","text":"She impressed the panel with her SAP cold-chain forecasting expertise."},{"key":"C","text":"She lacked ERP software experience."},{"key":"D","text":"She declined the Grade B7 salary offer."}]}'::jsonb,
        '{"slots":[["B"]]}'::jsonb, 'Đoạn 3 ghi nhận điểm 94/100: "Demonstrated exceptional mastery of SAP cold-chain forecasting" (B).', 1, v_author_id),
      ('22222222-0000-4000-8000-000000000217', '22222222-aaaa-4000-8000-000000000217', NULL, 'TOEIC', 'TOEIC_P7_TRIPLE_PASSAGE', 1, 'PUBLISHED',
        '{"stem":"What is the maximum combined signing bonus and relocation reimbursement Ms. Hoang could receive?","passageNumbers":[1,2,3],"options":[{"key":"A","text":"$1,500"},{"key":"B","text":"$2,000"},{"key":"C","text":"$3,500"},{"key":"D","text":"$5,000"}]}'::jsonb,
        '{"slots":[["C"]]}'::jsonb, 'Tổng hợp định lượng 3 văn bản: $1,500 (CCS Tier-2 signing bonus) + tối đa $2,000 (Relocation từ TP.HCM ra Hà Nội) = $3,500 (C)!', 1, v_author_id);

    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES
      ('33333333-1111-4000-8000-000000000207', 1, '22222222-0000-4000-8000-000000000213', NULL, 'TOEIC'),
      ('33333333-1111-4000-8000-000000000207', 2, '22222222-0000-4000-8000-000000000214', NULL, 'TOEIC'),
      ('33333333-1111-4000-8000-000000000207', 3, '22222222-0000-4000-8000-000000000215', NULL, 'TOEIC'),
      ('33333333-1111-4000-8000-000000000207', 4, '22222222-0000-4000-8000-000000000216', NULL, 'TOEIC'),
      ('33333333-1111-4000-8000-000000000207', 5, '22222222-0000-4000-8000-000000000217', NULL, 'TOEIC');
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '33333333-1111-4000-8000-000000000207';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '33333333-1111-4000-8000-000000000207';
  END IF;

  -- [6] Deepen Single Passage + Sentence Insertion [1]..[4] (3-Q Set) & 3-Person Chat Chain (3-Q Set)
  IF NOT EXISTS (SELECT 1 FROM question_groups WHERE id = '33333333-0000-4000-8000-000000000208') THEN
    INSERT INTO question_groups(id, owner_org_id, exam_code, created_by) VALUES ('33333333-0000-4000-8000-000000000208', NULL, 'TOEIC', v_author_id);
    INSERT INTO question_group_versions(id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by)
    VALUES ('33333333-1111-4000-8000-000000000208', '33333333-0000-4000-8000-000000000208', NULL, 'TOEIC', 1, 'DRAFT',
      '{"title":"Part 7 Press Release Set (3 Questions + [1]–[4] Insertion)","instructions":"Read the press release below and answer all 3 questions.","passage":"FOR IMMEDIATE RELEASE — Solis Battery Systems Expands Binh Duong Plant\n\n[1] Solis Battery Systems announced today a $45 million expansion of its Binh Duong assembly facility to meet surging demand from electric scooter manufacturers. [2] Construction on two clean-room module lines will commence in February. [3] Local technical colleges have already partnered with Solis to train 300 automation technicians prior to the lines’ Q4 commissioning. [4]"}'::jsonb,
      '{}'::jsonb, v_author_id);

    INSERT INTO questions(id, owner_org_id, exam_code, type_code, group_id, created_by) VALUES
      ('22222222-aaaa-4000-8000-000000000218', NULL, 'TOEIC', 'TOEIC_P7_SINGLE_PASSAGE',     '33333333-0000-4000-8000-000000000208', v_author_id),
      ('22222222-aaaa-4000-8000-000000000219', NULL, 'TOEIC', 'TOEIC_P7_SINGLE_PASSAGE',     '33333333-0000-4000-8000-000000000208', v_author_id),
      ('22222222-aaaa-4000-8000-000000000220', NULL, 'TOEIC', 'TOEIC_P7_SENTENCE_INSERTION', '33333333-0000-4000-8000-000000000208', v_author_id);

    INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
      ('22222222-0000-4000-8000-000000000218', '22222222-aaaa-4000-8000-000000000218', NULL, 'TOEIC', 'TOEIC_P7_SINGLE_PASSAGE', 1, 'PUBLISHED',
        '{"stem":"What is the primary purpose of Solis Battery Systems’ $45 million investment?","options":[{"key":"A","text":"To relocate its headquarters overseas"},{"key":"B","text":"To increase battery production for electric scooter makers"},{"key":"C","text":"To acquire a local technical college"},{"key":"D","text":"To close its Binh Duong warehouse"}]}'::jsonb,
        '{"slots":[["B"]]}'::jsonb, 'Mở rộng nhà máy Bình Dương để đáp ứng nhu cầu tăng vọt từ các hãng xe máy điện (B).', 1, v_author_id),
      ('22222222-0000-4000-8000-000000000219', '22222222-aaaa-4000-8000-000000000219', NULL, 'TOEIC', 'TOEIC_P7_SINGLE_PASSAGE', 1, 'PUBLISHED',
        '{"stem":"How is Solis preparing its workforce for the Q4 launch?","options":[{"key":"A","text":"By partnering with regional technical colleges to train 300 technicians"},{"key":"B","text":"By transferring 300 staff from Europe"},{"key":"C","text":"By hiring temporary sales interns"},{"key":"D","text":"By outsourcing assembly to a competitor"}]}'::jsonb,
        '{"slots":[["A"]]}'::jsonb, 'Liên kết với các trường cao đẳng kỹ thuật địa phương đào tạo 300 kỹ thuật viên tự động hóa trước Q4 (A).', 1, v_author_id),
      ('22222222-0000-4000-8000-000000000220', '22222222-aaaa-4000-8000-000000000220', NULL, 'TOEIC', 'TOEIC_P7_SENTENCE_INSERTION', 1, 'PUBLISHED',
        '{"targetSentence":"Once operational, these two lines will double annual lithium-pack output.","stem":"In which of the positions marked [1], [2], [3], and [4] does the following sentence best belong?","options":[{"key":"A","text":"[1]"},{"key":"B","text":"[2]"},{"key":"C","text":"[3]"},{"key":"D","text":"[4]"}]}'::jsonb,
        '{"slots":[["C"]]}'::jsonb, 'Đại từ chỉ định "these two lines" móc nối trực tiếp với "two clean-room module lines" ở câu ngay trước vị trí [3] -> chọn (C).', 1, v_author_id);

    INSERT INTO question_group_items(group_version_id, position, question_version_id, owner_org_id, exam_code) VALUES
      ('33333333-1111-4000-8000-000000000208', 1, '22222222-0000-4000-8000-000000000218', NULL, 'TOEIC'),
      ('33333333-1111-4000-8000-000000000208', 2, '22222222-0000-4000-8000-000000000219', NULL, 'TOEIC'),
      ('33333333-1111-4000-8000-000000000208', 3, '22222222-0000-4000-8000-000000000220', NULL, 'TOEIC');
    UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = '33333333-1111-4000-8000-000000000208';
    UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = '33333333-1111-4000-8000-000000000208';
  END IF;

  -- [7] Deepen TOEIC Speaking & Writing Practice Bank (Cafe Patio Photo + New Prompts)
  INSERT INTO questions(id, owner_org_id, exam_code, type_code, created_by) VALUES
    ('22222222-aaaa-4000-8000-000000000221', NULL, 'TOEIC_SW', 'TOEIC_SW_S_DESCRIBE_PICTURE', v_author_id),
    ('22222222-aaaa-4000-8000-000000000222', NULL, 'TOEIC_SW', 'TOEIC_SW_S_RESPOND_QUESTIONS', v_author_id),
    ('22222222-aaaa-4000-8000-000000000223', NULL, 'TOEIC_SW', 'TOEIC_SW_S_EXPRESS_OPINION', v_author_id),
    ('22222222-aaaa-4000-8000-000000000224', NULL, 'TOEIC_SW', 'TOEIC_SW_W_PICTURE_SENTENCE', v_author_id)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO question_versions(id, question_id, owner_org_id, exam_code, type_code, version_no, status, content, answer_key, explanation, points, created_by) VALUES
    ('22222222-0000-4000-8000-000000000221', '22222222-aaaa-4000-8000-000000000221', NULL, 'TOEIC_SW', 'TOEIC_SW_S_DESCRIBE_PICTURE', 1, 'PUBLISHED',
      '{"imageMediaId":"11111111-2222-4333-8444-000000000204","topic":"TOEIC Speaking Q3–4: Describe the outdoor café counter scene in 30 seconds.","prepareSeconds":45,"speakSeconds":30}'::jsonb,
      '{"sampleAnswer":"This picture shows an inviting specialty coffee shop with an outdoor patio. Behind the counter in the center, a barista is handing a fresh cup of coffee to a customer, while a chalkboard menu on the left lists drink prices under a blue-and-white striped awning. On the right, a shaded patio table sits beneath a green umbrella."}'::jsonb,
      'Áp dụng khung 4 câu: Bối cảnh quán cà phê -> Hành động chính giữa barista & khách ở quầy -> Bảng menu bên trái + dù che nắng bên phải.', 1, v_author_id),
    ('22222222-0000-4000-8000-000000000222', '22222222-aaaa-4000-8000-000000000222', NULL, 'TOEIC_SW', 'TOEIC_SW_S_RESPOND_QUESTIONS', 1, 'PUBLISHED',
      '{"topic":"TOEIC Speaking Q5–7: Workplace Software Training Survey","questions":["Q5 (15s): How often do you learn to use new digital tools at work or school?","Q6 (15s): Do you prefer watching short video tutorials or reading step-by-step manuals?","Q7 (30s): What features make an online training workshop truly engaging for busy employees?"],"prepareSeconds":3,"speakSeconds":30}'::jsonb,
      '{"sampleAnswer":"Q5: I explore new productivity tools almost every month. Q6: I strongly prefer short two-minute video walkthroughs because seeing real screen clicks is faster than scanning dense manuals. Q7: Interactive hands-on sandboxes and concise real-world templates keep busy staff engaged far better than passive slide lectures."}'::jsonb,
      'Trả lời trực diện ngay giây đầu tiên, mỗi câu mở rộng thêm 1 mệnh đề nguyên nhân "because..." cụ thể.', 1, v_author_id),
    ('22222222-0000-4000-8000-000000000223', '22222222-aaaa-4000-8000-000000000223', NULL, 'TOEIC_SW', 'TOEIC_SW_S_EXPRESS_OPINION', 1, 'PUBLISHED',
      '{"topic":"TOEIC Speaking Q11 (60s): Some companies reimburse employees for professional certification exams, while others spend that budget on team-building retreats. Which policy benefits a company more?","prepareSeconds":30,"speakSeconds":60}'::jsonb,
      '{"sampleAnswer":"In my view, funding professional certifications delivers far more lasting value to a company than occasional retreats. First, verified technical credentials directly upgrade project quality and client trust—for instance, cloud-certified engineers prevent costly security outages. Second, sponsoring career growth shows genuine investment in employees’ futures, which reduces turnover far more effectively than a weekend outing."}'::jsonb,
      'Cấu trúc 60 giây đạt 5/5: Nêu rõ lựa chọn trong 8 giây đầu -> Luận điểm 1 + Ví dụ thực tế công việc -> Luận điểm 2 về giữ chân nhân sự -> Câu kết.', 1, v_author_id),
    ('22222222-0000-4000-8000-000000000224', '22222222-aaaa-4000-8000-000000000224', NULL, 'TOEIC_SW', 'TOEIC_SW_W_PICTURE_SENTENCE', 1, 'PUBLISHED',
      '{"imageMediaId":"11111111-2222-4333-8444-000000000204","keywords":["barista","umbrella"],"prompt":"TOEIC Writing Q1–5: Write ONE grammatical sentence based on the café picture using BOTH required words: \"barista\" and \"umbrella\".","minWords":8}'::jsonb,
      '{"sampleAnswer":"A barista is serving hot coffee at the counter beside an outdoor patio table shaded by a green umbrella."}'::jsonb,
      'Đặt đủ cả 2 từ khóa "barista" và "umbrella" trong 1 câu đơn/ghép chuẩn ngữ pháp mô tả đúng bức ảnh.', 1, v_author_id)
  ON CONFLICT (id) DO NOTHING;

  -- [8] Bài giảng Chiến thuật mới [L114]: Giải Mã Câu Hỏi Hàm Ý (P3–P4 Implied Meaning) & Đoạn Ba 5 Câu (Triple Passage)
  IF NOT EXISTS (SELECT 1 FROM strategy_lesson_versions WHERE id = '44444444-1111-4000-8000-000000000114') THEN
    v_lid := gen_random_uuid();
    INSERT INTO strategy_lessons(id, exam_code, created_by) VALUES (v_lid, 'TOEIC', v_author_id);
    INSERT INTO strategy_lesson_versions(id, lesson_id, exam_code, version_no, status, title, blocks, created_by)
    VALUES ('44444444-1111-4000-8000-000000000114', v_lid, 'TOEIC', 1, 'DRAFT',
      'Chuyên Đề Format Mới: Câu Hỏi Hàm Ý Người Nói (P3–P4) & Đoạn Ba 5 Câu (Part 7 Triple Passage)',
      jsonb_build_array(
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '1. Cách xử lý câu trích dẫn ngoặc kép trong Listening Part 3 & Part 4'),
        jsonb_build_object('type', 'paragraph', 'text', 'Với dạng Implied Meaning ("What does the woman imply when she says, ...?"), tuyệt đối KHÔNG dịch nghĩa đen từng chữ trong câu trích dẫn! Đáp án đúng luôn nằm ở MỤC ĐÍCH GIAO TIẾP của câu đó đặt trong câu thoại ngay trước và phản ứng của người đối diện ngay sau.'),
        jsonb_build_object('type', 'audio', 'audioMediaId', '11111111-2222-4333-8444-000000000110', 'caption', 'Băng hội thoại 2 giọng Nam – Nữ mẫu cho câu hỏi Hàm ý Part 3 ("I wouldn’t count on the courier arriving before five")'),
        jsonb_build_object('type', 'heading', 'level', 2, 'text', '2. Quy trình 3 bước chinh phục chùm 5 câu Đoạn Ba (Questions 186–200)'),
        jsonb_build_object('type', 'table', 'caption', 'Bản đồ định vị đáp án trong cụm 5 câu Triple Passage (Doc 1 + Doc 2 + Doc 3)',
          'header', jsonb_build_array('Vị trí câu trong chùm 5 câu', 'Phạm vi tìm thông tin', 'Chiến thuật chốt nhanh'),
          'rows', jsonb_build_array(
            jsonb_build_array('Câu 1 & Câu 2', 'Chỉ nằm gọn trong Doc 1 (Thông báo / Tuyển dụng / Bảng giá)', 'Đọc câu hỏi -> quét số liệu trực tiếp trên Doc 1 trong 30 giây'),
            jsonb_build_array('Câu 3 (Nối Doc 1 <-> Doc 2)', 'Ghép điều kiện ở Doc 1 với hồ sơ/email ở Doc 2', 'Tìm mã chung (#SC-308, CCS credential) xuất hiện ở cả 2 thẻ văn bản'),
            jsonb_build_array('Câu 4 & Câu 5 (Tổng hợp Doc 2 <-> Doc 3)', 'Đối chiếu quyết định/hóa đơn ở Doc 3 ngược lại chính sách ở Doc 1', 'Chú ý phép cộng chi phí/phụ cấp ($1,500 bonus + $2,000 relocation = $3,500!)')
          )),
        jsonb_build_object('type', 'callout', 'kind', 'tip', 'text', 'Đừng ngại 3 bài Triple Passages cuối đề (câu 186–200): Thực tế 3 văn bản ngắn ghép lại dễ tìm từ khóa hơn nhiều so với 1 bài báo dài đặc chữ ở câu 168–175!'),
        jsonb_build_object('type', 'callout', 'kind', 'trap', 'text', 'Trong câu Implied Meaning, phương án nào lặp lại từ vựng trong câu trích dẫn ("count on" -> "forgot to count boxes") thì 100% là BẪY NGHĨA ĐEN!'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000203'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000207'),
        jsonb_build_object('type', 'embedded-question', 'questionVersionId', '22222222-0000-4000-8000-000000000217')
      ), v_author_id);
    INSERT INTO strategy_lesson_types(version_id, type_code, exam_code) VALUES
      ('44444444-1111-4000-8000-000000000114', 'TOEIC_P3_IMPLIED_MEANING', 'TOEIC'),
      ('44444444-1111-4000-8000-000000000114', 'TOEIC_P4_IMPLIED_MEANING', 'TOEIC'),
      ('44444444-1111-4000-8000-000000000114', 'TOEIC_P7_TRIPLE_PASSAGE', 'TOEIC');
    UPDATE strategy_lesson_versions SET status = 'IN_REVIEW' WHERE id = '44444444-1111-4000-8000-000000000114';
    UPDATE strategy_lesson_versions SET status = 'PUBLISHED' WHERE id = '44444444-1111-4000-8000-000000000114';

    -- Gắn thêm Bài giảng L114 (Implied Meaning & Triple Passage 5 câu) vào Chương 5 của TOE650 & Chương 2 của TOE850
    FOR v_course_id IN SELECT id FROM courses WHERE code IN ('TOE650', 'TOE850') LOOP
      SELECT id INTO v_old_ver_id FROM course_versions WHERE course_id = v_course_id AND status = 'PUBLISHED' ORDER BY version_no DESC LIMIT 1;
      IF v_old_ver_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM course_lessons WHERE course_version_id = v_old_ver_id AND ref_id = '44444444-1111-4000-8000-000000000114'
      ) THEN
        SELECT COALESCE(MAX(version_no), 1) + 1 INTO v_next_ver FROM course_versions WHERE course_id = v_course_id;
        v_new_ver_id := gen_random_uuid();
        INSERT INTO course_versions(id, course_id, exam_code, version_no, status, title, description, author_display, unlock_rule, created_by)
        SELECT v_new_ver_id, course_id, exam_code, v_next_ver, 'DRAFT', title, description, author_display, unlock_rule, created_by
          FROM course_versions WHERE id = v_old_ver_id;
        INSERT INTO course_chapters(course_version_id, position, title, pass_threshold, exam_code)
        SELECT v_new_ver_id, position, title, pass_threshold, exam_code
          FROM course_chapters WHERE course_version_id = v_old_ver_id;

        IF (SELECT code FROM courses WHERE id = v_course_id) = 'TOE650' THEN
          INSERT INTO course_lessons(course_version_id, chapter_position, position, kind, ref_id, title, max_attempts, exam_code)
          SELECT v_new_ver_id, chapter_position,
                 CASE WHEN chapter_position = 5 AND position >= 2 THEN position + 1 ELSE position END,
                 kind, ref_id, title, max_attempts, exam_code
            FROM course_lessons WHERE course_version_id = v_old_ver_id;
          INSERT INTO course_lessons(course_version_id, chapter_position, position, kind, ref_id, title, max_attempts, exam_code)
          VALUES (v_new_ver_id, 5, 2, 'LESSON', '44444444-1111-4000-8000-000000000114',
            'Bài 9: Câu hỏi Hàm ý (Implied Meaning P3–4) & Chùm 5 câu Đoạn ba (Triple Passage)', NULL, 'TOEIC');
        ELSE
          INSERT INTO course_lessons(course_version_id, chapter_position, position, kind, ref_id, title, max_attempts, exam_code)
          SELECT v_new_ver_id, chapter_position,
                 CASE WHEN chapter_position = 2 AND position >= 3 THEN position + 1 ELSE position END,
                 kind, ref_id, title, max_attempts, exam_code
            FROM course_lessons WHERE course_version_id = v_old_ver_id;
          INSERT INTO course_lessons(course_version_id, chapter_position, position, kind, ref_id, title, max_attempts, exam_code)
          VALUES (v_new_ver_id, 2, 3, 'LESSON', '44444444-1111-4000-8000-000000000114',
            'Bài 5: Thực chiến Câu hỏi Hàm ý Nghe & Tổ hợp 3 Văn bản (Triple Passage Q186–200)', NULL, 'TOEIC');
        END IF;

        UPDATE course_versions SET status = 'ARCHIVED'  WHERE id = v_old_ver_id;
        UPDATE course_versions SET status = 'IN_REVIEW' WHERE id = v_new_ver_id;
        UPDATE course_versions SET status = 'PUBLISHED' WHERE id = v_new_ver_id;
      END IF;
    END LOOP;
  END IF;

  RAISE NOTICE 'Đã hoàn tất nạp 28 file MP3 giọng đọc thật, 7 ảnh/biểu đồ nét cao, Triple Passage 5 câu, Implied Meaning & 24/24 dạng bài TOEIC!';
END $$;
