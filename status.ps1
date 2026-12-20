# ==============================================================================
# English9x (Windows Native): Kiểm tra trạng thái dịch vụ & dữ liệu 6 chứng chỉ
# Cách dùng: .\status.ps1
# ==============================================================================
$scoop = Join-Path $HOME "scoop\apps"
$psql = if (Test-Path "$scoop\postgresql\current\bin\psql.exe") { "$scoop\postgresql\current\bin\psql.exe" } else { "psql" }

Write-Host "=== 1. TRẠNG THÁI CÁC CỔNG DỊCH VỤ ===" -ForegroundColor Cyan
$checks = @(
  @{ Name = "Web App HTTP (Không cảnh báo SSL)"; Url = "http://localhost:8080/actuator/health" },
  @{ Name = "Web App HTTPS (:443)"; Url = "https://localhost/actuator/health" },
  @{ Name = "Web App HTTPS (:8443)"; Url = "https://localhost:8443/actuator/health" },
  @{ Name = "S3 Media Server (:9000)"; Url = "http://127.0.0.1:9000/minio/health/live" },
  @{ Name = "Mailpit Web UI (:8025)"; Url = "http://127.0.0.1:8025" },
  @{ Name = "AI Grader Engine (:8082)"; Url = "http://127.0.0.1:8082/__health" }
)
foreach ($c in $checks) {
  $code = curl.exe -sk -o NUL -w "%{http_code}" $c.Url 2>$null
  $ok = ($code -eq "200")
  $mark = if ($ok) { "✅ ONLINE (200)" } else { "❌ OFFLINE ($code)" }
  Write-Host ("  {0,-38} : {1}" -f $c.Name, $mark)
}

Write-Host "`n=== 2. THỐNG KÊ KHOÁ HỌC & ĐỀ THI CẢ 6 CHỨNG CHỈ ===" -ForegroundColor Cyan
& $psql -U postgres -d e9x -h 127.0.0.1 -c "SELECT c.exam_code, c.code, cv.title, (SELECT COUNT(*) FROM test_versions tv WHERE tv.exam_code = c.exam_code AND tv.status = 'PUBLISHED' AND tv.owner_org_id IS NULL) AS published_exams FROM courses c JOIN course_versions cv ON cv.course_id = c.id AND cv.status = 'PUBLISHED' WHERE c.owner_org_id IS NULL ORDER BY c.exam_code;"
