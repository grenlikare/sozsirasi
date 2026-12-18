import {
  raw,
  links,
  facts,
  names,
  field,
  refs,
  levels,
  times,
  parts,
  metrics,
  scale,
  bridge,
  units,
  issues,
  statuses,
  cards,
  practice,
  words,
  kinds,
  kindMeta,
  domainPalette
} from './data.js';
import {
  dayMs,
  esc,
  state,
  route,
  period,
  target,
  tutor,
  evidence,
  hint
} from './engine.js';

export const formatDate = t => new Date(t).toLocaleDateString('tr-TR');

export function linkHtml(i) {
  return `<a target="_blank" rel="noopener noreferrer" href="${links[i][1]}">${esc(links[i][0])} ↗</a>`;
}

function sourcesHtml(arr) {
  return arr.map(linkHtml).join('<br>');
}

function selectField(id, title, arr, selectedIdx, action) {
  return `<label for="${id}">${title}
    <select id="${id}" data-change="${action}">
      ${arr.map((v, i) => `<option value="${i}" ${selectedIdx === i ? 'selected' : ''}>${esc(v)}</option>`).join('')}
    </select>
  </label>`;
}

function textField(fieldKey, title, value, ph = '') {
  return `<label>${title}
    <textarea maxlength="650" placeholder="${esc(ph)}" data-draft="${fieldKey}">${esc(value || '')}</textarea>
  </label>`;
}

function checkboxField(fieldKey, title, checked, action = 'draft-check') {
  return `<label class="tick">
    <input type="checkbox" ${checked ? 'checked' : ''} data-change="${action}" data-field="${fieldKey}">
    <span>${title}</span>
  </label>`;
}

function heroIllustration(domainIdx) {
  const accent = domainPalette[domainIdx] || '#E07A5F';
  return `<svg class="hero-art" viewBox="0 0 260 160" aria-hidden="true">
    <g stroke="#083B40" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
      <g transform="rotate(6 155 70)">
        <path fill="${accent}" d="M104 65Q104 14 166 14Q232 14 232 65Q232 90 214 101L219 128L187 112Q104 121 104 65Z"/>
        <path d="M160 50v9m30-9v9" stroke-width="7"/>
        <path fill="none" d="M165 74q12 12 22-2"/>
      </g>
      <g transform="rotate(-6 82 96)">
        <path fill="#FEF4D1" d="M22 86Q22 42 82 42Q140 42 140 86Q140 132 82 132L50 148L53 128Q22 118 22 86Z"/>
        <path d="M67 75v8m29-8v8" stroke-width="7"/>
        <ellipse cx="83" cy="99" rx="8" ry="6" fill="#083B40"/>
      </g>
      <path d="M225 20l6-10m3 19 14-4M19 46l-8-6m18-5-4-9" stroke="#FFFFFF" stroke-opacity="0.85"/>
      <path fill="#FDE6A8" stroke="none" d="M168 122l4 10 11 4-11 4-4 11-4-11-11-4 11-4zM58 6l3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/>
    </g>
  </svg>`;
}

export function renderNav(ctx) {
  const activeTab = ctx.tab === 0 && ctx.s.p.extra ? 1 : ctx.tab;
  const items = [
    { label: 'Planım', tab: 0, action: 'return-plan' },
    { label: 'Ek prova', tab: 1, action: 'go' },
    { label: 'Öğrenme yolum', tab: 5, action: 'go' },
    { label: 'Günlük', tab: 2, action: 'go' },
    { label: 'Rehber', tab: 3, action: 'go' }
  ];
  return items.map(item =>
    `<button type="button" class="${activeTab === item.tab ? 'on' : ''}" data-click="${item.action}" data-tab="${item.tab}" ${activeTab === item.tab ? 'aria-current="page"' : ''}>${item.label}</button>`
  ).join('');
}

function returnBar(ctx) {
  const { s, tab, now } = ctx;
  const p = s.p.extra ? (s.park?.p || route(s.h, s.level, now)) : s.p;
  return `<div class="returnbar">
    <div>
      <strong>${s.p.extra ? 'Ek prova açık' : 'Ana plan bekliyor'}</strong>
      <small>Planındaki konu · ${esc(raw[p.id]?.[0] || levels[s.level])}</small>
    </div>
    <div class="row">
      <button type="button" class="primary" data-click="return-plan">← Planıma dön</button>
      ${s.p.extra && tab !== 0 ? '<button type="button" data-click="go" data-tab="0">Provaya dön</button>' : ''}
    </div>
  </div>`;
}

function mapView(all, t) {
  return `<div class="map">
    <p class="muted">İlk başarı → 24 saat sonra → 7 gün sonra</p>
    ${all.map(v => {
      const count = v.held
        ? (v.anchor ? 3 : v.success.some(z => z.ts - v.success[0].ts >= dayMs && z.id !== v.success[0].id) ? 2 : 1)
        : v.retained ? 3 : v.status === 3 ? 2 : v.status === 2 ? 1 : 0;
      const next = v.held
        ? 'Önceki başarın saklı. Yeniden dene.'
        : !count
          ? (v.status ? 'Yardımsız tekrar dene' : 'İlk sesli denemeni yap')
          : v.due <= t
            ? 'Şimdi farklı bir durumda dene'
            : (count === 1 ? 'Yeni durum' : count === 2 ? 'Gecikmeli kontrol' : '21 günlük kontrol') + ' · ' +
              new Date(v.due).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
      return `<div class="line">
        <strong>${esc(v.name)}</strong> · ${count}/3
        <div class="rail" aria-hidden="true">
          ${[0, 1, 2].map(n => `<i class="${n < count ? 'hit' : n === count ? 'next' : ''}">${n < count ? '✓' : n + 1}</i>`).join('')}
        </div>
        <small>${esc(next)}</small>
        <small>${v.real ? '✓ Dinleyici yorumu var' : 'Dinleyici yorumu yok'}</small>
      </div>`;
    }).join('')}
  </div>`;
}

