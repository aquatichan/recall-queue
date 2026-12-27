import { describe, expect, it } from 'vitest';
import { FACTS } from '../data/facts';
import {
  MISSED_METHOD_ROWS,
  PROOF,
  formatPercent,
  notMissed,
  percentFewer,
  priorityQuota,
  round1,
  standardQuota,
} from './proof';

describe('verified fact card', () => {
  it('uses the exact evaluation set and queue rule', () => {
    expect(FACTS.evaluation.totalHeldBackNotices).toBe(1792);
    expect(FACTS.evaluation.classICount).toBe(217);
    expect(FACTS.evaluation.period).toBe('2025–26');
    expect(FACTS.evaluation.queueRulePercent).toBe(15);
  });

  it('uses the exact missed Class I counts', () => {
    expect(FACTS.missedClassI.blend).toBe(90);
    expect(FACTS.missedClassI.counting).toBe(94);
    expect(FACTS.missedClassI.productTypeHistory).toBe(116);
  });

  it('uses the exact comparison intervals and timing', () => {
    expect(FACTS.blendVsHistory.percentFewer).toBe(22.4);
    expect(FACTS.blendVsHistory.ciLow).toBe(12.0);
    expect(FACTS.blendVsHistory.ciHigh).toBe(33.6);
    expect(FACTS.blendVsCounting.percentFewer).toBe(4.3);
    expect(FACTS.blendVsCounting.ciCrossesZero).toBe(true);
    expect(FACTS.timing.medianDaysBeforeGrade).toBe(32);
  });

  it('derives the headline percentage from the counts and matches the fact card', () => {
    expect(percentFewer(90, 116)).toBe(22.4);
    expect(PROOF.blendVsHistoryPercentFewer).toBe(22.4);
    expect(PROOF.blendVsHistoryPercentFewer).toBe(FACTS.blendVsHistory.percentFewer);
  });

  it('derives the ablation percentage from the counts and matches the fact card', () => {
    expect(percentFewer(90, 94)).toBe(4.3);
    expect(PROOF.blendVsCountingPercentFewer).toBe(4.3);
    expect(PROOF.blendVsCountingPercentFewer).toBe(FACTS.blendVsCounting.percentFewer);
  });

  it('restates "not missed" as 217 minus missed', () => {
    expect(notMissed(90)).toBe(127);
    expect(notMissed(94)).toBe(123);
    expect(notMissed(116)).toBe(101);
  });

  it('computes the top-15% queue workload for the evaluation set', () => {
    expect(priorityQuota(1792)).toBe(269);
    expect(standardQuota(1792)).toBe(1523);
    expect(PROOF.flaggedInEvaluation).toBe(269);
    expect(PROOF.standardInEvaluation).toBe(1523);
    expect(PROOF.flaggedInEvaluation + PROOF.standardInEvaluation).toBe(1792);
  });

  it('computes the top-15% queue workload for the 12-notice demo queue', () => {
    expect(priorityQuota(12)).toBe(2);
    expect(standardQuota(12)).toBe(10);
  });

  it('never lets the quota exceed the set', () => {
    for (let total = 0; total <= 40; total += 1) {
      expect(priorityQuota(total)).toBeLessThanOrEqual(total);
      expect(priorityQuota(total)).toBeGreaterThanOrEqual(0);
    }
  });

  it('lists ours first and the baseline last, with lower-is-better direction', () => {
    expect(MISSED_METHOD_ROWS.map((row) => row.id)).toEqual(['blend', 'counting', 'history']);
    expect(MISSED_METHOD_ROWS.map((row) => row.missed)).toEqual([90, 94, 116]);
    expect(MISSED_METHOD_ROWS.map((row) => row.notMissed)).toEqual([127, 123, 101]);
    for (const row of MISSED_METHOD_ROWS) {
      expect(row.denominator).toBe(217);
      expect(row.missed + row.notMissed).toBe(217);
    }
    // "Ours first" ordering also means fewer missed.
    expect(MISSED_METHOD_ROWS[0].missed).toBeLessThan(MISSED_METHOD_ROWS[1].missed);
    expect(MISSED_METHOD_ROWS[0].missed).toBeLessThan(MISSED_METHOD_ROWS[2].missed);
  });

  it('states the exact count gaps', () => {
    expect(PROOF.fewerMissedVsHistory).toBe(26);
    expect(PROOF.fewerMissedVsCounting).toBe(4);
    expect(PROOF.ciText).toBe('12.0–33.6%');
  });

  it('formats demo percentages and rounds to one decimal', () => {
    expect(formatPercent(20.1)).toBe('20%');
    expect(round1(3.45)).toBe(3.5);
    expect(round1(66.15)).toBe(66.2);
  });
});
