import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAt, textOf } from '../test/renderApp';
import { SESSION_KEY } from '../lib/session';
import { CSV_COLUMNS } from '../lib/csv';
import { rankNotices } from '../lib/queue';

const { downloadMock } = vi.hoisted(() => ({ downloadMock: vi.fn() }));
vi.mock('../lib/download', () => ({ downloadTextFile: downloadMock }));

function queryListbox(): HTMLElement | null {
  return screen.queryByRole('listbox', { name: /Ranked recall notices/ });
}

function getListbox(): HTMLElement {
  const listbox = queryListbox();
  if (!listbox) throw new Error('Queue listbox is not rendered');
  return listbox;
}

/** Options inside the queue listbox only (dropdown <option> elements are excluded). */
function getOptions(): HTMLElement[] {
  const listbox = queryListbox();
  return listbox ? within(listbox).getAllByRole('option') : [];
}

function getDetail(): HTMLElement {
  const detail = document.getElementById('notice-detail');
  if (!detail) throw new Error('Detail card is not rendered');
  return detail;
}

function getProgress(): HTMLElement {
  return screen.getByText(
    (_, element) => element?.tagName === 'P' && /notices handled/.test(element.textContent ?? ''),
  );
}

function savedSession(): { statuses?: Record<string, string>; selectedId?: string | null } {
  return JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? '{}');
}

beforeEach(() => {
  sessionStorage.clear();
  downloadMock.mockReset();
});

afterEach(() => {
  cleanup();
});

describe("Today's Queue — cold open and default state", () => {
  it('shows product, user, decision, proven result with baseline, and primary action on first load', () => {
    renderAt('/');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Which recalls do you act on today?' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Recall Queue').length).toBeGreaterThan(0);

    const hero = textOf(document.querySelector('.hero'));
    expect(hero).toContain(
      'Morning review for biomedical, clinical engineering, and supply-chain staff',
    );
    expect(hero).toContain('Recall Queue blend');
    expect(hero).toContain('90');
    expect(hero).toContain('Product-type history');
    expect(hero).toContain('116');
    expect(hero).toContain('Class I recalls missed out of 217.');
    expect(hero).toContain(
      '22.4% fewer than product-type history (CI 12.0–33.6%) in 1,792 held-back 2025–26 notices.',
    );
    expect(screen.getByRole('button', { name: /Open the top notice/ })).toBeInTheDocument();
    expect(hero).toContain('12 illustrative demo notices');
  });

  it('renders 12 ranked illustrative notices, flags only the top 15% (2 of 12), and opens rank 1', () => {
    renderAt('/');
    const options = getOptions();
    expect(options).toHaveLength(12);
    expect(textOf(options[0])).toContain('Infusion pumps');
    expect(textOf(options[0])).toContain('DEMO-04 · Illustrative');
    expect(textOf(options[0])).toContain('Priority · top 15%');
    expect(textOf(options[0])).toContain('41 days before FDA grade');
    expect(textOf(options[1])).toContain('Ventilators');
    expect(textOf(options[1])).toContain('Priority · top 15%');
    expect(textOf(options[2])).not.toContain('Priority · top 15%');
    options
      .slice(2)
      .forEach((option) => expect(textOf(option)).not.toContain('Priority · top 15%'));
    expect(options[0]).toHaveAttribute('aria-selected', 'true');
    expect(options.filter((option) => option.getAttribute('aria-selected') === 'true')).toHaveLength(1);

    const detail = textOf(getDetail());
    expect(detail).toContain('Why this notice is flagged');
    expect(detail).toContain('DEMO-04 · Rank 1 of 12 · Blend score 68.6');
    expect(detail).toContain('41 days');
    expect(detail).toContain('before FDA grade. Verified median: 32 days.');
    expect(detail).toContain('34%');
    expect(detail).toContain('for this product type. Demo queue average: 20.1%.');
    expect(detail).toContain('Illustrative record — not a real recall notice.');
    expect(detail).toContain('39.6 + 18.8 + 10.2 = 68.6 blend score');
    expect(detail).toContain('What could change the call');
    expect(detail).toContain('Recommended human next step');
    expect(textOf(document.querySelector('.queue-meta__count'))).toBe('Showing 12 of 12 notices');
  });

  it('explains every highlighted phrase in text, not by color alone', () => {
    renderAt('/');
    const detail = getDetail();
    const marks = detail.querySelectorAll('mark.hl');
    expect(marks).toHaveLength(3);
    expect(textOf(marks[0])).toContain('may deliver a dose faster than the rate set');
    expect(textOf(marks[0])).toContain('(signal 1)');
    expect(textOf(marks[1])).toContain('may cause serious injury or death');
    const explanations = detail.querySelectorAll('.signal-list li');
    expect(explanations).toHaveLength(3);
    expect(textOf(explanations[1])).toContain('“serious injury” and “death” are counted outcome terms.');
  });

  it('uses provenance and honesty labels at the point of use', () => {
    renderAt('/');
    expect(textOf(document.querySelector('.queue-section'))).toContain('Illustrative');
    expect(getDetail().textContent).toContain('Illustrative');
    expect(textOf(document.querySelector('.hero__fineprint'))).toContain('illustrative');
    expect(textOf(document.querySelector('.site-footer'))).toContain(
      'It does not replace clinical judgment, regulatory review, or hospital recall procedure.',
    );
  });
});