function sidePanel(ctx, p, d, g, last) {
  const { s, step, now } = ctx;
  const plan = !p.extra && d.kind < 2;
  const lines = ['Hedefi oku', d.kind === 2 ? 'Yaz ve yeniden dene' : 'Konuş ve yeniden dene', 'Değerlendir ve kaydet'];
  const hintMsg = p.extra
    ? 'Bu prova planı etkilemez.'
    : !plan
      ? 'Bu hazırlık sadece günlüğüne eklenir.'
      : step === 0
        ? 'Plan için bir sesli görüşme yap ve sonucu kaydet.'
        : step === 1
          ? 'Sürenin bitmesini beklemen gerekmez.'
          : 'Kaydettiğinde oturum tamamlanır.';

  return `<p class="mobile-hint tip">${hintMsg}</p>
  <section class="road">
    <h2>Bu oturum</h2>
    ${lines.map((x, i) => `
      <div class="stop ${i === step ? 'current' : i < step ? 'done' : ''}">
        <b>${i < step ? '✓' : i + 1}</b>
        <div>${x}${i === step ? '<small>Şu an buradasın</small>' : ''}</div>
      </div>
    `).join('')}
    <div class="line">
      <small>${p.extra
        ? 'Ek prova · Yalnızca günlüğe kaydolur.'
        : !plan
          ? 'Hazırlık provası · Plan için sesli yapay zekâ veya gerçek kişi seç.'
          : step === 0
            ? 'Plan için sesli yapay zekâ veya gerçek kişiyle bir tur yapman yeterli.'
            : step === 1
              ? 'Süre sana yol gösterir. Sürenin bitmesini beklemen gerekmez.'
              : 'Bağımsız başarı için hem görev hem etkileşim puanı gerekir.'}</small>
    </div>
  </section>
  ${!p.extra && step === 0 ? `<details>
    <summary>${levels[s.level]} · Hangi adım kaldı?</summary>
    ${mapView(units.slice(s.level * 4, s.level * 4 + 4).map((u, i) => ({ ...state(s.level * 4 + i, s.h, now), name: u.name })), now)}
    <button type="button" class="linkbtn" data-click="go" data-tab="5">Düzey takibini aç →</button>
  </details>` : ''}
  <details>
    <summary>Gerçek hayatta dene · isteğe bağlı</summary>
    <p>${esc(field[g])}</p>
    ${last?.where ? `<p class="note">${esc(last.where)}</p>` : ''}
    <p class="muted">Gerçek kişi seç. İsim vermeden ne anladığını kaydet.</p>
  </details>`;
}

function personalFocus(p, st) {
  if (p.extra || !st.last) return '';
  const r = st.last;
  return `<div class="focusline">
    <strong>Son denemenden</strong> · ${esc(r.issue ? issues[r.issue] : words[r.m[0]])}<br>
    ${p.mode === 'check' ? 'Yeni durumda yardım almadan dene.' : esc(r.next || hint(r))}
  </div>`;
}

function modeSelector(selectedKind) {
  return `<div class="mode-grid" role="group" aria-label="Çalışma biçimi">
    ${kindMeta.map((m, i) => `
      <button type="button" class="mode-card ${selectedKind === i ? 'active' : ''}" data-click="change-kind" data-kind="${i}" aria-pressed="${selectedKind === i}">
        <span class="mode-card-head">
          <strong>${m.title}</strong>
          <span class="mode-badge ${m.plan ? 'plan' : 'rehearsal'}">${m.badge}</span>
        </span>
        <small>${m.desc}</small>
      </button>
    `).join('')}
  </div>`;
}

function howToPractice(d, p, u) {
  const written = d.kind === 2;
  const solo = d.kind === 3;
  const human = d.kind === 1;
  const task = p.extra ? raw[p.id][1] : u.goal;
  const pair = p.extra ? [raw[p.id][2], bridge[p.id][2]] : cards[p.u];
  const q = p.id >= 35 && p.id < 40 && !p.extra ? ['Hello! ' + (p.u === 3 ? '' : 'Is this Süleymaniye?'), pair[1]] : pair;
  const line = p.full ? 'Örnek sınav kartını kullan.' : task;

  return `<p class="tip">${p.extra
    ? 'Ek çalışma. Ana plan ve düzey sayacı değişmez.'
    : solo || written
      ? 'Bu bir hazırlık provası. Kaydın günlüğe girer. Düzey için aynı görevi sesli yapay zekâ veya gerçek kişiyle yap.'
      : 'Bu oturum, planlı sesli çalışmana sayılır.'}</p>
  ${p.full
    ? `<p>${linkHtml(13)}</p><p>Örnek karttan bir konu seç. ${human
      ? 'Partnerin süreyi tutsun, soruları sırayla sorsun ve sınav sırasında ipucu vermesin.'
      : solo
        ? 'Soruları kendin oku, süre tut ve cevaplarını yüksek sesle ver. Etkileşim ölçülmez.'
        : 'Yazılı çalışmada süre yalnız hazırlık içindir.'} Sonunda bir cevabı yeniden kur.</p>`
    : `<p><strong>1 · ${human ? 'Partnerine bu kartı göster' : written ? 'İlk cevabını yaz' : 'Yüksek sesle cevap ver'}</strong></p>
      <p>${esc(line)}</p>
      <div class="dialog" lang="en">${esc(q[0])}</div>
      <p class="muted">${human
        ? 'Partnerin önce bu soruyu veya açılış sözünü kullansın, sonra cevabındaki bir ayrıntıyı sorsun. İlk turda cümleni tamamlamasın.'
        : solo
          ? 'Soruyu oku. Gözünü ekrandan ayır ve yanıtını sesli söyle. İstersen telefonuna kaydet. Bu sayfa ses kaydetmez.'
          : 'Aşağıya kendi sözcüklerinle yaz. Burada otomatik dil kontrolü yok. İstersen aşağıdaki yönergeyle yapay zekâdan yorum al.'}</p>
      ${written ? textField('one', 'İlk cevabım', d.one) : ''}
      <div class="line">
        <strong>2 · Devam sorusu ve ikinci deneme</strong>
        <p lang="en"><strong>${esc(q[1])}</strong></p>
        <p>${human
          ? 'Partnerin ne anladığını kendi sözleriyle söylesin. Yanlış anlaşılan bölümü değiştir ve tekrar söyle. Partnerin de değişikliği fark edip etmediğini söylesin.'
          : solo
            ? 'Devam sorusuna sesli yanıt ver. İlk cümleni hatırla veya dinle. Tek bir ayrıntıyı düzeltip yeniden söyle.'
            : 'Soruyu cevapla. İlk cümlendeki bir ayrıntıyı düzelt veya genişlet.'}</p>
        ${written ? textField('two', 'Yeniden yazdığım cevap', d.two) : ''}
      </div>`}
  <div class="line">
    <strong>3 · Sonucu değerlendir</strong>
    <p class="muted">${human
      ? 'İlk yanıt için aldığın desteği ve karşılıklı konuşmayı ayrı işaretle. Dinleyicinin anladığını kendi sözlerinle yaz.'
      : solo
        ? 'İlk denemeyi ve tekrarını ayrı işaretle. Etkileşim puanı istenmez. Sesini dinlemediysen ses alanını boş bırak.'
        : 'İlk metni ve düzeltmeni karşılaştır. Gerçek bir yazışma olmadıysa etkileşimi boş bırak. Ses puanı verilmez.'}</p>
  </div>`;
}

