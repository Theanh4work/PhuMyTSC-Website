import { getNotificationDayKey, markNotificationAsRead, sameHighlightValue } from './notificationStorage';

describe('sameHighlightValue', () => {
  test.each([
    [1, '1'],
    ['01', '1'],
    ['1.0', 1],
    [' 1 ', 1],
    ['VOUCHER-01', 'voucher-01'],
    ['QA000029', '29'],
  ])('matches equivalent identifiers: %p and %p', (left, right) => {
    expect(sameHighlightValue(left, right)).toBe(true);
  });

  test('does not match different identifiers', () => {
    expect(sameHighlightValue('1', '2')).toBe(false);
  });

  test('labels notifications from the current day as Hôm nay', () => {
    const now = new Date('2026-09-22T10:00:00');
    expect(getNotificationDayKey('2026-09-22T08:00:00', now)).toBe('Hôm nay');
  });

  test('marks a clicked notification as read', () => {
    const result = markNotificationAsRead([{ key: 'n1' }], 'n1');
    expect(result[0].readAt).toEqual(expect.any(Number));
  });
});
