import { FACTS } from '../data/facts';
import {
  STATUS_LABELS,
  statusOf,
  type RankedNotice,
  type StatusMap,
} from './queue';

export const CSV_COLUMNS = [
  'queue_rank',
  'notice_id',
  'evidence_label',
  'priority',
  'product_category',
  'class_label',
  'priority_score',
  'reader_score',
  'word_count_triggers',
  'word_count_score',
  'past_class_i_rate_pct',
  'days_before_grade',
  'status',
  'why_flagged_signals',
  'reader_note',
  'uncertainty',
  'recommended_next_step',
  'exported_at',
  'source_note',
] as const;

// ASCII-only on purpose so the file opens cleanly in any spreadsheet app.
export const CSV_EVIDENCE_LABEL = 'ILLUSTRATIVE - not a real recall notice';

export const CSV_SOURCE_NOTE =
  'Illustrative demo record, not a real recall notice. Verified held-back result: 90 vs 116 Class I recalls missed of 217 in 1,792 notices; 22.4% fewer (CI 12.0-33.6%); median 32 days before FDA grade. Historical backtest, not a prediction about today and not clinical validation.';

/** Escape one CSV field per RFC 4180. */
export function escapeCsvField(value: string | number): string {
  const text = String(value);
  if (/[",\r\n]/.test(text) || /^\s|\s$/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * Build a CSV of the notices currently in view, in queue order, with the
 * current review status and provenance labels on every row.
 */
export function buildQueueCsv(
  rows: readonly RankedNotice[],
  statuses: StatusMap,
  exportedAt: Date,
): string {
  const iso = exportedAt.toISOString();
  const lines: string[] = [CSV_COLUMNS.join(',')];
  for (const notice of rows) {
    const fields: (string | number)[] = [
      notice.rank,
      notice.id,
      CSV_EVIDENCE_LABEL,
      notice.priority ? 'priority (top 15%)' : 'standard',
      notice.category,
      notice.classLabel,
      notice.blendScore.toFixed(1),
      notice.readerScore,
      notice.triggerCount,
      notice.countScore,
      notice.pastRate,
      notice.daysBeforeGrade,
      STATUS_LABELS[statusOf(statuses, notice.id)],
      notice.signals.map((signal) => signal.phrase).join(' | '),
      notice.readerNote,
      notice.uncertainty,
      notice.nextStep,
      iso,
      CSV_SOURCE_NOTE,
    ];
    lines.push(fields.map(escapeCsvField).join(','));
  }
  return `${lines.join('\r\n')}\r\n`;
}

export function csvFilename(exportedAt: Date): string {
  const yyyy = exportedAt.getFullYear();
  const mm = String(exportedAt.getMonth() + 1).padStart(2, '0');
  const dd = String(exportedAt.getDate()).padStart(2, '0');
  return `recall-queue-illustrative-${yyyy}-${mm}-${dd}.csv`;
}

/** Export helper text so the button label and the file stay in sync. */
export function exportSummary(shown: number, total: number): string {
  const notices = shown === 1 ? 'notice' : 'notices';
  if (shown === total) return `Export ${total} ${notices} (CSV)`;
  return `Export ${shown} filtered ${notices} (CSV)`;
}

export const FACT_REMINDER = FACTS.headlineClaim;