function choiceFieldset(d, i) {
  if (i === 1 && d.kind === 3) return '';
  return `<fieldset class="pick">
    <legend>${i ? 'Karşındakine nasıl karşılık verdin?' : 'İlk denemede hedefi nasıl tamamladın? *'}</legend>
    ${[4, 3, 2, 1, 0].map(n => `
      <label>
        <input type="radio" name="m${i}" value="${n}" ${d.m[i] === n ? 'checked' : ''} data-change="metric-radio" data-index="${i}">
        <span>${!n && i === 1 ? 'Karşılıklı konuşma olmadı veya emin değilim' : words[n]}</span>
      </label>
    `).join('')}
  </fieldset>`;
}

function scoreField(d, i) {
  if ((d.kind === 2 && i === 5) || (d.kind === 3 && i === 1)) return '';
  return selectField('m' + i, metrics[i] + (i === 0 ? ' *' : ''), scale, d.m[i], 'metric-select');
}

function sourceText(r) {
  return (r.imported ? 'Yapay zekâdan aktarıldı ve onaylandı' : 'Kendi değerlendirmem') +
    (r.listener ? ' · Dinleyici yorumu var' : '');
}

export function renderHome(ctx) {
  const { s, step, now, todayDone, dirty } = ctx;
  const p = s.p;
  const u = target(p);
  const g = Math.floor(p.id / 5);
  const d = s.d;
  const cp = period(s.h);
  const a = raw[p.id];
  const l = s.level;
  const st = state(p.u, s.h, now);
  const last = s.h[s.h.length - 1];
  const items = ['Hazırlan', d.kind === 2 ? 'Yaz' : 'Konuş', 'Değerlendir'];

  let view = '';

  if (step === 0) {
    view = `<section>
      <div class="row between">
        <span class="eyebrow">${p.full ? 'SINAV PROVASI' : p.extra ? 'EK PROVA' : 'BU OTURUMDA'}</span>
        <span class="tag">${p.minutes} dk</span>
      </div>
      <h2 style="margin-top:10px">${esc(p.full ? 'IELTS Speaking' : p.extra ? 'Prova hedefin' : u.name)}</h2>
      <p class="cardtxt">${esc(p.full ? 'Üç bölümü yardım almadan tamamla.' : u.goal)}</p>
      <div class="tip">${p.full
        ? 'Süreyi sen tut. Sınav boyunca öğretim desteği kapalı.'
        : p.extra
          ? 'Yanıtını bir kez daha kendi sözlerinle söyle.'
          : p.mode === 'check'
            ? 'Önceki örneğe bakmadan bu yeni bağlamda dene.'
            : `<strong>Başarı ölçütün</strong><br>${esc(u.criterion)}`}</div>
      ${personalFocus(p, st)}
      <div class="action">
        <button type="button" class="primary" data-click="advance" data-step="1">${d.kind === 2 ? 'Yazmaya geç →' : d.kind === 3 ? 'Provaya geç →' : 'Konuşmaya geç →'}</button>
        ${p.extra
          ? '<button type="button" class="linkbtn" data-click="go" data-tab="1">Diğer provalar</button>'
          : !dirty && d.kind !== 3 && !d.imported
            ? '<button type="button" class="linkbtn" data-click="solo-start">Tek başıma prova</button>'
            : ''}
      </div>
    </section>
    ${p.mode === 'check' || p.full ? '' : `
      <details class="lift">
        <summary>İpucu al · isteğe bağlı</summary>
        <p>Önce kendin dene. İpucunu açarsan bu çalışma destekli sayılacak.</p>
        <button type="button" id="a0" data-click="clue" data-clue="0">Cümle başlangıcını gör</button>
        <div id="h0" hidden>
          <blockquote lang="en">${esc(u.stem)}</blockquote>
          <button type="button" id="a1" data-click="clue" data-clue="1">Örneği aç</button>
          <div id="h1" hidden>
            <p lang="en" class="dialog">${esc(u.model)}</p>
            <p class="muted">Bu yalnızca dil örneği. Kendi konuna uyarla.</p>
          </div>
        </div>
      </details>
      <details>
        <summary>Dinle ve söyle · isteğe bağlı</summary>
        <p><strong lang="en">${esc(u.sound[0])}</strong> · ${esc(u.sound[1])}</p>
        <p>Önce kısa bir bölümü metinsiz dinle. Tek ayrıntıyı yaz, metinle kontrol et ve kendi sözlerinle anlat.</p>
        <p>${sourcesHtml([...new Set([l === 0 ? 20 : l === 1 ? 21 : 11, ...refs[g]])])}</p>
        ${g === 7 ? `<p class="note">${esc([0, 1, 3, 5, 6, 7].map(i => facts[i]).join(' '))}</p>` : ''}
      </details>
    `}
    <details>
      <summary>Ayarlar · ${levels[l]} / ${p.minutes} dakika</summary>
      <div class="row">
        ${p.extra ? '' : selectField('lvl', 'Çalışma düzeyi', levels, l, 'level')}
        ${selectField('tm', 'Süre', times.map(x => x + ' dk'), times.indexOf(p.minutes), 'duration')}
      </div>
      <p class="muted">${p.extra ? 'Süre sadece bu provayı etkiler.' : 'Her düzey ayrı izlenir.'}</p>
    </details>`;
  } else if (step === 1) {
    const promptText = tutor(p, s.h, d.kind, !p.extra && s.share, p.minutes, p.full);
    view = `<section class="timepanel">
      <div class="timerrow">
        <span id="clock"></span>
        <div class="row">
          <button type="button" id="timer-toggle" data-click="tick">Başlat</button>
          <button type="button" data-click="reset-timer">Sıfırla</button>
        </div>
      </div>
      <p>${p.full ? 'Part 1 · 4–5 dk · Part 2 · 3–4 dk · Part 3 · 4–5 dk. Bölüm geçişi için “Next” de.' : parts[times.indexOf(p.minutes)]}</p>
    </section>
    <section>
      <span class="eyebrow">ÇALIŞMA BİÇİMİ</span>
      ${modeSelector(d.kind)}
      ${d.kind !== 0 ? howToPractice(d, p, u) : `<p class="tip">${p.extra ? 'Ek prova. Plan sayacını değiştirmez.' : 'Bu sesli çalışma, ana planına sayılır.'}</p>`}
      ${d.kind === 0 || d.kind === 2 ? `
        ${d.kind === 2 ? '<details><summary>İsteğe bağlı · Yazılı yapay zekâ provası</summary><p>Burada yazdığın cevaplar otomatik gönderilmez. İstersen sohbete ayrıca yapıştır.</p>' : ''}
        <p>Yönergeyi kopyala ve ${d.kind === 2 ? 'yazılı' : 'sesli'} sohbetine yapıştır. İlk soruyu bekle.</p>
        <div class="row">
          <button type="button" class="primary" data-click="copy-prompt">Yönergeyi kopyala</button>
          <button type="button" data-click="show-prompt">Yönergeyi incele</button>
        </div>
        <textarea id="prompt" readonly hidden aria-label="Yönerge">${esc(promptText)}</textarea>
        ${!p.extra && st.last && !p.full && p.mode !== 'check' ? checkboxField('share', 'Son tekrar cümlesi, engel ve sonraki adımı yönergeye ekle', s.share, 'toggle-share') : ''}
        <p class="muted" style="margin-top:10px">Bu sayfa ses kaydetmez. Konuşma ayrı uygulamada gerçekleşir. Yönergeyi paylaşmadan önce kişisel bilgileri çıkar.</p>
        <div class="note">Bitirmek için “Bitir” de. Gelen ipucuyla yeniden söyle. Son değerlendirme satırını kopyala.</div>
        ${d.kind === 2 ? '</details>' : ''}
      ` : ''}
      <div class="action">
        <button type="button" class="primary" data-click="advance" data-step="2">Değerlendirmeye geç →</button>
      </div>
    </section>`;
  } else {
    view = `<section>
      <h2>Nasıl geçti?</h2>
      <div class="note">Hedefi ne kadar yardımla tamamladığını seç ve kısa bir örnek yaz.${d.imported ? ' Aktardığın bilgileri de onayla.' : ''}</div>
      <p class="muted">${esc(p.full ? 'Üç bölümde sorulara uygun yanıt verebildin mi?' : p.extra ? a[1] : u.criterion)}</p>

      ${d.kind === 0 || d.kind === 2 ? `
        <details>
          <summary>Yapay zekâdan değerlendirme aktar (JSON)</summary>
          <textarea id="json" maxlength="12000" data-draft="json" aria-label="Son JSON satırı" placeholder="Son satırı buraya yapıştır">${esc(d.json || '')}</textarea>
          <button type="button" class="btn-soft" data-click="import-score">Forma aktar</button>
        </details>
      ` : ''}

      ${choiceFieldset(d, 0)}
      ${choiceFieldset(d, 1)}

      <p class="muted" id="missing" hidden>Bağımsız başarı için etkileşimi de puanla. Gözlemleyemediysen boş bırak.</p>
      <p class="note" id="diff" hidden>İki değerlendirme farklı. İlk denemede aldığın yardımı kontrol et.</p>
      ${d.peek ? '<p class="tip">Örnek açıldığı için görev en fazla “İpucuyla” sayılır.</p>' : ''}

      ${textField('evidence', 'İlk denemem → tekrarım *', d.evidence, 'Örn. I like draw → I like drawing.')}
      ${d.kind === 1 ? textField('listener', 'Dinleyici ne anladı?', d.listener, 'Aktarım kanıtı için dinleyicinin yorumunu yaz. İsim gerekmez.') : ''}

      <div class="rating">
        ${selectField('retry', 'İkinci denemem · isteğe bağlı', scale, d.retry, 'draft-select')}
        ${selectField('issue', 'En çok nerede takıldım?', issues, d.issue, 'draft-select')}
      </div>

      <details ${d.imported ? 'open' : ''}>
        <summary>Dil ayrıntıları ve sonraki adım · isteğe bağlı</summary>
        <div class="rating">${[2, 3, 4, 5].map(i => scoreField(d, i)).join('')}</div>
        ${d.kind !== 2 ? checkboxField('audio', 'Ses gerçekten dinlendi. Aksi halde ses ölçümü kaydedilmez.', d.audio) : ''}
        ${textField('fix', 'Tekrar cümlem', d.fix)}
        ${textField('next', 'Sonraki adımım', d.next)}
        ${textField('where', 'Bunu nerede deneyeceğim?', d.where)}
      </details>

      <details>
        <summary>Değerlendirme yardımı ve kendi tahminim</summary>
        <p class="tip">0 henüz yapamadım, 1 örneği izledim, 2 ipucu aldım, 3 tek başıma yaptım. Denemediğin bölümü “Gözlenmedi” bırak.</p>
        <p class="muted">${d.kind === 1
          ? 'Karşı tarafın ne anladığını sor. İlk cevabın isteği karşıladı mı? Söylenene uygun tepki verdin mi?'
          : d.kind === 3
            ? 'İlk cevabının hedefi karşılayıp karşılamadığına bak. Tekrarında daha az yardım gerekti mi?'
            : d.kind === 2
              ? 'İlk metnini ve yeni hâlini karşılaştır. Yazışma yoksa etkileşimi boş bırak.'
              : 'Önce sen değerlendir. Sonra yapay zekânın gözlemiyle karşılaştır.'}</p>
        ${selectField('guess', 'Kendi tahminim · isteğe bağlı', scale, d.guess, 'draft-select')}
      </details>

      ${d.imported ? checkboxField('confirmed', 'Aktarılan gözlemleri kontrol ettim.', d.confirmed) : ''}
      ${s.h.length < 5 ? `<details><summary>Geri bildirim bırak · isteğe bağlı</summary>${textField('pilot', 'İlk kullanım notu', d.pilot, 'Nerede duraksadın, neyi bulamadın?')}</details>` : ''}

      <p id="error" role="alert"></p>
      <div class="action">
        <button type="button" class="primary" data-click="save">Kaydet ve sonucu gör</button>
      </div>
    </section>`;
  }

  return `${p.extra ? '' : `
    <div class="session-meta">
      <span class="session-pill">
        <span class="dot ${!step && todayDone ? 'done' : ''}" aria-hidden="true"></span>
        ${!step && todayDone ? 'Bugün planlı çalışma yaptın · İstersen devam et' : `Ana plan · ${levels[l]} · ${cp.count + 1}. oturum`}
      </span>
      <button type="button" class="linkbtn" data-click="go" data-tab="5">Düzey takibi →</button>
    </div>
  `}
  <div class="hero ${step ? 'compact' : ''} ${p.extra ? 'extra-mode' : ''}">
    ${heroIllustration(g)}
    <small>${esc(names[g].toLocaleUpperCase('tr'))} · ${levels[l]}</small>
    <h1>${esc(a[0])}</h1>
    <p>${p.full ? '11–14 dakikalık tam format' : p.extra ? 'Bu prova yalnızca günlüğüne eklenir.' : esc(p.why)}</p>
  </div>
  <div class="grid">
    <div>
      <div class="step" role="tablist" aria-label="Oturum adımları">
        ${items.map((x, i) => `
          <button type="button" id="step${i}" class="${step === i ? 'active' : ''}" ${step === i ? 'aria-current="step"' : ''} data-click="advance" data-step="${i}">
            <span class="step-num">${i + 1}</span>
            <span>${x}</span>
          </button>
        `).join('')}
      </div>
      ${view}
    </div>
    <aside>${sidePanel(ctx, p, d, g, last)}</aside>
  </div>`;
}

