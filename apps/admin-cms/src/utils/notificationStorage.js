// v2 invalidates notifications created before stable row identifiers were
// used in their links. Old entries could point to a different table row.
export const HEADER_NOTIFICATIONS_KEY = 'cms_header_notifications_v4';
export const NOTIFICATION_RETENTION_DAYS = 7;

const retentionMs = NOTIFICATION_RETENTION_DAYS * 24 * 60 * 60 * 1000;

export const pruneStoredNotifications = (items = [], now = Date.now()) =>
  items.filter((item) => {
    const createdAt = new Date(item.createdAt || 0).getTime();
    return Number.isFinite(createdAt) && now - createdAt <= retentionMs;
  });

export const readStoredNotifications = () => {
  try {
    const value = JSON.parse(localStorage.getItem(HEADER_NOTIFICATIONS_KEY) || '[]');
    const items = Array.isArray(value) ? pruneStoredNotifications(value) : [];
    localStorage.setItem(HEADER_NOTIFICATIONS_KEY, JSON.stringify(items));
    return items;
  } catch (_error) {
    return [];
  }
};

export const saveStoredNotifications = (items) => {
  try {
    localStorage.setItem(
      HEADER_NOTIFICATIONS_KEY,
      JSON.stringify(pruneStoredNotifications(items)),
    );
  } catch (_error) {
    // Ignore storage errors so notifications never block navigation.
  }
};

export const markNotificationAsRead = (items, key) =>
  items.map((item) => item.key === key ? { ...item, readAt: Date.now() } : item);

export const clearStoredNotifications = () => {
  try { localStorage.removeItem(HEADER_NOTIFICATIONS_KEY); } catch (_error) { /* ignore */ }
  return [];
};

export const formatNotificationTime = (value, now = new Date()) => {
  const date = new Date(value);
  const isToday = date.toDateString() === now.toDateString();
  return date.toLocaleString('vi-VN', isToday
    ? { hour: '2-digit', minute: '2-digit' }
    : { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export const getNotificationDayKey = (value, now = new Date()) => {
  const date = new Date(value);
  return date.toDateString() === now.toDateString()
    ? 'Hôm nay'
    : date.toLocaleDateString('vi-VN');
};

export const groupNotificationsByDay = (items = []) => {
  const groups = [];
  items.forEach((item) => {
    const dayKey = getNotificationDayKey(item.createdAt);
    const group = groups.find((entry) => entry.key === dayKey);
    if (group) group.items.push(item);
    else groups.push({ key: dayKey, items: [item] });
  });
  return groups;
};

export const sameHighlightValue = (leftValue, rightValue) => {
  if (leftValue == null || rightValue == null) return false;
  const left = String(leftValue).trim().toLowerCase();
  const right = String(rightValue).trim().toLowerCase();
  if (!left || !right) return false;

  // API identifiers can be returned as 1, "01", or "1.0" depending on
  // the API/database driver.
  const numericPattern = /^[+-]?\d+(?:\.\d+)?$/;
  if (numericPattern.test(left) && numericPattern.test(right)) {
    if (Number.isSafeInteger(Number(left)) && Number.isSafeInteger(Number(right))) {
      return BigInt(Math.trunc(Number(left))) === BigInt(Math.trunc(Number(right)));
    }
    return Number(left) === Number(right);
  }
  // Some legacy endpoints expose numeric IDs with a table prefix, e.g.
  // QA000029. Allow ?highlight=29 to resolve that stable numeric suffix.
  const leftSuffix = left.match(/(?:^|[^0-9])0*(\d+)$/)?.[1];
  const rightSuffix = right.match(/(?:^|[^0-9])0*(\d+)$/)?.[1];
  if (/^\d+$/.test(left) && rightSuffix) return BigInt(left) === BigInt(rightSuffix);
  if (/^\d+$/.test(right) && leftSuffix) return BigInt(right) === BigInt(leftSuffix);
  const leftTrailingDigits = left.match(/\d+$/)?.[0];
  const rightTrailingDigits = right.match(/\d+$/)?.[0];
  if (leftTrailingDigits && rightTrailingDigits) {
    return BigInt(leftTrailingDigits) === BigInt(rightTrailingDigits);
  }
  return left === right;
};
