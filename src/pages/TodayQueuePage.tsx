import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { HeroVisual } from '../components/HeroVisual';
import { NoticeDetail } from '../components/NoticeDetail';
import { QueueList, type SelectSource } from '../components/QueueList';
import { IllustrativeTag } from '../components/Tags';
import { FACTS } from '../data/facts';
import { PROOF, formatPercent } from '../lib/proof';
import {
  DEFAULT_FILTERS,
  DEMO_PRIORITY_QUOTA,
  PRIORITY_FILTER_LABELS,
  STATUS_FILTER_LABELS,
  WINDOW_FILTER_LABELS,
  countHandled,
  describeFilters,
  filterNotices,
  hasActiveFilters,
  noticeCategories,
  queueAveragePastRate,
  rankNotices,
  resolveSelection,
  statusOf,
  withStatus,
  type Filters,
  type NoticeStatus,
  type StatusMap,
} from '../lib/queue';
import { buildQueueCsv, csvFilename, exportSummary } from '../lib/csv';
import { downloadTextFile } from '../lib/download';
import {
  getSessionStorage,
  loadSession,
  saveSession,
  type SessionState,
} from '../lib/session';

const BLEND_LABEL = 'Recall Queue blend';

function isNarrowViewport(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(max-width: 1000px)').matches
  );
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function scrollToElement(element: HTMLElement | null) {
  if (!element) return;
  element.scrollIntoView({
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    block: 'start',
  });
}

function countLabel(count: number, singular: string, plural: string): string {
  return count === 1 ? singular : plural;
}

