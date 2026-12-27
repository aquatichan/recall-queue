import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderAt, pageText, textOf } from '../test/renderApp';
import { FACTS } from '../data/facts';

const FORBIDDEN_INFLATED_WORDS = ['game-changing', 'revolutionary', 'seamless', 'guarantee'];

beforeEach(() => {
  sessionStorage.clear();
});

afterEach(() => {
  cleanup();
});

function expectDecorativeSvgsHidden() {
  for (const svg of Array.from(document.querySelectorAll('svg'))) {
    expect(svg).toHaveAttribute('aria-hidden', 'true');
  }
}

function expectNamedControls() {
  for (const element of [...screen.queryAllByRole('button'), ...screen.queryAllByRole('link')]) {
    const name = element.getAttribute('aria-label') ?? textOf(element);
    expect(name, element.outerHTML.slice(0, 90)).not.toBe('');
  }
}

function expectFiguresLabeled() {
  for (const figure of Array.from(document.querySelectorAll('figure'))) {
    const labelledBy = figure.getAttribute('aria-labelledby');
    expect(labelledBy, figure.outerHTML.slice(0, 80)).toBeTruthy();
    const label = document.getElementById(labelledBy as string);
    expect(label, `missing label ${labelledBy}`).not.toBeNull();
    expect(textOf(label).length).toBeGreaterThan(20);
  }
}

