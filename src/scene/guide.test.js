import { test, expect } from 'vitest';
import { createSwipeReader, restingPlaces } from './guide';

const send = (reader, deltas, from = 0, every = 16) => deltas.map((d, i) => reader.read(d, from + i * every)).filter(Boolean);
const swipe = [1, 3, 9, 22, 41, 48, 44, 40, 36, 32, 29, 26, 23, 21, 19, 17, 15, 13, 12, 11, 10, 9, 8, 7, 6, 5, 5, 4, 4, 3, 3, 2, 2, 2, 1, 1, 1];

test('one swipe and its momentum count once', () => { expect(send(createSwipeReader(), swipe)).toEqual([1]); });
test('a late double-sized momentum event is not a new swipe', () => { const s = [...swipe]; s[18] = 24; expect(send(createSwipeReader(), s)).toEqual([1]); });
test('a second swipe is noticed before the first one has faded', () => { expect(send(createSwipeReader(), [...swipe.slice(0, 22), ...swipe])).toEqual([1, 1]); });
test('turning back is noticed at once', () => { expect(send(createSwipeReader(), [...swipe.slice(0, 14), ...swipe.map(d => -d)])).toEqual([1, -1]); });
test('separate wheel notches each count', () => { expect(send(createSwipeReader(), [100, 100, 100], 0, 400)).toEqual([1, 1, 1]); });
test('rests with each section centred, and steps through copy taller than the screen', () => {
  const boxes = [{ top: 100, height: 400 }, { top: 1500, height: 400 }, { top: 3000, height: 1200 }, { top: 5200, height: 400 }];
  expect(restingPlaces(boxes, 800, 4850, false)).toEqual([0, 1300, 2960, 3440, 4850]);
});
