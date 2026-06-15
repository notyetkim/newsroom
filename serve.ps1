# 로컬 미리보기 서버
# 사용: 이 폴더에서  powershell -ExecutionPolicy Bypass -File serve.ps1
# 브라우저에서 http://localhost:8000 접속
# (fetch가 file:// 에서 막히므로 로컬 확인은 반드시 이 서버를 통해서 한다)

$port = 8000
$root = $PSScriptRoot

Write-Host "뉴스클리핑 로컬 서버 시작: http://localhost:$port" -ForegroundColor Green
Write-Host "중지하려면 Ctrl+C" -ForegroundColor DarkGray

# 실제 설치된 Python이 있으면 가장 간단 (Microsoft Store 스텁 python.exe는 제외)
$python = Get-Command python -ErrorAction SilentlyContinue
if ($python -and ($python.Source -notlike "*WindowsApps*")) {
  Set-Location $root
  python -m http.server $port
  return
}

# 그 외에는 .NET HttpListener 기반 간이 서버 (의존성 없음, localhost는 권한 불필요)
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
$listener.Start()

$mime = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
}

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $path = $ctx.Request.Url.LocalPath.TrimStart("/")
    if ([string]::IsNullOrEmpty($path)) { $path = "index.html" }
    $file = Join-Path $root $path

    if (Test-Path $file -PathType Leaf) {
      $ext = [System.IO.Path]::GetExtension($file)
      $type = $mime[$ext]
      if (-not $type) { $type = "application/octet-stream" }
      $bytes = [System.IO.File]::ReadAllBytes($file)
      $ctx.Response.ContentType = $type
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
      $ctx.Response.StatusCode = 404
      $msg = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found: $path")
      $ctx.Response.OutputStream.Write($msg, 0, $msg.Length)
    }
    $ctx.Response.Close()
  }
} finally {
  $listener.Stop()
}
