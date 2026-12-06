import { DEMO_USER, campaign as campaignSeed, offers, transactions } from "./src/data.js";
import { buildPreferenceProfile, predictDemand, rankOffers } from "./src/engine.js";

const app = document.querySelector("#app");
const toast = document.querySelector("#toast");
const caption = document.querySelector("#demo-caption");
const demoCursor = document.querySelector("#demo-cursor");
const isAutoDemo = new URLSearchParams(location.search).get("autoplay") === "1";

const initialState = () => ({
  mode: "consumer",
  screen: "login",
  activeNav: "home",
  analysisReady: false,
  couponUsed: false,
  selectedOffer: null,
  compareIds: ["ramen-b", "ramen-c"],
  totalSavings: 0,
  weeklySavings: 10000,
  campaign: { ...campaignSeed },
});

let state = initialState();
const profile = buildPreferenceProfile(transactions);
const demands = predictDemand(transactions);
const rankedOffers = rankOffers(transactions, offers);

const icon = (name, className = "") => `<svg class="icon ${className}" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
const money = (value) => `${value.toLocaleString("ko-KR")}원`;

function render() {
  document.body.dataset.screen = state.screen;
  if (state.screen === "login") return renderLogin();
  if (state.screen === "sync") return renderSync();
  if (state.screen === "closing") return renderClosing();
  if (state.mode === "business") return renderBusiness();
  renderConsumer();
}

function renderLogin() {
  app.innerHTML = `
    <section class="phone-shell login-shell">
      <div class="login-top">
        <div class="brand-mark">F</div>
        <div class="brand brand-large">FindMe</div>
        <p>혜택을 찾지 마세요.<br><strong>가장 좋은 혜택이 먼저 찾아옵니다.</strong></p>
      </div>
      <form id="login-form" class="login-form">
        <label>이메일<input id="email" type="email" value="${DEMO_USER.email}" autocomplete="username" /></label>
        <label>비밀번호<input id="password" type="password" value="demo1234" autocomplete="current-password" /></label>
        <div class="login-options"><label class="check-row"><input type="checkbox" checked /> 로그인 유지</label><button type="button" class="text-button">비밀번호 찾기</button></div>
        <button id="login-button" class="primary-button" type="submit">데모 계정으로 시작하기</button>
      </form>
      <div class="login-proof">${icon("shield")} 실제 개인정보 없이 안전한 모의 데이터로 체험합니다</div>
      <div class="login-visual">
        <span>AI 수요 예측</span><i></i><span>혜택 역제안</span><i></i><span>절약 성과</span>
      </div>
    </section>`;
  document.querySelector("#login-form").addEventListener("submit", (event) => {
    event.preventDefault();
    startAnalysis();
  });
}

function renderSync() {
  app.innerHTML = `
    <section class="phone-shell sync-shell">
      <header class="minimal-header"><div class="brand">FindMe</div><span class="demo-pill">DEMO</span></header>
      <div class="sync-content">
        <div class="ai-orbit"><div class="orbit-dot dot-a"></div><div class="orbit-dot dot-b"></div><div class="brain">${icon("spark")}</div></div>
        <p class="eyebrow">FINDME ENGINE</p>
        <h1>소비 기록에서<br>다음 수요를 찾고 있어요</h1>
        <p class="muted">가상의 결제·방문 기록 14건을 분석합니다.</p>
        <div class="progress-card">
          <div class="progress-row"><span id="progress-label">소비 기록 정규화</span><strong id="progress-number">18%</strong></div>
          <div class="progress-track"><div id="progress-bar" class="progress-bar" style="width:18%"></div></div>
          <div id="sync-steps" class="sync-steps">
            <span class="active">${icon("check")} 데이터 통합</span>
            <span>${icon("spark")} 선호 분석</span>
            <span>${icon("clock")} 수요 예측</span>
            <span>${icon("ticket")} 혜택 매칭</span>
          </div>
        </div>
      </div>
    </section>`;
}

function startAnalysis() {
  state.screen = "sync";
  render();
  const sequence = [
    [18, "소비 기록 정규화"],
    [42, "반복 소비 패턴 분석"],
    [71, "다음 7일 수요 예측"],
    [92, "혜택 조건 검증"],
    [100, "맞춤 혜택 매칭 완료"],
  ];
  sequence.forEach(([value, label], index) => {
    setTimeout(() => {
      const bar = document.querySelector("#progress-bar");
      if (!bar) return;
      bar.style.width = `${value}%`;
      document.querySelector("#progress-number").textContent = `${value}%`;
      document.querySelector("#progress-label").textContent = label;
      [...document.querySelectorAll("#sync-steps span")].forEach((step, stepIndex) => step.classList.toggle("active", stepIndex <= Math.min(index, 3)));
    }, index * 720);
  });
  setTimeout(() => {
    state.analysisReady = true;
    state.screen = "home";
    state.activeNav = "home";
    render();
  }, 4100);
}

function consumerHeader() {
  return `<header class="app-header">
    <div><div class="brand">FindMe</div><p class="header-date">12월 6일 일요일</p></div>
    <div class="header-actions"><span class="demo-pill">DEMO</span><button class="avatar" data-action="profile" aria-label="프로필">민</button></div>
  </header>`;
}

function bottomNav() {
  const items = [
    ["home", "home", "홈"], ["taste", "spark", "내 취향"], ["offers", "ticket", "혜택"], ["report", "chart", "리포트"], ["profile", "user", "MY"],
  ];
  return `<nav class="bottom-nav">${items.map(([key, ico, label]) => `<button data-nav="${key}" class="${state.activeNav === key ? "active" : ""}">${icon(ico)}<span>${label}</span></button>`).join("")}</nav>`;
}

function renderConsumer() {
  const screens = {
    home: homeScreen,
    taste: tasteScreen,
    forecast: forecastScreen,
    offers: offersScreen,
    compare: compareScreen,
    offerDetail: offerDetailScreen,
    success: successScreen,
    report: reportScreen,
    profile: profileScreen,
  };
  const view = screens[state.screen] || homeScreen;
  app.innerHTML = `<section class="phone-shell app-shell">${consumerHeader()}<div class="screen-content" id="screen-content">${view()}</div>${bottomNav()}</section><div id="modal-root"></div>`;
  bindActions();
}

function homeScreen() {
  return `
    <section class="hello-block"><div><p class="eyebrow">GOOD EVENING</p><h1>${DEMO_USER.name}님, 다음 소비 전에<br><em>10,000원</em>을 아낄 수 있어요</h1></div><div class="ai-badge">${icon("spark")}<span>AI</span></div></section>
    <article class="hero-card" data-demo="weekly-saving">
      <div class="hero-card-top"><span>이번 주 예상 절약</span><span class="live-badge"><i></i>맞춤 혜택 3개</span></div>
      <strong>${money(state.couponUsed ? 10000 : state.weeklySavings)}</strong>
      <div class="saving-parts"><span><i style="--w:10%"></i>커피 <b>1,000원</b></span><span><i style="--w:40%"></i>라멘 <b>4,000원</b></span><span><i style="--w:50%"></i>영화 <b>5,000원</b></span></div>
    </article>
    <div class="section-title"><div><p class="eyebrow">NEXT 7 DAYS</p><h2>다가오는 소비</h2></div><button class="text-button" data-action="forecast">예측 전체보기</button></div>
    <div class="forecast-strip" data-demo="forecast-strip">
      ${demands.map((d, i) => `<button class="forecast-mini ${i === 0 ? "featured" : ""}" data-action="forecast"><span class="forecast-day">${["FRI", "MON", "SAT"][i]}</span><div class="mini-icon">${icon(i === 0 ? "clock" : i === 1 ? "spark" : "ticket")}</div><strong>${d.label}</strong><span>${d.time}</span><b>${d.confidence}%</b></button>`).join("")}
    </div>
    <div class="section-title compact"><div><p class="eyebrow">BEST MATCH</p><h2>오늘의 맞춤 혜택</h2></div><button class="text-button" data-nav="offers">모두 보기</button></div>
    ${offerCard(rankedOffers[0], true)}
    <div class="privacy-note">${icon("shield")} 기업에는 개인의 원본 소비 기록이 공유되지 않습니다.</div>`;
}

function tasteScreen() {
  const top = profile.slice(0, 4);
  return `
    <div class="page-heading"><p class="eyebrow">MY TASTE</p><h1>취향은 한 번이 아니라<br><em>반복 행동</em>으로 읽어요</h1><p>최근 5주 소비 기록을 기반으로 분석했어요.</p></div>
    <article class="taste-score-card" data-demo="taste-score">
      <div><span class="score-ring" style="--score:94"><strong>94</strong><small>취향 점수</small></span></div>
      <div><p class="eyebrow">TOP PATTERN</p><h2>금요일엔 라멘</h2><p>최근 5주 중 5주 방문<br>평균 만족도 4.9</p><span class="confidence">매우 확실해요</span></div>
    </article>
    <div class="section-title"><h2>선호 카테고리</h2><span class="updated">방금 업데이트</span></div>
    <article class="card bars-card">${top.map((item, i) => `<div class="bar-row"><span>${item.key}</span><div><i style="width:${Math.max(48, item.preference)}%"></i></div><strong>${item.preference}</strong></div>`).join("")}</article>
    <div class="section-title"><h2>시간대별 소비 패턴</h2></div>
    <div class="pattern-grid"><article><span>평일 08:00</span><strong>모닝 커피</strong><small>5회 반복</small></article><article><span>금요일 19:00</span><strong>라멘</strong><small>5회 반복</small></article><article><span>주말 오후</span><strong>영화</strong><small>월 1회</small></article></div>
    <button class="wide-link" data-action="forecast">${icon("spark")} AI가 예측한 다음 소비 보기 ${icon("chevron")}</button>`;
}

function forecastScreen() {
  return `
    <div class="back-heading"><button data-nav="home" aria-label="뒤로">‹</button><div><p class="eyebrow">AI FORECAST</p><h1>다음 7일 소비 예측</h1></div></div>
    <article class="forecast-hero" data-demo="forecast-detail"><div class="forecast-orb">${icon("spark")}</div><p>다음 소비 가능성이 가장 높은 순간</p><h2>12월 11일 금요일<br>오후 7시, <em>라멘</em></h2><div class="forecast-confidence"><span style="width:94%"></span></div><strong>예측 신뢰도 94%</strong></article>
    <div class="reason-box"><p class="eyebrow">WHY THIS?</p><h3>이렇게 예측했어요</h3><ul><li>${icon("check")} 최근 5주 동안 금요일마다 라멘을 구매했어요.</li><li>${icon("check")} 평균 결제 시간은 오후 7시 18분이에요.</li><li>${icon("check")} 해당 카테고리 만족도는 평균 4.9점이에요.</li></ul></div>
    <div class="section-title"><h2>이 수요에 도착한 제안</h2><span class="offer-count">2개 기업</span></div>
    ${rankedOffers.filter((o) => o.subcategory === "라멘").map((o) => offerCard(o)).join("")}
    <button class="primary-button" data-nav="offers">맞춤 혜택 비교하기</button>`;
}

function offerCard(offer, primary = false) {
  return `<article class="offer-card ${primary ? "primary-offer" : ""}" data-offer="${offer.id}" data-demo="${primary ? "best-offer" : "offer-card"}">
    <div class="offer-logo" style="--offer-color:${offer.color}">${offer.brand.slice(0, 1)}</div>
    <div class="offer-copy"><div><span class="match-badge">${offer.score}% MATCH</span><span class="distance">${offer.distanceKm}km</span></div><h3>${offer.title}</h3><p>${offer.brand} · ${offer.expires}까지</p><span class="reason-chip">${offer.subcategory === "라멘" ? "매주 금요일 반복 소비" : "소비 패턴과 조건 일치"}</span></div>
    <button class="round-button" data-offer-open="${offer.id}" aria-label="혜택 상세">${icon("chevron")}</button>
  </article>`;
}

function offersScreen() {
  return `
    <div class="page-heading offers-heading"><p class="eyebrow">OFFERS FOR YOU</p><h1>혜택을 찾지 않아도<br><em>기업이 먼저 제안했어요</em></h1><p>예상 소비와 실제 이용 조건을 모두 확인했어요.</p></div>
    <div class="offer-tabs"><button class="active">전체 4</button><button>외식 2</button><button>카페 1</button><button>문화 1</button></div>
    <article class="match-summary">${icon("spark")}<div><strong>사용 가능한 혜택만 모았어요</strong><span>최소 결제금액·거리·유효기간 조건 검증 완료</span></div><span class="verified">검증됨</span></article>
    <div class="offer-list" data-demo="offer-list">${rankedOffers.map((offer) => offerCard(offer)).join("")}</div>
    <div class="sticky-action"><label><input id="compare-check" type="checkbox" checked /> 상위 라멘 혜택 2개 선택</label><button id="compare-button" class="primary-button">혜택 비교하기</button></div>`;
}

function compareScreen() {
  const selected = rankedOffers.filter((offer) => state.compareIds.includes(offer.id));
  return `
    <div class="back-heading"><button data-nav="offers" aria-label="뒤로">‹</button><div><p class="eyebrow">SMART COMPARISON</p><h1>어떤 혜택이 더 좋을까요?</h1></div></div>
    <p class="comparison-lead">할인율보다 <strong>실제로 쓸 수 있는 혜택</strong>을 우선했어요.</p>
    <div class="compare-grid" data-demo="compare-grid">
      ${selected.map((offer, i) => `<article class="compare-card ${i === 0 ? "winner" : ""}">${i === 0 ? `<span class="winner-label">FINDME PICK</span>` : ""}<div class="offer-logo" style="--offer-color:${offer.color}">${offer.brand.slice(0, 1)}</div><h3>${offer.brand}</h3><strong>${money(offer.discount)} 할인</strong><p>${offer.title}</p><dl><div><dt>예상 결제</dt><dd>${money(13000 - offer.discount)}</dd></div><div><dt>이동 거리</dt><dd>${offer.distanceKm}km</dd></div><div><dt>최소 결제</dt><dd>${money(offer.minSpend)}</dd></div><div><dt>추천 점수</dt><dd class="score">${offer.score}점</dd></div></dl><button data-offer-open="${offer.id}" class="${i === 0 ? "primary-button" : "secondary-button"}">${i === 0 ? "이 혜택 선택" : "상세 보기"}</button></article>`).join("")}
    </div>
    <article class="explain-card">${icon("spark")}<div><strong>왜 멘야 하루가 1위인가요?</strong><p>할인액이 더 크고, 평소 방문하던 매장이며, 금요일 수요 예측과 정확히 일치해요.</p></div></article>
    <div class="condition-checks"><span>${icon("check")} 유효기간</span><span>${icon("check")} 최소금액</span><span>${icon("check")} 거리</span><span>${icon("check")} 사용 자격</span></div>`;
}

function offerDetailScreen() {
  const offer = state.selectedOffer || rankedOffers[0];
  return `
    <div class="back-heading"><button data-action="back-to-offers" aria-label="뒤로">‹</button><div><p class="eyebrow">OFFER DETAIL</p><h1>${offer.brand}</h1></div></div>
    <article class="coupon-ticket" data-demo="coupon-ticket">
      <div class="ticket-top"><span class="offer-logo large" style="--offer-color:${offer.color}">${offer.brand.slice(0, 1)}</span><span class="match-badge">${offer.score}% MATCH</span></div>
      <p>금요일 저녁을 위한 맞춤 혜택</p><h2>${money(offer.discount)}<small> 즉시 할인</small></h2><div class="ticket-cut"></div><div class="ticket-code">FINDME · 1211 · RAMEN</div>
    </article>
    <article class="recommendation-reason"><p class="eyebrow">추천 이유</p><h3>“최근 5주 동안 금요일마다<br>라멘을 구매하셨어요.”</h3><div><span>${icon("clock")} 금요일 19시</span><span>${icon("pin")} 현재 위치 0.4km</span><span>${icon("spark")} 만족도 4.9</span></div></article>
    <div class="detail-list"><div><span>사용 조건</span><strong>${money(offer.minSpend)} 이상 결제</strong></div><div><span>유효 기간</span><strong>${offer.expires}까지</strong></div><div><span>예상 결제 금액</span><strong>${money(13000 - offer.discount)}</strong></div><div><span>개인정보</span><strong class="safe">원본 기록 비공개</strong></div></div>
    <button id="use-coupon" class="primary-button coral">${state.couponUsed ? "사용 완료" : `${money(offer.discount)} 할인받고 구매하기`}</button>
    <p class="fine-print">MVP 데모에서는 실제 결제 없이 구매 완료로 시뮬레이션합니다.</p>`;
}

function successScreen() {
  return `
    <section class="success-view" data-demo="success-view"><div class="success-ring">${icon("check")}</div><p class="eyebrow">PURCHASE COMPLETE</p><h1>혜택 사용 완료!</h1><p>멘야 하루에서<br><strong>4,000원</strong>을 절약했어요.</p>
      <article class="receipt-card"><div><span>기존 결제 예정액</span><del>13,000원</del></div><div><span>FindMe 혜택</span><strong>-4,000원</strong></div><hr><div class="total"><span>최종 결제액</span><strong>9,000원</strong></div></article>
      <article class="feedback-loop">${icon("spark")}<div><strong>FindMe Engine이 학습했어요</strong><span>라멘 선호도와 캠페인 전환 결과가 갱신됩니다.</span></div></article>
      <button class="primary-button" data-nav="report">업데이트된 리포트 보기</button>
    </section>`;
}

function reportScreen() {
  const saved = state.couponUsed ? 4000 : 0;
  return `
    <div class="page-heading"><p class="eyebrow">MY REPORT</p><h1>혜택이 실제 절약으로<br><em>연결됐어요</em></h1><p>12월 소비 리포트 · 12월 6일 기준</p></div>
    <div class="report-kpis" data-demo="report-kpis"><article><span>이번 달 절약</span><strong class="count-up">${money(saved)}</strong><small>${state.couponUsed ? "첫 혜택 사용 완료" : "혜택 사용 전"}</small></article><article><span>예상 추가 절약</span><strong>${money(state.couponUsed ? 6000 : 10000)}</strong><small>사용 가능 2개</small></article></div>
    <article class="card spending-card"><div class="section-title"><div><p class="eyebrow">MONTHLY SPEND</p><h2>카테고리별 지출</h2></div><strong>142,300원</strong></div><div class="donut-wrap"><div class="donut"><span><strong>14건</strong><small>소비 기록</small></span></div><div class="legend"><span><i class="c1"></i>외식 <b>48%</b></span><span><i class="c2"></i>카페 <b>27%</b></span><span><i class="c3"></i>문화 <b>18%</b></span><span><i class="c4"></i>기타 <b>7%</b></span></div></div></article>
    <div class="section-title"><h2>혜택 사용 내역</h2><span>1건</span></div>
    ${state.couponUsed ? `<article class="used-benefit"><span class="offer-logo" style="--offer-color:#ff6d5a">멘</span><div><strong>멘야 하루</strong><span>오늘 19:12 · 구매 확인</span></div><b>-4,000원</b></article>` : `<article class="empty-state">아직 사용한 혜택이 없어요.</article>`}
    <article class="impact-card"><div>${icon("target")}</div><p>FindMe가 기존 소비 선택은 유지하면서<br><strong>이번 달 지출을 2.8% 줄였어요.</strong></p></article>`;
}

function profileScreen() {
  return `
    <div class="page-heading"><p class="eyebrow">MY FINDME</p><h1>${DEMO_USER.name}님의 FindMe</h1><p>데이터와 알림을 직접 관리할 수 있어요.</p></div>
    <article class="profile-card"><span class="avatar large-avatar">민</span><div><strong>${DEMO_USER.name}</strong><span>${DEMO_USER.email}</span></div><span class="demo-pill">DEMO</span></article>
    <div class="settings-group"><h2>데이터 활용</h2><label><span>${icon("pin")} 위치 기록<small>방문 후보 식별에 사용</small></span><input type="checkbox" checked class="switch" /></label><label><span>${icon("spark")} 영수증·소비 분석<small>상품과 카테고리 분류</small></span><input type="checkbox" checked class="switch" /></label><label><span>${icon("shield")} 기업 보호 매칭<small>원본 기록을 공유하지 않음</small></span><input type="checkbox" checked class="switch" /></label></div>
    <article class="business-entry" data-demo="business-entry"><div>${icon("store")}</div><div><p class="eyebrow">BUSINESS DEMO</p><h3>기업용 캠페인 대시보드</h3><span>동일한 구매 이벤트가 기업 성과에 반영되는 모습을 확인하세요.</span></div><button id="business-mode">열기</button></article>
    <button class="reset-button" id="reset-demo">데모 데이터 초기화</button>`;
}

function renderBusiness() {
  const c = state.campaign;
  const conversion = Math.round((c.purchases / c.issued) * 1000) / 10;
  app.innerHTML = `<section class="phone-shell business-shell">
    <header class="business-header"><button id="consumer-mode">‹</button><div><span>FindMe for Business</span><strong>멘야 하루 강남점</strong></div><span class="demo-pill">DEMO</span></header>
    <div class="screen-content business-content">
      <div class="business-greeting"><p class="eyebrow">CAMPAIGN OVERVIEW</p><h1>구매할 가능성이 높은 고객에게<br><em>혜택이 도착하고 있어요</em></h1><span class="status-live"><i></i> 캠페인 정상 운영 중</span></div>
      <div class="business-kpis" data-demo="business-kpis"><article><span>수요 매칭</span><strong>${c.matched}</strong><small>잠재 고객</small></article><article><span>쿠폰 발급</span><strong>${c.issued}</strong><small>32.0% 수락</small></article><article class="accent"><span>구매 전환</span><strong>${c.purchases}</strong><small>${conversion}% 전환</small></article></div>
      <article class="campaign-card"><div class="campaign-top"><span class="campaign-icon">${icon("target")}</span><div><span class="status-chip">${c.status}</span><h2>${c.name}</h2><p>외식 · 라멘 선호 · 금요일 17-21시</p></div></div><div class="campaign-progress"><div><span>예산 사용</span><strong>${money(c.spent)} / ${money(c.budget)}</strong></div><div class="progress-track"><i style="width:${Math.round(c.spent / c.budget * 100)}%"></i></div></div><dl><div><dt>혜택</dt><dd>4,000원 할인</dd></div><div><dt>추천</dt><dd>128명</dd></div><div><dt>사용</dt><dd>${c.used}건</dd></div><div><dt>구매</dt><dd>${c.purchases}건</dd></div></dl></article>
      <div class="section-title"><h2>실시간 성과</h2><span>방금 업데이트</span></div>
      <article class="performance-card"><div class="performance-chart"><span style="height:34%"></span><span style="height:48%"></span><span style="height:43%"></span><span style="height:61%"></span><span style="height:70%"></span><span class="today" style="height:92%"></span></div><div class="performance-labels"><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span>오늘</span></div><div class="conversion-callout"><div>${icon("check")}</div><p><strong>방금 1건의 구매가 확인됐어요</strong><span>성과 수수료 +1,000원 · 원본 소비 기록 비공개</span></p></div></article>
      <article class="privacy-business">${icon("lock")}<div><strong>기업에는 집계 성과만 제공됩니다</strong><span>고객 개인의 결제·위치 원본 데이터는 볼 수 없습니다.</span></div></article>
    </div>
    <nav class="business-nav"><button class="active">${icon("chart")}<span>대시보드</span></button><button>${icon("target")}<span>캠페인</span></button><button>${icon("user")}<span>고객군</span></button><button>${icon("store")}<span>매장</span></button></nav>
  </section>`;
  document.querySelector("#consumer-mode").addEventListener("click", () => { state.mode = "consumer"; state.screen = "profile"; state.activeNav = "profile"; render(); });
}

function renderClosing() {
  app.innerHTML = `<section class="phone-shell closing-shell"><div class="closing-logo">F</div><div class="brand brand-large">FindMe</div><h1>혜택을 찾는 소비자에서,<br><em>혜택을 제안받는 소비자로.</em></h1><div class="closing-flow"><span>소비 행동</span><i></i><span>수요 예측</span><i></i><span>기업 제안</span><i></i><span>절약·전환</span></div><p>Let the offers find you.</p><span class="team-name">Team 11 코노미</span></section>`;
}

function bindActions() {
  document.querySelectorAll("[data-nav]").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.nav)));
  document.querySelectorAll("[data-action='forecast']").forEach((button) => button.addEventListener("click", () => navigate("forecast")));
  document.querySelectorAll("[data-offer-open]").forEach((button) => button.addEventListener("click", () => openOffer(button.dataset.offerOpen)));
  document.querySelector("#compare-button")?.addEventListener("click", () => navigate("compare"));
  document.querySelector("[data-action='back-to-offers']")?.addEventListener("click", () => navigate("offers"));
  document.querySelector("#use-coupon")?.addEventListener("click", showPurchaseModal);
  document.querySelector("#business-mode")?.addEventListener("click", () => { state.mode = "business"; state.screen = "business"; render(); });
  document.querySelector("#reset-demo")?.addEventListener("click", resetDemo);
  document.querySelector("[data-action='profile']")?.addEventListener("click", () => navigate("profile"));
}

function navigate(screen) {
  state.screen = screen;
  if (["home", "taste", "offers", "report", "profile"].includes(screen)) state.activeNav = screen;
  render();
  document.querySelector("#screen-content")?.scrollTo({ top: 0, behavior: "instant" });
}

function openOffer(id) {
  state.selectedOffer = rankedOffers.find((offer) => offer.id === id) || rankedOffers[0];
  state.screen = "offerDetail";
  render();
}

function showPurchaseModal() {
  if (state.couponUsed) return showToast("이미 사용한 데모 혜택입니다.");
  const root = document.querySelector("#modal-root");
  root.innerHTML = `<div class="modal-backdrop"><section class="modal-card" role="dialog" aria-modal="true"><div class="modal-icon">${icon("ticket")}</div><p class="eyebrow">PURCHASE SIMULATION</p><h2>혜택을 사용하시겠어요?</h2><p>실제 결제 없이 멘야 하루의 구매 완료를 시뮬레이션합니다.</p><div class="modal-price"><span>13,000원</span>${icon("chevron")}<strong>9,000원</strong></div><div class="modal-actions"><button id="modal-cancel" class="secondary-button">취소</button><button id="modal-confirm" class="primary-button coral">구매 완료</button></div></section></div>`;
  document.querySelector("#modal-cancel").addEventListener("click", () => root.innerHTML = "");
  document.querySelector("#modal-confirm").addEventListener("click", completePurchase);
}

function completePurchase() {
  state.couponUsed = true;
  state.totalSavings = 4000;
  state.campaign.used += 1;
  state.campaign.purchases += 1;
  state.campaign.spent += 5000;
  state.screen = "success";
  state.activeNav = "offers";
  render();
  showToast("소비자·기업·매칭 엔진이 함께 업데이트됐어요.");
}

function resetDemo() {
  state = initialState();
  render();
  showToast("데모 데이터가 초기화됐습니다.");
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 2600);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function cue(text, selector, duration = 4500) {
  caption.textContent = text;
  caption.classList.add("show");
  if (selector) await moveCursor(selector, 650);
  await sleep(duration);
  caption.classList.remove("show");
  await sleep(300);
}

async function moveCursor(selector, duration = 600) {
  const target = document.querySelector(selector);
  if (!target) return;
  const box = target.getBoundingClientRect();
  demoCursor.style.setProperty("--cursor-x", `${box.left + box.width * 0.72}px`);
  demoCursor.style.setProperty("--cursor-y", `${box.top + box.height * 0.58}px`);
  demoCursor.style.transitionDuration = `${duration}ms`;
  await sleep(duration);
}

async function demoClick(selector) {
  await moveCursor(selector, 650);
  const target = document.querySelector(selector);
  demoCursor.classList.add("clicking");
  target?.click();
  await sleep(350);
  demoCursor.classList.remove("clicking");
}

async function runAutoDemo() {
  demoCursor.classList.add("visible");
  await cue("데모 계정으로 시작합니다", "#login-button", 2500);
  await demoClick("#login-button");
  await sleep(4200);
  await cue("가상 소비 기록에서 이번 주 10,000원의 절약 기회를 찾았습니다", "[data-demo='weekly-saving']", 5000);
  await cue("반복 주기와 시간대를 분석해 다음 소비를 예측합니다", "[data-demo='forecast-strip']", 4000);
  await demoClick("[data-action='forecast']");
  await cue("최근 5주 금요일 라멘 구매를 근거로 94% 수요를 예측했습니다", "[data-demo='forecast-detail']", 5500);
  await demoClick("[data-nav='taste']");
  await cue("한 번의 방문이 아닌 빈도와 만족도로 실제 취향을 계산합니다", "[data-demo='taste-score']", 4700);
  await demoClick("[data-nav='offers']");
  await cue("여러 기업이 예측된 수요에 먼저 혜택을 제안합니다", "[data-demo='offer-list']", 4700);
  await demoClick("#compare-button");
  await cue("할인액·거리·최소금액·선호도를 함께 비교해 최적 혜택을 선택합니다", "[data-demo='compare-grid']", 5700);
  await demoClick("[data-offer-open='ramen-b']");
  await cue("추천 근거와 모든 사용 조건을 투명하게 확인할 수 있습니다", "[data-demo='coupon-ticket']", 5000);
  await demoClick("#use-coupon");
  await cue("실제 결제 대신 구매 완료를 시뮬레이션합니다", "#modal-confirm", 2500);
  await demoClick("#modal-confirm");
  await cue("4,000원 절약과 사용 결과가 FindMe Engine에 반영됩니다", "[data-demo='success-view']", 5000);
  await demoClick("[data-nav='report']");
  await cue("소비자는 실제 절약 금액과 남은 기회를 한눈에 확인합니다", "[data-demo='report-kpis']", 4500);
  await demoClick("[data-nav='profile']");
  await cue("기업은 개인 원본 기록이 아닌 수요 매칭과 집계 성과만 확인합니다", "[data-demo='business-entry']", 3800);
  await demoClick("#business-mode");
  await cue("동일한 구매 이벤트가 기업의 전환 성과와 수수료에 즉시 연결됩니다", "[data-demo='business-kpis']", 4500);
  caption.classList.remove("show");
  demoCursor.classList.remove("visible");
  state.screen = "closing";
  state.mode = "consumer";
  render();
}

render();
if (isAutoDemo) setTimeout(runAutoDemo, 900);

