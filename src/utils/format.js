export function jd(amount) {
  return 'JD ' + (Number(amount) || 0).toFixed(2);
}

export const DAY_NAMES = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export function dayName(i) {
  let name = DAY_NAMES[i % 7];
  if (i >= 7) name += ' (wk 2)';
  return name;
}

export function fmtDate(d) {
  const date = new Date(d);
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function timeAgo(d) {
  const seconds = (Date.now() - new Date(d).getTime()) / 1000;
  if (seconds < 3600) {
    return Math.max(1, Math.round(seconds / 60)) + ' min ago';
  }
  if (seconds < 86400) {
    return Math.round(seconds / 3600) + ' h ago';
  }
  return Math.round(seconds / 86400) + ' d ago';
}

export function pct(part, whole) {
  if (!whole || whole <= 0) return 0;
  const value = Math.round((part / whole) * 100);
  return value > 100 ? 100 : value;
}

export function cap(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// keep in sync with server password rules
export function validatePassword(pw) {
  if (!pw || pw.length < 8) return 'Password must be at least 8 characters';
  if (!/[A-Za-z]/.test(pw)) return 'Password needs a letter';
  if (!/[0-9]/.test(pw)) return 'Password needs a number';
  return null;
}

export function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email || '');
}