describe('The Test page', () => {
  it('opens with the exact headline claim and the four verified statistics', () => {
    renderAt('/test');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: "Reading the notice misses 22% fewer dangerous recalls than going by product type, about a month before FDA's grade.",
      }),
    ).toBeInTheDocument();
    const text = pageText();
    expect(text).toContain('90 vs 116');
    expect(text).toContain('out of 217 Class I recalls. Lower is better.');
    expect(text).toContain('22.4%');
    expect(text).toContain('Confidence interval 12.0–33.6%');
    expect(text).toContain('32 days');
    expect(text).toContain('Top 15%');
    expect(text).toContain('269 of 1,792 notices flagged for priority review');
    expect(text).toContain('Real public data, held-out test, 1,792 notices, 2025–26.');
  });

  it('shows missed Class I recalls by method with direct labels, annotation, and an accessible table', () => {
    renderAt('/test');
    const figure = screen.getByRole('figure', {
      name: /Missed Class I recalls by method, out of 217 Class I recalls/,
    });
    expect(textOf(figure)).toContain('90 missed');
    expect(textOf(figure)).toContain('127 not missed');
    expect(textOf(figure)).toContain('94 missed');
    expect(textOf(figure)).toContain('123 not missed');
    expect(textOf(figure)).toContain('116 missed');
    expect(textOf(figure)).toContain('101 not missed');
    expect(textOf(figure)).toContain(
      '116 − 90 = 26 fewer Class I recalls missed, which is 22.4% fewer (CI 12.0–33.6%).',
    );
    expect(textOf(figure)).toContain('Full bar = 217 Class I recalls.');

    const table = screen.getByRole('table', { name: 'Data for Finding 1: Class I recalls by method' });
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(4);
    expect(textOf(rows[1])).toContain('Blend (ours)');
    expect(textOf(rows[1])).toContain('90');
    expect(textOf(rows[1])).toContain('127');
    expect(textOf(rows[1])).toContain('26 fewer missed (22.4% fewer; CI 12.0–33.6%)');
    expect(textOf(rows[2])).toContain('Word counting alone');
    expect(textOf(rows[2])).toContain('94');
    expect(textOf(rows[2])).toContain('22 fewer missed');
    expect(textOf(rows[3])).toContain('Product-type history');
    expect(textOf(rows[3])).toContain('116');
    expect(textOf(rows[3])).toContain('Baseline for the headline comparison');
    // Ours is listed first.
    expect(textOf(rows[1])).toContain('(ours)');
  });

  it('draws the headline margin with its confidence interval and links the narrower comparison', () => {
    renderAt('/test');
    expect(
      screen.getByRole('heading', {
        level: 2,
        name: 'The blend missed 22.4% fewer Class I recalls than product-type history.',
      }),
    ).toBeInTheDocument();
    const figure = screen.getByRole('figure', { name: /Percent fewer Class I recalls missed than product-type history/ });
    expect(textOf(figure)).toContain('Marker = 22.4% fewer; bar = confidence interval 12.0–33.6%.');
    expect(textOf(figure)).toContain('The whole interval sits above zero.');
    expect(textOf(document.querySelector('.callout--ablation'))).toContain(
      '90 vs 94 missed out of 217 — 4.3% fewer missed, with a confidence interval that crosses zero.',
    );
    expect(screen.getByRole('link', { name: /Read the ablation/ })).toHaveAttribute('href', '/ablation');
  });

  it('states the 32-day median warning and its boundaries without inventing a distribution', () => {
    renderAt('/test');
    expect(
      screen.getByRole('heading', { level: 2, name: 'The median warning came 32 days before FDA’s grade.' }),
    ).toBeInTheDocument();
    const figure = screen.getByRole('figure', { name: /Median warning: 32 days before FDA’s grade/ });
    expect(textOf(figure)).toContain('the full distribution is not plotted');
    const boundary = textOf(document.querySelector('.boundary-note'));
    expect(boundary).toContain('FDA notice text may have been edited after the recall');
    expect(boundary).toContain('no early-alert comparison was run');
    expect(boundary).toContain('FDA alerts, hospital systems, or commercial recall platforms');
  });

  it('shows the bounded top-15% workload with a grid and a data table', () => {
    renderAt('/test');
    expect(
      screen.getByRole('heading', { level: 2, name: 'Fewer misses at a bounded review burden.' }),
    ).toBeInTheDocument();
    const figure = screen.getByRole('figure', { name: /Each cell is 1% of the 1,792 held-back notices/ });
    expect(textOf(figure)).toContain('15% of 1,792 is 268.8, rounded to 269.');
    expect(figure.querySelectorAll('.waffle__cell')).toHaveLength(100);
    expect(figure.querySelectorAll('.waffle__cell.is-flagged')).toHaveLength(15);
    const table = screen.getByRole('table', {
      name: 'Data for Finding 4: top-15% queue workload on 1,792 held-back notices',
    });
    expect(textOf(table)).toContain('269');
    expect(textOf(table)).toContain('1,523');
    expect(textOf(table)).toContain('1,792');
    const tintedSections = Array.from(document.querySelectorAll('.page-section--tint'));
    expect(textOf(tintedSections[tintedSections.length - 1])).toContain('not one morning’s volume');
  });

  it('separates what the test establishes from what it does not, and restates the allowed claim', () => {
    renderAt('/test');
    const yes = textOf(document.querySelector('.two-col__item--yes'));
    const no = textOf(document.querySelector('.two-col__item--no'));
    expect(yes).toContain('missed 90 of 217 Class I recalls, versus 116 for product-type history');
    expect(yes).toContain('median warning came 32 days before FDA’s grade');
    expect(no).toContain('Counting alone missed 94');
    expect(no).toContain('confidence interval crosses zero');
    expect(no).toContain('No early-alert comparison was run.');
    expect(no).toContain('historical backtest, not a live trial and not clinical validation');
    expect(textOf(document.querySelector('.claim-box__text'))).toBe(FACTS.headlineClaim);
  });
});

