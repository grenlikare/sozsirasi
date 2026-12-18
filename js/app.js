import { raw, times, units, issues } from './data.js';
import {
  route,
  wire,
  validCode,
  parseResult,
  record,
  buildPilotSummary
} from './engine.js';
import {
  loadState,
  saveState,
  downloadJson,
  classifyBackup
} from './store.js';
import {
  renderNav,
  renderPage,
  renderOutcome,
  formatDate
} from './ui.js';

const $ = id => document.getElementById(id);
const now = () => Date.now();

const TAB_ROUTES = {
  0: '#/plan',
  1: '#/prova',
  2: '#/gunluk',
  3: '#/rehber',
  4: '#/ozet',
  5: '#/yol'
};

const ROUTE_TO_TAB = Object.fromEntries(
  Object.entries(TAB_ROUTES).map(([k, v]) => [v, Number(k)])
);

let s = loadState();
let tab = 0;
let step = 0;
let filter = 0;
let timer = null;
let end = 0;
let left = 0;
let toastTimer = null;

function toast(msg) {
  const el = $('toast');
  if (!el) return;
  el.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.textContent = '';
  }, 3600);
}

function persist() {
  s.stage = step;
  const ok = saveState(s);
  if (!ok) {
    const warn = $('warn');
    if (warn) {
      warn.hidden = false;
      warn.textContent = 'Kayıt bu tarayıcıda saklanamadı. Günlükten yedek al.';
    }
  }
}

function activeDraft() {
  return !!(
    s.p &&
    s.d &&
    wire(s.d.m) &&
    Number.isInteger(s.p.u) &&
    units[s.p.u] &&
    Number.isInteger(s.p.id) &&
    raw[s.p.id] &&
    times.includes(s.p.minutes) &&
    [0, 1, 2, 3].includes(s.d.kind) &&
    validCode(s.d.retry) &&
    validCode(s.d.guess) &&
    Number.isInteger(s.d.issue) &&
    issues[s.d.issue] &&
    [0, 1, 2].includes(s.p.aid)
  );
}

function isDirty() {
  return !!(
    s.d &&
    (s.d.json || s.d.one || s.d.two || s.d.peek || s.d.m.some(Boolean) ||
      s.d.evidence || s.d.next || s.d.fix || s.d.where || s.d.listener ||
      s.d.guess || s.d.retry || s.d.pilot || s.d.issue)
  );
}

function confirmAbandon() {
  return !isDirty() || confirm('Bu oturumun kaydedilmemiş denemesinden ayrılmak istiyor musun?');
}

function todayDone() {
  const todayStr = formatDate(now());
  return s.h.some(r => r.core && r.kind < 2 && formatDate(r.ts) === todayStr);
}

function updateClock() {
  const clockEl = $('clock');
  if (!clockEl) return;
  clockEl.textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
  const toggleBtn = $('timer-toggle');
  if (toggleBtn) {
    toggleBtn.textContent = timer
      ? 'Duraklat'
      : !left
        ? 'Yeniden başlat'
        : left === s.p.minutes * 60
          ? 'Başlat'
          : 'Devam et';
  }
}

function stopTimer() {
  clearInterval(timer);
  timer = null;
}

function resetTimer() {
  stopTimer();
  left = (s.p?.minutes || 10) * 60;
  updateClock();
}

function toggleTimer() {
  if (timer) {
    stopTimer();
  } else {
    if (!left) resetTimer();
    end = Date.now() + left * 1000;
    timer = setInterval(() => {
      left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      if (!left) {
        stopTimer();
        toast('Süre doldu. Denemeni tamamlayıp değerlendirmeye geç.');
      }
      updateClock();
    }, 250);
  }
  updateClock();
}

