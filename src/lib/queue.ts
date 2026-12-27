import {
  BLEND_WEIGHTS,
  COUNT_CAP,
  ILLUSTRATIVE_NOTICES,
  type IllustrativeNotice,
  type NoticeSignal,
} from '../data/illustrativeNotices';
import { FACTS } from '../data/facts';
import { priorityQuota, round1 } from './proof';

export type NoticeStatus = 'new' | 'reviewed' | 'escalated';
export type StatusMap = Record<string, NoticeStatus>;

export type StatusFilter = 'all' | 'unreviewed' | 'reviewed' | 'escalated';
export type PriorityFilter = 'all' | 'priority' | 'standard';
export type WindowFilter = 'all' | 'medianPlus' | 'belowMedian';

export interface Filters {
  query: string;
  status: StatusFilter;
  priority: PriorityFilter;
  category: string;
  window: WindowFilter;
}

export const DEFAULT_FILTERS: Filters = {
  query: '',
  status: 'all',
  priority: 'all',
  category: 'all',
  window: 'all',
};

export interface RankedNotice extends IllustrativeNotice {
  /** 1-based position in the ranked queue (blend score, highest first). */
  rank: number;
  /** True when the notice sits inside the top-15% priority quota. */
  priority: boolean;
  triggerCount: number;
  countScore: number;
  blendScore: number;
}

/** Weight sum in whole percent; the blend formula assumes it equals 100. */
export const WEIGHT_TOTAL =
  Math.round(BLEND_WEIGHTS.reader * 100) +
  Math.round(BLEND_WEIGHTS.count * 100) +
  Math.round(BLEND_WEIGHTS.past * 100);

/** How many demo notices the top-15% rule flags (2 of 12). */
export const DEMO_PRIORITY_QUOTA = priorityQuota(ILLUSTRATIVE_NOTICES.length);

/** Days-before-grade boundary for the warning-window filter: the verified median (32). */
export const WINDOW_BOUNDARY_DAYS = FACTS.timing.medianDaysBeforeGrade;

export const STATUS_LABELS: Record<NoticeStatus, string> = {
  new: 'Unreviewed',
  reviewed: 'Reviewed',
  escalated: 'Escalated',
};

export interface ScoreParts {
  triggerCount: number;
  countScore: number;
  blendScore: number;
}

/**
 * Illustrative demo scoring. Works in integer hundredths so the one-decimal
 * score rounds identically on every browser and test runner.
 */
export function scoreNoticeParts(
  notice: Pick<IllustrativeNotice, 'readerScore' | 'pastRate' | 'signals'>,
): ScoreParts {
  const triggerCount = notice.signals.length;
  const countScore = Math.min(100, Math.round((triggerCount / COUNT_CAP) * 100));
  const hundredths =
    Math.round(BLEND_WEIGHTS.reader * 100) * notice.readerScore +
    Math.round(BLEND_WEIGHTS.count * 100) * countScore +
    Math.round(BLEND_WEIGHTS.past * 100) * notice.pastRate;
  return {
    triggerCount,
    countScore,
    blendScore: Math.round(hundredths / 10) / 10,
  };
}

/** Rank notices by demo blend score (highest first) and flag the top 15%. */
export function rankNotices(
  notices: readonly IllustrativeNotice[] = ILLUSTRATIVE_NOTICES,
): RankedNotice[] {
  const quota = priorityQuota(notices.length);
  return notices
    .map((notice) => ({ ...notice, ...scoreNoticeParts(notice) }))
    .sort(
      (a, b) =>
        b.blendScore - a.blendScore ||
        b.readerScore - a.readerScore ||
        a.id.localeCompare(b.id),
    )
    .map((notice, index) => ({
      ...notice,
      rank: index + 1,
      priority: index < quota,
    }));
}

/** Mean illustrative past Class I rate across the queue, one decimal. */
export function queueAveragePastRate(ranked: readonly RankedNotice[]): number {
  if (ranked.length === 0) return 0;
  const total = ranked.reduce((sum, notice) => sum + notice.pastRate, 0);
  return round1(total / ranked.length);
}

