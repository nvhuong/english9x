import { useState } from 'react';
import { Badge, cn } from '../../design';

interface ExamQuickOption {
  id: string;
  label: string;
  typeCode: string;
  skill: string;
  tip: string;
}

interface HandbookModule {
  id: string;
  title: string;
  items: Array<{ term: string; badge: string; meaning: string; tip: string }>;
}

interface ExamToolkitConfig {
  badgeText: string;
  subtitle: string;
  buttonLabel: string;
  allLabel: string;
  quickOptions: readonly ExamQuickOption[];
  handbook: readonly HandbookModule[];
}

const TOOLKITS: Record<string, ExamToolkitConfig> = {
  TOEIC_SW: {
    badgeText: '🎙️ Trạm luyện chuyên biệt TOEIC Speaking & Writing (0–400 ETS)',
    subtitle: 'Chọn nhanh 8 nhiệm vụ chuẩn ETS (Q1–11 Speaking & Q1–8 Writing) kèm Khung mẫu câu đạt 180–200 điểm',
    buttonLabel: 'Sổ tay Mẫu câu & Rubric TOEIC S&W',
    allLabel: 'Tất cả 8 Nhiệm vụ S&W',
    quickOptions: [
      { id: 'S1', label: 'S Q1–2 • Read Aloud', typeCode: 'TOEIC_SW_S_READ_ALOUD', skill: 'SPEAKING', tip: 'Ngắt nhịp tại dấu phẩy/cụm giới từ; lên giọng ở hai món đầu danh sách A↗, B↗ và xuống giọng ở and C↘.' },
      { id: 'S2', label: 'S Q3–4 • Miêu tả tranh', typeCode: 'TOEIC_SW_S_DESCRIBE_PICTURE', skill: 'SPEAKING', tip: 'Khung 30s vàng: Tổng quan bối cảnh → Tiêu điểm tiền cảnh (V-ing) → Chi tiết hậu cảnh → Nhận xét không khí chung.' },
      { id: 'S3', label: 'S Q5–7 • Phản xạ 3 câu', typeCode: 'TOEIC_SW_S_RESPOND_QUESTIONS', skill: 'SPEAKING', tip: 'Trả lời trực diện ngay giây đầu tiên ("I usually prefer..."), sau đó bồi thêm 1 lý do và 1 ví dụ thực tế.' },
      { id: 'S4', label: 'S Q8–10 • Đọc Lịch trình', typeCode: 'TOEIC_SW_S_PROPOSE_USING_INFO', skill: 'SPEAKING', tip: 'Q9 luôn có bẫy thông tin sai từ người gọi ("Actually, there has been a schedule change..."). Q10 đọc đủ tất cả các dòng thỏa điều kiện!' },
      { id: 'S5', label: 'S Q11 • Express Opinion (60s)', typeCode: 'TOEIC_SW_S_EXPRESS_OPINION', skill: 'SPEAKING', tip: 'Chốt lập trường trong 5s đầu → Luận điểm 1 + Ví dụ công sở (25s) → Luận điểm 2 (20s) → Tóm tắt (10s).' },
      { id: 'W1', label: 'W Q1–5 • Viết câu + 2 Từ khoá', typeCode: 'TOEIC_SW_W_PICTURE_SENTENCE', skill: 'WRITING', tip: 'Bắt buộc viết đúng 1 CÂU DUY NHẤT chứa cả 2 từ khoá (được chia thì/số nhiều nhưng giữ đúng từ loại trừ khi có liên từ).' },
      { id: 'W2', label: 'W Q6–7 • Phản hồi Email (10p)', typeCode: 'TOEIC_SW_W_EMAIL_RESPONSE', skill: 'WRITING', tip: 'Đọc kỹ dòng Directions cuối đề ("Ask TWO questions and make ONE request") — thiếu 1 ý bị trừ thẳng xuống mức 2/4!' },
      { id: 'W3', label: 'W Q8 • Opinion Essay 300+ từ', typeCode: 'TOEIC_SW_W_OPINION_ESSAY', skill: 'WRITING', tip: 'Mục tiêu ≥ 300–340 từ trong 30 phút với bố cục 4 đoạn rõ ràng và ví dụ doanh nghiệp cụ thể.' },
    ],
    handbook: [
      {
        id: 'sw-speaking',
        title: '1. Khung mẫu Speaking 180+',
        items: [
          { term: 'Khung mở đầu Miêu tả ảnh (Q3–4)', badge: 'Score 3/3', meaning: 'This photograph was taken in a modern [workplace/outdoor plaza]. In the foreground, [subject] is [V-ing]...', tip: 'Luôn dùng Hiện tại tiếp diễn cho hành động đang diễn ra và Hiện tại hoàn thành bị động cho vật tĩnh.' },
          { term: 'Khung đính chính lịch trình (Q9)', badge: 'Ăn trọn điểm', meaning: 'Actually, I am looking at the updated schedule right now, and [Session X] has been moved to [Room Y] at [Time].', tip: '95% đề ETS Q9 gài người gọi hiểu nhầm giờ hoặc phòng của sự kiện có dấu hoa thị (*).' },
          { term: 'Khung Express Opinion 60 giây (Q11)', badge: 'Score 5/5', meaning: 'I strongly believe that [Position] for two primary reasons. First and foremost... For instance, at my previous company...', tip: 'Đừng dừng sớm trước giây 50; thêm ví dụ cá nhân giúp lấp đầy 60 giây tự nhiên.' },
          { term: 'Tốc độ & Trọng âm chuẩn ETS', badge: '130–145 WPM', meaning: 'Nhấn rõ danh từ ghép, con số, mã chuyến bay và âm đuôi /s/, /z/, /t/, /d/', tip: 'Đọc quá nhanh dễ nuốt âm cuối; đọc chậm rãi rõ chữ luôn đạt điểm Pronunciation tối đa.' },
        ],
      },
      {
        id: 'sw-writing',
        title: '2. Khung mẫu Writing 190+',
        items: [
          { term: 'Cấu trúc Email công sở (Q6–7)', badge: 'Score 4/4', meaning: 'Dear [Name], Thank you for your email regarding... → Giải quyết đủ 3 yêu cầu → Please let me know if you need further assistance. Best regards,', tip: 'Tách mỗi yêu cầu thành 1 đoạn ngắn 2 câu để giám khảo nhìn thấy đủ 3 nhiệm vụ ngay lập tức.' },
          { term: 'Liên từ nâng cấp Q1–5 Picture', badge: '1 câu duy nhất', meaning: 'while / whereas / before / so that / as soon as / in order to', tip: 'Nếu 2 từ khoá đã có sẵn 1 liên từ (VD: desk / while), dùng ngay liên từ đó nối 2 mệnh đề S+V trong 1 câu!' },
          { term: 'Mở bài Opinion Essay (Q8)', badge: '300+ words', meaning: 'In today’s rapidly evolving business landscape, organizations frequently debate whether... From my perspective, I firmly support...', tip: 'Luôn kiểm tra bộ đếm từ trên góc màn hình vượt mốc 300 từ trước khi hết giờ.' },
          { term: 'Cụm từ học thuật doanh nghiệp', badge: 'Lexical Range', meaning: 'boost employee retention / streamline daily operations / foster cross-team collaboration', tip: 'Dùng 3–4 cụm collocation thương mại giúp bài viết bật lên mức điểm 5/5 (Scale 200).' },
        ],
      },
    ],
  },
  IELTS: {
    badgeText: '🎓 Trạm luyện chuyên biệt IELTS™ Academic CDI (Band 0.0–9.0)',
    subtitle: 'Luyện sát chuẩn phần mềm thi máy Inspera CDI: Điền từ không quá N chữ, Map Labelling, T/F/NG, Matching Headings & Writing Task 1–2',
    buttonLabel: 'Sổ tay Paraphrase & Bẫy IELTS Band 8.0+',
    allLabel: 'Tất cả dạng bài IELTS',
    quickOptions: [
      { id: 'IL1', label: 'Listening • Điền Form/Note', typeCode: 'IELTS_L_FORM_NOTE_TABLE_FLOW_CHART_SUMMARY_COMPLETION', skill: 'LISTENING', tip: 'Kiểm tra kỹ giới hạn từ (ONE WORD AND/OR A NUMBER) và lỗi chính tả số ít/số nhiều (-s) trước khi chuyển phần!' },
      { id: 'IL2', label: 'Listening • Dán nhãn Bản đồ', typeCode: 'IELTS_L_PLAN_MAP_DIAGRAM_LABELLING', skill: 'LISTENING', tip: 'Đặt ngón tay vào điểm xuất phát ("You are here / Main Entrance") và bám sát la bàn North–South–East–West.' },
      { id: 'IL3', label: 'Listening • Ghép nối Part 3', typeCode: 'IELTS_L_MATCHING', skill: 'LISTENING', tip: 'Gạch chân quan điểm cuối cùng sau chữ "Actually / Come to think of it" — ý kiến đầu tiên thường bị bác bỏ.' },
      { id: 'IR1', label: 'Reading • True / False / NG', typeCode: 'IELTS_R_IDENTIFYING_INFORMATION', skill: 'READING', tip: 'FALSE = bài đọc phủ định/trái ngược trực tiếp; NOT GIVEN = bài đọc không hề đề cập mối quan hệ hoặc phép so sánh đó!' },
      { id: 'IR2', label: 'Reading • Yes / No / NG', typeCode: 'IELTS_R_IDENTIFYING_WRITERS_VIEWS', skill: 'READING', tip: 'Chú ý các từ chỉ mức độ tuyệt đối (exclusively, inevitably, all, solely) — thường dẫn tới đáp án NO hoặc NOT GIVEN.' },
      { id: 'IR3', label: 'Reading • Matching Headings', typeCode: 'IELTS_R_MATCHING_HEADINGS', skill: 'READING', tip: 'Đọc câu chủ đề + câu kết đoạn để nắm ý bao quát; đừng chọn Heading chỉ vì lặp lại 1 ví dụ nhỏ giữa đoạn.' },
      { id: 'IW1', label: 'Writing • Task 1 Biểu đồ (150w)', typeCode: 'IELTS_W_AC_TASK1', skill: 'WRITING', tip: 'Bắt buộc có đoạn Overview nêu 2 xu hướng nổi bật nhất (KHÔNG chèn số liệu chi tiết vào Overview) để qua mốc TA 7.0+.' },
      { id: 'IW2', label: 'Writing • Task 2 Essay (250w)', typeCode: 'IELTS_W_TASK2', skill: 'WRITING', tip: 'Task 2 chiếm hệ số gấp đôi Task 1! Dành trọn 40 phút và trả lời cân bằng cả hai vế của đề bài.' },
      { id: 'IS2', label: 'Speaking • Part 2 Cue Card (2p)', typeCode: 'IELTS_S_PART2', skill: 'SPEAKING', tip: '1 phút nháp từ khoá theo trục Past → Present → Future để nói liên tục trọn 2 phút không bị hụt ý.' },
    ],
    handbook: [
      {
        id: 'ielts-traps',
        title: '1. Bẫy kinh điển Reading & Listening',
        items: [
          { term: 'FALSE vs NOT GIVEN', badge: 'Reading Trap', meaning: 'Bài: "Most participants preferred X" vs Câu hỏi: "All participants preferred X" → FALSE (mâu thuẫn định lượng)', tip: 'Nếu câu hỏi tự thêm phép so sánh hơn nhất ("the most effective") không có trong bài → NOT GIVEN!' },
          { term: 'Self-Correction trong Listening', badge: 'Part 1 • Part 3', meaning: '"Shall we book the 14th? — Oh wait, that’s a Sunday, let’s make it the 15th."', tip: 'Đừng vội gõ xong bỏ tai nghe; luôn chờ hết câu xem người nói có tự sửa thông tin không.' },
          { term: 'Từ vựng Paraphrase học thuật', badge: 'Band 7.5+', meaning: 'deteriorate = worsen | mitigate = alleviate | ubiquitous = widespread | viable = feasible', tip: 'Đáp án đúng trong IELTS Reading hầu như không bao giờ bê nguyên cụm từ gốc mà dùng từ đồng nghĩa.' },
          { term: 'Chính tả & Số nhiều (-s)', badge: 'Mất điểm đáng tiếc', meaning: 'accommodation (2 chữ c, 2 chữ m), environment, government, colleague', tip: 'Sau mạo từ "a/an" luôn là danh từ số ít; không có mạo từ với danh từ đếm được → kiểm tra ngay dạng số nhiều!' },
        ],
      },
      {
        id: 'ielts-writing',
        title: '2. Động từ Xu hướng & Khung Band 8.0',
        items: [
          { term: 'Động từ mô tả tăng/giảm Task 1', badge: 'Task 1 Data', meaning: 'surged / climbed steadily / plateaued at / experienced a twofold increase / dipped slightly', tip: 'Kết hợp cấu trúc "There was a marked upward trend in..." và "X witnessed a sharp rise to..." để đa dạng ngữ pháp.' },
          { term: 'Khung Overview Task 1 chuẩn giám khảo', badge: 'TA Band 8.0', meaning: 'Overall, it is evident that [Trend A], whereas [Category B] recorded the highest figures throughout the period.', tip: 'Thiếu Overview bị giới hạn trần điểm Task Achievement ở Band 5.0 dù viết hay đến đâu!' },
          { term: 'Liên từ lập luận Task 2 tự nhiên', badge: 'CC Band 8.0', meaning: 'Granted, proponents of X argue that... However, this perspective overlooks the fact that...', tip: 'Tránh lạm dụng máy móc "Firstly, Secondly, Moreover" đầu mọi câu; hãy dùng đại từ quy chiếu "This shift / Such measures".' },
          { term: 'Mở rộng câu trả lời Speaking Part 3', badge: 'FC + GRA', meaning: 'Point → Reason → Real-world Example → Hypothetical Contrast ("If governments failed to..., we would...")', tip: 'Chêm 1 câu điều kiện loại 2 ở Part 3 tự động nâng điểm Grammatical Range & Accuracy.' },
        ],
      },
    ],
  },
  TOEFL: {
    badgeText: '🏛️ Trạm luyện chuyên biệt ETS® TOEFL iBT® (Ấn bản 116 Phút • 0–120)',
    subtitle: 'Luyện chuẩn cấu trúc TOEFL iBT mới: Prose Summary chọn 3/6 ý lớn, Bài giảng học thuật Đại học & Writing for an Academic Discussion 10 phút',
    buttonLabel: 'Sổ tay Note-Taking & Mẫu bài TOEFL 105+',
    allLabel: 'Tất cả dạng bài TOEFL iBT',
    quickOptions: [
      { id: 'TR1', label: 'Reading • Từ vựng & Suy luận', typeCode: 'TOEFL_R_INFERENCE_PURPOSE', skill: 'READING', tip: 'Câu hỏi "Why does the author mention X?" → Đọc câu chủ đề ngay TRƯỚC X; X luôn là ví dụ chứng minh cho luận điểm liền trước!' },
      { id: 'TR2', label: 'Reading • Chèn câu [A]–[D]', typeCode: 'TOEFL_R_INSERT_TEXT', skill: 'READING', tip: 'Khoanh tròn đại từ mồi trong câu cần chèn ("These organisms / Consequently / This flaw") và ghép vào câu có danh từ gốc.' },
      { id: 'TR3', label: 'Reading • Prose Summary (2 điểm)', typeCode: 'TOEFL_R_PROSE_SUMMARY', skill: 'READING', tip: 'Loại ngay các phương án chỉ nêu 1 chi tiết/ví dụ lẻ hoặc sai sự thật; chỉ chọn 3 luận điểm bao trùm toàn bài!' },
      { id: 'TL1', label: 'Listening • Bài giảng Đại học', typeCode: 'TOEFL_L_GIST', skill: 'LISTENING', tip: 'Ghi chép theo cột: Định nghĩa chính → 2 Cơ chế/Ví dụ thực nghiệm → Thái độ/Câu hỏi tu từ của Giáo sư.' },
      { id: 'TL2', label: 'Listening • Thái độ & Ngụ ý', typeCode: 'TOEFL_L_FUNCTION_ATTITUDE', skill: 'LISTENING', tip: 'Chú ý ngữ điệu khi giáo sư ngập ngừng hoặc nhấn mạnh ("Well, in theory... / Don’t get me wrong...").' },
      { id: 'TS2', label: 'Speaking • Integrated Tasks 2–4', typeCode: 'TOEFL_S_TASK3_ACADEMIC_CONCEPT', skill: 'SPEAKING', tip: 'Task 3: 15s nêu khái niệm từ bài đọc + 45s tóm tắt trọn vẹn thí nghiệm/ví dụ của giáo sư trên giảng đường.' },
      { id: 'TW1', label: 'Writing • Integrated R+L (20p)', typeCode: 'TOEFL_W_INTEGRATED', skill: 'WRITING', tip: 'KHÔNG nêu ý kiến cá nhân! Đối chiếu chính xác 3 cặp phản biện: Bài giảng bác bỏ từng luận điểm của Bài đọc như thế nào.' },
      { id: 'TW2', label: 'Writing • Academic Discussion (10p)', typeCode: 'TOEFL_W_ACADEMIC_DISCUSSION', skill: 'WRITING', tip: 'Đạt 28–30/30: Nêu rõ góc nhìn mới của riêng bạn + phản hồi trực tiếp ý của 1 trong 2 sinh viên trên diễn đàn (≥ 120 từ).' },
    ],
    handbook: [
      {
        id: 'toefl-notes',
        title: '1. Dấu hiệu Signpost Bài giảng Đại học',
        items: [
          { term: 'Chuyển ý trọng tâm (Đáp án Gist/Detail)', badge: 'Lecture Cue', meaning: '"What’s particularly intriguing here is..." / "Now, here is where the conventional theory breaks down..."', tip: '90% câu hỏi Listening rơi ngay vào 2 câu sau các cụm chuyển hướng của Giáo sư!' },
          { term: 'Ví dụ minh hoạ thực nghiệm', badge: 'Organization', meaning: '"Take, for instance, the 1998 marine survey..." / "To see how this plays out in nature..."', tip: 'Ghi tắt tên loài/địa điểm và kết quả nhân quả (A ↑ → B ↓) thay vì chép nguyên câu.' },
          { term: 'Loại nhiễu Prose Summary (2 điểm)', badge: 'Reading Q10', meaning: 'Minor Detail Trap vs Major Thesis Idea', tip: 'Nếu một lựa chọn chỉ đúng với duy nhất 1 đoạn nhỏ mà không nâng đỡ luận điểm chính → đó là Minor Detail, loại ngay!' },
          { term: 'Sentence Simplification', badge: 'Reading', meaning: 'Giữ nguyên mệnh đề chính + quan hệ Nhân–Quả / Tương phản (Although / Because)', tip: 'Đáp án đúng không bao giờ làm đảo ngược quan hệ nhân quả của câu in đậm gốc.' },
        ],
      },
      {
        id: 'toefl-templates',
        title: '2. Khung điểm tối đa Writing & Speaking',
        items: [
          { term: 'Khung Integrated Writing (Task 1)', badge: 'Score 5/5', meaning: 'Both the reading and the lecture discuss [Topic]. While the author contends that..., the lecturer casts doubt on each claim. First,...', tip: 'Tập trung 70% dung lượng mỗi đoạn thân bài vào bằng chứng cụ thể từ bài nghe (Listening).' },
          { term: 'Khung Academic Discussion 10 phút', badge: 'New TOEFL Task 2', meaning: 'While [Student A] raises a valid point regarding..., I align more closely with [Student B] and would add that [Your Unique Angle]...', tip: 'Đóng góp 1 luận điểm MỚI chưa sinh viên nào nhắc tới là chìa khoá ăn điểm tối đa trong 10 phút.' },
          { term: 'Khung Speaking Task 2 Campus', badge: '60s Speaking', meaning: 'The university plans to [Change] because [R1 & R2]. The woman/man in the conversation strongly opposes/supports this for two reasons...', tip: 'Chỉ tóm tắt lập trường của sinh viên, tuyệt đối không chèn quan điểm của bản thân.' },
          { term: 'Khung Speaking Task 3 Concept', badge: '60s Speaking', meaning: 'According to the reading, [Concept] refers to... The professor illustrates this phenomenon using the example of...', tip: 'Canh đồng hồ chuyển sang phần bài giảng chậm nhất ở giây 42 còn lại.' },
        ],
      },
    ],
  },
  VSTEP: {
    badgeText: '🇻🇳 Trạm luyện chuyên biệt VSTEP B1–B2–C1 (Chuẩn Bộ GD&ĐT • Thang 10.0)',
    subtitle: 'Luyện sát đề thi máy tính Bộ GD&ĐT: Nghe 3 Phần (35 câu), Đọc 4 Bài (40 câu), Viết Thư + Luận & Nói 3 Phần',
    buttonLabel: 'Sổ tay Khung VSTEP B1–B2–C1',
    allLabel: 'Tất cả dạng bài VSTEP',
    quickOptions: [
      { id: 'VL1', label: 'Nghe Part 1 • 8 Thông báo', typeCode: 'VSTEP_L_PART1_ANNOUNCEMENT', skill: 'LISTENING', tip: 'Phần ăn điểm chắc nhất để vượt B1/B2: Đọc trước từ khoá Giờ giấc, Địa điểm, Mục đích thông báo.' },
      { id: 'VL2', label: 'Nghe Part 2 • Hội thoại 4 câu', typeCode: 'VSTEP_L_PART2_CONVERSATION', skill: 'LISTENING', tip: 'Thứ tự 4 câu hỏi luôn chạy dọc từ đầu đến cuối đoạn hội thoại — lỡ 1 câu chuyển mắt ngay xuống câu kế!' },
      { id: 'VL3', label: 'Nghe Part 3 • Bài giảng B2–C1', typeCode: 'VSTEP_L_PART3_LECTURE', skill: 'LISTENING', tip: 'Câu 1 hỏi chủ đề chính ở 20 giây đầu; các câu giữa bám theo từng luận điểm First / Another factor / Finally.' },
      { id: 'VR1', label: 'Đọc • Ý chính & Chi tiết', typeCode: 'VSTEP_R_MAIN_IDEA_DETAIL', skill: 'READING', tip: 'Quét danh từ riêng, năm tháng để định vị dòng chứa thông tin trong 4 bài đọc dài (60 phút / 40 câu).' },
      { id: 'VR2', label: 'Đọc • Từ vựng & Đại từ quy chiếu', typeCode: 'VSTEP_R_VOCAB_REFERENCE', skill: 'READING', tip: 'Câu hỏi "The word \'they/it\' refers to..." → Thay thử từng danh từ ở vế câu ngay trước vào xem có khớp nghĩa không.' },
      { id: 'VR3', label: 'Đọc • Chèn câu [A]/[B]/[C]/[D]', typeCode: 'VSTEP_R_SENTENCE_INSERTION', skill: 'READING', tip: 'Dựa vào từ nối chuyển tiếp (Moreover, However, As a result) và đại từ chỉ định (This method, Such policies).' },
      { id: 'VW1', label: 'Viết Task 1 • Thư/Email (120w+)', typeCode: 'VSTEP_W_TASK1_INTERACTION', skill: 'WRITING', tip: 'Xác định ngay Thư Thân Mật (gửi bạn: Hi Nam,) hay Thư Trang Trọng (gửi quản lý: Dear Sir/Madam, I am writing to...).' },
      { id: 'VW2', label: 'Viết Task 2 • Bài luận (250w+)', typeCode: 'VSTEP_W_TASK2_ESSAY', skill: 'WRITING', tip: 'Công thức Bộ GD&ĐT: Điểm Viết = (Task 1 + 2 × Task 2) / 3 → Task 2 quyết định 2/3 tổng điểm kỹ năng Viết!' },
      { id: 'VS2', label: 'Nói Part 2 • Thảo luận 3 giải pháp', typeCode: 'VSTEP_S_PART2_SOLUTION', skill: 'SPEAKING', tip: 'Nêu rõ phương án bạn chọn tốt nhất (2 ưu điểm) VÀ giải thích vì sao 2 phương án kia kém phù hợp hơn!' },
      { id: 'VS3', label: 'Nói Part 3 • Sơ đồ tư duy Mind-map', typeCode: 'VSTEP_S_PART3_TOPIC_DEVELOPMENT', skill: 'SPEAKING', tip: 'Mở đầu paraphrase chủ đề trung tâm → Triển khai lần lượt 3 nhánh gợi ý + 1 ý mở rộng của riêng bạn → Kết luận.' },
    ],
    handbook: [
      {
        id: 'vstep-scoring',
        title: '1. Quy tắc Tính điểm & Xét bậc B1–B2–C1',
        items: [
          { term: 'Ngưỡng đạt B1 • B2 • C1 Bộ GD&ĐT', badge: 'Thang 10.0', meaning: '4.0 – 5.5: Bậc 3 (B1) | 6.0 – 8.0: Bậc 4 (B2) | 8.5 – 10.0: Bậc 5 (C1)', tip: 'Tổng điểm = Trung bình cộng 4 kỹ năng (Nghe + Đọc + Viết + Nói) / 4, làm tròn đến 0.5 gần nhất (VD: 5.75 → 6.0 đạt B2!).' },
          { term: 'Trọng số vàng Kỹ năng Viết', badge: '(T1 + 2×T2) / 3', meaning: 'Task 1 (20 phút, ≥120 từ, hệ số 1) + Task 2 (40 phút, ≥250 từ, hệ số 2)', tip: 'Luôn trả lời trọn vẹn mọi dấu chấm hỏi trong bức thư gốc ở Task 1 để lấy 7.5–8.5 điểm nền.' },
          { term: 'Phân biệt Thư Thân mật vs Trang trọng', badge: 'Writing Task 1', meaning: 'Thân mật: "It’s great to hear from you!" ≠ Trang trọng: "I am writing in response to your inquiry regarding..."', tip: 'Thư trang trọng tuyệt đối KHÔNG viết tắt (don’t, I’m) để đạt điểm Văn phong B2–C1.' },
          { term: 'Phân bổ 60 phút cho 4 Bài đọc (40 câu)', badge: '15 phút / bài', meaning: 'Ưu tiên giải trước các câu Từ vựng, Quy chiếu & Chi tiết rõ ràng; câu Suy luận khó đánh dấu Cờ quay lại sau.', tip: 'VSTEP không trừ điểm câu sai — tuyệt đối không bỏ trống ô nào trước khi hết 60 phút!' },
        ],
      },
      {
        id: 'vstep-speaking',
        title: '2. Khung dàn ý Nói Part 2 & Part 3',
        items: [
          { term: 'Khung Solution Discussion (Part 2)', badge: '4 phút', meaning: 'Considering the three options — A, B, and C — I firmly believe [Option A] is the most optimal choice. First,... While [Option B] sounds appealing, it is rather impractical because...', tip: 'So sánh trực tiếp phương án chọn với cả 2 phương án loại là tiêu chí bắt buộc để chạm mốc B2–C1.' },
          { term: 'Khung Topic Development (Part 3)', badge: '5 phút', meaning: 'It is widely acknowledged that [Central Topic]. To begin with, [Branch 1]... Furthermore, [Branch 2]... Equally important is [Branch 3]... Beyond these points, I would add that...', tip: 'Sau khi trình bày sơ đồ, giám khảo/máy sẽ có 2–3 câu hỏi Follow-up — trả lời 3–4 câu/ý.' },
          { term: 'Cụm từ nâng bậc B1 → B2/C1', badge: 'Collocations', meaning: 'play a pivotal role in / strike a healthy balance between / alleviate traffic congestion / broaden one’s horizons', tip: 'Cài tự nhiên 4–5 cụm từ học thuật này vào cả bài Viết và bài Nói giúp điểm Từ vựng tăng rõ rệt.' },
          { term: 'Cấu trúc câu ăn điểm Ngữ pháp C1', badge: 'Grammar Range', meaning: 'Not only does X..., but it also... | Were authorities to invest more in..., citizens would...', tip: 'Đảo ngữ và mệnh đề phân từ rút gọn tạo ấn tượng rất mạnh ở phần Mở bài và Kết bài Task 2.' },
        ],
      },
    ],
  },
  APTIS: {
    badgeText: '🇬🇧 Trạm luyện chuyên biệt British Council Aptis ESOL (0–200 • CEFR A1–C)',
    subtitle: 'Luyện chuẩn Hội Đồng Anh: Sắp xếp mạch văn Text Cohesion, Ghép 4 người nói, Email kép Dual-Register & Miêu tả/So sánh Tranh',
    buttonLabel: 'Sổ tay Dual-Register Email & Bẫy Aptis B2–C',
    allLabel: 'Tất cả dạng bài Aptis ESOL',
    quickOptions: [
      { id: 'AR1', label: 'Core • Ngữ pháp & Từ vựng', typeCode: 'APTIS_R_GRAMMAR_VOCAB', skill: 'READING', tip: 'Tốc độ 30s/câu: Nắm chắc câu điều kiện loại 3, động từ khuyết thiếu quá khứ (should have V3) và cụm Collocation.' },
      { id: 'AR2', label: 'Reading • Ghép định nghĩa từ', typeCode: 'APTIS_R_WORD_DEFINITION_MATCHING', skill: 'READING', tip: 'Xác định từ loại (Verb / Noun / Adj) của định nghĩa trước để khoanh vùng 50% danh sách từ chọn.' },
      { id: 'AR3', label: 'Reading • Sắp xếp mạch văn', typeCode: 'APTIS_R_TEXT_COHESION_ORDERING', skill: 'READING', tip: 'Tìm câu mở đầu độc lập (chứa tên đầy đủ nhân vật/sự kiện), sau đó nối dây chuyền He/She → This event → Eventually.' },
      { id: 'AR4', label: 'Reading • Ghép 4 người & Heading', typeCode: 'APTIS_R_OPINION_HEADING_MATCHING', skill: 'READING', tip: 'Ghi tắt thái độ riêng của từng người A–B–C–D; cẩn thận bẫy 2 người cùng nhắc 1 chủ đề nhưng 1 người khen, 1 người chê!' },
      { id: 'AL1', label: 'Listening • Tin nhắn ngắn', typeCode: 'APTIS_L_SHORT_MONOLOGUE', skill: 'LISTENING', tip: 'Chú ý số giờ, giá tiền và địa điểm chốt lại ở câu cuối cùng của đoạn thoại.' },
      { id: 'AL2', label: 'Listening • Ghép 4 người nói', typeCode: 'APTIS_L_SPEAKER_MATCHING', skill: 'LISTENING', tip: 'Đọc kỹ 6 lựa chọn trước khi phát băng; mỗi người nói sẽ paraphrase lựa chọn bằng từ đồng nghĩa.' },
      { id: 'AW1', label: 'Writing • Chat CLB xã hội (P1–3)', typeCode: 'APTIS_W_SHORT_TEXT_CHAT', skill: 'WRITING', tip: 'Part 3 trả lời 3 tin nhắn trong phòng Chat của CLB (30–40 từ/câu): Giọng tự nhiên, lịch sự và trả lời đúng trọng tâm.' },
      { id: 'AW2', label: 'Writing • Dual-Register Emails (P4)', typeCode: 'APTIS_W_DUAL_REGISTER_EMAIL', skill: 'WRITING', tip: 'Điểm ăn C1 của Aptis nằm ở độ tương phản văn phong: Email 1 gửi Bạn (50 từ, thân mật) ≠ Email 2 gửi Quản lý CLB (120–150 từ, trang trọng)!' },
      { id: 'AS1', label: 'Speaking • Miêu tả tranh (45s)', typeCode: 'APTIS_S_PERSONAL_PICTURE', skill: 'SPEAKING', tip: 'Miêu tả người + bối cảnh + suy đoán cảm xúc ("They seem to be enjoying...") để không bị hết ý ở giây 25.' },
      { id: 'AS2', label: 'Speaking • So sánh 2 tranh & Poster', typeCode: 'APTIS_S_LONG_TURN_POSTER', skill: 'SPEAKING', tip: 'Part 4 chuẩn bị 1 phút và nói liên tục 2 phút cho cả 3 câu hỏi trên màn hình — chia đều 40 giây cho mỗi câu hỏi!' },
    ],
    handbook: [
      {
        id: 'aptis-register',
        title: '1. Bảng chuyển ngữ Dual-Register Writing P4',
        items: [
          { term: 'Chào mở đầu & Lý do viết', badge: 'Informal vs Formal', meaning: 'Bạn bè: "Hi Alex, Did you see the notice about...?" ≠ Quản lý: "Dear Club Secretary, I am writing with regard to the recent announcement..."', tip: 'Giám khảo Hội Đồng Anh chấm điểm Register Control dựa trên sự khác biệt rõ rệt giữa 2 bức thư này!' },
          { term: 'Bày tỏ sự thất vọng / Góp ý', badge: 'CEFR B2 → C', meaning: 'Bạn bè: "I’m pretty gutted that..." ≠ Quản lý: "I would like to express my concern regarding the sudden fee increase..."', tip: 'Email 1 dùng phrasal verbs & viết tắt (I’m, let’s); Email 2 dùng danh từ hoá & cấu trúc lịch sự gián tiếp.' },
          { term: 'Đề xuất giải pháp cho CLB', badge: '120–150 từ', meaning: 'Bạn bè: "Maybe we should ask them to..." ≠ Quản lý: "Might I suggest offering an online session or a partial refund for current members?"', tip: 'Giữ Email 1 khoảng 45–55 từ và Email 2 khoảng 125–150 từ theo đúng quy định Hội Đồng Anh.' },
          { term: 'Kết thư chuẩn mực', badge: 'Closing', meaning: 'Bạn bè: "Catch up soon, Minh" ≠ Quản lý: "I look forward to your favorable response. Yours faithfully / Yours sincerely,"', tip: 'Biết tên người nhận dùng "Yours sincerely,"; mở đầu "Dear Sir/Madam," kết bằng "Yours faithfully,".' },
        ],
      },
      {
        id: 'aptis-speaking',
        title: '2. Chiến thuật Speaking & Text Cohesion',
        items: [
          { term: 'So sánh 2 bức ảnh (Speaking Part 3)', badge: '45s / câu', meaning: 'Both pictures depict people learning skills; however, whereas the first image shows..., the second one illustrates...', tip: 'Đừng tả riêng từng bức tách rời — dùng "both / whereas / in contrast / by comparison" ngay từ câu đầu!' },
          { term: 'Phân bổ 2 phút Speaking Part 4', badge: 'Long Turn C', meaning: '0:00–0:40 (Trải nghiệm thực tế) → 0:40–1:20 (Cảm xúc) → 1:20–2:00 (Bài học / Ý nghĩa xã hội)', tip: 'Trong 1 phút chuẩn bị, gạch nhanh 2 từ khoá cho mỗi câu trong 3 câu hỏi trên Poster.' },
          { term: 'Mẹo giải Text Cohesion trong 90 giây', badge: 'Reading Part 2', meaning: 'Mạo từ "a/an + Noun" luôn đứng TRƯỚC "the + Noun" hoặc "this/these + Noun"!', tip: 'Kiểm tra cặp nối cuối câu trên – đầu câu dưới sau khi xếp xong để đảm bảo mạch thời gian mượt 100%.' },
          { term: 'Thang quy đổi điểm Aptis ESOL', badge: '0–200 điểm', meaning: 'Mỗi kỹ năng 0–50 điểm → Tổng 0–200 kèm Hồ sơ bậc CEFR từ A1, A2, B1, B2 tới C', tip: 'Điểm Core Grammar & Vocabulary đóng vai trò quyết định giúp nâng bậc biên giới từ B1 lên B2 hoặc từ B2 lên C.' },
        ],
      },
    ],
  },
};

