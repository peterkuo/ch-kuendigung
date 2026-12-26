'use strict';

const el = id => document.getElementById(id);
const storageKey = 'ch-kuendigung.language';
const stateKey = 'ch-kuendigung.state.v1';
const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

function getTodayISO() {
  const now = new Date();
  return formatISO({
    y: now.getFullYear(),
    m: now.getMonth() + 1,
    d: now.getDate()
  });
}

function defaultState() {
  return normalizeConfig({
    mode: 'employment',
    direction: 'fromNotice',
    refDate: getTodayISO(),
    empTier: 'yr2_9',
    cantonRule: 'zh_city',
    leaseMonths: 3
  }, getTodayISO());
}

let state = loadState();
let lastUndoSnapshot = null;
let toastTimer = 0;

function showToast(message, options = {}) {
  if (!toast || !toastText) return;
  const durationMs = options.durationMs ?? 1800;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (options.canUndo && undoBtn) {
    undoBtn.hidden = false;
    toast.classList.add('has-action');
  } else if (undoBtn) {
    undoBtn.hidden = true;
    toast.classList.remove('has-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(() => {
    toast.classList.remove('show', 'has-action');
    if (undoBtn) undoBtn.hidden = true;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }, durationMs);
}

function loadState() {
  const today = getTodayISO();
  try {
    const raw = localStorage.getItem(stateKey);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaultState();
    return normalizeConfig(parsed, today);
  } catch {
    return defaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(stateKey, JSON.stringify({ ...state, schemaVersion: 1 }));
  } catch {
    // Ignore storage quota or private mode restrictions cleanly.
  }
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(storageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function formatDisplayDate(iso) {
  const d = parseISO(iso);
  if (!d) return iso;
  return String(d.d).padStart(2, '0') + '.' + String(d.m).padStart(2, '0') + '.' + d.y;
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle;
  el('appTitle').textContent = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', t[id]);
  }
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (Object.hasOwn(t, key)) node.textContent = t[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'ch-kuendigung', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(storageKey, choice);
    else localStorage.removeItem(storageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => { if (!choice) translate(); });
el('help').onclick = () => dialog.showModal();

const shareBtn = el('share');
if (shareBtn) {
  shareBtn.onclick = async () => {
    const t = messages[currentLang()];
    const url = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
    const title = document.title;
    const summary = url ? `${title} — ${url}` : title;
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share(url ? { title, text: title, url } : { title, text: title });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(summary);
        showToast(t.shareCopied);
        return;
      } catch {}
    }
    try {
      const area = document.createElement('textarea');
      area.value = summary;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      showToast(ok ? t.shareCopied : t.shareFailed);
    } catch {
      showToast(t.shareFailed);
    }
  };
}

function statusLabelFor(status, t) {
  if (status === 'passed') return t.statusPassed;
  if (status === 'urgent') return t.statusUrgent;
  if (status === 'weekend') return t.statusWeekend;
  return t.statusOpen;
}

function formatCountdown(days, t) {
  if (days < 0) return t.daysPassedLabel.replace('{n}', String(Math.abs(days)));
  return t.daysUnit.replace('{n}', String(days));
}

function activeRuleLabel(t) {
  if (state.mode === 'employment') {
    const tierMap = {
      probation: t.tierProbation + ' (' + t.tierProbationSub + ')',
      yr1: t.tierYr1 + ' (' + t.tierYr1Sub + ')',
      yr2_9: t.tierYr2_9 + ' (' + t.tierYr2_9Sub + ')',
      yr10plus: t.tierYr10plus + ' (' + t.tierYr10plusSub + ')'
    };
    return tierMap[state.empTier];
  }
  const cantonMap = {
    zh_city: t.cantonZhCity,
    zh_quarter: t.cantonZhQuarter,
    be_city: t.cantonBeCity,
    month_end_no_dec: t.cantonMonthEndNoDec,
    all_months: t.cantonAllMonths
  };
  return cantonMap[state.cantonRule] + ' · ' + state.leaseMonths + 'm';
}

function render() {
  const t = messages[currentLang()];
  const todayISO = getTodayISO();
  const res = calculateNotice(state, todayISO);
  state = res.config;

  const isToTarget = state.direction === 'toTarget';
  const heroIsReceipt = isToTarget;
  el('heroLabel').textContent = heroIsReceipt ? t.heroReceiptLabel : t.heroEndLabel;
  el('receiptLabel').textContent = isToTarget ? t.heroEndLabel : t.sameExitReceiptLabel;

  const pill = el('statusPill');
  pill.dataset.status = res.status;
  pill.textContent = statusLabelFor(res.status, t);

  if (heroIsReceipt) {
    el('heroDate').textContent = formatDisplayDate(res.latestReceiptDate);
    const wdKey = 'wd' + res.receiptWeekday;
    el('heroSub').textContent = t[wdKey] + ' · ' +
      (state.mode === 'employment' && state.empTier === 'probation' ? t.metaAnyDay : t.metaMonthEnd);
    el('receiptDateVal').textContent = formatDisplayDate(res.endDate);
  } else {
    el('heroDate').textContent = formatDisplayDate(res.endDate);
    const wdKey = 'wd' + res.endWeekday;
    el('heroSub').textContent = t[wdKey] + ' · ' +
      (state.mode === 'employment' && state.empTier === 'probation' ? t.metaAnyDay : t.metaMonthEnd);
    el('receiptDateVal').textContent = formatDisplayDate(res.latestReceiptDate);
  }

  el('sendByVal').textContent = formatDisplayDate(res.recommendedSendDate);
  el('daysLeftVal').textContent = formatCountdown(res.daysUntilReceipt, t);

  // Warning banner for weekend cutoff
  const warn = el('warningBanner');
  if (res.receiptOnWeekend) {
    warn.hidden = false;
    el('warningText').textContent = t.weekendWarning.replace('{postal}', formatDisplayDate(res.lastPostalDay));
  } else {
    warn.hidden = true;
    el('warningText').textContent = '';
  }

  // Slip or snapped hint
  const slip = el('slipHint');
  if (state.direction === 'fromNotice' && res.missedCutoffEnd) {
    slip.hidden = false;
    slip.textContent = t.missedSlipLabel.replace('{date}', formatDisplayDate(res.missedCutoffEnd));
  } else if (state.direction === 'toTarget' && res.snappedFromMidMonth && res.nextOfficialEnd) {
    slip.hidden = false;
    slip.textContent = t.snappedHint
      .replace('{end}', formatDisplayDate(res.endDate))
      .replace('{nextEnd}', formatDisplayDate(res.nextOfficialEnd))
      .replace('{nextReceipt}', formatDisplayDate(res.nextLatestReceipt));
  } else {
    slip.hidden = true;
    slip.textContent = '';
  }

  // Controls sync
  el('refDateLabel').textContent = isToTarget ? t.refDateTargetLabel : t.refDateNoticeLabel;
  const dateInput = el('refDate');
  if (document.activeElement !== dateInput) dateInput.value = state.refDate;

  el('empPanel').hidden = state.mode !== 'employment';
  el('leasePanel').hidden = state.mode !== 'lease';

  for (const btn of document.querySelectorAll('[data-mode]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.mode === state.mode));
  }
  for (const btn of document.querySelectorAll('[data-dir]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.dir === state.direction));
  }
  for (const btn of document.querySelectorAll('[data-tier]')) {
    btn.setAttribute('aria-pressed', String(btn.dataset.tier === state.empTier));
  }
  for (const btn of document.querySelectorAll('[data-lease-months]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.leaseMonths) === state.leaseMonths));
  }
  el('cantonRule').value = state.cantonRule;

  // Upcoming dates rows
  const container = el('upcomingRows');
  const rows = [];
  for (const item of res.upcoming) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'upcoming-row';
    if (state.direction === 'toTarget' && state.refDate === item.endDate) {
      row.setAttribute('aria-current', 'date');
    }
    const c1 = document.createElement('strong');
    c1.textContent = formatDisplayDate(item.endDate);
    const c2 = document.createElement('span');
    c2.textContent = formatDisplayDate(item.latestReceiptDate);
    const c3 = document.createElement('span');
    c3.textContent = formatDisplayDate(item.recommendedSendDate);
    const badge = document.createElement('span');
    badge.className = 'row-badge';
    badge.dataset.status = item.status;
    badge.textContent = formatCountdown(item.daysUntilReceipt, t);
    row.append(c1, c2, c3, badge);
    row.onclick = () => {
      state = normalizeConfig({ ...state, direction: 'toTarget', refDate: item.endDate }, todayISO);
      saveState();
      render();
    };
    rows.push(row);
  }
  container.replaceChildren(...rows);
}

for (const btn of document.querySelectorAll('[data-mode]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, mode: btn.dataset.mode }, getTodayISO());
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('[data-dir]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, direction: btn.dataset.dir }, getTodayISO());
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('[data-tier]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, empTier: btn.dataset.tier }, getTodayISO());
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('[data-lease-months]')) {
  btn.onclick = () => {
    state = normalizeConfig({ ...state, leaseMonths: Number(btn.dataset.leaseMonths) }, getTodayISO());
    saveState();
    render();
  };
}

el('cantonRule').onchange = () => {
  state = normalizeConfig({ ...state, cantonRule: el('cantonRule').value }, getTodayISO());
  saveState();
  render();
};

el('refDate').oninput = () => {
  const val = el('refDate').value;
  if (parseISO(val)) {
    state = normalizeConfig({ ...state, refDate: val }, getTodayISO());
    saveState();
    render();
  }
};
el('refDate').onblur = () => { el('refDate').value = state.refDate; };

el('quickToday').onclick = () => {
  state = normalizeConfig({ ...state, refDate: getTodayISO() }, getTodayISO());
  saveState();
  render();
};

el('quickMonthEnd').onclick = () => {
  const cur = parseISO(state.refDate) || parseISO(getTodayISO());
  const end = addMonthsEnd(cur.y, cur.m, 0);
  state = normalizeConfig({ ...state, refDate: formatISO(end) }, getTodayISO());
  saveState();
  render();
};

el('quickNextMonth').onclick = () => {
  const cur = parseISO(state.refDate) || parseISO(getTodayISO());
  const next = addMonthsEnd(cur.y, cur.m, 1);
  state = normalizeConfig({ ...state, refDate: formatISO(next) }, getTodayISO());
  saveState();
  render();
};

el('copySummary').onclick = async () => {
  const t = messages[currentLang()];
  const res = calculateNotice(state, getTodayISO());
  const text = t.summaryTemplate
    .replace('{rule}', activeRuleLabel(t))
    .replace('{end}', formatDisplayDate(res.endDate))
    .replace('{receipt}', formatDisplayDate(res.latestReceiptDate))
    .replace('{mail}', formatDisplayDate(res.recommendedSendDate));
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      showToast(t.copied);
    } else {
      showToast(t.copyFallback);
    }
  } catch {
    showToast(t.copyFallback);
  }
};

el('resetBtn').onclick = () => {
  lastUndoSnapshot = { ...state };
  state = defaultState();
  saveState();
  render();
  showToast(messages[currentLang()].resetDone, { durationMs: 4200, canUndo: true });
};

undoBtn.onclick = () => {
  if (!lastUndoSnapshot) return;
  state = normalizeConfig(lastUndoSnapshot, getTodayISO());
  lastUndoSnapshot = null;
  saveState();
  render();
  clearTimeout(toastTimer);
  toast.classList.remove('show', 'has-action');
  undoBtn.hidden = true;
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
};

document.addEventListener('keydown', event => {
  if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey) {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (!dialog.open) {
      event.preventDefault();
      dialog.showModal();
    }
  }
});

window.addEventListener('error', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});
window.addEventListener('unhandledrejection', () => {
  showToast('Unexpected error. Use Reset if display looks wrong.', { durationMs: 3000 });
});

translate();
