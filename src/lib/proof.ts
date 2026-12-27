import { FACTS } from '../data/facts';

/** Round to one decimal place without binary floating-point surprises. */
export function round1(value: number): number {
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

/** Percent fewer missed Class I recalls for `ours` versus `baseline` (lower is better). */
export function percentFewer(ours: number, baseline: number): number {
  if (baseline <= 0) return 0;
  return round1(((baseline - ours) / baseline) * 100);
}

/** Class I recalls not missed = 217 − missed. Transparent arithmetic restatement. */
export function notMissed(missed: number): number {
  return FACTS.evaluation.classICount - missed;
}

/** How many notices the top-15% queue rule flags in a set of `total` notices (rounded). */
export function priorityQuota(total: number): number {
  return Math.round((total * FACTS.evaluation.queueRulePercent) / 100);
}

/** Notices left outside the priority queue at the top-15% rule (rounded). */
export function standardQuota(total: number): number {
  return total - priorityQuota(total);
}

export type MissedMethodId = 'blend' | 'counting' | 'history';

export interface MethodRow {
  id: MissedMethodId;
  name: string;
  shortName: string;
  role: string;
  missed: number;
  notMissed: number;
  denominator: number;
}

/** Rows ordered "ours first", then ablations, then the best simple baseline. */
export const MISSED_METHOD_ROWS: readonly MethodRow[] = [
  {
    id: 'blend',
    name: 'Recall Queue blend',
    shortName: 'Blend (ours)',
    role: 'Notice reader + word counting + past rates',
    missed: FACTS.missedClassI.blend,
    notMissed: notMissed(FACTS.missedClassI.blend),
    denominator: FACTS.evaluation.classICount,
  },
  {
    id: 'counting',
    name: 'Word counting alone',
    shortName: 'Counting alone',
    role: 'Counts warning and outcome words only',
    missed: FACTS.missedClassI.counting,
    notMissed: notMissed(FACTS.missedClassI.counting),
    denominator: FACTS.evaluation.classICount,
  },
  {
    id: 'history',
    name: 'Product-type history',
    shortName: 'Product-type history',
    role: 'Best simple rule: past Class I rate by product type',
    missed: FACTS.missedClassI.productTypeHistory,
    notMissed: notMissed(FACTS.missedClassI.productTypeHistory),
    denominator: FACTS.evaluation.classICount,
  },
];

export const PROOF = {
  /** 116 − 90 = 26 fewer Class I recalls missed than product-type history. */
  fewerMissedVsHistory:
    FACTS.missedClassI.productTypeHistory - FACTS.missedClassI.blend,
  /** 94 − 90 = 4 fewer Class I recalls missed than counting alone. */
  fewerMissedVsCounting:
    FACTS.missedClassI.counting - FACTS.missedClassI.blend,
  /** 22.4, recomputed from counts and checked against the fact card in tests. */
  blendVsHistoryPercentFewer: percentFewer(
    FACTS.missedClassI.blend,
    FACTS.missedClassI.productTypeHistory,
  ),
  /** 4.3, recomputed from counts and checked against the fact card in tests. */
  blendVsCountingPercentFewer: percentFewer(
    FACTS.missedClassI.blend,
    FACTS.missedClassI.counting,
  ),
  ciText: `${FACTS.blendVsHistory.ciLow.toFixed(1)}–${FACTS.blendVsHistory.ciHigh.toFixed(1)}%`,
  flaggedInEvaluation: priorityQuota(FACTS.evaluation.totalHeldBackNotices),
  standardInEvaluation: standardQuota(FACTS.evaluation.totalHeldBackNotices),
} as const;

/** Formats a 0–100 share as a whole percent for demo past-rate context. */
export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}
