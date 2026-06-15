# 데일리 뉴스클리핑 🗞️

**인공지능 · 클라우드 · 에이전트** 세 키워드 관련 기사를 매일 자동 수집해 날짜별로 쌓아 보여주는 정적 아카이브 사이트.

## 구성
```
news-clipping/
├─ index.html        # 메인 페이지
├─ styles.css        # 스타일 (다크/라이트 자동)
├─ app.js            # 데이터 로드·렌더링
├─ data/
│  ├─ index.json     # 수집된 날짜 목록 [{date, count}]
│  └─ YYYY-MM-DD.json # 하루치 기사
├─ scripts/
│  └─ clip-news.md   # 매일 실행하는 수집 지침(프롬프트)
└─ serve.ps1         # 로컬 미리보기 서버
```

## 로컬에서 보기
`fetch`는 `file://`에서 막히므로 **로컬 서버**로 열어야 한다.

```powershell
# news-clipping 폴더에서
powershell -ExecutionPolicy Bypass -File serve.ps1
```
→ 브라우저에서 http://localhost:8000 접속.

(Python이 있으면 자동으로 `python -m http.server` 사용, 없으면 PowerShell 내장 서버로 동작.)

## 매일 기사 수집하기

### 수동 실행
Claude Code에서:
```
news-clipping/scripts/clip-news.md 를 읽고 그대로 수행해서 오늘 기사를 수집하고 사이트 데이터를 갱신해줘.
```
→ `data/<오늘날짜>.json` 생성 + `data/index.json` 갱신.

### 자동(매일) 실행
`schedule` 스킬로 매일 아침 실행되는 루틴을 등록한다. 예:
```
/schedule
매일 오전 8시(KST)에 news-clipping/scripts/clip-news.md 를 읽고 그대로 수행해 사이트 데이터를 갱신하라.
```

## 배포 (선택)
GitHub Pages로 무료 배포 가능:
1. 이 폴더를 GitHub 저장소로 push.
2. 저장소 Settings → Pages → 브랜치를 `main` / root 로 지정.
3. 발급된 URL이 공개 사이트가 된다. 이후 매일 데이터 갱신분을 push 하면 자동 반영.

## 데이터 형식
`data/<date>.json`:
```json
{
  "date": "2026-06-08",
  "generatedAt": "2026-06-08T08:00:00+09:00",
  "items": [
    {
      "title": "기사 제목",
      "url": "https://...",
      "source": "매체명",
      "keyword": "인공지능",
      "region": "domestic",
      "summary": "2~3문장 요약",
      "publishedAt": "2026-06-08"
    }
  ]
}
```
- `keyword`: `인공지능` | `클라우드` | `에이전트`
- `region`: `domestic`(국내) | `overseas`(해외)