describe("Today's Queue — keyboard and detail navigation", () => {
  it('moves through the queue with arrow keys, Home, End, and PageDown, and opens each card', async () => {
    const user = userEvent.setup();
    renderAt('/');
    const listbox = getListbox();
    listbox.focus();
    expect(listbox).toHaveAttribute('aria-activedescendant', 'queue-option-DEMO-04');

    await user.keyboard('{ArrowDown}');
    expect(listbox).toHaveAttribute('aria-activedescendant', 'queue-option-DEMO-09');
    expect(textOf(getDetail())).toContain('Ventilators');
    expect(textOf(getDetail())).toContain('27 days');
    expect(screen.getByRole('status')).toHaveTextContent(
      'Rank 2 of 12: DEMO-09, Ventilators, Class I. Why-flagged card open.',
    );

    await user.keyboard('{End}');
    expect(listbox).toHaveAttribute('aria-activedescendant', 'queue-option-DEMO-12');
    expect(textOf(getDetail())).toContain('MRI systems');

    await user.keyboard('{ArrowDown}');
    expect(listbox).toHaveAttribute('aria-activedescendant', 'queue-option-DEMO-12');

    await user.keyboard('{Home}');
    expect(listbox).toHaveAttribute('aria-activedescendant', 'queue-option-DEMO-04');

    await user.keyboard('{ArrowUp}');
    expect(listbox).toHaveAttribute('aria-activedescendant', 'queue-option-DEMO-04');

    await user.keyboard('{PageDown}');
    expect(listbox).toHaveAttribute('aria-activedescendant', 'queue-option-DEMO-07');
    expect(textOf(getDetail())).toContain('Sterilizers');

    await user.keyboard('{PageUp}');
    expect(listbox).toHaveAttribute('aria-activedescendant', 'queue-option-DEMO-04');
  });

  it('moves between notices with Previous and Next and keeps the selected row in view', async () => {
    const user = userEvent.setup();
    renderAt('/');
    expect(screen.getByRole('button', { name: /Previous notice/ })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: /Next notice/ }));
    expect(textOf(getDetail())).toContain('Ventilators');
    expect(getOptions()[1]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Rank 2 of 12: DEMO-09, Ventilators.');
    await user.click(screen.getByRole('button', { name: /Previous notice/ }));
    expect(textOf(getDetail())).toContain('Infusion pumps');
    expect(getOptions()[0]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('button', { name: /Previous notice/ })).toBeDisabled();
  });
});

