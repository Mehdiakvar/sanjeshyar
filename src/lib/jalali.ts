/**
 * تبدیل و قالب‌بندی تاریخ شمسی (جلالی)
 * پیاده‌سازی الگوریتم استاندارد jalaali — خروجی بین سرور و کلاینت یکسان است
 * تا مشکل ناهماهنگی hydration پیش نیاید.
 */

function div(a: number, b: number): number {
  return ~~(a / b);
}
function mod(a: number, b: number): number {
  return a - ~~(a / b) * b;
}

const BREAKS = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192,
  2262, 2324, 2394, 2456, 3178,
];

function jalCal(jy: number) {
  const bl = BREAKS.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = BREAKS[0];
  let jump = 0;
  let leap = 0;
  let n = 0;

  for (let i = 1; i < bl; i += 1) {
    const jm = BREAKS[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  n = jy - jp;

  leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;

  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;

  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;

  return { leap, gy, march };
}

function g2d(gy: number, gm: number, gd: number): number {
  let d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

function d2g(jdn: number): { gy: number; gm: number; gd: number } {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}

function j2d(jy: number, jm: number, jd: number): number {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}

function d2j(jdn: number): { jy: number; jm: number; jd: number } {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;
  let jm: number;
  let jd: number;

  if (k >= 0) {
    if (k <= 186) {
      jm = 1 + div(k, 31);
      jd = mod(k, 31) + 1;
    } else {
      k -= 186;
      jm = 7 + div(k, 30);
      jd = mod(k, 30) + 1;
    }
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
    jm = 1 + div(k, 31);
    jd = mod(k, 31) + 1;
  }
  return { jy, jm, jd };
}

export type JalaliParts = { jy: number; jm: number; jd: number };

// ایران از سال ۱۴۰۱ ساعت تابستانی ندارد — آفست ثابت UTC+03:30
// همه قالب‌ها با ساعت دیواری تهران رندر می‌شوند تا بین سرور و کلاینت یکسان باشد.
const TZ_OFFSET_MIN = 210;

function tehranParts(date: Date) {
  const t = new Date(date.getTime() + TZ_OFFSET_MIN * 60 * 1000);
  return {
    y: t.getUTCFullYear(),
    m: t.getUTCMonth() + 1,
    d: t.getUTCDate(),
    hh: t.getUTCHours(),
    mm: t.getUTCMinutes(),
    wd: t.getUTCDay(),
  };
}

export function toJalali(date: Date): JalaliParts {
  const t = tehranParts(date);
  return d2j(g2d(t.y, t.m, t.d));
}

export function jalaliToGregorian(jy: number, jm: number, jd: number): { gy: number; gm: number; gd: number } {
  return d2g(j2d(jy, jm, jd));
}

export function jalaliToISODate(jy: number, jm: number, jd: number): string {
  const g = jalaliToGregorian(jy, jm, jd);
  return `${String(g.gy).padStart(4, "0")}-${String(g.gm).padStart(2, "0")}-${String(g.gd).padStart(2, "0")}`;
}

export function isJalaliValid(jy: number, jm: number, jd: number): boolean {
  if (jy < 1200 || jy > 1500 || jm < 1 || jm > 12 || jd < 1) return false;
  const maxDay = jm <= 6 ? 31 : jm <= 11 ? 30 : jalCal(jy).leap === 0 ? 30 : 29;
  return jd <= maxDay;
}

const MONTHS = [
  "فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور",
  "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند",
];

// getDay(): 0=یکشنبه ... 6=شنبه
const WEEKDAYS = ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"];

const FA = "۰۱۲۳۴۵۶۷۸۹";
function fa(n: number, len = 2): string {
  return String(n).padStart(len, "0").replace(/[0-9]/g, (d) => FA[Number(d)]);
}

/** ۱۴۰۵/۰۹/۲۰ */
export function jDate(date: Date): string {
  const { jy, jm, jd } = toJalali(date);
  return `${fa(jy, 4)}/${fa(jm)}/${fa(jd)}`;
}

/** ۲۰ آذر ۱۴۰۵ */
export function jDateLong(date: Date): string {
  const { jy, jm, jd } = toJalali(date);
  return `${fa(jd, 1)} ${MONTHS[jm - 1]} ${fa(jy, 4)}`;
}

/** شنبه، ۲۰ آذر ۱۴۰۵ */
export function jDateWeekday(date: Date): string {
  return `${WEEKDAYS[tehranParts(date).wd] as string}، ${jDateLong(date)}`;
}

/** ۱۴۰۵/۰۹/۲۰ ساعت ۱۴:۳۰ */
export function jDateTime(date: Date): string {
  const { hh, mm } = tehranParts(date);
  return `${jDate(date)} ساعت ${fa(hh)}:${fa(mm)}`;
}

/** برچسب کوتاه برای محور نمودار: ۰۹/۲۰ */
export function jDateShort(date: Date): string {
  const { jm, jd } = toJalali(date);
  return `${fa(jm)}/${fa(jd)}`;
}

/** اجزای امروز شمسی */
export function todayJalali(): JalaliParts {
  return toJalali(new Date());
}
