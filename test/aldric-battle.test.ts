import { expect, it } from 'vitest';
import { aldricPose } from '../src/aldric-battle.ts';

it('uses the held idle cel before combat and cycles the run cel by distance', () => {
  expect(aldricPose(0, undefined, false, 0, Infinity, true)).toMatchObject({ row: 0, frame: 2 });
  expect(aldricPose(1, undefined, true, .68, Infinity, false)).toMatchObject({ row: 1, frame: 2 });
});

it('puts the visible slash on the engine contact tick and reaches the recovery cel', () => {
  expect(aldricPose(0, 4 / 30, false, 0, Infinity, true)).toMatchObject({ row: 2, frame: 2 });
  expect(aldricPose(0, 5 / 30, false, 0, Infinity, true)).toMatchObject({ row: 2, frame: 3 });
  expect(aldricPose(0, 10 / 30, false, 0, Infinity, true)).toMatchObject({ row: 2, frame: 7 });
});

it('flashes on damage, recoils, then gives control back to the running pose', () => {
  expect(aldricPose(0, .15, false, 0, 0, true)).toEqual({ row: 3, frame: 0, recoil: 0, flash: .78 });
  expect(aldricPose(0, undefined, true, 0, .12, false)).toEqual({ row: 3, frame: 1, recoil: 3.5, flash: 0 });
  expect(aldricPose(0, undefined, true, 0, .34, false)).toMatchObject({ row: 1, recoil: 0, flash: 0 });
});
