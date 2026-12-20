# ==============================================================================
# English9x (Windows Native): Dừng toàn bộ dịch vụ đang chạy
# Cách dùng: .\stop.ps1 [-IncludePostgres]
# ==============================================================================
param([switch]$IncludePostgres)

$repo = Split-Path -Parent $MyInvocation.MyCommand.Path
$pidFile = Join-Path $repo ".local-runtime\pids.txt"

if (Test-Path $pidFile) {
  Get-Content $pidFile | ForEach-Object {
    $id = [int]$_
    if ($id -gt 4) { Stop-Process -Id $id -Force -ErrorAction SilentlyContinue }
  }
  Remove-Item $pidFile -Force -ErrorAction SilentlyContinue
}

$ports = @(80, 443, 8080, 8443, 18080, 9000, 8082, 8083, 18081, 8025)
if ($IncludePostgres) { $ports += 5432 }

foreach ($port in $ports) {
  $conns = Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue
  foreach ($c in $conns) {
    if ($c.OwningProcess -gt 4) {
      Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue
    }
  }
}

Write-Host "✅ Đã dừng sạch các dịch vụ English9x." -ForegroundColor Green