export function TodayQueuePage() {
  const ranked = useMemo(() => rankNotices(), []);
  const ids = useMemo(() => ranked.map((notice) => notice.id), [ranked]);
  const categories = useMemo(() => noticeCategories(ranked), [ranked]);
  const averagePastRate = useMemo(() => queueAveragePastRate(ranked), [ranked]);
  const [searchParams] = useSearchParams();

  const [session, setSession] = useState<SessionState>(() => {
    const base = loadSession(getSessionStorage(), ids, categories);
    const initialVisible = filterNotices(ranked, base.filters, base.statuses);
    base.selectedId = resolveSelection(initialVisible, initialVisible, base.selectedId);
    const fromUrl = searchParams.get('notice');
    if (fromUrl !== null && ids.includes(fromUrl)) {
      base.selectedId = fromUrl;
      if (!initialVisible.some((notice) => notice.id === fromUrl)) {
        base.filters = { ...DEFAULT_FILTERS };
      }
    }
    return base;
  });
  const [announcement, setAnnouncement] = useState('');
  const [focusToken, setFocusToken] = useState(0);
  const detailHeadingRef = useRef<HTMLHeadingElement>(null);
  const emptyHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    saveSession(getSessionStorage(), session);
  }, [session]);

  const visible = useMemo(
    () => filterNotices(ranked, session.filters, session.statuses),
    [ranked, session.filters, session.statuses],
  );
  const counts = useMemo(
    () => countHandled(ranked, session.statuses),
    [ranked, session.statuses],
  );
  const selected = visible.find((notice) => notice.id === session.selectedId) ?? null;
  const selectedIndex = selected
    ? visible.findIndex((notice) => notice.id === selected.id)
    : -1;
  const filtersActive = hasActiveFilters(session.filters);
  const activeFilterList = describeFilters(session.filters);
  const total = ranked.length;

  useEffect(() => {
    if (focusToken > 0 && visible.length === 0) emptyHeadingRef.current?.focus();
  }, [focusToken, visible.length]);

  function updateFilters(patch: Partial<Filters>) {
    const nextFilters = { ...session.filters, ...patch };
    const nextVisible = filterNotices(ranked, nextFilters, session.statuses);
    const nextSelected = resolveSelection(visible, nextVisible, session.selectedId);
    setSession({ ...session, filters: nextFilters, selectedId: nextSelected });
    setAnnouncement(
      nextVisible.length === 0
        ? `No notices match. Showing 0 of ${total}. Clear filters to see the full queue.`
        : `Showing ${nextVisible.length} of ${total} notices.`,
    );
  }

  function clearFilters() {
    const nextVisible = filterNotices(ranked, DEFAULT_FILTERS, session.statuses);
    const nextSelected = resolveSelection(visible, nextVisible, session.selectedId);
    setSession({ ...session, filters: { ...DEFAULT_FILTERS }, selectedId: nextSelected });
    setAnnouncement(`Filters cleared. Showing ${nextVisible.length} of ${total} notices.`);
  }

  function selectNotice(id: string, source: SelectSource | 'hero') {
    const inView = visible.find((item) => item.id === id);
    // A click in the hero tray is an explicit request to open that notice. If
    // current filters hide it, clear the filters so the click never does nothing.
    const fromHero = ranked.find((item) => item.id === id);
    const notice = inView ?? (source === 'hero' ? fromHero : undefined);
    if (!notice) return;
    const clearedFilters = inView === undefined && source === 'hero';
    if (clearedFilters) {
      setSession({ ...session, filters: { ...DEFAULT_FILTERS }, selectedId: id });
      setAnnouncement(
        `Filters cleared. Opened why-flagged card for ${notice.id}, ${notice.category}.`,
      );
    } else {
      setSession({ ...session, selectedId: id });
      if (source === 'keyboard') {
        setAnnouncement(
          `Rank ${notice.rank} of ${total}: ${notice.id}, ${notice.category}, ${notice.classLabel}. Why-flagged card open.`,
        );
      } else {
        setAnnouncement(`Opened why-flagged card for ${notice.id}, ${notice.category}.`);
      }
    }
    if (source === 'hero') {
      window.setTimeout(() => {
        scrollToElement(document.getElementById('notice-detail'));
        detailHeadingRef.current?.focus({ preventScroll: true });
      }, 0);
    } else if (source === 'pointer' && isNarrowViewport()) {
      window.setTimeout(() => {
        scrollToElement(document.getElementById('notice-detail'));
      }, 0);
    }
  }

  function applyStatus(nextStatus: NoticeStatus) {
    if (!selected) return;
    const id = selected.id;
    const nextStatuses: StatusMap = withStatus(session.statuses, id, nextStatus);
    const nextVisible = filterNotices(ranked, session.filters, nextStatuses);
    const nextSelected = resolveSelection(visible, nextVisible, id);
    const nextCounts = countHandled(ranked, nextStatuses);
    const verb =
      nextStatus === 'reviewed'
        ? 'marked reviewed'
        : nextStatus === 'escalated'
          ? 'escalated'
          : 'returned to unreviewed';

    setSession({ ...session, statuses: nextStatuses, selectedId: nextSelected });

    let message = `${id} ${verb}. Handled ${nextCounts.handled} of ${nextCounts.total} notices.`;
    if (nextCounts.handled === nextCounts.total) {
      message = `${message} Queue cleared for this session: all ${nextCounts.total} notices are handled.`;
    }
    if (nextSelected === null) {
      message = `${message} No notices remain in this filtered view.`;
      // The list is gone; move focus to the empty-state heading once it renders.
      setFocusToken((token) => token + 1);
    } else if (nextSelected !== id) {
      const nextNotice = nextVisible.find((notice) => notice.id === nextSelected);
      message = `${message} View moved to ${nextSelected}${nextNotice ? `, ${nextNotice.category}` : ''}.`;
      setFocusToken((token) => token + 1);
    }
    setAnnouncement(message);
  }

  function resetReview() {
    const nextVisible = filterNotices(ranked, session.filters, {});
    const nextSelected = resolveSelection(visible, nextVisible, session.selectedId);
    setSession({ ...session, statuses: {}, selectedId: nextSelected });
    setAnnouncement(`Review progress reset. All ${total} notices are unreviewed.`);
  }

  function goRelative(delta: number) {
    if (selectedIndex < 0) return;
    const target = visible[selectedIndex + delta];
    if (!target) return;
    setSession({ ...session, selectedId: target.id });
    setAnnouncement(`Rank ${target.rank} of ${total}: ${target.id}, ${target.category}.`);
  }

  function openTopNotice() {
    const top = ranked[0];
    if (!top) return;
    setSession({ ...session, filters: { ...DEFAULT_FILTERS }, selectedId: top.id });
    setAnnouncement(`Opened the top notice: rank ${top.rank}, ${top.id}, ${top.category}.`);
    window.setTimeout(() => {
      scrollToElement(document.getElementById('notice-detail'));
      detailHeadingRef.current?.focus({ preventScroll: true });
    }, 0);
  }

  function handleExport() {
    if (visible.length === 0) return;
    const now = new Date();
    const csv = buildQueueCsv(visible, session.statuses, now);
    const filename = csvFilename(now);
    downloadTextFile(filename, csv, 'text/csv;charset=utf-8');
    setAnnouncement(
      `Exported ${visible.length} ${countLabel(visible.length, 'notice', 'notices')} to ${filename}.`,
    );
  }

  return (
    <>
      <section className="hero" aria-labelledby="home-title">
        <div className="wrap hero__grid">
          <div className="hero__copy">
            <p className="eyebrow">
              Morning review for biomedical, clinical engineering, and supply-chain staff
            </p>
            <h1 id="home-title" className="display">
              Which recalls do you <em>act on today?</em>
            </h1>
            <p className="lede">
              Recall Queue reads each recall notice, counts its warning words, and adds past Class I
              rates. It flags the top 15% for your morning review, about a month before FDA posts its
              grade.
            </p>

            <div className="hero-stat">
              <div className="hero-stat__pair">
                <div className="hero-stat__num">
                  <span className="hero-stat__who">{BLEND_LABEL}</span>
                  <span className="hero-stat__value">{FACTS.missedClassI.blend}</span>
                </div>
                <span className="hero-stat__vs">vs</span>
                <div className="hero-stat__num">
                  <span className="hero-stat__who">Product-type history</span>
                  <span className="hero-stat__value">{FACTS.missedClassI.productTypeHistory}</span>
                </div>
              </div>
              <p className="hero-stat__caption">
                <strong>Class I recalls missed out of {FACTS.evaluation.classICount}.</strong>{' '}
                {PROOF.blendVsHistoryPercentFewer.toFixed(1)}% fewer than product-type history (CI{' '}
                {PROOF.ciText}) in {FACTS.evaluation.totalHeldBackNotices.toLocaleString('en-US')}{' '}
                held-back {FACTS.evaluation.period} notices.
              </p>
            </div>

            <div className="hero-cta">
              <button type="button" className="btn btn--primary" onClick={openTopNotice}>
                Open the top notice <span aria-hidden="true">→</span>
              </button>
              <Link className="btn btn--ghost" to="/test">
                See the held-back test
              </Link>
            </div>
            <p className="hero__fineprint">
              The queue, scores, and cards use 12 <strong>illustrative</strong> demo notices, labeled
              throughout. The test result is real held-out evidence.
            </p>
          </div>

          <HeroVisual
            ranked={ranked}
            selectedId={session.selectedId}
            onOpenNotice={(id) => selectNotice(id, 'hero')}
          />
        </div>
      </section>

      <section className="queue-section" id="queue" aria-labelledby="queue-title">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="eyebrow eyebrow--ink">01 · The decision</p>
              <h2 id="queue-title" className="section-title">
                Today&rsquo;s queue
              </h2>
              <p className="section-sub">
                Ranked by the demo blend. The top 15% ({DEMO_PRIORITY_QUOTA} of {total}) carry a
                priority flag and are pulled to the front. Open a notice to see why it was flagged
                and what to check first.
              </p>
            </div>
            <div className="section-head__side">
              <IllustrativeTag />
              <span className="section-head__rule">
                Queue rule: top {FACTS.evaluation.queueRulePercent}% flagged for priority review
              </span>
            </div>
          </div>

          <div className="progress">
            <div className="progress__main">
              <p className="progress__text">
                <strong>
                  {counts.handled} of {counts.total}
                </strong>{' '}
                notices handled · {counts.reviewed} reviewed · {counts.escalated} escalated ·{' '}
                {counts.unreviewed} unreviewed
              </p>
              <div
                className="meter"
                style={{ gridTemplateColumns: `repeat(${Math.max(1, ranked.length)}, minmax(0, 1fr))` }}
                role="img"
                aria-label={`Review progress: ${counts.handled} of ${counts.total} notices handled, ${counts.reviewed} reviewed, ${counts.escalated} escalated, ${counts.unreviewed} unreviewed.`}
              >
                {ranked.map((notice) => {
                  const status = statusOf(session.statuses, notice.id);
                  return (
                    <span
                      key={notice.id}
                      className={`meter__seg meter__seg--${status}`}
                      title={`${notice.id}: ${STATUS_FILTER_LABELS[status === 'new' ? 'unreviewed' : status]}`}
                    />
                  );
                })}
              </div>
              {counts.handled === counts.total ? (
                <p className="progress__done">
                  Queue cleared for this session: all {counts.total} notices are handled. Reset the
                  review to run the morning again.
                </p>
              ) : (
                <p className="progress__hint">
                  Progress saves in this browser tab. Marking a notice reviewed or escalated keeps
                  your place.
                </p>
              )}
            </div>
            {counts.handled > 0 ? (
              <button type="button" className="btn btn--ghost btn--small" onClick={resetReview}>
                Reset review
              </button>
            ) : null}
          </div>

          <div className="controls" role="search" aria-label="Filter the queue">
            <div className="field field--search">
              <label htmlFor="queue-search">Search notices</label>
              <input
                id="queue-search"
                type="search"
                value={session.filters.query}
                onChange={(event) => updateFilters({ query: event.target.value })}
                placeholder="ID, category, phrase"
                autoComplete="off"
              />
            </div>
            <div className="field">
              <label htmlFor="filter-status">Status</label>
              <select
                id="filter-status"
                value={session.filters.status}
                onChange={(event) =>
                  updateFilters({ status: event.target.value as Filters['status'] })
                }
              >
                <option value="all">{STATUS_FILTER_LABELS.all}</option>
                <option value="unreviewed">{STATUS_FILTER_LABELS.unreviewed}</option>
                <option value="reviewed">{STATUS_FILTER_LABELS.reviewed}</option>
                <option value="escalated">{STATUS_FILTER_LABELS.escalated}</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="filter-priority">Priority</label>
              <select
                id="filter-priority"
                value={session.filters.priority}
                onChange={(event) =>
                  updateFilters({ priority: event.target.value as Filters['priority'] })
                }
              >
                <option value="all">{PRIORITY_FILTER_LABELS.all}</option>
                <option value="priority">{PRIORITY_FILTER_LABELS.priority}</option>
                <option value="standard">{PRIORITY_FILTER_LABELS.standard}</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="filter-category">Category</label>
              <select
                id="filter-category"
                value={session.filters.category}
                onChange={(event) => updateFilters({ category: event.target.value })}
              >
                <option value="all">All categories</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="filter-window">Lead-time window</label>
              <select
                id="filter-window"
                value={session.filters.window}
                onChange={(event) =>
                  updateFilters({ window: event.target.value as Filters['window'] })
                }
              >
                <option value="all">{WINDOW_FILTER_LABELS.all}</option>
                <option value="medianPlus">{WINDOW_FILTER_LABELS.medianPlus}</option>
                <option value="belowMedian">{WINDOW_FILTER_LABELS.belowMedian}</option>
              </select>
            </div>
          </div>

          <div className="queue-meta">
            <div className="queue-meta__left">
              <p className="queue-meta__count" aria-live="off">
                Showing <strong>{visible.length}</strong> of {total} notices
              </p>
              {filtersActive ? (
                <button type="button" className="btn btn--text" onClick={clearFilters}>
                  Clear filters
                </button>
              ) : null}
            </div>
            <button
              type="button"
              className="btn btn--ghost btn--small"
              onClick={handleExport}
              disabled={visible.length === 0}
              title={
                visible.length === 0
                  ? 'No notices are in view to export. Clear the filters first.'
                  : 'Download the notices currently in view as a CSV file.'
              }
            >
              {exportSummary(visible.length, total)}
            </button>
          </div>
          {filtersActive ? (
            <p className="active-filters">
              <span className="mono-label">Active filters</span> {activeFilterList.join(' · ')}
            </p>
          ) : null}

          {visible.length === 0 ? (
            <section className="empty-state" aria-labelledby="queue-empty-title">
              <span className="empty-state__glyph" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <h3 id="queue-empty-title" tabIndex={-1} ref={emptyHeadingRef}>
                No notices match these filters.
              </h3>
              <p>
                Nothing in the {total}-notice illustrative demo queue fits the current search and
                filters. Widen the search or clear the filters to bring the morning queue back.
              </p>
              {activeFilterList.length > 0 ? (
                <p className="empty-state__active">Active filters: {activeFilterList.join(' · ')}.</p>
              ) : null}
              <button type="button" className="btn btn--primary" onClick={clearFilters}>
                Clear filters and show all {total}
              </button>
            </section>
          ) : (
            <div className="queue-panes">
              <div className="queue-pane queue-pane--list">
                <p className="pane-hint" id="queue-list-hint">
                  Illustrative records. Use the arrow keys to move through the queue, or select a
                  notice to open its why-flagged card.
                </p>
                <QueueList
                  notices={visible}
                  selectedId={selected?.id ?? null}
                  statuses={session.statuses}
                  onSelect={selectNotice}
                  focusToken={focusToken}
                />
              </div>
              <div className="queue-pane queue-pane--detail">
                <NoticeDetail
                  notice={selected}
                  statuses={session.statuses}
                  totalNotices={total}
                  totalInView={visible.length}
                  positionInView={selectedIndex + 1}
                  averagePastRate={averagePastRate}
                  filtersActive={filtersActive}
                  hasPrev={selectedIndex > 0}
                  hasNext={selectedIndex >= 0 && selectedIndex < visible.length - 1}
                  onPrev={() => goRelative(-1)}
                  onNext={() => goRelative(1)}
                  onAction={applyStatus}
                  onClearFilters={clearFilters}
                  headingRef={detailHeadingRef}
                />
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="demo-band" aria-labelledby="demo-band-title">
        <div className="wrap">
          <h2 id="demo-band-title" className="visually-hidden">
            What this demo is and is not
          </h2>
          <div className="demo-band__grid">
            <article className="demo-band__item">
              <p className="mono-label">Real evidence</p>
              <h3>The test result is held-out</h3>
              <p>
                {FACTS.missedClassI.blend} vs {FACTS.missedClassI.productTypeHistory} Class I
                recalls missed out of {FACTS.evaluation.classICount}, in{' '}
                {FACTS.evaluation.totalHeldBackNotices.toLocaleString('en-US')} held-back{' '}
                {FACTS.evaluation.period} notices. {PROOF.blendVsHistoryPercentFewer.toFixed(1)}%
                fewer than product-type history (CI {PROOF.ciText}).
              </p>
              <Link to="/test">Read the test</Link>
            </article>
            <article className="demo-band__item">
              <p className="mono-label">Illustrative queue</p>
              <h3>The 12 notices here are demo records</h3>
              <p>
                They are not real recalls. They exist to show how ranking, why-flagged
                explanations, lead-time badges, and review states work. Every card says
                Illustrative.
              </p>
              <Link to="/ablation">See the ablation</Link>
            </article>
            <article className="demo-band__item">
              <p className="mono-label">Human oversight</p>
              <h3>A person decides what to do</h3>
              <p>
                The queue prioritizes human review. It does not replace clinical judgment,
                regulatory review, or hospital recall procedure, and it is not a regulatory filing
                tool. Demo queue average past Class I rate:{' '}
                {formatPercent(averagePastRate)}% (illustrative).
              </p>
              <Link to="/workflow">Read workflow and limits</Link>
            </article>
          </div>
        </div>
      </section>

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>
    </>
  );
}