describe('The Ablation page', () => {
  it('leads with the honest 94 vs 90 comparison and the interval that crosses zero', () => {
    renderAt('/ablation');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Counting alone nearly matched the blend. We show it anyway.',
      }),
    ).toBeInTheDocument();
    const text = pageText();
    expect(text).toContain('90 vs 94');
    expect(text).toContain('out of 217. Ours first; lower is better.');
    expect(text).toContain('4.3%');
    expect(text).toContain('Confidence interval crosses zero');
    expect(text).toContain('4 fewer');
    expect(text).toContain('94 − 90 = 4 Class I recalls');
    expect(text).toContain('we do not claim the reader reliably beats word counting');
  });

  it('shows only the two ablation bars and the matching table', () => {
    renderAt('/ablation');
    const figure = screen.getByRole('figure', { name: /Blend vs word counting alone, out of 217 Class I recalls/ });
    expect(textOf(figure)).toContain('90 missed');
    expect(textOf(figure)).toContain('127 not missed');
    expect(textOf(figure)).toContain('94 missed');
    expect(textOf(figure)).toContain('123 not missed');
    expect(textOf(figure)).not.toContain('116 missed');
    expect(textOf(figure)).toContain(
      'Difference: 4 fewer missed — 4.3% fewer, confidence interval crosses zero.',
    );
    const table = screen.getByRole('table', { name: 'Data for the ablation: blend vs word counting alone' });
    expect(within(table).getAllByRole('row')).toHaveLength(3);
    expect(textOf(table)).toContain('Ours: 4 fewer missed; CI crosses zero.');
    expect(textOf(table)).toContain('4 more missed (4.3% more than the blend; CI crosses zero)');
  });

  it('explains what holds up, what does not, and what the blend still adds', () => {
    renderAt('/ablation');
    const yes = textOf(document.querySelector('.read-card--yes'));
    const no = textOf(document.querySelector('.read-card--no'));
    const add = textOf(document.querySelector('.read-card--add'));
    expect(yes).toContain('26 fewer Class I recalls: 90 vs 116 of 217');
    expect(yes).toContain('22.4% fewer missed');
    expect(yes).toContain('interval of 12.0–33.6% that stays above zero');
    expect(no).toContain('“The reader beats word counting”');
    expect(no).toContain('90 vs 94 missed is 4 recalls and 4.3% fewer');
    expect(no).toContain('confidence interval crosses zero');
    expect(add).toContain('Fewest misses tested:');
    expect(add).toContain('Those are product capabilities, not extra accuracy.');
    expect(pageText()).toContain('A per-notice error breakdown and a reader-only ablation');
  });
});

describe('Workflow & Limits page', () => {
  it('shows the mechanism, the five-step morning, and states it is not field-tested', () => {
    renderAt('/workflow');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole('heading', { level: 1, name: 'A person reviews the queue. The limits are written down.' }),
    ).toBeInTheDocument();
    const chain = textOf(document.querySelector('.chain'));
    expect(chain).toContain('Notice reader');
    expect(chain).toContain('Word counting');
    expect(chain).toContain('Past rates');
    expect(chain).toContain('Blend + top 15%');
    expect(chain).toContain('Your morning queue');
    expect(document.querySelectorAll('.chain__step')).toHaveLength(5);
    expect(document.querySelectorAll('.steps__item')).toHaveLength(5);
    expect(pageText()).toContain('The workflow below is designed, not field-tested.');
    expect(pageText()).toContain('No hospital staff have used it yet');
    expect(pageText()).toContain(
      'illustrative weights (45% notice read, 25% warning-word count, 30% past rate)',
    );
  });

  it('lists all five plain-language limits', () => {
    renderAt('/workflow');
    const limits = Array.from(document.querySelectorAll('.limit')).map((node) => textOf(node));
    expect(limits).toHaveLength(5);
    expect(limits[0]).toContain('Notice text can change after the recall.');
    expect(limits[0]).toContain('FDA notice text may have been edited after the recall');
    expect(limits[1]).toContain('No early-alert comparison was run.');
    expect(limits[1]).toContain('FDA alerts, hospital systems, or commercial recall platforms');
    expect(limits[2]).toContain('A held-back test, not a live trial.');
    expect(limits[2]).toContain('1,792 notices from 2025–26');
    expect(limits[3]).toContain('Word counting alone nearly matched the blend.');
    expect(limits[3]).toContain('94 Class I recalls; the blend missed 90');
    expect(limits[3]).toContain('4.3% fewer missed');
    expect(limits[4]).toContain('The demo queue is illustrative, not real.');
  });

  it('labels prospective validation as future work and credits the data source', () => {
    renderAt('/workflow');
    expect(
      screen.getByRole('heading', { level: 2, name: 'What prospective validation would require.' }),
    ).toBeInTheDocument();
    expect(pageText().toLowerCase()).toContain('future work, not done');
    expect(pageText()).toContain('None of the following has been done.');
    expect(document.querySelectorAll('.prospective-list li')).toHaveLength(6);
    expect(pageText()).toContain('Freeze the queue snapshot before FDA posts each grade');
    expect(pageText()).toContain('Archive the exact notice text staff saw on day one');
    expect(pageText()).toContain('Compare against early-alert baselines');
    expect(pageText()).toContain('CC0-licensed Hugging Face copy');
    expect(pageText()).toContain('openFDA');
    expect(pageText()).toContain('not endorsed by or affiliated with the FDA');
    expect(pageText()).toContain('It does not file anything');
    expect(pageText()).toContain('does not connect to hospital inventory systems');
    expect(pageText()).toContain('does not use patient records');
  });
});

