'use strict';

const EMPLOYMENT_TIERS = Object.freeze({
  probation: Object.freeze({ id: 'probation', days: 7, months: 0, monthEnd: false, article: 'OR Art. 335b' }),
  yr1: Object.freeze({ id: 'yr1', days: 0, months: 1, monthEnd: true, article: 'OR Art. 335c' }),
  yr2_9: Object.freeze({ id: 'yr2_9', days: 0, months: 2, monthEnd: true, article: 'OR Art. 335c' }),
  yr10plus: Object.freeze({ id: 'yr10plus', days: 0, months: 3, monthEnd: true, article: 'OR Art. 335c' })
});

const CANTON_RULES = Object.freeze({
  zh_city: Object.freeze({ id: 'zh_city', allowedMonths: [3, 9] }),
  zh_quarter: Object.freeze({ id: 'zh_quarter', allowedMonths: [3, 6, 9] }),
  be_city: Object.freeze({ id: 'be_city', allowedMonths: [4, 10] }),
  month_end_no_dec: Object.freeze({ id: 'month_end_no_dec', allowedMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] }),
  all_months: Object.freeze({ id: 'all_months', allowedMonths: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] })
});

const LEASE_MONTHS = Object.freeze([3, 4, 6]);
const MS_PER_DAY = 86_400_000;