export function ExamStudyToolkit({
  examCode,
  activeTypeCode,
  onSelectType,
}: {
  examCode: string;
  activeTypeCode: string;
  onSelectType: (typeCode: string, skill: string) => void;
}) {
  const cfg = TOOLKITS[examCode];
  const [handbookOpen, setHandbookOpen] = useState(false);
  const [activeModuleId, setActiveModuleId] = useState<string>('');

  if (!cfg) return null;

  const activeOpt = cfg.quickOptions.find((o) => o.typeCode === activeTypeCode);
  const activeMod = cfg.handbook.find((m) => m.id === activeModuleId) ?? cfg.handbook[0]!;

  return (
    <section
      data-testid={`exam-study-toolkit-${examCode}`}
      aria-label={cfg.badgeText}
      className="card-bento flex flex-col gap-3.5 rounded-2xl p-4 sm:rounded-3xl sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="info">{cfg.badgeText}</Badge>
          <span className="text-xs font-semibold text-muted">{cfg.subtitle}</span>
        </div>
        <button
          type="button"
          data-testid="exam-toolkit-handbook-btn"
          aria-expanded={handbookOpen}
          onClick={() => setHandbookOpen((v) => !v)}
          className={cn(
            'cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors',
            handbookOpen
              ? 'border-primary bg-primary text-on-primary shadow-xs'
              : 'border-line bg-sunken text-ink hover:border-primary/50',
          )}
        >
          {handbookOpen ? `📖 Đóng ${cfg.buttonLabel} ▴` : `📖 Mở ${cfg.buttonLabel} ▾`}
        </button>
      </div>

      {/* Quick-Jump Task/Part Bar */}
      <div
        data-testid="exam-part-bar"
        className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap"
      >
        <button
          type="button"
          aria-pressed={!activeTypeCode}
          onClick={() => onSelectType('', '')}
          className={cn(
            'shrink-0 cursor-pointer whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors',
            !activeTypeCode
              ? 'border-primary bg-primary text-on-primary shadow-xs'
              : 'border-line bg-surface text-ink hover:border-primary/40 hover:bg-sunken',
          )}
        >
          {cfg.allLabel}
        </button>
        {cfg.quickOptions.map((opt) => {
          const active = activeTypeCode === opt.typeCode;
          return (
            <button
              key={opt.id}
              type="button"
              data-testid={`exam-quick-${opt.id}`}
              aria-pressed={active}
              onClick={() => onSelectType(opt.typeCode, opt.skill)}
              className={cn(
                'shrink-0 cursor-pointer whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors',
                active
                  ? 'border-primary bg-primary text-on-primary shadow-xs'
                  : 'border-line bg-surface text-ink hover:border-primary/40 hover:bg-sunken',
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {activeOpt && (
        <p className="rounded-xl border border-line bg-sunken/80 px-3.5 py-2 text-xs font-medium text-ink">
          <strong className="text-primary">💡 Chiến thuật {activeOpt.label}:</strong> {activeOpt.tip}
        </p>
      )}

      {handbookOpen && (
        <div
          data-testid="exam-handbook-panel"
          className="flex flex-col gap-3 rounded-2xl border border-line bg-paper p-3.5 sm:p-4"
        >
          <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap">
            {cfg.handbook.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={activeMod.id === m.id}
                onClick={() => setActiveModuleId(m.id)}
                className={cn(
                  'shrink-0 cursor-pointer whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors',
                  activeMod.id === m.id
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-line bg-surface text-ink hover:bg-sunken',
                )}
              >
                {m.title}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {activeMod.items.map((it) => (
              <div key={it.term} className="flex flex-col gap-1 rounded-xl border border-line bg-surface p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <strong className="font-sans text-sm font-extrabold text-ink">{it.term}</strong>
                  <Badge tone="neutral">{it.badge}</Badge>
                </div>
                <p className="font-semibold text-primary">{it.meaning}</p>
                <p className="leading-relaxed text-muted">{it.tip}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
