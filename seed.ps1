# ==============================================================================
# English9x (Windows Native): Nạp dữ liệu mẫu 6 chứng chỉ & dọn sạch rác E2E
# Cách dùng: .\seed.ps1
# ==============================================================================
$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $MyInvocation.MyCommand.Path
$scoop = Join-Path $HOME "scoop\apps"
$psql = if (Test-Path "$scoop\postgresql\current\bin\psql.exe") { "$scoop\postgresql\current\bin\psql.exe" } else { "psql" }
$nodeExe = if (Test-Path "$scoop\nodejs\current\node.exe") { "$scoop\nodejs\current\node.exe" } else { "node" }

$health = curl.exe -sk -o NUL -w "%{http_code}" "https://localhost:8443/actuator/health" 2>$null
if ($health -ne "200") {
  Write-Host "⚠️ Hệ thống chưa chạy, đang khởi động bằng .\start.ps1..." -ForegroundColor Yellow
  & "$repo\start.ps1"
}

Write-Host "--- [1/3] Tạo tài khoản mẫu, Tổ chức B2B & Phân quyền đủ 6 chứng chỉ ---" -ForegroundColor Cyan
$env:BASE_URL = "https://localhost:8443"
$env:E9X_E2E_SEED_SECRET = "e9x_seed_secret_local_e2e_2026_test_run_48chars"
& $nodeExe "$repo\scripts\seed-sample-data.mjs"
if ($LASTEXITCODE -ne 0) { exit 1 }

Write-Host "--- [2/3] Nạp Giáo trình, Ngân hàng 93 dạng bài & 12 Đề thi chuẩn 6 chứng chỉ ---" -ForegroundColor Cyan
& $psql -v ON_ERROR_STOP=1 -q -U postgres -d e9x -h 127.0.0.1 -f "$repo\scripts\seed-sample-full.sql"
if ($LASTEXITCODE -ne 0) { exit 1 }

Write-Host "--- [3/3] Dọn sạch dữ liệu nháp từ các lượt chạy kiểm thử E2E ---" -ForegroundColor Cyan
& $psql -v ON_ERROR_STOP=1 -q -U postgres -d e9x -h 127.0.0.1 -f "$repo\scripts\clean-e2e-artifacts.sql"
if ($LASTEXITCODE -ne 0) { exit 1 }

Write-Host "`n✨ HOÀN TẤT! CSDL đã sạch 100% và sẵn sàng tại http://localhost:8080 & https://localhost" -ForegroundColor Green