describe("Today's Queue — review actions and progress", () => {
  it('marks a notice reviewed, updates progress, keeps focus, and saves to session storage', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.click(getOptions()[2]);
    expect(textOf(getDetail())).toContain('Patient monitors');
    expect(textOf(getProgress())).toBe(
      '0 of 12 notices handled · 0 reviewed · 0 escalated · 12 unreviewed',
    );

    await user.click(screen.getByRole('button', { name: 'Mark reviewed' }));
    expect(textOf(getProgress())).toBe(
      '1 of 12 notices handled · 1 reviewed · 0 escalated · 11 unreviewed',
    );
    expect(textOf(getOptions()[2])).toContain('Reviewed');
    expect(textOf(getDetail())).toContain('Reviewed');
    expect(screen.getByRole('status')).toHaveTextContent(
      'DEMO-02 marked reviewed. Handled 1 of 12 notices.',
    );
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Escalate' }));
    expect(savedSession().statuses).toEqual({ 'DEMO-02': 'reviewed' });

    await user.click(screen.getByRole('button', { name: 'Escalate' }));
    expect(textOf(getProgress())).toBe(
      '1 of 12 notices handled · 0 reviewed · 1 escalated · 11 unreviewed',
    );
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Mark reviewed' }));

    await user.click(screen.getByRole('button', { name: 'Return to unreviewed' }));
    expect(textOf(getProgress())).toBe(
      '0 of 12 notices handled · 0 reviewed · 0 escalated · 12 unreviewed',
    );
    expect(savedSession().statuses).toEqual({});
    expect(screen.getByRole('status')).toHaveTextContent(
      'DEMO-02 returned to unreviewed. Handled 0 of 12 notices.',
    );
  });

  it('moves to the next notice and focuses the list when the active notice leaves the view', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.selectOptions(screen.getByLabelText('Status'), 'unreviewed');
    expect(getOptions()).toHaveLength(12);

    await user.click(screen.getByRole('button', { name: 'Mark reviewed' }));
    expect(getOptions()).toHaveLength(11);
    expect(getDetail().querySelector('h3')).toHaveTextContent('Ventilators');
    expect(getDetail().querySelector('.status-tag')).toHaveTextContent('Unreviewed');
    await waitFor(() => expect(document.activeElement).toBe(getListbox()));
    expect(screen.getByRole('status')).toHaveTextContent(
      'DEMO-04 marked reviewed. Handled 1 of 12 notices. View moved to DEMO-09, Ventilators.',
    );
  });

  it('resets review progress from a completed queue and clears the completion message', async () => {
    const user = userEvent.setup();
    const ranked = rankNotices();
    const statuses = Object.fromEntries(ranked.map((notice) => [notice.id, 'reviewed']));
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        statuses,
        selectedId: 'DEMO-04',
        filters: { query: '', status: 'all', priority: 'all', category: 'all', window: 'all' },
      }),
    );
    renderAt('/');
    expect(textOf(getProgress())).toBe(
      '12 of 12 notices handled · 12 reviewed · 0 escalated · 0 unreviewed',
    );
    expect(screen.getByText(/Queue cleared for this session: all 12 notices are handled\./)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Reset review' }));
    expect(textOf(getProgress())).toBe(
      '0 of 12 notices handled · 0 reviewed · 0 escalated · 12 unreviewed',
    );
    expect(screen.queryByRole('button', { name: 'Reset review' })).not.toBeInTheDocument();
    expect(screen.queryByText(/Queue cleared for this session/)).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Review progress reset. All 12 notices are unreviewed.',
    );
    expect(savedSession().statuses).toEqual({});
  });

  it('shows the designed completed + no-results state when the last unreviewed notice is handled', async () => {
    const user = userEvent.setup();
    const ranked = rankNotices();
    const statuses: Record<string, string> = {};
    for (const notice of ranked) {
      if (notice.id !== 'DEMO-12') statuses[notice.id] = 'reviewed';
    }
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        statuses,
        selectedId: 'DEMO-04',
        filters: { query: '', status: 'unreviewed', priority: 'all', category: 'all', window: 'all' },
      }),
    );
    renderAt('/');
    expect(getOptions()).toHaveLength(1);
    expect(textOf(getOptions()[0])).toContain('DEMO-12');
    expect(textOf(getDetail())).toContain('MRI systems');
    expect(textOf(getProgress())).toBe(
      '11 of 12 notices handled · 11 reviewed · 0 escalated · 1 unreviewed',
    );

    await user.click(screen.getByRole('button', { name: 'Mark reviewed' }));
    const emptyHeading = screen.getByRole('heading', {
      level: 3,
      name: 'No notices match these filters.',
    });
    expect(emptyHeading).toBeInTheDocument();
    expect(queryListbox()).toBeNull();
    expect(textOf(getProgress())).toBe(
      '12 of 12 notices handled · 12 reviewed · 0 escalated · 0 unreviewed',
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      'DEMO-12 marked reviewed. Handled 12 of 12 notices. Queue cleared for this session: all 12 notices are handled. No notices remain in this filtered view.',
    );
    await waitFor(() => expect(document.activeElement).toBe(emptyHeading));
  });
});