export function renderLibrary(ctx) {
  const { filter } = ctx;
  return `<h1>Ek prova</h1>
  <p class="muted">İsteğe bağlı 40 senaryo. Kaydın günlüğe eklenir, ana planın ilerlemez.</p>
  <section class="row between">
    ${selectField('filter', 'Konuşma alanı', ['Tümü', ...names], filter, 'filter')}
    <button type="button" class="btn-soft" data-click="pick" data-id="10" data-full="1">Tam IELTS provası</button>
  </section>
  <div class="tiles">
    ${raw.map((a, i) => {
      if (filter && filter - 1 !== Math.floor(i / 5)) return '';
      const dom = Math.floor(i / 5);
      return `<section>
        <div>
          <span class="tag">${esc(names[dom])}</span>
          <h2 style="margin-top:10px">${esc(a[0])}</h2>
          <p class="muted">${esc(a[1])}</p>
        </div>
        <div style="margin-top:14px">
          <button type="button" data-click="pick" data-id="${i}">Prova yap</button>
        </div>
      </section>`;
    }).join('')}
  </div>`;
}

export function renderProgression(ctx) {
  const { s, now } = ctx;
  const l = s.level;
  const all = units.slice(l * 4, l * 4 + 4).map((u, i) => ({ ...state(l * 4 + i, s.h, now), name: u.name }));
  const kept = all.filter(v => v.retained && v.due > now).length;
  const people = all.filter(v => v.real).length;
  const ready = route(s.h, l, now).ready;
  const label = l === 5 ? 'C2 takibi' : `${levels[l]} → ${levels[l + 1]}`;

  return `<h1>Öğrenme yolum</h1>
  <p class="muted">Bu harita uygulamadaki konuşma hedeflerini izler. Resmî düzey ölçümü değildir.</p>
  <section id="progression">
    <div class="row between">
      <h2>${label}</h2>
      <span class="tag peach">Karar sende</span>
    </div>
    <p class="muted">Uygulama görevi seçer. Düzeyi sen değiştirirsin.</p>
    <div class="line">
      <strong>Güncel beceri · ${kept}/4</strong>
      <progress aria-label="Kontrolü güncel beceriler" value="${kept}" max="4"></progress>
      <strong>Dinleyici yorumu · ${Math.min(people, 2)}/2 beceri</strong>
      <progress aria-label="Dinleyici yorumlu beceriler" value="${Math.min(people, 2)}" max="2"></progress>
    </div>
    ${ready
      ? (l < 5
        ? `<p class="note-sage">Denemeye hazırsın. Eski kayıtların korunur.</p><button type="button" class="primary" data-click="level" data-level="${l + 1}">${levels[l + 1]} ile dene</button>`
        : '<p class="note-sage">En yüksek çalışma düzeyindesin. Farklı bir dinleyiciyle dene.</p>')
      : `<p class="muted">${kept === 4 ? 'Eksik becerilerden birini planlı görevde gerçek biriyle çalış ve yorumunu yaz.' : 'Her satırda üç aşamayı tamamla.'}</p>`}
    ${mapView(all, now)}
    <details>
      <summary>Geçiş koşulları</summary>
      <p>Her beceride ilk denemede görev ve etkileşim için “3 · Bağımsız” gerekir. En az 24 saat sonra farklı bir bağlamda, bu başarıdan en az 7 gün sonra yine farklı bağlamda göster. 21 günlük kontrolün zamanı gelirse önce onu yap.</p>
      <p>İki ayrı beceride, bu serinin herhangi bir bağımsız denemesinde gerçek dinleyicinin ne anladığını yaz. İlk zorlanmada önceki başarılar beklemeye alınır. Üst üste iki başarısız planlı ölçümde bu becerinin serisi yeniden başlar. Geçmişin korunur. Bunlar uygulama içi ölçütlerdir.</p>
    </details>
  </section>`;
}

