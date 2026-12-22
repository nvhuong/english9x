# ==============================================================================
# English9x (Windows Native): Khởi động toàn bộ hệ thống bằng 1 lệnh duy nhất
# Cách dùng:
#   .\start.ps1             (Khởi động nền & trả lại dấu nhắc lệnh sau khi Healthy)
#   .\start.ps1 -Build      (Build lại Frontend + Backend JAR rồi khởi động)
#   .\start.ps1 -Foreground (Giữ tiến trình chạy trực tiếp trên cửa sổ hiện tại)
# ==============================================================================
param(
  [switch]$Build,
  [switch]$Foreground
)

$ErrorActionPreference = "Continue"
$repo = Split-Path -Parent $MyInvocation.MyCommand.Path
$runtime = Join-Path $repo ".local-runtime"
New-Item -ItemType Directory -Force -Path $runtime | Out-Null

$scoop = Join-Path $HOME "scoop\apps"
$pgBin = if (Test-Path "$scoop\postgresql\current\bin\postgres.exe") { "$scoop\postgresql\current\bin" } else { Split-Path (Get-Command postgres -ErrorAction Stop).Source }
$pgData = if (Test-Path "$HOME\scoop\persist\postgresql\data") { "$HOME\scoop\persist\postgresql\data" } else { "$scoop\postgresql\current\data" }
$mailpitExe = if (Test-Path "$scoop\mailpit\current\mailpit.exe") { "$scoop\mailpit\current\mailpit.exe" } else { (Get-Command mailpit -ErrorAction SilentlyContinue).Source }
$caddyExe = if (Test-Path "$scoop\caddy\current\caddy.exe") { "$scoop\caddy\current\caddy.exe" } else { (Get-Command caddy -ErrorAction Stop).Source }
$javaExe = if (Test-Path "$scoop\temurin21-jdk\current\bin\java.exe") { "$scoop\temurin21-jdk\current\bin\java.exe" } else { (Get-Command java -ErrorAction Stop).Source }
$nodeExe = if (Test-Path "$scoop\nodejs\current\node.exe") { "$scoop\nodejs\current\node.exe" } else { (Get-Command node -ErrorAction Stop).Source }
$mvnExe = if (Test-Path "$scoop\maven\current\bin\mvn.cmd") { "$scoop\maven\current\bin\mvn.cmd" } else { "mvn" }
$ffprobeExe = if (Test-Path "$scoop\ffmpeg\current\bin\ffprobe.exe") { "$scoop\ffmpeg\current\bin\ffprobe.exe" } else { "ffprobe" }

$jarPath = Join-Path $repo "backend\e9x-app\target\e9x-app-0.1.0-SNAPSHOT.jar"

# Dừng các tiến trình cũ nếu đang chiếm cổng Web/App/S3/Fakes trước khi đóng gói JAR (tránh khóa file trên Windows)
foreach ($port in @(80, 443, 8080, 8443, 18080, 9000, 8082, 8083, 18081)) {
  $conns = Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue
  foreach ($c in $conns) {
    if ($c.OwningProcess -gt 4) {
      Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue
    }
  }
}
Start-Sleep -Milliseconds 700

if ($Build -or -not (Test-Path $jarPath)) {
  Write-Host "📦 Đang đóng gói Frontend React + Backend Spring Boot JAR..." -ForegroundColor Cyan
  Push-Location (Join-Path $repo "frontend")
  npm run build
  if ($LASTEXITCODE -ne 0) { Pop-Location; exit 1 }
  Pop-Location
  $staticDir = Join-Path $repo "backend\e9x-app\src\main\resources\static"
  Get-ChildItem $staticDir -Exclude ".gitkeep" -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force
  Copy-Item -Recurse -Force (Join-Path $repo "frontend\dist\*") $staticDir
  Push-Location $repo
  & $mvnExe -f backend\pom.xml package -DskipTests -q
  if ($LASTEXITCODE -ne 0) { Pop-Location; exit 1 }
  Pop-Location
}

$procs = @()

Write-Host "==============================================================================" -ForegroundColor Blue
Write-Host "🚀 KHỞI ĐỘNG HỆ THỐNG ENGLISH9X (WINDOWS FULL-STACK PLATFORM)" -ForegroundColor Blue
Write-Host "==============================================================================" -ForegroundColor Blue