function daysInMonth(y, m) {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

function parseISO(str) {
  if (typeof str !== 'string') return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str.trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (y < 1970 || y > 2100 || m < 1 || m > 12) return null;
  if (d < 1 || d > daysInMonth(y, m)) return null;
  return { y, m, d };
}

function formatISO(date) {
  return String(date.y).padStart(4, '0') + '-' +
    String(date.m).padStart(2, '0') + '-' +
    String(date.d).padStart(2, '0');
}

function toUTC(date) {
  return Date.UTC(date.y, date.m - 1, date.d);
}

function fromUTC(ms) {
  const dt = new Date(ms);
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
}

function addDays(date, n) {
  return fromUTC(toUTC(date) + n * MS_PER_DAY);
}

function diffDays(from, to) {
  return Math.round((toUTC(to) - toUTC(from)) / MS_PER_DAY);
}

function weekdayOf(date) {
  return new Date(toUTC(date)).getUTCDay(); // 0=Sun .. 6=Sat
}

function lastDayOfMonth(y, m) {
  return { y, m, d: daysInMonth(y, m) };
}

function shiftMonth(y, m, delta) {
  const total = y * 12 + (m - 1) + delta;
  const ny = Math.floor(total / 12);
  const nm = ((total % 12) + 12) % 12 + 1;
  return { y: ny, m: nm };
}

function addMonthsEnd(y, m, delta) {
  const target = shiftMonth(y, m, delta);
  return lastDayOfMonth(target.y, target.m);
}

function lastPostalDayFor(date) {
  let cur = date;
  while (weekdayOf(cur) === 0 || weekdayOf(cur) === 6) {
    cur = addDays(cur, -1);
  }
  return cur;
}

function recommendedMailDate(receiptDate) {
  let cur = receiptDate;
  let businessSteps = 0;
  while (businessSteps < 3) {
    cur = addDays(cur, -1);
    const wd = weekdayOf(cur);
    if (wd !== 0 && wd !== 6) businessSteps++;
  }
  return cur;
}

function findNextAllowedMonthEnd(y, m, allowedMonths) {
  for (let k = 0; k < 24; k++) {
    const cand = shiftMonth(y, m, k);
    if (allowedMonths.includes(cand.m)) {
      return lastDayOfMonth(cand.y, cand.m);
    }
  }
  return lastDayOfMonth(y, m);
}

function findPrevAllowedMonthEnd(y, m, allowedMonths) {
  for (let k = 0; k < 24; k++) {
    const cand = shiftMonth(y, m, -k);
    if (allowedMonths.includes(cand.m)) {
      return lastDayOfMonth(cand.y, cand.m);
    }
  }
  return lastDayOfMonth(y, m);
}

function todayFallbackISO() {
  const now = new Date();
  return formatISO({
    y: now.getFullYear(),
    m: now.getMonth() + 1,
    d: now.getDate()
  });
}

function normalizeConfig(raw = {}, todayISO = todayFallbackISO()) {
  const mode = raw.mode === 'lease' ? 'lease' : 'employment';
  const direction = raw.direction === 'toTarget' ? 'toTarget' : 'fromNotice';
  const today = parseISO(todayISO) ? todayISO : '2026-06-15';
  const refDate = parseISO(raw.refDate) ? raw.refDate : today;
  const empTier = Object.hasOwn(EMPLOYMENT_TIERS, raw.empTier) ? raw.empTier : 'yr2_9';
  const cantonRule = Object.hasOwn(CANTON_RULES, raw.cantonRule) ? raw.cantonRule : 'zh_city';
  const rawLeaseM = Number(raw.leaseMonths);
  const leaseMonths = LEASE_MONTHS.includes(rawLeaseM) ? rawLeaseM : 3;
  return { mode, direction, refDate, empTier, cantonRule, leaseMonths };
}

function buildMeta(endDate, latestReceiptDate, today) {
  const wd = weekdayOf(latestReceiptDate);
  const receiptOnWeekend = wd === 0 || wd === 6;
  const lastPostal = lastPostalDayFor(latestReceiptDate);
  const sendDate = recommendedMailDate(latestReceiptDate);
  const daysUntilReceipt = diffDays(today, latestReceiptDate);
  const daysUntilEnd = diffDays(today, endDate);
  let status = 'open';
  if (daysUntilReceipt < 0) status = 'passed';
  else if (daysUntilReceipt <= 14) status = 'urgent';
  else if (receiptOnWeekend) status = 'weekend';

  return {
    endDate: formatISO(endDate),
    endWeekday: weekdayOf(endDate),
    latestReceiptDate: formatISO(latestReceiptDate),
    receiptWeekday: wd,
    receiptOnWeekend,
    lastPostalDay: formatISO(lastPostal),
    recommendedSendDate: formatISO(sendDate),
    daysUntilReceipt,
    daysUntilEnd,
    status
  };
}

function calculateNotice(rawConfig = {}, todayISO = todayFallbackISO()) {
  const config = normalizeConfig(rawConfig, todayISO);
  const today = parseISO(parseISO(todayISO) ? todayISO : config.refDate);
  const ref = parseISO(config.refDate);

  let primary;
  let missedCutoffEnd = null;
  let nextOfficialEnd = null;
  let nextLatestReceipt = null;
  let snappedFromMidMonth = false;
  const upcoming = [];

  if (config.mode === 'employment') {
    const tier = EMPLOYMENT_TIERS[config.empTier];
    if (!tier.monthEnd) {
      // Probation: 7 calendar days, any day
      if (config.direction === 'fromNotice') {
        const end = addDays(ref, tier.days);
        primary = buildMeta(end, ref, today);
        missedCutoffEnd = formatISO(addDays(end, 1));
      } else {
        const receipt = addDays(ref, -tier.days);
        primary = buildMeta(ref, receipt, today);
      }
      // Show 4 weekly reference milestones from today
      for (let i = 0; i < 4; i++) {
        const rec = addDays(today, i * 7);
        const end = addDays(rec, tier.days);
        upcoming.push(buildMeta(end, rec, today));
      }
    } else {
      const n = tier.months;
      if (config.direction === 'fromNotice') {
        const end = addMonthsEnd(ref.y, ref.m, n);
        const receipt = lastDayOfMonth(ref.y, ref.m);
        primary = buildMeta(end, receipt, today);
        missedCutoffEnd = formatISO(addMonthsEnd(ref.y, ref.m + 1, n));
      } else {
        const isMonthEnd = ref.d === daysInMonth(ref.y, ref.m);
        const end = isMonthEnd ? ref : addMonthsEnd(ref.y, ref.m, -1);
        if (!isMonthEnd) {
          snappedFromMidMonth = true;
          const nextEnd = lastDayOfMonth(ref.y, ref.m);
          nextOfficialEnd = formatISO(nextEnd);
          nextLatestReceipt = formatISO(addMonthsEnd(nextEnd.y, nextEnd.m, -n));
        }
        const receipt = addMonthsEnd(end.y, end.m, -n);
        primary = buildMeta(end, receipt, today);
      }
      // Next 4 upcoming month-ends from today + n
      const firstEnd = addMonthsEnd(today.y, today.m, n);
      for (let i = 0; i < 4; i++) {
        const end = addMonthsEnd(firstEnd.y, firstEnd.m, i);
        const rec = addMonthsEnd(end.y, end.m, -n);
        upcoming.push(buildMeta(end, rec, today));
      }
    }
  } else {
    const rule = CANTON_RULES[config.cantonRule];
    const n = config.leaseMonths;
    if (config.direction === 'fromNotice') {
      const minTarget = shiftMonth(ref.y, ref.m, n);
      const end = findNextAllowedMonthEnd(minTarget.y, minTarget.m, rule.allowedMonths);
      const receipt = addMonthsEnd(end.y, end.m, -n);
      primary = buildMeta(end, receipt, today);
      const nextTarget = shiftMonth(end.y, end.m, 1);
      missedCutoffEnd = formatISO(findNextAllowedMonthEnd(nextTarget.y, nextTarget.m, rule.allowedMonths));
    } else {
      const isMonthEnd = ref.d === daysInMonth(ref.y, ref.m);
      const startBack = isMonthEnd ? { y: ref.y, m: ref.m } : shiftMonth(ref.y, ref.m, -1);
      const end = findPrevAllowedMonthEnd(startBack.y, startBack.m, rule.allowedMonths);
      if (formatISO(end) !== formatISO(ref)) {
        snappedFromMidMonth = true;
        const nextEnd = findNextAllowedMonthEnd(ref.y, ref.m, rule.allowedMonths);
        nextOfficialEnd = formatISO(nextEnd);
        nextLatestReceipt = formatISO(addMonthsEnd(nextEnd.y, nextEnd.m, -n));
      }
      const receipt = addMonthsEnd(end.y, end.m, -n);
      primary = buildMeta(end, receipt, today);
    }

    // Next 4 upcoming official moving dates whose endDate >= today + n months (or >= today)
    let cursor = shiftMonth(today.y, today.m, n);
    for (let i = 0; i < 4; i++) {
      const end = findNextAllowedMonthEnd(cursor.y, cursor.m, rule.allowedMonths);
      const rec = addMonthsEnd(end.y, end.m, -n);
      upcoming.push(buildMeta(end, rec, today));
      cursor = shiftMonth(end.y, end.m, 1);
    }
  }

  return {
    config,
    todayISO: formatISO(today),
    ...primary,
    snappedFromMidMonth,
    missedCutoffEnd,
    nextOfficialEnd,
    nextLatestReceipt,
    upcoming
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    EMPLOYMENT_TIERS,
    CANTON_RULES,
    LEASE_MONTHS,
    daysInMonth,
    parseISO,
    formatISO,
    addDays,
    diffDays,
    addMonthsEnd,
    normalizeConfig,
    calculateNotice
  };
}
