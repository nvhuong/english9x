#!/usr/bin/env bash
# ==============================================================================
# English9x: Nạp dữ liệu mẫu (Sample Data) một chạm cho hệ thống
# Cách dùng: ./seed.sh hoặc ./scripts/seed-sample-data.sh
# ==============================================================================
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

# 1. Khởi tạo & kiểm tra môi trường
"$ROOT/scripts/init-env.sh"

if ! command -v node >/dev/null 2>&1; then
  echo "❌ Cần cài đặt Node.js để chạy script này." >&2
  exit 1
fi

COMPOSE="docker compose --env-file infra/.env -f infra/docker-compose.yml -f infra/docker-compose.e2e.yml"

# 2. Kiểm tra container app và caddy đang chạy
if command -v docker >/dev/null 2>&1; then
  if ! $COMPOSE ps app | grep -q "Up\|running"; then
    echo "⚠️  Hệ thống chưa khởi động. Đang tự động chạy hệ thống với ./start.sh..."
    "$ROOT/start.sh"
    echo "⏳ Chờ hệ thống sẵn sàng..."
    sleep 5
  fi
fi

# 3. Tạo tài khoản, tổ chức, quyền học qua Seed API
node "$ROOT/scripts/seed-sample-data.mjs" "$@"

# 4. Nạp khóa học chi tiết, câu hỏi, đề thi thử và kết quả đánh giá năng lực
if command -v docker >/dev/null 2>&1; then
  echo "--- [4/5] Khởi tạo Khóa học, Đề thi mẫu & Đánh giá năng lực ---"
  $COMPOSE exec -T postgres psql -v ON_ERROR_STOP=1 -q -U e9x_owner -d e9x < "$ROOT/scripts/seed-sample-full.sql"
  $COMPOSE exec -T postgres psql -v ON_ERROR_STOP=1 -q -U e9x_owner -d e9x < "$ROOT/scripts/clean-e2e-artifacts.sql"
  for MEDIA_SUB in toeic exams; do
    if [ -d "$ROOT/scripts/media/$MEDIA_SUB" ]; then
      echo "--- [5/5] Tải gói Media chuẩn quốc tế ($MEDIA_SUB: MP3 giọng đọc thật & ảnh Retina 2x) lên MinIO S3 ---"
      $COMPOSE run --rm -T --no-deps -v "$ROOT/scripts/media/$MEDIA_SUB:/seed-media:ro" --entrypoint bash minio-init -c '
        export MC_CONFIG_DIR=/tmp/mc
        mc alias set local http://minio:9000 "$MINIO_ROOT_USER" "$MINIO_ROOT_PASSWORD" >/dev/null
        for f in /seed-media/*.mp3; do [ -e "$f" ] && mc cp --attr "Content-Type=audio/mpeg" "$f" "local/$E9X_MINIO_BUCKET/$(basename "${f%.mp3}")" >/dev/null; done
        for f in /seed-media/*.png; do [ -e "$f" ] && mc cp --attr "Content-Type=image/png"  "$f" "local/$E9X_MINIO_BUCKET/$(basename "${f%.png}")" >/dev/null; done
      '
    fi
  done
  echo "✔ [KHÓA HỌC & ĐỀ THI] Đã nạp đủ 6 hệ thống chứng chỉ, 93 dạng bài, 8 khóa học & trọn bộ Full Test + Mini-Test chuẩn quốc tế!"
  echo "✔ [MEDIA & RADAR] Đã nạp toàn bộ MP3 giọng đọc tiếng Anh thật, ảnh/biểu đồ/bản đồ Retina 2x & Radar điểm yếu mẫu!"
fi

echo ""
echo "=============================================================================="
echo "✨ TẤT CẢ DỮ LIỆU MẪU ĐÃ SẴN SÀNG! BẠN CÓ THỂ ĐĂNG NHẬP VÀ TRẢI NGHIỆM NGAY."
echo "=============================================================================="