# 1. PostgreSQL 16+
& "$pgBin\pg_isready.exe" -h 127.0.0.1 -p 5432 -U postgres | Out-Null
if ($LASTEXITCODE -ne 0) {
  Write-Host "[1/6] Đang khởi động PostgreSQL (:5432)..."
  $procs += Start-Process -FilePath "$pgBin\postgres.exe" -ArgumentList "-D `"$pgData`" -p 5432" -WindowStyle Hidden -PassThru -RedirectStandardOutput "$runtime\pg.out.log" -RedirectStandardError "$runtime\pg.err.log"
  for ($i = 0; $i -lt 20; $i++) {
    & "$pgBin\pg_isready.exe" -h 127.0.0.1 -p 5432 -U postgres | Out-Null
    if ($LASTEXITCODE -eq 0) { break }
    Start-Sleep -Seconds 1
  }
} else {
  Write-Host "[1/6] PostgreSQL (:5432) đã chạy sẵn."
}

& "$pgBin\psql.exe" -h 127.0.0.1 -U postgres -d postgres -c "CREATE DATABASE e9x;" 2>$null | Out-Null
$roleSql = @"
DO `$`$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'e9x_app') THEN CREATE ROLE e9x_app NOLOGIN NOSUPERUSER NOBYPASSRLS; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'e9x_worker') THEN CREATE ROLE e9x_worker NOLOGIN NOSUPERUSER NOBYPASSRLS; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'e9x_grader') THEN CREATE ROLE e9x_grader NOLOGIN NOSUPERUSER NOBYPASSRLS; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'e9x_owner') THEN CREATE ROLE e9x_owner LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEROLE NOCREATEDB PASSWORD 'e9x_owner_dev_password'; ELSE ALTER ROLE e9x_owner LOGIN NOSUPERUSER NOBYPASSRLS PASSWORD 'e9x_owner_dev_password'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'e9x_app_login') THEN CREATE ROLE e9x_app_login LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEROLE NOCREATEDB INHERIT PASSWORD 'e9x_app_dev_password'; ELSE ALTER ROLE e9x_app_login LOGIN NOSUPERUSER NOBYPASSRLS INHERIT PASSWORD 'e9x_app_dev_password'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'e9x_worker_login') THEN CREATE ROLE e9x_worker_login LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEROLE NOCREATEDB INHERIT PASSWORD 'e9x_worker_dev_password'; ELSE ALTER ROLE e9x_worker_login LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEROLE NOCREATEDB INHERIT PASSWORD 'e9x_worker_dev_password'; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'e9x_grader_login') THEN CREATE ROLE e9x_grader_login LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEROLE NOCREATEDB INHERIT PASSWORD 'e9x_grader_dev_password'; ELSE ALTER ROLE e9x_grader_login LOGIN NOSUPERUSER NOBYPASSRLS NOCREATEROLE NOCREATEDB INHERIT PASSWORD 'e9x_grader_dev_password'; END IF;
END `$`$;
GRANT e9x_app TO e9x_app_login;
GRANT e9x_worker TO e9x_worker_login;
GRANT e9x_grader TO e9x_grader_login;
ALTER DATABASE e9x OWNER TO e9x_owner;
ALTER SCHEMA public OWNER TO e9x_owner;
REVOKE ALL ON DATABASE e9x FROM PUBLIC;
GRANT CONNECT ON DATABASE e9x TO e9x_owner, e9x_app_login, e9x_worker_login, e9x_grader_login;
"@
$roleSql | & "$pgBin\psql.exe" -h 127.0.0.1 -U postgres -d e9x -v ON_ERROR_STOP=1 | Out-Null

# 2. Persistent Local S3 Media Storage (:9000)
Write-Host "[2/6] Đang khởi động S3 Media Server (:9000)..."
$env:PORT = "9000"
$env:E9X_LOCAL_S3_DIR = Join-Path $runtime "s3-data"
$procs += Start-Process -FilePath $nodeExe -ArgumentList "`"$repo\infra\fakes\s3\server.mjs`"" -WindowStyle Hidden -PassThru -RedirectStandardOutput "$runtime\s3.out.log" -RedirectStandardError "$runtime\s3.err.log"
Remove-Item Env:\PORT -ErrorAction SilentlyContinue

# 3. Mailpit (:1025 SMTP, :8025 Web UI)
$mpListen = Get-NetTCPConnection -State Listen -LocalPort 8025 -ErrorAction SilentlyContinue
if (-not $mpListen -and $mailpitExe) {
  Write-Host "[3/6] Đang khởi động Mailpit (:1025 SMTP, http://localhost:8025)..."
  $procs += Start-Process -FilePath $mailpitExe -ArgumentList "--smtp 127.0.0.1:1025 --listen 127.0.0.1:8025" -WindowStyle Hidden -PassThru -RedirectStandardOutput "$runtime\mailpit.out.log" -RedirectStandardError "$runtime\mailpit.err.log"
} else {
  Write-Host "[3/6] Mailpit (:8025) sẵn sàng."
}

# 4. Local AI Rubric Evaluator (:8082), Telegram (:18081), OIDC (:8083)
Write-Host "[4/6] Đang khởi động AI Grader Engine (:8082), Telegram (:18081) & Google OIDC (:8083)..."
$env:PORT = "8082"
$procs += Start-Process -FilePath $nodeExe -ArgumentList "`"$repo\infra\fakes\gemini\server.mjs`"" -WindowStyle Hidden -PassThru -RedirectStandardOutput "$runtime\gemini.out.log" -RedirectStandardError "$runtime\gemini.err.log"

$env:PORT = "18081"
$procs += Start-Process -FilePath $nodeExe -ArgumentList "`"$repo\infra\fakes\telegram\server.mjs`"" -WindowStyle Hidden -PassThru -RedirectStandardOutput "$runtime\telegram.out.log" -RedirectStandardError "$runtime\telegram.err.log"

$env:PORT = "8083"
$env:FAKE_OIDC_ISSUER = "http://localhost:8083"
$env:FAKE_OIDC_CLIENT_ID = "fake-google-client"
$env:FAKE_OIDC_CLIENT_SECRET = "fake-google-secret-e2e-only"
$env:FAKE_OIDC_REDIRECT_URI = "https://localhost:8443/api/auth/oauth2/callback/google"
$procs += Start-Process -FilePath $nodeExe -ArgumentList "`"$repo\infra\fakes\oidc\server.mjs`"" -WindowStyle Hidden -PassThru -RedirectStandardOutput "$runtime\oidc.out.log" -RedirectStandardError "$runtime\oidc.err.log"
Remove-Item Env:\PORT -ErrorAction SilentlyContinue

# 5. Spring Boot 3.5 + Bundled React SPA (:18080)
Write-Host "[5/6] Đang khởi động Spring Boot 3.5 + React Frontend (:18080)..."
$realGeminiKey = $env:GEMINI_API_KEY
$env:SERVER_PORT = "18080"
$env:SPRING_PROFILES_ACTIVE = "e2e"
$env:E9X_DEMO_ENABLED = "true"
$env:E9X_DOMAIN = "localhost"
$env:E9X_PUBLIC_BASE_URL = "https://localhost:8443"
$env:E9X_DB_URL = "jdbc:postgresql://127.0.0.1:5432/e9x"
$env:E9X_DB_USER = "e9x_app_login"
$env:E9X_DB_PASSWORD = "e9x_app_dev_password"
$env:E9X_FLYWAY_USER = "e9x_owner"
$env:E9X_FLYWAY_PASSWORD = "e9x_owner_dev_password"
$env:E9X_WORKER_DB_USER = "e9x_worker_login"
$env:E9X_WORKER_DB_PASSWORD = "e9x_worker_dev_password"
$env:E9X_GRADER_DB_USER = "e9x_grader_login"
$env:E9X_GRADER_DB_PASSWORD = "e9x_grader_dev_password"
$env:SPRING_DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE = "6"
$env:SPRING_DATASOURCE_HIKARI_MINIMUM_IDLE = "2"
$env:E9X_JWT_SECRET = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"
$env:E9X_E2E_SEED_SECRET = "e9x_seed_secret_local_e2e_2026_test_run_48chars"
$env:E9X_SMTP_HOST = "127.0.0.1"
$env:E9X_SMTP_PORT = "1025"
$env:SPRING_MAIL_HOST = "127.0.0.1"
$env:SPRING_MAIL_PORT = "1025"
$env:E9X_AUTH_REGISTER_RATE_LIMIT = "1000/1h"
$env:E9X_AUTH_TRUSTED_PROXIES = "127.0.0.0/8,::1/128"
$env:E9X_MINIO_ENDPOINT = "http://127.0.0.1:9000"
$env:E9X_MINIO_BUCKET = "e9x-media"
$env:E9X_MINIO_ACCESS_KEY = "e9x_minio"
$env:E9X_MINIO_SECRET_KEY = "e9x_minio_dev_password"
$env:E9X_FFPROBE_PATH = $ffprobeExe
$env:E9X_MEDIA_URLTTL = "600s"
$env:SPRINGDOC_API_DOCS_ENABLED = "true"
$env:E9X_GOOGLE_CLIENT_ID = "fake-google-client"
$env:E9X_GOOGLE_CLIENT_SECRET = "fake-google-secret-e2e-only"
$env:E9X_GOOGLE_AUTHORIZATION_URI = "http://localhost:8083/authorize"
$env:E9X_GOOGLE_TOKEN_URI = "http://127.0.0.1:8083/token"
$env:E9X_GOOGLE_JWK_SET_URI = "http://127.0.0.1:8083/jwks"
$env:E9X_GOOGLE_ISSUER = "http://localhost:8083"
if ($realGeminiKey -and $realGeminiKey -ne "fake-key") {
  $env:E9X_GEMINI_BASE_URL = "https://generativelanguage.googleapis.com"
  $env:E9X_GEMINI_API_KEY = $realGeminiKey
} else {
  $env:E9X_GEMINI_BASE_URL = "http://127.0.0.1:8082"
  $env:E9X_GEMINI_API_KEY = "local-rubric-ai-key"
}
$env:E9X_GRADING_AI_RETRY_DELAYS = "2s,2s,2s"
$env:E9X_EXAM_LATE_SYNC_GRACE = "5s"
$env:E9X_JOBS_POLL_INTERVAL = "1s"
$env:E9X_GRADING_AI_DAILYCOSTALERT = "5"
$env:E9X_GRADING_CLAIM_JOB_INTERVAL = "3s"
$env:E9X_JOBS_RECURRING_POLL = "2s"
$env:E9X_CLASSROOM_SESSIONJOBINTERVAL = "3s"
$env:E9X_CLASSROOM_JOBINTERVAL = "3s"
$env:E9X_TELEGRAM_API_BASE = "http://127.0.0.1:18081"
$env:E9X_TELEGRAM_BOT_TOKEN = "100200300:E2E-fake-bot-token"
$env:E9X_TELEGRAM_BOT_USERNAME = "e9x_e2e_bot"
$env:E9X_TELEGRAM_WEBHOOK_SECRET = "e9x_telegram_webhook_secret_local_2026"

$appProc = Start-Process -FilePath $javaExe -ArgumentList "-Xmx1024m -jar `"$jarPath`"" -WindowStyle Hidden -PassThru -RedirectStandardOutput "$runtime\app.out.log" -RedirectStandardError "$runtime\app.err.log"
$procs += $appProc

# 6. Caddy Reverse Proxy Front Door (:8080 HTTP + :80 HTTP + :443 HTTPS + :8443 HTTPS)
Write-Host "[6/6] Đang khởi động Caddy Front Door (http://localhost:8080 & https://localhost & https://localhost:8443)..."
$env:XDG_DATA_HOME = Join-Path $runtime "caddy-data"
$env:XDG_CONFIG_HOME = Join-Path $runtime "caddy-config"
$procs += Start-Process -FilePath $caddyExe -ArgumentList "run --config `"$repo\infra\Caddyfile.windows`"" -WindowStyle Hidden -PassThru -RedirectStandardOutput "$runtime\caddy.out.log" -RedirectStandardError "$runtime\caddy.err.log"

$procs | ForEach-Object { $_.Id } | Set-Content (Join-Path $runtime "pids.txt")

Write-Host "⏳ Đang chờ Backend sẵn sàng..."
$healthy = $false
for ($i = 0; $i -lt 60; $i++) {
  if ($appProc.HasExited) {
    Write-Host "❌ Spring Boot dừng sớm (mã lỗi $($appProc.ExitCode)). Xem log:" -ForegroundColor Red
    Get-Content "$runtime\app.err.log" -Tail 30 -ErrorAction SilentlyContinue
    exit 1
  }
  $res = curl.exe -s http://localhost:8080/actuator/health/readiness 2>$null
  if ($res -match '"UP"') {
    $healthy = $true
    break
  }
  Start-Sleep -Seconds 1
}

if (-not $healthy) {
  Write-Host "⚠️ Dịch vụ chưa phản hồi kịp sau 60s. Kiểm tra .local-runtime\app.out.log" -ForegroundColor Yellow
  exit 1
}

Write-Host ""
Write-Host "==============================================================================" -ForegroundColor Green
Write-Host "✅ HỆ THỐNG ENGLISH9X ĐÃ SẴN SÀNG! MỞ TRÌNH DUYỆT VÀO NGAY:" -ForegroundColor Green
Write-Host "==============================================================================" -ForegroundColor Green
Write-Host "  • Web App (Không cảnh báo SSL):  http://localhost:8080" -ForegroundColor Cyan
Write-Host "  • Web App (HTTPS chuẩn README):  https://localhost"
Write-Host "  • Web App (HTTPS cổng 8443):     https://localhost:8443"
Write-Host "  • Hộp thư xác thực (Mailpit):    http://localhost:8025"
Write-Host "------------------------------------------------------------------------------"
Write-Host "🔑 TÀI KHOẢN MẪU (Mật khẩu chung: Password123! — Hoặc bấm 1 chạm tại /login):"
Write-Host "  • Học viên (Đủ 6 chứng chỉ + AI): hocvien@english9x.vn"
Write-Host "  • Quản trị viên tối cao:          admin@english9x.vn"
Write-Host "  • Tác giả biên soạn 6 kỳ thi:     author@english9x.vn"
Write-Host "  • Giảng viên chấm bài 6 kỳ thi:   teacher@english9x.vn"
Write-Host "  • Trung tâm B2B VinaStar:         admin@vinastar.edu.vn"
Write-Host "=============================================================================="

if ($Foreground) {
  try {
    while ($true) { Start-Sleep -Seconds 10 }
  } finally {
    foreach ($p in $procs) {
      if ($p -and -not $p.HasExited) { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue }
    }
  }
}