function prepare(extra = -1, full = false) {
  let p = route(s.h, s.level, now());
  if (extra >= 0) {
    const unit = Math.max(0, units.findIndex(u => u.ids.includes(extra)));
    let chosen = units.findIndex((u, i) => Math.floor(i / 4) === s.level && u.ids.includes(extra));
    if (chosen < 0) chosen = s.level * 4 + (unit % 4);
    p = {
      u: chosen,
      id: extra,
      mode: 'extra',
      why: 'Ek prova. Planındaki yerin korunur.',
      extra: true,
      aid: s.level < 2 ? 0 : 1,
      full
    };
  }
  p.stamp = now();
  p.minutes = full ? Math.max(30, times[s.time]) : p.returning ? 10 : times[s.time];
  s.p = p;
  s.d = {
    kind: 0,
    m: [0, 0, 0, 0, 0, 0],
    guess: 0,
    retry: 0,
    issue: 0,
    peek: false,
    confirmed: false,
    imported: false
  };
  step = 0;
  resetTimer();
  persist();
}

function refresh() {
  if (!activeDraft()) {
    prepare();
    return true;
  }
  if (s.p.extra || s.d.started || isDirty() || timer) return false;
  const p = route(s.h, s.level, now());
  if (['u', 'id', 'mode', 'ready', 'returning', 'why'].some(k => p[k] !== s.p[k])) {
    prepare();
    return true;
  }
  return false;
}

function resume() {
  const stage = s.stage;
  if (!refresh()) {
    step = [1, 2].includes(stage) ? stage : stage === 0 ? 0 : s.d.started ? 1 : 0;
    resetTimer();
  }
  persist();
}

function backPlan() {
  stopTimer();
  const old = s.park;
  s.park = null;
  if (old && old.p && !old.p.extra && old.d) {
    s.p = old.p;
    s.d = old.d;
    s.stage = old.stage;
    resume();
    if (s.p === old.p && Number.isFinite(old.left)) {
      left = Math.max(0, Math.min(old.left, s.p.minutes * 60));
    }
  } else {
    prepare();
  }
}

function updateComparisonHints() {
  const missingEl = $('missing');
  if (missingEl) {
    missingEl.hidden = s.d.kind > 1 || s.p.extra || s.d.m[0] !== 4 || !!s.d.m[1];
  }
  const diffEl = $('diff');
  if (diffEl) {
    diffEl.hidden = !s.d.guess || !s.d.m[0] || s.d.guess === s.d.m[0];
  }
}

function draw() {
  const ctx = {
    s,
    tab,
    step,
    filter,
    now: now(),
    todayDone: todayDone(),
    dirty: isDirty()
  };
  $('nav').innerHTML = renderNav(ctx);
  $('page').innerHTML = renderPage(ctx);
  updateComparisonHints();
  updateClock();
}