export function statusOf(statuses: StatusMap, id: string): NoticeStatus {
  return statuses[id] ?? 'new';
}

export function withStatus(
  statuses: StatusMap,
  id: string,
  status: NoticeStatus,
): StatusMap {
  const next: StatusMap = { ...statuses };
  if (status === 'new') {
    delete next[id];
  } else {
    next[id] = status;
  }
  return next;
}

export interface QueueCounts {
  total: number;
  unreviewed: number;
  reviewed: number;
  escalated: number;
  handled: number;
}

/** Review progress across the full queue (independent of filters). */
export function countHandled(
  ranked: readonly RankedNotice[],
  statuses: StatusMap,
): QueueCounts {
  let reviewed = 0;
  let escalated = 0;
  for (const notice of ranked) {
    const status = statusOf(statuses, notice.id);
    if (status === 'reviewed') reviewed += 1;
    if (status === 'escalated') escalated += 1;
  }
  const total = ranked.length;
  return {
    total,
    reviewed,
    escalated,
    handled: reviewed + escalated,
    unreviewed: total - reviewed - escalated,
  };
}

export interface FilterCounts {
  total: number;
  shown: number;
  /** True when any filter or search differs from its default. */
  active: boolean;
}

export function hasActiveFilters(filters: Filters): boolean {
  return (
    filters.query.trim() !== '' ||
    filters.status !== 'all' ||
    filters.priority !== 'all' ||
    filters.category !== 'all' ||
    filters.window !== 'all'
  );
}

