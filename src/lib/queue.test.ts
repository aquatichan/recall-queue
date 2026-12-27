import { describe, expect, it } from 'vitest';
import { ILLUSTRATIVE_NOTICES } from '../data/illustrativeNotices';
import {
  DEFAULT_FILTERS,
  DEMO_PRIORITY_QUOTA,
  WINDOW_BOUNDARY_DAYS,
  WEIGHT_TOTAL,
  countFilter,
  countHandled,
  describeFilters,
  filterNotices,
  hasActiveFilters,
  noticeCategories,
  queueAveragePastRate,
  rankNotices,
  resolveSelection,
  scoreContributions,
  scoreNoticeParts,
  splitHighlightedSummary,
  statusOf,
  withStatus,
  type Filters,
  type StatusMap,
} from './queue';

const ranked = rankNotices();

function filters(overrides: Partial<Filters>): Filters {
  return { ...DEFAULT_FILTERS, ...overrides };
}

describe('illustrative notice data integrity', () => {
  it('has 12 records with unique ids and arrival positions 1–12', () => {
    expect(ILLUSTRATIVE_NOTICES).toHaveLength(12);
    expect(new Set(ILLUSTRATIVE_NOTICES.map((n) => n.id)).size).toBe(12);
    const arrivals = ILLUSTRATIVE_NOTICES.map((n) => n.arrivalPosition).sort((a, b) => a - b);
    expect(arrivals).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    expect(new Set(ILLUSTRATIVE_NOTICES.map((n) => n.category)).size).toBe(12);
  });

  it('keeps every score and lead time inside its stated range', () => {
    for (const notice of ILLUSTRATIVE_NOTICES) {
      expect(notice.readerScore).toBeGreaterThanOrEqual(0);
      expect(notice.readerScore).toBeLessThanOrEqual(100);
      expect(notice.pastRate).toBeGreaterThanOrEqual(0);
      expect(notice.pastRate).toBeLessThanOrEqual(100);
      expect(Number.isInteger(notice.daysBeforeGrade)).toBe(true);
      expect(notice.daysBeforeGrade).toBeGreaterThan(0);
      expect(['Class I', 'Class II']).toContain(notice.classLabel);
      expect(notice.signals.length).toBeGreaterThanOrEqual(1);
      expect(notice.signals.length).toBeLessThanOrEqual(4);
      expect(notice.summary.length).toBeGreaterThan(40);
      expect(notice.nextStep.length).toBeGreaterThan(20);
      expect(notice.uncertainty.length).toBeGreaterThan(20);
    }
  });

  it('embeds each highlighted phrase exactly once, in order, without overlap', () => {
    for (const notice of ILLUSTRATIVE_NOTICES) {
      const spans = notice.signals.map((signal) => {
        const first = notice.summary.indexOf(signal.phrase);
        expect(first, `${notice.id}: "${signal.phrase}"`).toBeGreaterThanOrEqual(0);
        expect(notice.summary.indexOf(signal.phrase, first + 1)).toBe(-1);
        return { start: first, end: first + signal.phrase.length };
      });
      const sorted = [...spans].sort((a, b) => a.start - b.start);
      for (let i = 1; i < sorted.length; i += 1) {
        expect(sorted[i].start, `${notice.id} overlap`).toBeGreaterThanOrEqual(sorted[i - 1].end);
      }
    }
  });

  it('has exactly 2 Class I demo notices: DEMO-04 and DEMO-09', () => {
    const classI = ILLUSTRATIVE_NOTICES.filter((n) => n.classLabel === 'Class I').map((n) => n.id);
    expect(classI.sort()).toEqual(['DEMO-04', 'DEMO-09']);
  });
});