function go(nextTab, pushHash = true) {
  if (nextTab !== 0 && timer) {
    stopTimer();
    toast('Sayaç duraklatıldı.');
  }
  if (nextTab === 0) refresh();
  tab = nextTab;
  if (pushHash) {
    const targetHash = TAB_ROUTES[nextTab] || '#/plan';
    if (location.hash !== targetHash) {
      history.pushState(null, '', targetHash);
    }
  }
  draw();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function advance(nextStep) {
  if (nextStep > 0) {
    if (refresh()) {
      draw();
      toast('Kontrol zamanı geldi. Yeni görevi incele.');
      return;
    }
    s.d.started = true;
    persist();
  }
  if (
    nextStep === 2 &&
    s.d.kind === 2 &&
    (s.d.one || s.d.two) &&
    (!s.d.evidence || s.d.evidence === s.d.lastAuto)
  ) {
    s.d.evidence = [s.d.one, s.d.two].filter(Boolean).join(' → ').slice(0, 650);
    s.d.lastAuto = s.d.evidence;
    persist();
  }
  step = nextStep;
  if (nextStep !== 1) stopTimer();
  persist();
  go(0);
  const stepBtn = $('step' + nextStep);
  if (stepBtn) stepBtn.focus({ preventScroll: true });
}

function pick(id, full = false) {
  if (id < 0) {
    if (s.p.extra) {
      if (!confirmAbandon()) return;
      backPlan();
    }
    go(0);
    return;
  }
  if (s.p.extra && s.p.id === id && !!s.p.full === full) {
    go(0);
    return;
  }
  if (s.p.extra && !confirmAbandon()) return;
  if (!s.p.extra) s.park = { p: s.p, d: s.d, stage: step, left };
  prepare(id, full);
  go(0);
}

function changeLevel(lvl) {
  if (s.p.extra && s.park && !confirm('Düzey değişince hem ek prova hem ana plan taslağı kapanır. Devam edilsin mi?')) {
    draw();
    return;
  }
  if (!confirmAbandon()) {
    draw();
    return;
  }
  s.park = null;
  s.level = lvl;
  prepare();
  go(0);
}

function changeDuration(idx) {
  if (!s.p.extra) s.time = idx;
  s.p.minutes = s.p.full ? Math.max(30, times[idx]) : times[idx];
  resetTimer();
  persist();
  draw();
}

function changeKind(n) {
  if (s.d.imported && s.d.kind !== n) {
    toast('Aktardığın değerlendirmenin biçimini değiştirmeden önce bu oturumu kaydet.');
    draw();
    return;
  }
  if (
    n !== s.d.kind &&
    (s.d.json || s.d.m.some(Boolean) || s.d.evidence || s.d.one || s.d.two ||
      s.d.retry || s.d.guess || s.d.listener || s.d.issue || s.d.fix ||
      s.d.next || s.d.where || s.d.pilot)
  ) {
    if (!confirm('Çalışma biçimi değişirse kaydedilmemiş cevaplar ve değerlendirme temizlenir. Devam edilsin mi?')) {
      draw();
      return;
    }
    s.d = {
      kind: n,
      m: [0, 0, 0, 0, 0, 0],
      guess: 0,
      retry: 0,
      issue: 0,
      peek: s.d.peek,
      started: true
    };
  }
  s.d.kind = n;
  if (n === 2) {
    s.d.audio = false;
    s.d.m[5] = 0;
  }
  if (n === 3) s.d.m[1] = 0;
  persist();
  draw();
}

async function copyPrompt() {
  const p = $('prompt');
  if (!p) return;
  try {
    await navigator.clipboard.writeText(p.value);
    toast('Kopyalandı. Sesli sohbetine yapıştır.');
  } catch {
    p.hidden = false;
    p.select();
    toast(document.execCommand('copy') ? 'Kopyalandı.' : 'Metni seçtim. Kopyala komutunu kullan.');
  }
}

function importScore() {
  try {
    const r = parseResult($('json').value);
    if (s.d.evidence && !confirm('Mevcut değerlendirmeyi değiştir?')) return;
    Object.assign(s.d, r, { json: '', imported: true, confirmed: false });
    persist();
    draw();
    toast('Aktarıldı. Alanları kontrol et.');
  } catch {
    toast('JSON okunamadı. Son satırı kontrol et veya elle değerlendir.');
  }
}

function saveSession() {
  if (tab !== 0 || step !== 2) return;
  try {
    const r = record(s.p, s.d, now());
    s.h.push(r);
    if (!r.core) backPlan();
    else prepare();
    go(4);
  } catch (e) {
    const errEl = $('error');
    if (errEl) errEl.textContent = e.message;
  }
}

async function handleRestore(inputEl) {
  const file = inputEl.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const result = classifyBackup(parsed);
    if (result.type === 'v5') {
      if (!confirm('Mevcut geçmiş bu yedekle değişsin mi? Kaydedilmiş taslak varsa geri yüklenir.')) {
        inputEl.value = '';
        return;
      }
      stopTimer();
      step = 0;
      s = result.data;
      resume();
      go(0);
      toast('Yedek başarıyla yüklendi.');
    } else if (result.type === 'v2') {
      if (s.prior.length && !confirm('V2 arşivi yeni arşivle değiştirilsin mi?')) {
        inputEl.value = '';
        return;
      }
      s.prior = result.data;
      persist();
      draw();
      toast('V2 arşivi yüklendi.');
    }
  } catch {
    toast('Yedek açılamadı. Mevcut kayıtların korunuyor.');
  }
}