export function renderStats(ctx) {
  const { s, now } = ctx;
  const a = evidence(s.h, s.level, now);
  const cp = period(s.h);

  return `<div class="row between" style="margin-bottom:14px">
    <h1>Günlük</h1>
    <div class="row">
      ${s.h.length ? '<button type="button" data-click="go" data-tab="4">Son çalışmayı aç</button>' : ''}
      <button type="button" class="linkbtn" data-click="go" data-tab="5">Öğrenme yolum →</button>
    </div>
  </div>

  <section>
    <h2>${levels[s.level]} · Planlı sesli çalışmalar</h2>
    <div class="stat-row">
      <div class="stat-box"><strong>${a.total}</strong><span>${levels[s.level]} sesli oturum</span></div>
      <div class="stat-box"><strong>${cp.count}</strong><span>Toplam planlı oturum</span></div>
      <div class="stat-box"><strong>${a.people}</strong><span>Dinleyici yorumlu görüşme</span></div>
    </div>
    <p class="note">${a.again
      ? `İkinci denemelerin ${a.better} / ${a.again} tanesinde daha az destek aldın.`
      : 'Henüz iki denemeyi karşılaştırabileceğin veri yok.'}</p>
    ${a.units.map((q, j) => `
      <div class="line">
        <strong>${esc(units[s.level * 4 + j].name)}</strong> · ${statuses[q.status]}
        ${q.due ? `<br><small>Kontrol · ${formatDate(q.due)}</small>` : ''}
      </div>
    `).join('')}
    <details>
      <summary>Her beceride son 10 gözlem</summary>
      <p class="muted">Yardımsız deneme / gözlenen deneme</p>
      ${a.detail.map(([x, y], i) => `<p>${metrics[i]} · <strong>${x} / ${y}</strong></p>`).join('')}
    </details>
  </section>

  <section>
    <h2>Yedekleme ve veri güvenliği</h2>
    <p class="muted">Kayıtlar yalnızca bu tarayıcıda tutulur. Cihaz değiştirirken veya tarayıcı verilerini temizlemeden önce yedeğini indir. V2–V5 sürümlerinden aldığın yedekleri buraya yükleyebilirsin.</p>
    <div class="row" style="margin:12px 0">
      <button type="button" class="primary" data-click="backup">Yedeği indir (.json)</button>
      <button type="button" data-click="pilot" ${!s.h.length ? 'disabled' : ''}>Deneme özeti indir</button>
    </div>
    <label>V2, V3, V3.1, V4 veya V5 yedeğini yükle
      <input type="file" accept=".json" data-change="restore">
    </label>
  </section>

  <section>
    <h2>Ortak kontrol</h2>
    <p class="muted">Başlarken ve dört haftada bir yeni bir dinleyiciyle üç işi dene: kendini tanıt ve soru sor, bir ürünün yararını anlat, belirsiz bir isteği netleştir. Hangi yardımı aldığını bir örnekle yaz.</p>
    <textarea id="bt" aria-label="Ortak görev notu" placeholder="Gözlemini buraya yaz..."></textarea>
    <button type="button" class="btn-soft" data-click="bench">Kontrolü kaydet</button>
    ${s.bench.map(b => `<p class="line"><strong>${esc(b.date)}</strong> · ${esc(b.text)}</p>`).join('')}
  </section>

  <details>
    <summary>Tüm denemeler · ${s.h.length}</summary>
    ${!s.h.length ? '<p class="muted">Henüz kaydedilmiş bir oturum yok.</p>' : s.h.slice().reverse().map(r => `
      <div class="line">
        <strong>${formatDate(r.ts)} · ${esc(raw[r.id][0])}</strong><br>
        <small>${r.core ? 'Plan' : 'Ek prova'} · ${levels[Math.floor(r.u / 4)]} · ${kinds[r.kind]} · ${sourceText(r)} · ${scale[r.m[0]]} → ${scale[r.retry]}</small>
        <p>${[
          r.evidence,
          r.fix,
          r.next,
          r.listener,
          r.where,
          r.pilot,
          r.transfer ? 'Yeni cümlem · ' + r.transfer : '',
          r.practice ? 'Ek deneme · ' + words[r.practice] : ''
        ].filter(Boolean).map(esc).join('<br>')}</p>
        <button type="button" data-click="pick" data-id="${r.id}">Ek prova yap</button>
      </div>
    `).join('')}
  </details>
  ${s.prior.length ? `<details><summary>V2 arşivi · ${s.prior.length}</summary>${s.prior.map(r => `<p>${esc(r.date)} · ${esc(r.evidence)} ${esc(r.fix)}</p>`).join('')}</details>` : ''}`;
}

