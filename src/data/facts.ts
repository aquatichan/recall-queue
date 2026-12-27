/**
 * Verified facts — the single source of truth for every number in the app.
 *
 * These values come from the locked fact card in docs/FACT_CARD.md. No other
 * number about the evaluation may be introduced in UI, copy, charts, or exports.
 * Anything derived from these values must be computed by src/lib/proof.ts.
 */
export const FACTS = {
  evaluation: {
    totalHeldBackNotices: 1792,
    period: '2025–26',
    classICount: 217,
    queueRulePercent: 15,
  },
  missedClassI: {
    blend: 90,
    counting: 94,
    productTypeHistory: 116,
  },
  blendVsHistory: {
    percentFewer: 22.4,
    ciLow: 12.0,
    ciHigh: 33.6,
  },
  blendVsCounting: {
    percentFewer: 4.3,
    ciCrossesZero: true,
  },
  timing: {
    medianDaysBeforeGrade: 32,
  },
  source: {
    creditShort: 'CC0-licensed Hugging Face copy of openFDA device recall data',
    creditLong:
      'Data source: device recall notices from openFDA, accessed through a CC0-licensed Hugging Face copy as recorded in the project record. openFDA is a public U.S. Food and Drug Administration data service; this project is not endorsed by or affiliated with the FDA.',
  },
  headlineClaim:
    "Reading the notice misses 22% fewer dangerous recalls than going by product type, about a month before FDA's grade.",
} as const;

export type FactCard = typeof FACTS;