function matchesQuery(notice: RankedNotice, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (q === '') return true;
  const haystack = [
    notice.id,
    notice.category,
    notice.classLabel,
    notice.summary,
    notice.nextStep,
    ...notice.signals.map((signal) => signal.phrase),
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(q);
}

export function filterNotices(
  ranked: readonly RankedNotice[],
  filters: Filters,
  statuses: StatusMap,
): RankedNotice[] {
  return ranked.filter((notice) => {
    const status = statusOf(statuses, notice.id);
    if (filters.status === 'unreviewed' && status !== 'new') return false;
    if (filters.status === 'reviewed' && status !== 'reviewed') return false;
    if (filters.status === 'escalated' && status !== 'escalated') return false;

    if (filters.priority === 'priority' && !notice.priority) return false;
    if (filters.priority === 'standard' && notice.priority) return false;

    if (filters.category !== 'all' && notice.category !== filters.category) {
      return false;
    }

    if (filters.window === 'medianPlus' && notice.daysBeforeGrade < WINDOW_BOUNDARY_DAYS) {
      return false;
    }
    if (filters.window === 'belowMedian' && notice.daysBeforeGrade >= WINDOW_BOUNDARY_DAYS) {
      return false;
    }

    return matchesQuery(notice, filters.query);
  });
}

export function countFilter(
  ranked: readonly RankedNotice[],
  filters: Filters,
  statuses: StatusMap,
): FilterCounts {
  const shown = filterNotices(ranked, filters, statuses).length;
  return { total: ranked.length, shown, active: hasActiveFilters(filters) };
}

/**
 * Keep the reviewer's place when the visible list changes (a filter is applied
 * or the selected notice leaves the current view). Keeps the current selection
 * if it is still visible; otherwise picks the notice now at the same position,
 * or the last visible notice, or null when nothing is visible.
 */
export function resolveSelection(
  previousVisible: readonly RankedNotice[],
  nextVisible: readonly RankedNotice[],
  selectedId: string | null,
): string | null {
  if (selectedId !== null && nextVisible.some((notice) => notice.id === selectedId)) {
    return selectedId;
  }
  if (nextVisible.length === 0) return null;
  const previousIndex = previousVisible.findIndex((notice) => notice.id === selectedId);
  const targetIndex = previousIndex === -1 ? 0 : Math.min(previousIndex, nextVisible.length - 1);
  return nextVisible[targetIndex]?.id ?? null;
}

export interface HighlightSegment {
  text: string;
  signalIndex: number | null;
}

/**
 * Split a notice summary into plain text and highlighted signal phrases.
 * Every signal phrase in the demo data must appear exactly once in the summary.
 */
export function splitHighlightedSummary(
  summary: string,
  signals: readonly NoticeSignal[],
): HighlightSegment[] {
  const spans = signals
    .map((signal, signalIndex) => ({
      start: summary.indexOf(signal.phrase),
      end: summary.indexOf(signal.phrase) + signal.phrase.length,
      signalIndex,
    }))
    .filter((span) => span.start >= 0)
    .sort((a, b) => a.start - b.start);

  const segments: HighlightSegment[] = [];
  let cursor = 0;
  for (const span of spans) {
    if (span.start < cursor) continue; // ignore overlaps; data tests forbid them
    if (span.start > cursor) {
      segments.push({ text: summary.slice(cursor, span.start), signalIndex: null });
    }
    segments.push({ text: summary.slice(span.start, span.end), signalIndex: span.signalIndex });
    cursor = span.end;
  }
  if (cursor < summary.length) {
    segments.push({ text: summary.slice(cursor), signalIndex: null });
  }
  return segments;
}

export function noticeCategories(ranked: readonly RankedNotice[]): string[] {
  return [...new Set(ranked.map((notice) => notice.category))].sort((a, b) => a.localeCompare(b));
}

export interface ScoreContribution {
  key: 'reader' | 'count' | 'past';
  label: string;
  /** Raw input on a 0–100 scale. */
  raw: number;
  /** Weight in whole percent. */
  weightPct: number;
  /** Points this input adds to the blend score, one decimal. */
  points: number;
}

/**
 * Split the illustrative blend score into its three weighted parts so the
 * detail card can show the arithmetic. Rounded parts add up to the score.
 */
export function scoreContributions(
  notice: Pick<IllustrativeNotice, 'readerScore' | 'pastRate' | 'signals'>,
): ScoreContribution[] {
  const parts = scoreNoticeParts(notice);
  return [
    {
      key: 'reader',
      label: 'Notice read',
      raw: notice.readerScore,
      weightPct: Math.round(BLEND_WEIGHTS.reader * 100),
      points: round1(BLEND_WEIGHTS.reader * notice.readerScore),
    },
    {
      key: 'count',
      label: 'Warning words',
      raw: parts.countScore,
      weightPct: Math.round(BLEND_WEIGHTS.count * 100),
      points: round1(BLEND_WEIGHTS.count * parts.countScore),
    },
    {
      key: 'past',
      label: 'Past Class I rate',
      raw: notice.pastRate,
      weightPct: Math.round(BLEND_WEIGHTS.past * 100),
      points: round1(BLEND_WEIGHTS.past * notice.pastRate),
    },
  ];
}

export const STATUS_FILTER_LABELS: Record<StatusFilter, string> = {
  all: 'All statuses',
  unreviewed: 'Unreviewed',
  reviewed: 'Reviewed',
  escalated: 'Escalated',
};

export const PRIORITY_FILTER_LABELS: Record<PriorityFilter, string> = {
  all: 'All priority levels',
  priority: 'Priority flagged (top 15%)',
  standard: 'Standard queue',
};

export const WINDOW_FILTER_LABELS: Record<WindowFilter, string> = {
  all: 'Any lead time',
  medianPlus: '32 days or more',
  belowMedian: 'Under 32 days',
};

/** Plain-language list of the filters currently narrowing the queue. */
export function describeFilters(filters: Filters): string[] {
  const parts: string[] = [];
  const query = filters.query.trim();
  if (query !== '') parts.push(`Search: “${query}”`);
  if (filters.status !== 'all') parts.push(`Status: ${STATUS_FILTER_LABELS[filters.status]}`);
  if (filters.priority !== 'all') parts.push(`Priority: ${PRIORITY_FILTER_LABELS[filters.priority]}`);
  if (filters.category !== 'all') parts.push(`Category: ${filters.category}`);
  if (filters.window !== 'all') parts.push(`Lead time: ${WINDOW_FILTER_LABELS[filters.window]}`);
  return parts;
}