export function renderOutcome(r) {
  return (r.practice
    ? `<p class="note-sage">Günlüğe eklendi · ${words[r.practice]}. ${r.practice === 4 ? 'Sonraki kontrolde örneksiz dene.' : 'Bir sonraki turda desteği azaltmayı dene.'}</p>`
    : '') +
    `<small>Bu öz değerlendirme plan puanını değiştirmez.</small>
    <div class="action">
      <button type="button" data-click="finish-drill" data-val="4">Kendim yaptım</button>
      <button type="button" data-click="finish-drill" data-val="3">İpucu aldım</button>
      <button type="button" data-click="finish-drill" data-val="1">Henüz olmadı</button>
    </div>`;
}

export function renderSummary(ctx) {
  const { s, now } = ctx;
  const r = s.h[s.h.length - 1];
  if (!r) {
    return `<section><h2>Henüz kaydedilmiş çalışma yok</h2><p class="muted">İlk oturumunu tamamladığında özetin burada görünecek.</p><button type="button" class="primary" data-click="go" data-tab="0">Planıma dön</button></section>`;
  }
  const p = s.p;
  const st = state(r.u, s.h, now);
  const plan = r.core && r.kind < 2;
  const next = st.status === 1
    ? 'Aynı beceriyi yeniden dene.'
    : st.due
      ? 'Yeni durumda kontrol · ' + new Date(st.due).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
      : '';
  const result = r.retry
    ? (r.retry > r.m[0] ? 'İkinci turda daha az destek kullandın.' : r.retry === r.m[0] ? 'İki turda da aynı seçeneği işaretledin.' : 'İkinci turda hedefe ulaşmak daha zor oldu.')
    : 'İkinci deneme değerlendirilmedi.';

  const u = units[r.u];
  const drillHtml = r.core ? `
    <section class="drill">
      <span class="eyebrow">İSTEĞE BAĞLI · 1 DAKİKA</span>
      <h2>Bir de burada dene</h2>
      <p>${esc(hint(r))}</p>
      <p class="dialog">${esc(practice[r.u])}</p>
      <details>
        <summary>Bir başlangıç göster</summary>
        <blockquote lang="en">${esc(u.stem)}</blockquote>
        <p lang="en">${esc(u.model)}</p>
        <small>Örneği yeni duruma uyarla.</small>
      </details>
      <label>Yeni cümlem
        <textarea maxlength="500" placeholder="Önce sesli söyle, sonra istersen yaz." data-transfer="1">${esc(r.transfer || '')}</textarea>
      </label>
      <div id="outcome" aria-live="polite">${renderOutcome(r)}</div>
    </section>
  ` : '';

  return `<div class="grid">
    <div>
      <section>
        <span class="tag green">${plan ? '✓ Planlı oturum tamamlandı' : '✓ Prova kaydedildi'}</span>
        <h1 style="margin:14px 0 6px">${esc(r.core ? units[r.u].name : raw[r.id][0])}</h1>
        <small>${sourceText(r)}</small>
        <div class="duo">
          <div>İlk deneme<b>${words[r.m[0]]}</b></div>
          <div>Tekrar<b>${r.retry ? words[r.retry] : 'Ölçülmedi'}</b></div>
        </div>
        <p>${result}</p>
        <blockquote>${esc(r.evidence)}</blockquote>
        ${r.fix ? `<p class="muted">Tekrar cümlen</p><p class="dialog" lang="en">${esc(r.fix)}</p>` : ''}
        ${r.listener ? `<p><strong>Dinleyicinin anladığı:</strong> ${esc(r.listener)}</p>` : ''}
        <div class="note"><strong>Sonraki denemende</strong><br>${esc(r.next || hint(r))}</div>
        <p class="muted">${plan
          ? (r.m[0] === 4 && !r.m[1] ? 'Etkileşim gözlenmedi. Beceri takibi değişmedi.' : `${statuses[st.status]}${next ? '<br>' + next : ''}`)
          : 'Bu prova günlüğünde. Planlı konuşma sayın değişmedi.'}</p>
      </section>
    </div>
    <aside>
      <section>
        <h2>${plan ? 'Bugün burada durabilirsin.' : 'Planına dönebilirsin.'}</h2>
        <p class="muted">Sıradaki çalışma · ${esc(raw[p.id][0])}</p>
        <div class="action">
          <button type="button" class="primary" data-click="go" data-tab="0">Planıma dön →</button>
          <button type="button" class="linkbtn" data-click="go" data-tab="5">Öğrenme yolum</button>
        </div>
      </section>
    </aside>
  </div>${drillHtml}`;
}

