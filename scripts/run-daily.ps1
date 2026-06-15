# 매일 자동 실행되는 뉴스 수집 래퍼 (Windows 작업 스케줄러가 호출)
# Claude Code를 헤드리스(-p)로 실행해 clip-news.md 지침대로 오늘 기사를 수집/갱신한다.
# 필요한 도구만 허용하므로 전체 권한 우회는 사용하지 않는다.

$ErrorActionPreference = "Stop"
$proj   = "C:\Users\zdnet\news-clipping"
$claude = "C:\Users\zdnet\.local\bin\claude.exe"
$log    = Join-Path $proj "scripts\clip-log.txt"

Set-Location $proj

$prompt = @'
scripts/clip-news.md 파일을 읽고 그 지침을 그대로 수행하라.
오늘(KST) 날짜 기사를 인공지능/클라우드/에이전트 키워드로 수집해
data/<오늘날짜>.json 을 작성하고 data/index.json 을 갱신하라.
실제 검색에서 얻은 URL만 사용하고, 끝나면 수집 건수만 한 줄로 요약하라.
'@

"`n===== $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') 수집 시작 =====" | Out-File -FilePath $log -Append -Encoding utf8

# $null 을 stdin 으로 흘려보내 claude 가 stdin 입력을 3초 기다리지 않게 한다
$null | & $claude -p $prompt `
  --allowedTools Read Write Edit Glob WebSearch WebFetch `
  --add-dir $proj *>> $log

"===== $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') 수집 종료 (exit $LASTEXITCODE) =====" | Out-File -FilePath $log -Append -Encoding utf8

# ---- GitHub Pages 자동 반영 (수집 결과를 커밋·푸시) ----
$git = "C:\Program Files\Git\cmd\git.exe"
"----- $(Get-Date -Format 'HH:mm:ss') GitHub 반영 시작 -----" | Out-File -FilePath $log -Append -Encoding utf8
try {
  & $git add data/ *>> $log
  $changes = & $git status --porcelain data/
  if ($changes) {
    & $git commit -m "데일리 뉴스클리핑 자동 갱신 $(Get-Date -Format 'yyyy-MM-dd')" *>> $log
    & $git push origin main *>> $log
    "----- GitHub push 완료 (사이트 자동 갱신) -----" | Out-File -FilePath $log -Append -Encoding utf8
  } else {
    "----- data 변경 없음, push 생략 -----" | Out-File -FilePath $log -Append -Encoding utf8
  }
} catch {
  "----- git 반영 오류: $($_.Exception.Message) -----" | Out-File -FilePath $log -Append -Encoding utf8
}
