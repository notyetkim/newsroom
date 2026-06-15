// 뉴스클리핑 아카이브 - 정적 프론트엔드
// data/index.json(날짜 목록)과 data/<date>.json(하루치 기사)을 fetch 해서
// 섹션(단독·인터뷰·르포·주요 AI 기업·한국 AI 정책·한국 AI 산업·그 외) 단위로 렌더링한다.

// 섹션 정의 (위 → 아래 노출 순서)
// match(it): 해당 기사가 이 섹션에 속하는지. 형식(단독/인터뷰/르포)이 있으면
//            주제 섹션에서 떼어 형식 섹션으로 보낸다.
const SECTIONS = [
  { key: "kr-industry", label: "한국 AI 산업",  icon: "🏭", match: (it) => !it.format && it.section === "한국산업" },
  { key: "kr-policy",   label: "한국 AI 정책",  icon: "🏛️", match: (it) => !it.format && it.section === "한국정책" },
  { key: "intl-industry", label: "해외 AI 산업", icon: "🏢", grouped: true,
    match: (it) => !it.format && it.section === "해외산업" },
  { key: "intl-policy", label: "해외 AI 정책",  icon: "🌐", match: (it) => !it.format && it.section === "해외정책" },
  { key: "scoop",       label: "단독",          icon: "🔴", match: (it) => it.format === "단독" },
  { key: "interview",   label: "인터뷰",        icon: "🎙️", match: (it) => it.format === "인터뷰" },
  { key: "report",      label: "르포",          icon: "📍", match: (it) => it.format === "르포" },
  { key: "etc",         label: "그 외",         icon: "🗂️",
    match: (it) => !it.format && (!it.section || it.section === "기타") },
];

// 해외 AI 산업 섹션의 회사 노출 순서(나머지는 뒤에 자동 추가)
const COMPANY_ORDER = [
  "구글", "OpenAI", "앤트로픽", "구글 딥마인드", "구글 클라우드",
  "마이크로소프트", "AWS", "엔비디아", "메타", "깃허브", "세일즈포스",
];

const state = {
  dates: [],          // [{date, count}]
  currentDate: null,
  currentItems: [],   // 선택 날짜의 기사 배열
  section: "all",     // 현재 필터 섹션 key ("all" = 전체)
  query: "",
};

const els = {
  dateList: document.getElementById("date-list"),
  articles: document.getElementById("articles"),
  dayMeta: document.getElementById("day-meta"),
  search: document.getElementById("search-box"),
  filters: document.getElementById("keyword-filters"),
};

init();