export function renderGuide() {
  const paths = [
    'M5 4h19v24H5z M10 10h9m-9 6h6m-6 6h9',
    'M3 5h25v17H15l-7 6v-6H3z M9 12v3m5-6v9m5-6v3',
    'M3 16l9 9L29 6'
  ];
  return `<h1>Rehber</h1>
  <section>
    <h2>Bir oturum nasıl biter?</h2>
    <div class="flow">
      ${['Hazırlan', 'Konuş', 'Değerlendir'].map((x, i) => `
        <div>
          <svg aria-hidden="true" viewBox="0 0 32 32"><path d="${paths[i]}"/></svg>
          <h3>${i + 1} · ${x}</h3>
          <p class="muted">${[
            'Planım’da hedefi oku. İpucu ve dinleme isteğe bağlı.',
            'Bir soruya yanıt ver. Bir ayrıntıyı değiştirip yeniden dene.',
            'Görev puanını seç, bir örnek yaz ve kaydet.'
          ][i]}</p>
        </div>
      `).join('')}
    </div>
  </section>

  <div class="tiles">
    <section>
      <h2>Ana plan → İlerleme</h2>
      <p class="muted">Sesli yapay zekâ veya gerçek kişiyle çalış.</p>
      <details>
        <summary>Sesli yapay zekâ</summary>
        <p>Yönergeyi kopyala, ayrı bir sesli sohbete yapıştır. “Bitir” de, düzeltmeyi dene. Son satırı değerlendirmeye aktar veya kendin puanla.</p>
      </details>
      <details>
        <summary>Gerçek kişi</summary>
        <p>Kartı göster. Soruyu yanıtla, partnerinin ne anladığını sor. Yorumu değerlendirmeye ekle.</p>
      </details>
    </section>
    <section>
      <h2>Prova → Günlük</h2>
      <p class="muted">Bu çalışmaları atlayabilirsin.</p>
      <details>
        <summary>Tek başına veya yazılı</summary>
        <p>Soruyu sesli yanıtla ya da yaz. İkinci denemeni ilkiyle karşılaştır. Ardından planlı bir konuşma yap.</p>
      </details>
      <details>
        <summary>Ek prova</summary>
        <p>İstediğin konuyu seç. Sesli olsa bile düzeyini etkilemez. “Planıma dön” ile kaldığın yere dön.</p>
      </details>
    </section>
  </div>

  <section style="margin-top:16px">
    <h2>Düzeyim ne zaman değişir?</h2>
    <div class="flow">
      <div><em>4 beceri</em>Her birinde yardımsız başarını 24 saat ve ardından 7 gün sonra farklı durumlarda göster.</div>
      <div><em>2 yorum</em>İki farklı beceride gerçek bir dinleyicinin ne anladığını yaz.</div>
      <div><em>Sen seç</em>Kontrollerin güncelse Öğrenme yolum’da öneriyi görürsün. Düzeyi sen değiştirirsin.</div>
    </div>
    <button type="button" class="linkbtn" data-click="go" data-tab="5">Becerilerimi göster →</button>
  </section>

  <details>
    <summary>İlk 10 dakika ve gizlilik</summary>
    <p>Planım → Ayarlar’dan 10 dakikayı seç. 2 dakika dinle, 6 dakika konuş, 2 dakika tekrar et. İlk üç çalışmada takıldığın noktaları not edebilirsin. Kayıtlar bu tarayıcıda kalır. Yönergeyi paylaşmadan önce kişisel bilgileri çıkar. Gerçek bir kişiyle çalışırken izin al.</p>
  </details>
  <details>
    <summary>Öneriler nasıl seçiliyor?</summary>
    <p>26 hafta, haftada beş planlı sesli çalışma için bir sayım düzenidir. Bir oturumu kaydetmek bir beceri kazandığın anlamına gelmez. Tek başına, yazılı ve serbest ek provalar yalnız günlüğe girer.</p>
    <p>Hem görev hem etkileşim yardımsızsa ilk kanıt oluşur. En az 24 saat sonra başka bir bağlamda, ardından en az yedi gün sonra yeniden denersin. Sonraki kontrol aralığı 21 gündür. Üst üste iki başarısız ölçümde ilgili seri yeniden başlar, geçmiş kaybolmaz. Bunlar tasarım tercihleridir.</p>
    <p>Bir düzeyin dört hedefinde gecikmeli başarı ve iki hedefte dinleyici yorumu varsa üst düzeyi deneme önerilir. Bu bir CEFR belgesi değildir. Zorluğu Ayarlar’dan değiştirebilirsin. C1 ve C2 için ayrıca yeni içerikler ve uzmanla bağımsız değerlendirme gerekir.</p>
  </details>
  <details>
    <summary>Altı düzey · 24 konuşma hedefi</summary>
    ${levels.map((x, i) => `<h3>${x}</h3><p>${units.slice(i * 4, i * 4 + 4).map(u => esc(u.name)).join(' → ')}</p>`).join('')}
  </details>
  <details>
    <summary>Kaynaklar ve sınırlar</summary>
    <p>Özgün görevler, yardım ölçeği ve tekrar tarihleri bu uygulama için hazırlandı. Sınav soruları temsili, Erasmus ve vakıf süreçleri kuruma göre değişir. Bağlantılar öğretim dayanaklarını, içerik ve arayüz örneklerini içerir.</p>
    <p>${sourcesHtml(links.map((_, i) => i))}</p>
  </details>`;
}

export function renderPage(ctx) {
  const showReturn = ctx.tab !== 4 && ctx.s.p.extra;
  const views = {
    0: () => renderHome(ctx),
    1: () => renderLibrary(ctx),
    2: () => renderStats(ctx),
    3: () => renderGuide(),
    4: () => renderSummary(ctx),
    5: () => renderProgression(ctx)
  };
  return (showReturn ? returnBar(ctx) : '') + views[ctx.tab]();
}