// Delegated Event Listeners
document.addEventListener('click', e => {
  const btn = e.target.closest('[data-click]');
  if (!btn) return;
  const action = btn.dataset.click;

  switch (action) {
    case 'go':
      go(Number(btn.dataset.tab));
      break;
    case 'return-plan':
      pick(-1);
      break;
    case 'advance':
      advance(Number(btn.dataset.step));
      break;
    case 'solo-start':
      changeKind(3);
      advance(1);
      break;
    case 'clue': {
      const idx = btn.dataset.clue;
      s.d.peek = true;
      persist();
      const targetEl = $('h' + idx);
      if (targetEl) targetEl.hidden = false;
      btn.hidden = true;
      break;
    }
    case 'tick':
      toggleTimer();
      break;
    case 'reset-timer':
      resetTimer();
      break;
    case 'change-kind':
      changeKind(Number(btn.dataset.kind));
      break;
    case 'copy-prompt':
      copyPrompt();
      break;
    case 'show-prompt': {
      const p = $('prompt');
      if (p) {
        p.hidden = !p.hidden;
        if (!p.hidden) p.select();
      }
      break;
    }
    case 'import-score':
      importScore();
      break;
    case 'save':
      saveSession();
      break;
    case 'pick':
      pick(Number(btn.dataset.id), btn.dataset.full === '1');
      break;
    case 'level':
      changeLevel(Number(btn.dataset.level));
      break;
    case 'bench': {
      const bt = $('bt');
      if (!bt || !bt.value.trim()) return;
      s.bench.push({ date: formatDate(now()), text: bt.value.trim().slice(0, 900) });
      persist();
      draw();
      toast('Ortak kontrol notu kaydedildi.');
      break;
    }
    case 'backup':
      downloadJson('SozSirasiV5_Yedek', s);
      toast('Yedek dosyası indirildi.');
      break;
    case 'pilot':
      if (!s.h.length) {
        toast('İndirilecek kayıtlı deneme henüz yok.');
        return;
      }
      downloadJson('Deneme_Ozeti', buildPilotSummary(s.h));
      toast('Serbest metinler ve isimler özete eklenmedi.');
      break;
    case 'finish-drill': {
      const lastRecord = s.h[s.h.length - 1];
      if (!lastRecord) return;
      lastRecord.practice = Number(btn.dataset.val);
      persist();
      const out = $('outcome');
      if (out) out.innerHTML = renderOutcome(lastRecord);
      break;
    }
  }
});

document.addEventListener('change', e => {
  const el = e.target;
  const action = el.dataset.change;
  if (!action) return;

  switch (action) {
    case 'level':
      changeLevel(Number(el.value));
      break;
    case 'duration':
      changeDuration(Number(el.value));
      break;
    case 'filter':
      filter = Number(el.value);
      draw();
      $('filter')?.focus({ preventScroll: true });
      break;
    case 'metric-radio':
      s.d.m[Number(el.dataset.index)] = Number(el.value);
      persist();
      updateComparisonHints();
      break;
    case 'metric-select': {
      const idx = Number(el.id.slice(1));
      s.d.m[idx] = Number(el.value);
      persist();
      updateComparisonHints();
      break;
    }
    case 'draft-select':
      s.d[el.id] = Number(el.value);
      persist();
      updateComparisonHints();
      break;
    case 'draft-check':
      s.d[el.dataset.field] = el.checked;
      persist();
      break;
    case 'toggle-share':
      s.share = el.checked;
      persist();
      draw();
      break;
    case 'restore':
      handleRestore(el);
      break;
  }
});

document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.draft) {
    s.d[el.dataset.draft] = el.value;
    persist();
  } else if (el.dataset.transfer) {
    const lastRecord = s.h[s.h.length - 1];
    if (lastRecord) {
      lastRecord.transfer = el.value;
      persist();
    }
  }
});

$('brand-link')?.addEventListener('click', e => {
  e.preventDefault();
  pick(-1);
});

// Hash Routing for GitHub Pages (supports browser Back / Forward)
function syncFromHash() {
  const mapped = ROUTE_TO_TAB[location.hash];
  const nextTab = mapped !== undefined ? mapped : 0;
  if (nextTab === 4 && !s.h.length) {
    go(0, true);
    return;
  }
  go(nextTab, false);
}

window.addEventListener('hashchange', syncFromHash);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && refresh() && tab === 0) draw();
});
window.addEventListener('focus', () => {
  if (refresh() && tab === 0) draw();
});

// Register Service Worker for offline/PWA support on GitHub Pages
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// Init
resume();
if (location.hash && ROUTE_TO_TAB[location.hash] !== undefined) {
  syncFromHash();
} else {
  history.replaceState(null, '', '#/plan');
  draw();
}
