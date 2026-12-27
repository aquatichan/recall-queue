import { describe, expect, it } from 'vitest';
import {
  CSV_COLUMNS,
  CSV_EVIDENCE_LABEL,
  CSV_SOURCE_NOTE,
  buildQueueCsv,
  csvFilename,
  escapeCsvField,
  exportSummary,
} from './csv';
import {
  DEFAULT_FILTERS,
  filterNotices,
  rankNotices,
  type RankedNotice,
} from './queue';

const ranked = rankNotices();
const exportedAt = new Date('2026-12-26T14:30:00.000Z');

/** Minimal RFC 4180 parser for verifying exported files. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' && text[i + 1] === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else {
      field += ch;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

describe('CSV export', () => {
  it('writes the exact header and one row per notice, ending with CRLF', () => {
    const csv = buildQueueCsv(ranked, {}, exportedAt);
    expect(csv.endsWith('\r\n')).toBe(true);
    const rows = parseCsv(csv);
    expect(rows).toHaveLength(13);
    expect(rows[0]).toEqual([...CSV_COLUMNS]);
    expect(rows[1]).toHaveLength(CSV_COLUMNS.length);
    for (const row of rows.slice(1)) {
      expect(row).toHaveLength(CSV_COLUMNS.length);
    }
  });

  it('exports the top notice with exact values and provenance labels', () => {
    const csv = buildQueueCsv(ranked, {}, exportedAt);
    const rows = parseCsv(csv);
    const first = Object.fromEntries(CSV_COLUMNS.map((col, i) => [col, rows[1][i]]));
    expect(first).toEqual({
      queue_rank: '1',
      notice_id: 'DEMO-04',
      evidence_label: 'ILLUSTRATIVE - not a real recall notice',
      priority: 'priority (top 15%)',
      product_category: 'Infusion pumps',
      class_label: 'Class I',
      priority_score: '68.6',
      reader_score: '88',
      word_count_triggers: '3',
      word_count_score: '75',
      past_class_i_rate_pct: '34',
      days_before_grade: '41',
      status: 'Unreviewed',
      why_flagged_signals:
        'may deliver a dose faster than the rate set | may cause serious injury or death | stop being used until the software update is applied',
      reader_note: ranked[0].readerNote,
      uncertainty: ranked[0].uncertainty,
      recommended_next_step: ranked[0].nextStep,
      exported_at: '2026-12-26T14:30:00.000Z',
      source_note: CSV_SOURCE_NOTE,
    });
  });

  it('keeps queue order, status labels, and priority labels for every row', () => {
    const statuses = { 'DEMO-04': 'reviewed' as const, 'DEMO-09': 'escalated' as const };
    const rows = parseCsv(buildQueueCsv(ranked, statuses, exportedAt)).slice(1);
    expect(rows.map((r) => r[1])).toEqual(ranked.map((n) => n.id));
    expect(rows.map((r) => r[0])).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']);
    expect(rows.map((r) => r[3]).slice(0, 3)).toEqual([
      'priority (top 15%)',
      'priority (top 15%)',
      'standard',
    ]);
    expect(rows[0][12]).toBe('Reviewed');
    expect(rows[1][12]).toBe('Escalated');
    expect(rows[2][12]).toBe('Unreviewed');
    for (const row of rows) {
      expect(row[2]).toBe(CSV_EVIDENCE_LABEL);
      expect(row[2]).toContain('ILLUSTRATIVE');
    }
  });

  it('exports only the filtered view when filters are active', () => {
    const priority = filterNotices(ranked, { ...DEFAULT_FILTERS, priority: 'priority' }, {});
    const rows = parseCsv(buildQueueCsv(priority, {}, exportedAt)).slice(1);
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r[1])).toEqual(['DEMO-04', 'DEMO-09']);
  });

  it('escapes commas, quotes, newlines, and edge whitespace', () => {
    expect(escapeCsvField('plain')).toBe('plain');
    expect(escapeCsvField('a,b')).toBe('"a,b"');
    expect(escapeCsvField('say "stop"')).toBe('"say ""stop"""');
    expect(escapeCsvField('line1\nline2')).toBe('"line1\nline2"');
    expect(escapeCsvField(' padded ')).toBe('" padded "');
    expect(escapeCsvField(68.6)).toBe('68.6');
  });

  it('round-trips a tricky notice through the parser', () => {
    const tricky: RankedNotice = {
      ...ranked[2],
      summary: 'Illustrative, with "quotes", commas, and\nnewlines.',
      readerNote: 'First line\nSecond "line", with comma',
    };
    const rows = parseCsv(buildQueueCsv([tricky], {}, exportedAt));
    const row = Object.fromEntries(CSV_COLUMNS.map((col, i) => [col, rows[1][i]]));
    expect(row.reader_note).toBe('First line\nSecond "line", with comma');
  });

  it('names the file with the export date', () => {
    expect(csvFilename(exportedAt)).toBe('recall-queue-illustrative-2026-12-26.csv');
  });

  it('labels the export button to match what will download', () => {
    expect(exportSummary(12, 12)).toBe('Export 12 notices (CSV)');
    expect(exportSummary(1, 12)).toBe('Export 1 filtered notice (CSV)');
    expect(exportSummary(4, 12)).toBe('Export 4 filtered notices (CSV)');
  });
});