async function init() {
  renderFilters();
  bindEvents();
  try {
    const res = await fetch("data/index.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(`index.json ${res.status}`);
    const dates = await res.json();
    state.dates = dates.slice().sort((a, b) => b.date.localeCompare(a.date));
  } catch (err) {
    const isFile = location.protocol === "file:";
    els.dateList.innerHTML = `<p class="muted">데이터를 불러오지 못했습니다.</p>`;
    if (isFile) {
      els.articles.innerHTML = `<div class="empty-state">
        이 페이지는 <b>파일을 직접 열면</b> 데이터를 불러올 수 없습니다.<br /><br />
        폴더의 <b>「뉴스클리핑-열기.bat」</b> 를 더블클릭해<br />
        <code>http://localhost:8000</code> 으로 열어 주세요.
      </div>`;
    } else {
      els.articles.innerHTML = `<div class="empty-state">아직 수집된 기사가 없습니다.<br />수집 스크립트를 실행하면 여기에 표시됩니다.</div>`;
    }
    return;
  }

  renderDateList();

  if (state.dates.length > 0) {
    selectDate(state.dates[0].date);
  } else {
    els.dateList.innerHTML = `<p class="muted">아직 수집된 날짜가 없습니다.</p>`;
    els.articles.innerHTML = `<div class="empty-state">아직 수집된 기사가 없습니다.</div>`;
  }
}

// 섹션 필터 칩을 동적으로 생성
function renderFilters() {
  els.filters.innerHTML = "";
  const all = document.createElement("button");
  all.className = "chip active";
  all.dataset.section = "all";
  all.textContent = "전체";
  els.filters.appendChild(all);

  for (const s of SECTIONS) {
    const btn = document.createElement("button");
    btn.className = `chip chip-${s.key}`;
    btn.dataset.section = s.key;
    btn.textContent = s.label;
    els.filters.appendChild(btn);
  }
}

function bindEvents() {
  els.filters.addEventListener("click", (e) => {
    const btn = e.target.closest(".chip");
    if (!btn) return;
    state.section = btn.dataset.section;
    [...els.filters.querySelectorAll(".chip")].forEach((c) =>
      c.classList.toggle("active", c === btn)
    );
    renderArticles();
  });

  els.search.addEventListener("input", (e) => {
    state.query = e.target.value.trim().toLowerCase();
    renderArticles();
  });
}

function renderDateList() {
  els.dateList.innerHTML = "";
  for (const d of state.dates) {
    const btn = document.createElement("button");
    btn.className = "date-item";
    btn.dataset.date = d.date;
    btn.innerHTML = `<span>${formatDate(d.date)}</span><span class="count">${d.count}</span>`;
    btn.addEventListener("click", () => selectDate(d.date));
    els.dateList.appendChild(btn);
  }
}

async function selectDate(date) {
  state.currentDate = date;
  [...els.dateList.querySelectorAll(".date-item")].forEach((el) =>
    el.classList.toggle("active", el.dataset.date === date)
  );

  els.articles.innerHTML = `<p class="muted">불러오는 중…</p>`;
  try {
    const res = await fetch(`data/${date}.json`, { cache: "no-cache" });
    if (!res.ok) throw new Error(`${date}.json ${res.status}`);
    const day = await res.json();
    state.currentItems = Array.isArray(day.items) ? day.items : [];
    els.dayMeta.textContent = `${formatDate(date)} · 총 ${state.currentItems.length}건` +
      (day.generatedAt ? ` · 수집 ${formatTime(day.generatedAt)}` : "");
  } catch (err) {
    state.currentItems = [];
    els.dayMeta.textContent = "";
    els.articles.innerHTML = `<div class="empty-state">해당 날짜 데이터를 불러오지 못했습니다.</div>`;
    return;
  }
  renderArticles();
}

function renderArticles() {
  let items = state.currentItems;

  if (state.query) {
    items = items.filter((it) =>
      (it.title || "").toLowerCase().includes(state.query) ||
      (it.summary || "").toLowerCase().includes(state.query) ||
      (it.company || "").toLowerCase().includes(state.query)
    );
  }

  // 현재 필터에 해당하는 섹션만
  const visible = state.section === "all"
    ? SECTIONS
    : SECTIONS.filter((s) => s.key === state.section);

  els.articles.innerHTML = "";
  let shown = 0;

  for (const s of visible) {
    const group = items.filter((it) => s.match(it));
    if (group.length === 0) continue;
    shown += group.length;

    const section = document.createElement("section");
    section.className = `kw-section sec-${s.key}`;
    section.innerHTML = `
      <h2 class="kw-heading">
        <span class="kw-dot"></span>${s.icon} ${s.label}
        <span class="kw-count">${group.length}건</span>
      </h2>`;

    if (s.grouped) {
      // 회사별 하위 그룹
      const companies = groupByCompany(group);
      for (const { company, list } of companies) {
        const sub = document.createElement("div");
        sub.className = "company-group";
        sub.innerHTML = `<h3 class="company-heading">${escapeHtml(company)}<span class="company-count">${list.length}</span></h3>`;
        const cards = document.createElement("div");
        cards.className = "cards";
        for (const it of list) cards.appendChild(renderCard(it));
        sub.appendChild(cards);
        section.appendChild(sub);
      }
    } else {
      const cards = document.createElement("div");
      cards.className = "cards";
      for (const it of group) cards.appendChild(renderCard(it));
      section.appendChild(cards);
    }

    els.articles.appendChild(section);
  }

  if (shown === 0) {
    els.articles.innerHTML = `<div class="empty-state">조건에 맞는 기사가 없습니다.</div>`;
  }
}

// 회사 묶음을 COMPANY_ORDER 순서로 정렬해 반환
function groupByCompany(items) {
  const map = new Map();
  for (const it of items) {
    const c = it.company || "기타 기업";
    if (!map.has(c)) map.set(c, []);
    map.get(c).push(it);
  }
  const ordered = [];
  for (const c of COMPANY_ORDER) {
    if (map.has(c)) { ordered.push({ company: c, list: map.get(c) }); map.delete(c); }
  }
  for (const [company, list] of map) ordered.push({ company, list });
  return ordered;
}

function renderCard(it) {
  const card = document.createElement("article");
  card.className = "card";
  const region = it.region === "overseas" ? "해외" : "국내";
  const regionClass = it.region === "overseas" ? "overseas" : "domestic";

  const tags = [];
  if (it.format) {
    const fmtClass = { "단독": "scoop", "인터뷰": "interview", "르포": "report" }[it.format] || "etc";
    tags.push(`<span class="tag tag-format fmt-${fmtClass}">${escapeHtml(it.format)}</span>`);
  }
  if (it.company) {
    tags.push(`<span class="tag tag-company">${escapeHtml(it.company)}</span>`);
  }
  if (it.keyword) {
    tags.push(`<span class="tag tag-kw kw-${it.keyword}">${escapeHtml(it.keyword)}</span>`);
  }

  card.innerHTML = `
    ${tags.length ? `<div class="card-tags">${tags.join("")}</div>` : ""}
    <h3 class="card-title">
      <a href="${escapeAttr(it.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(it.title)}</a>
    </h3>
    <p class="card-summary">${escapeHtml(it.summary || "")}</p>
    <div class="card-meta">
      <span class="badge ${regionClass}">${region}</span>
      <span class="source">${escapeHtml(it.source || "출처 미상")}</span>
      ${it.publishedAt ? `<span>· ${escapeHtml(it.publishedAt)}</span>` : ""}
    </div>`;
  return card;
}

// --- 유틸 ---
function formatDate(iso) {
  const [y, m, d] = iso.split("-");
  return `${y}.${m}.${d}`;
}
function formatTime(iso) {
  try {
    const t = iso.split("T")[1] || "";
    return t.slice(0, 5);
  } catch { return ""; }
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
}
function escapeAttr(s) {
  return escapeHtml(s);
}