describe("Today's Queue — filters, empty states, and your place", () => {
  it('filters by status, priority, category, and lead-time window, and keeps your place', async () => {
    const user = userEvent.setup();
    renderAt('/');

    await user.selectOptions(screen.getByLabelText('Priority'), 'priority');
    expect(getOptions()).toHaveLength(2);
    expect(textOf(document.querySelector('.queue-meta__count'))).toBe('Showing 2 of 12 notices');
    expect(textOf(document.querySelector('.active-filters'))).toContain(
      'Priority: Priority flagged (top 15%)',
    );

    // Priority notices: DEMO-04 (41 days) and DEMO-09 (27 days). The window splits them.
    await user.selectOptions(screen.getByLabelText('Lead-time window'), 'belowMedian');
    expect(getOptions()).toHaveLength(1);
    expect(textOf(getOptions()[0])).toContain('DEMO-09');
    await user.selectOptions(screen.getByLabelText('Lead-time window'), 'medianPlus');
    expect(getOptions()).toHaveLength(1);
    expect(textOf(getOptions()[0])).toContain('DEMO-04');

    await user.selectOptions(screen.getByLabelText('Category'), 'Infusion pumps');
    expect(getOptions()).toHaveLength(1);
    expect(textOf(getDetail())).toContain('Infusion pumps');

    await user.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(getOptions()).toHaveLength(12);
    expect(screen.getByLabelText('Priority')).toHaveValue('all');
    expect(screen.getByLabelText('Lead-time window')).toHaveValue('all');
    expect(screen.getByLabelText('Category')).toHaveValue('all');
    expect(textOf(document.querySelector('.queue-meta__count'))).toBe('Showing 12 of 12 notices');
  });

  it('resolves selection moves when a status filter removes the selected notice', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.click(screen.getByRole('button', { name: 'Mark reviewed' })); // DEMO-04
    await user.selectOptions(screen.getByLabelText('Status'), 'reviewed');
    expect(getOptions()).toHaveLength(1);
    expect(textOf(getOptions()[0])).toContain('DEMO-04');
    expect(textOf(getDetail())).toContain('Infusion pumps');
    expect(textOf(document.querySelector('.active-filters'))).toContain('Status: Reviewed');

    await user.selectOptions(screen.getByLabelText('Status'), 'unreviewed');
    expect(getOptions()).toHaveLength(11);
    expect(getOptions()[0]).toHaveAttribute('aria-selected', 'true');
    expect(textOf(getOptions()[0])).toContain('DEMO-09');
    expect(textOf(getDetail())).toContain('Ventilators');

    await user.selectOptions(screen.getByLabelText('Status'), 'escalated');
    expect(screen.getByRole('heading', { level: 3, name: 'No notices match these filters.' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export 0 filtered notices (CSV)' })).toBeDisabled();
  });

  it('shows a designed empty state for a search with no matches and recovers with Clear filters', async () => {
    const user = userEvent.setup();
    renderAt('/');
    const search = screen.getByLabelText('Search notices');
    await user.type(search, 'zzzz-no-match');
    expect(getOptions()).toHaveLength(0);
    expect(queryListbox()).toBeNull();
    expect(
      screen.getByRole('heading', { level: 3, name: 'No notices match these filters.' }),
    ).toBeInTheDocument();
    expect(textOf(document.querySelector('.empty-state'))).toContain('Search: “zzzz-no-match”');
    expect(screen.getByRole('button', { name: 'Export 0 filtered notices (CSV)' })).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent(
      'No notices match. Showing 0 of 12. Clear filters to see the full queue.',
    );

    await user.click(screen.getByRole('button', { name: 'Clear filters and show all 12' }));
    expect(getOptions()).toHaveLength(12);
    expect(search).toHaveValue('');
    expect(getOptions()[0]).toHaveAttribute('aria-selected', 'true');
    expect(textOf(getDetail())).toContain('Infusion pumps');
  });

  it('searches by category and phrase, ignoring case and extra spaces', async () => {
    const user = userEvent.setup();
    renderAt('/');
    const search = screen.getByLabelText('Search notices');
    await user.type(search, '  BATTERY ');
    expect(getOptions().map((option) => textOf(option))).toHaveLength(2);
    expect(textOf(getOptions()[0])).toContain('DEMO-01');
    expect(textOf(getOptions()[1])).toContain('DEMO-10');
    expect(textOf(getDetail())).toContain('Syringe pumps');
  });
});

describe("Today's Queue — export, session restore, and deep links", () => {
  it('exports the full queue as CSV with exact headers, provenance labels, and illustrative status', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.click(screen.getByRole('button', { name: 'Export 12 notices (CSV)' }));
    expect(downloadMock).toHaveBeenCalledTimes(1);
    const [filename, csv, mime] = downloadMock.mock.calls[0] as [string, string, string];
    expect(filename).toMatch(/^recall-queue-illustrative-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(mime).toBe('text/csv;charset=utf-8');
    const lines = csv.split('\r\n').filter(Boolean);
    expect(lines).toHaveLength(13);
    expect(lines[0]).toBe(CSV_COLUMNS.join(','));
    expect(csv).toContain('ILLUSTRATIVE - not a real recall notice');
    expect(lines[1]).toContain('DEMO-04');
    expect(lines[1]).toContain('Unreviewed');
    expect(screen.getByRole('status')).toHaveTextContent(
      `Exported 12 notices to ${filename}.`,
    );
  });

  it('exports only the filtered view and labels the button to match', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.selectOptions(screen.getByLabelText('Priority'), 'priority');
    await user.click(screen.getByRole('button', { name: 'Export 2 filtered notices (CSV)' }));
    const [, csv] = downloadMock.mock.calls[0] as [string, string, string];
    const lines = csv.split('\r\n').filter(Boolean);
    expect(lines).toHaveLength(3);
    expect(lines[1]).toContain('DEMO-04');
    expect(lines[2]).toContain('DEMO-09');
  });

  it('restores review state, filters, and selection after a reload in the same tab', async () => {
    const user = userEvent.setup();
    const first = renderAt('/');
    await user.selectOptions(screen.getByLabelText('Priority'), 'priority');
    await user.click(getOptions()[1]); // DEMO-09
    await user.click(screen.getByRole('button', { name: 'Escalate' }));
    expect(getOptions()).toHaveLength(2);
    first.unmount();

    renderAt('/');
    expect(screen.getByLabelText('Priority')).toHaveValue('priority');
    expect(getOptions()).toHaveLength(2);
    expect(getOptions()[1]).toHaveAttribute('aria-selected', 'true');
    expect(textOf(getDetail())).toContain('Ventilators');
    expect(textOf(getDetail())).toContain('Escalated');
    expect(textOf(getProgress())).toContain('1 of 12 notices handled · 0 reviewed · 1 escalated');
  });

  it('ignores a corrupted saved session and starts clean', () => {
    sessionStorage.setItem(SESSION_KEY, '{not valid json');
    renderAt('/');
    expect(getOptions()).toHaveLength(12);
    expect(textOf(getProgress())).toBe(
      '0 of 12 notices handled · 0 reviewed · 0 escalated · 12 unreviewed',
    );
    expect(textOf(getDetail())).toContain('Infusion pumps');
  });

  it('opens a notice from a ?notice= deep link', () => {
    renderAt('/?notice=DEMO-09');
    expect(textOf(getDetail())).toContain('Ventilators');
    expect(getOptions()[1]).toHaveAttribute('aria-selected', 'true');
    expect(getOptions()[0]).toHaveAttribute('aria-selected', 'false');
  });
});

describe("Today's Queue — hero tray visual and primary action", () => {
  it('toggles between queue order and arrival order, then opens a notice from a priority ticket', async () => {
    const user = userEvent.setup();
    renderAt('/');
    const tray = screen.getByRole('complementary', { name: 'From tray to queue' });
    expect(textOf(tray)).toContain('top 15% flagged: 2 of 12');
    expect(textOf(tray)).toContain('Both Class I demo notices move to ranks 1 and 2.');
    expect(textOf(tray)).toContain('Verified median warning in the held-back test: 32 days');

    await user.click(within(tray).getByRole('button', { name: 'Arrival order' }));
    expect(within(tray).getByRole('button', { name: 'Arrival order' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(within(tray).getByRole('button', { name: 'Queue order' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(textOf(tray)).toContain('Positions 4 and 7 hold the two Class I demo notices.');
    expect(
      within(tray).getByRole('list', { name: /12 illustrative notices in arrival order/ }).children,
    ).toHaveLength(12);

    await user.click(within(tray).getByRole('button', { name: 'Queue order' }));
    await user.click(within(tray).getByRole('button', { name: /^Rank 2: Ventilators/ }));
    expect(textOf(getDetail())).toContain('Ventilators');
    expect(getOptions()[1]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('status')).toHaveTextContent(
      'Opened why-flagged card for DEMO-09, Ventilators.',
    );
  });

  it('opens a hero notice that active filters hide by clearing those filters', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.type(screen.getByLabelText('Search notices'), 'battery');
    await user.selectOptions(screen.getByLabelText('Status'), 'reviewed');
    expect(getOptions()).toHaveLength(0);
    const tray = screen.getByRole('complementary', { name: 'From tray to queue' });
    await user.click(within(tray).getByRole('button', { name: /^Rank 2: Ventilators/ }));
    expect(getOptions()).toHaveLength(12);
    expect(screen.getByLabelText('Search notices')).toHaveValue('');
    expect(screen.getByLabelText('Status')).toHaveValue('all');
    expect(textOf(getDetail())).toContain('Ventilators');
    expect(getOptions()[1]).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('status')).toHaveTextContent(
      'Filters cleared. Opened why-flagged card for DEMO-09, Ventilators.',
    );
  });

  it('opens the top notice from the primary hero action, clearing filters first', async () => {
    const user = userEvent.setup();
    renderAt('/');
    await user.selectOptions(screen.getByLabelText('Category'), 'MRI systems');
    expect(getOptions()).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: /Open the top notice/ }));
    expect(getOptions()).toHaveLength(12);
    expect(getOptions()[0]).toHaveAttribute('aria-selected', 'true');
    expect(textOf(getDetail())).toContain('Infusion pumps');
    expect(screen.getByLabelText('Category')).toHaveValue('all');
    await waitFor(() => expect(document.activeElement).toBe(getDetail().querySelector('h3')));
  });
});

describe("Today's Queue — accessibility-critical labels", () => {
  it('gives every control an accessible name, one h1, labeled filters, and hides decorative SVGs', () => {
    renderAt('/');
    for (const element of [...screen.getAllByRole('button'), ...screen.getAllByRole('link')]) {
      const name = element.getAttribute('aria-label') ?? textOf(element);
      expect(name, element.outerHTML.slice(0, 80)).not.toBe('');
    }
    for (const svg of Array.from(document.querySelectorAll('svg'))) {
      expect(svg).toHaveAttribute('aria-hidden', 'true');
    }
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(getListbox()).toHaveAttribute('aria-activedescendant', 'queue-option-DEMO-04');
    const options = getOptions();
    for (const option of options) {
      expect(option).toHaveAttribute('role', 'option');
      expect(['true', 'false']).toContain(option.getAttribute('aria-selected'));
    }
    expect(screen.getByLabelText('Search notices')).toBeInTheDocument();
    expect(screen.getByLabelText('Status')).toBeInTheDocument();
    expect(screen.getByLabelText('Priority')).toBeInTheDocument();
    expect(screen.getByLabelText('Category')).toBeInTheDocument();
    expect(screen.getByLabelText('Lead-time window')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Review progress: 0 of 12 notices handled/ })).toBeInTheDocument();
  });
});
