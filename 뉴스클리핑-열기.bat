@echo off
chcp 65001 >nul
rem 뉴스클리핑 사이트 열기: 로컬 서버를 켜고 브라우저를 연다.
cd /d "%~dp0"

echo 뉴스클리핑 서버를 시작합니다...
start "news-clipping-server" /min powershell -ExecutionPolicy Bypass -WindowStyle Minimized -File "%~dp0serve.ps1"

rem 서버가 뜰 때까지 잠깐 대기
timeout /t 2 /nobreak >nul

echo 브라우저를 엽니다: http://localhost:8000
start "" "http://localhost:8000"

echo.
echo 사이트를 닫으려면 작업표시줄의 최소화된 PowerShell 창을 닫으세요.
timeout /t 3 /nobreak >nul