describe('Shared layout, 404, and claim hygiene', () => {
  it('renders the 404 page with working links to all four views', () => {
    renderAt('/not-a-page');
    expect(
      screen.getByRole('heading', { level: 1, name: 'This page is not on the morning list.' }),
    ).toBeInTheDocument();
    const links = screen.getByRole('link', { name: /Today’s Queue/ }).closest('.notfound-links');
    expect(links?.querySelectorAll('a')).toHaveLength(4);
    expect(textOf(links)).toContain('The Test');
    expect(textOf(links)).toContain('The Ablation');
    expect(textOf(links)).toContain('Workflow & Limits');
  });

  it('provides skip link, primary navigation, and footer boundary statement on every route', () => {
    for (const path of ['/', '/test', '/ablation', '/workflow', '/missing']) {
      cleanup();
      renderAt(path);
      expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute('href', '#main-content');
      const nav = screen.getByRole('navigation', { name: 'Primary' });
      expect(within(nav).getAllByRole('link')).toHaveLength(4);
      expect(document.querySelector('h1')).not.toBeNull();
      expect(textOf(document.querySelector('.site-footer'))).toContain(
        'It does not replace clinical judgment, regulatory review, or hospital recall procedure.',
      );
    }
  });

  it('skip link moves focus to main content without changing the route', async () => {
    const user = userEvent.setup();
    renderAt('/test');
    const skip = screen.getByRole('link', { name: 'Skip to main content' });
    await user.click(skip);
    expect(document.activeElement).toBe(document.getElementById('main-content'));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(FACTS.headlineClaim);
    cleanup();
    // The skip link must disappear again on the 404 route too (no hash navigation).
    renderAt('/missing');
    await user.click(screen.getByRole('link', { name: 'Skip to main content' }));
    expect(document.activeElement).toBe(document.getElementById('main-content'));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('This page is not on the morning list.');
  });

  it('labels charts, names controls, and hides decorative SVGs on the proof pages', () => {
    renderAt('/test');
    expectFiguresLabeled();
    expectNamedControls();
    expectDecorativeSvgsHidden();
    cleanup();
    renderAt('/ablation');
    expectFiguresLabeled();
    expectNamedControls();
    expectDecorativeSvgsHidden();
    cleanup();
    renderAt('/workflow');
    expectNamedControls();
    expectDecorativeSvgsHidden();
  });

  it('never makes forbidden or inflated claims on any route', () => {
    for (const path of ['/', '/test', '/ablation', '/workflow']) {
      cleanup();
      renderAt(path);
      const text = pageText().toLowerCase();
      for (const word of FORBIDDEN_INFLATED_WORDS) {
        expect(text, `${path} contains "${word}"`).not.toContain(word);
      }
      expect(text).not.toContain('ai beats word counting');
      expect(text).not.toContain('fda-approved');
      expect(text).not.toContain('clinically validated');
      expect(text).not.toContain('live data');
    }
  });
});