describe('demo blend scoring and ranking', () => {
  it('weights sum to 100 percent', () => {
    expect(WEIGHT_TOTAL).toBe(100);
  });

  it('computes exact scores for every demo notice', () => {
    const expected: Record<string, [triggers: number, countScore: number, blend: number]> = {
      'DEMO-04': [3, 75, 68.6],
      'DEMO-09': [3, 75, 66.2],
      'DEMO-02': [3, 75, 54.2],
      'DEMO-11': [3, 75, 52.4],
      'DEMO-01': [3, 75, 48.5],
      'DEMO-07': [2, 50, 43.4],
      'DEMO-10': [2, 50, 42.2],
      'DEMO-05': [2, 50, 37.1],
      'DEMO-03': [2, 50, 36.8],
      'DEMO-08': [2, 50, 31.7],
      'DEMO-06': [1, 25, 25.8],
      'DEMO-12': [1, 25, 21.6],
    };
    for (const notice of ILLUSTRATIVE_NOTICES) {
      const parts = scoreNoticeParts(notice);
      expect([parts.triggerCount, parts.countScore, parts.blendScore], notice.id).toEqual(
        expected[notice.id],
      );
    }
  });

  it('caps the word-count score at 100', () => {
    const parts = scoreNoticeParts({
      readerScore: 0,
      pastRate: 0,
      signals: [
        { phrase: 'a', explanation: '' },
        { phrase: 'b', explanation: '' },
        { phrase: 'c', explanation: '' },
        { phrase: 'd', explanation: '' },
        { phrase: 'e', explanation: '' },
      ],
    });
    expect(parts.triggerCount).toBe(5);
    expect(parts.countScore).toBe(100);
    expect(parts.blendScore).toBe(25);
  });

  it('produces the exact queue order and ranks 1–12', () => {
    expect(ranked.map((n) => n.id)).toEqual([
      'DEMO-04',
      'DEMO-09',
      'DEMO-02',
      'DEMO-11',
      'DEMO-01',
      'DEMO-07',
      'DEMO-10',
      'DEMO-05',
      'DEMO-03',
      'DEMO-08',
      'DEMO-06',
      'DEMO-12',
    ]);
    expect(ranked.map((n) => n.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it('flags only the top 15% (2 of 12) as priority', () => {
    expect(DEMO_PRIORITY_QUOTA).toBe(2);
    expect(ranked.filter((n) => n.priority).map((n) => n.rank)).toEqual([1, 2]);
    expect(ranked.filter((n) => n.priority).map((n) => n.id)).toEqual(['DEMO-04', 'DEMO-09']);
    expect(ranked.filter((n) => !n.priority)).toHaveLength(10);
  });

  it('does not mutate the source records', () => {
    expect(ILLUSTRATIVE_NOTICES[0].id).toBe('DEMO-01');
    expect('rank' in ILLUSTRATIVE_NOTICES[0]).toBe(false);
  });

  it('breaks score ties by reader score, then id', () => {
    const base = {
      category: 'Demo',
      daysBeforeGrade: 33,
      arrivalPosition: 1,
      pastRate: 20,
      summary: 'Illustrative demo notice with a signal phrase here.',
      signals: [{ phrase: 'signal phrase', explanation: 'demo' }],
      readerNote: 'note',
      uncertainty: 'uncertain',
      nextStep: 'check',
      classLabel: 'Class II' as const,
    };
    const tie = rankNotices([
      { ...base, id: 'T-B', readerScore: 50 },
      { ...base, id: 'T-A', readerScore: 50 },
      { ...base, id: 'T-C', readerScore: 60 },
      { ...base, id: 'T-D', readerScore: 40 },
    ]);
    // T-A and T-B tie on blend score and reader score, so id breaks the tie.
    expect(tie.map((n) => n.id)).toEqual(['T-C', 'T-A', 'T-B', 'T-D']);
    // 4 notices -> round(4 * 0.15) = round(0.6) = 1 priority slot.
    expect(tie[0].priority).toBe(true);
    expect(tie[1].priority).toBe(false);
  });

  it('computes the exact average illustrative past Class I rate', () => {
    expect(queueAveragePastRate(ranked)).toBe(20.1);
    expect(queueAveragePastRate([])).toBe(0);
  });
});

describe('filters', () => {
  const handled: StatusMap = { 'DEMO-04': 'reviewed', 'DEMO-09': 'escalated' };

  it('returns all 12 notices with default filters', () => {
    expect(filterNotices(ranked, DEFAULT_FILTERS, {})).toHaveLength(12);
    expect(hasActiveFilters(DEFAULT_FILTERS)).toBe(false);
  });

  it('filters by review status', () => {
    expect(filterNotices(ranked, filters({ status: 'unreviewed' }), handled).map((n) => n.id)).not.toContain('DEMO-04');
    expect(filterNotices(ranked, filters({ status: 'unreviewed' }), handled)).toHaveLength(10);
    expect(filterNotices(ranked, filters({ status: 'reviewed' }), handled).map((n) => n.id)).toEqual(['DEMO-04']);
    expect(filterNotices(ranked, filters({ status: 'escalated' }), handled).map((n) => n.id)).toEqual(['DEMO-09']);
  });

  it('filters by priority flag', () => {
    expect(filterNotices(ranked, filters({ priority: 'priority' }), {}).map((n) => n.id)).toEqual([
      'DEMO-04',
      'DEMO-09',
    ]);
    expect(filterNotices(ranked, filters({ priority: 'standard' }), {})).toHaveLength(10);
  });

  it('filters by category', () => {
    expect(filterNotices(ranked, filters({ category: 'Infusion pumps' }), {}).map((n) => n.id)).toEqual([
      'DEMO-04',
    ]);
    expect(filterNotices(ranked, filters({ category: 'MRI systems' }), {}).map((n) => n.id)).toEqual([
      'DEMO-12',
    ]);
  });

  it('filters by the 32-day warning window boundary', () => {
    expect(WINDOW_BOUNDARY_DAYS).toBe(32);
    expect(filterNotices(ranked, filters({ window: 'medianPlus' }), {}).map((n) => n.id)).toEqual([
      'DEMO-04',
      'DEMO-02',
      'DEMO-11',
      'DEMO-01',
      'DEMO-05',
    ]);
    expect(filterNotices(ranked, filters({ window: 'belowMedian' }), {}).map((n) => n.id)).toEqual([
      'DEMO-09',
      'DEMO-07',
      'DEMO-10',
      'DEMO-03',
      'DEMO-08',
      'DEMO-06',
      'DEMO-12',
    ]);
  });

  it('searches id, category, summary, class label, and phrases, ignoring case', () => {
    expect(filterNotices(ranked, filters({ query: 'bAtTeRy' }), {}).map((n) => n.id)).toEqual([
      'DEMO-01',
      'DEMO-10',
    ]);
    expect(filterNotices(ranked, filters({ query: 'demo-12' }), {}).map((n) => n.id)).toEqual(['DEMO-12']);
    expect(filterNotices(ranked, filters({ query: 'class i' }), {})).toHaveLength(12);
    expect(filterNotices(ranked, filters({ query: '  ventilators  ' }), {}).map((n) => n.id)).toEqual([
      'DEMO-09',
    ]);
  });

  it('returns an empty list for no matches and counts it', () => {
    const none = filters({ query: 'no-such-notice-xyz' });
    expect(filterNotices(ranked, none, {})).toEqual([]);
    expect(countFilter(ranked, none, {})).toEqual({ total: 12, shown: 0, active: true });
  });

  it('combines filters with AND logic', () => {
    // Both priority notices are handled in `handled`, so this combination is empty.
    expect(
      filterNotices(ranked, filters({ status: 'unreviewed', priority: 'priority' }), handled),
    ).toEqual([]);
    expect(
      filterNotices(ranked, filters({ status: 'unreviewed', priority: 'priority' }), { 'DEMO-04': 'reviewed' }).map(
        (n) => n.id,
      ),
    ).toEqual(['DEMO-09']);
    expect(filterNotices(ranked, filters({ category: 'Infusion pumps', window: 'belowMedian' }), {})).toEqual([]);
    expect(filterNotices(ranked, filters({ query: 'battery', status: 'unreviewed' }), { 'DEMO-01': 'reviewed' }).map((n) => n.id)).toEqual([
      'DEMO-10',
    ]);
  });

  it('reports whether filters are active', () => {
    expect(hasActiveFilters(filters({ query: 'x' }))).toBe(true);
    expect(hasActiveFilters(filters({ status: 'reviewed' }))).toBe(true);
    expect(hasActiveFilters(filters({ priority: 'priority' }))).toBe(true);
    expect(hasActiveFilters(filters({ category: 'Ventilators' }))).toBe(true);
    expect(hasActiveFilters(filters({ window: 'belowMedian' }))).toBe(true);
    expect(countFilter(ranked, filters({ priority: 'priority' }), {})).toEqual({
      total: 12,
      shown: 2,
      active: true,
    });
  });

  it('lists all 12 categories alphabetically', () => {
    const categories = noticeCategories(ranked);
    expect(categories).toHaveLength(12);
    expect(categories[0]).toBe('Blood glucose meters');
    expect(categories[categories.length - 1]).toBe('Wheelchairs');
  });
});

describe('review state and counts', () => {
  it('defaults every notice to unreviewed', () => {
    expect(statusOf({}, 'DEMO-04')).toBe('new');
  });

  it('sets and clears statuses without mutating the input', () => {
    const first: StatusMap = {};
    const reviewed = withStatus(first, 'DEMO-04', 'reviewed');
    expect(first).toEqual({});
    expect(statusOf(reviewed, 'DEMO-04')).toBe('reviewed');
    const escalated = withStatus(reviewed, 'DEMO-04', 'escalated');
    expect(statusOf(escalated, 'DEMO-04')).toBe('escalated');
    const reset = withStatus(escalated, 'DEMO-04', 'new');
    expect(statusOf(reset, 'DEMO-04')).toBe('new');
    expect('DEMO-04' in reset).toBe(false);
  });

  it('counts reviewed, escalated, handled, and unreviewed across the full queue', () => {
    const statuses: StatusMap = {
      'DEMO-04': 'reviewed',
      'DEMO-09': 'escalated',
      'DEMO-02': 'reviewed',
    };
    expect(countHandled(ranked, statuses)).toEqual({
      total: 12,
      unreviewed: 9,
      reviewed: 2,
      escalated: 1,
      handled: 3,
    });
    expect(countHandled(ranked, {})).toEqual({
      total: 12,
      unreviewed: 12,
      reviewed: 0,
      escalated: 0,
      handled: 0,
    });
  });
});

describe('selection stays in place when the visible list changes', () => {
  it('keeps the selection when it is still visible', () => {
    expect(resolveSelection(ranked, ranked.slice(0, 5), 'DEMO-04')).toBe('DEMO-04');
  });

  it('moves to the notice now at the same position when the selected one leaves', () => {
    const before = ranked;
    const after = ranked.filter((n) => n.id !== 'DEMO-02');
    // DEMO-02 was at index 2; DEMO-11 shifts into index 2.
    expect(resolveSelection(before, after, 'DEMO-02')).toBe('DEMO-11');
  });

  it('moves to the last visible notice when the selected one was at the end', () => {
    const before = ranked.slice(0, 3);
    const after = ranked.slice(0, 2);
    expect(resolveSelection(before, after, 'DEMO-02')).toBe('DEMO-09');
  });

  it('selects the first visible notice when the previous selection is not in the old view', () => {
    expect(resolveSelection([], ranked.slice(3, 6), 'DEMO-04')).toBe('DEMO-11');
  });

  it('returns null when nothing is visible', () => {
    expect(resolveSelection(ranked, [], 'DEMO-04')).toBeNull();
  });
});

describe('score contributions (demo arithmetic shown in the why-flagged card)', () => {
  it('splits each score into weighted parts that add back to the blend score', () => {
    for (const notice of ILLUSTRATIVE_NOTICES) {
      const parts = scoreContributions(notice);
      expect(parts.map((part) => part.key)).toEqual(['reader', 'count', 'past']);
      expect(parts.map((part) => part.weightPct)).toEqual([45, 25, 30]);
      const sum = parts.reduce((total, part) => total + part.points, 0);
      expect(Math.round(sum * 10) / 10, notice.id).toBe(scoreNoticeParts(notice).blendScore);
    }
    const top = scoreContributions(ILLUSTRATIVE_NOTICES.find((n) => n.id === 'DEMO-04')!);
    expect(top.map((part) => part.points)).toEqual([39.6, 18.8, 10.2]);
    expect(top.map((part) => part.raw)).toEqual([88, 75, 34]);
  });
});

describe('filter descriptions', () => {
  it('returns an empty list for default filters', () => {
    expect(describeFilters(DEFAULT_FILTERS)).toEqual([]);
  });

  it('describes each active filter in plain language', () => {
    expect(
      describeFilters({
        query: '  battery ',
        status: 'unreviewed',
        priority: 'priority',
        category: 'Infusion pumps',
        window: 'belowMedian',
      }),
    ).toEqual([
      'Search: “battery”',
      'Status: Unreviewed',
      'Priority: Priority flagged (top 15%)',
      'Category: Infusion pumps',
      'Lead time: Under 32 days',
    ]);
    expect(describeFilters(filters({ window: 'medianPlus' }))).toEqual(['Lead time: 32 days or more']);
    expect(describeFilters(filters({ priority: 'standard' }))).toEqual(['Priority: Standard queue']);
  });
});

describe('summary highlighting', () => {
  it('reconstructs the exact summary text and marks each signal once', () => {
    for (const notice of ILLUSTRATIVE_NOTICES) {
      const segments = splitHighlightedSummary(notice.summary, notice.signals);
      expect(segments.map((s) => s.text).join('')).toBe(notice.summary);
      const marked = segments.filter((s) => s.signalIndex !== null);
      expect(marked).toHaveLength(notice.signals.length);
      expect(marked.map((s) => s.text)).toEqual(notice.signals.map((s) => s.phrase));
      expect(marked.map((s) => s.signalIndex)).toEqual(notice.signals.map((_, i) => i));
    }
  });

  it('ignores phrases that are absent from the summary', () => {
    const segments = splitHighlightedSummary('Plain illustrative text.', [
      { phrase: 'missing', explanation: 'x' },
    ]);
    expect(segments).toEqual([{ text: 'Plain illustrative text.', signalIndex: null }]);
  });
});
