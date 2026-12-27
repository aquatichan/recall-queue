import { useEffect, useRef, type RefObject } from 'react';
import {
  splitHighlightedSummary,
  scoreContributions,
  statusOf,
  type NoticeStatus,
  type RankedNotice,
  type StatusMap,
} from '../lib/queue';
import { ClassTag, IllustrativeTag, PriorityTag, StatusTag } from './Tags';

interface NoticeDetailProps {
  notice: RankedNotice | null;
  statuses: StatusMap;
  totalNotices: number;
  totalInView: number;
  positionInView: number;
  averagePastRate: number;
  filtersActive: boolean;
  hasPrev: boolean;
  hasNext: boolean;
  onPrev: () => void;
  onNext: () => void;
  onAction: (status: NoticeStatus) => void;
  onClearFilters: () => void;
  headingRef: RefObject<HTMLHeadingElement | null>;
}

function formatOne(value: number): string {
  return value.toFixed(1);
}

export function NoticeDetail({
  notice,
  statuses,
  totalNotices,
  totalInView,
  positionInView,
  averagePastRate,
  filtersActive,
  hasPrev,
  hasNext,
  onPrev,
  onNext,
  onAction,
  onClearFilters,
  headingRef,
}: NoticeDetailProps) {
  const primaryActionRef = useRef<HTMLButtonElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const pendingFocusFor = useRef<string | null>(null);
  const noticeId = notice?.id ?? null;
  const status: NoticeStatus = notice ? statusOf(statuses, notice.id) : 'new';

  // On desktop the card scrolls inside itself; a new notice always starts at the top.
  useEffect(() => {
    if (sectionRef.current) sectionRef.current.scrollTop = 0;
  }, [noticeId]);

  // After a review action on the same notice, keep keyboard focus on the
  // primary action so focus is never dropped when the button label changes.
  useEffect(() => {
    if (pendingFocusFor.current === null) return;
    if (noticeId !== null && pendingFocusFor.current === noticeId) {
      primaryActionRef.current?.focus();
    }
    pendingFocusFor.current = null;
  }, [status, noticeId]);

  if (!notice) {
    return (
      <section
        className="detail detail--empty"
        id="notice-detail"
        aria-labelledby="detail-empty-title"
      >
        <p className="mono-label">Why this notice is flagged</p>
        <h3 id="detail-empty-title" className="detail__title">
          No notice in view
        </h3>
        <p className="detail__empty-text">
          The queue is empty under the current filters, so there is no why-flagged card to show.
          {filtersActive
            ? ' Clear the filters to bring the 12 illustrative notices back.'
            : ' Reset the review or reload the page to restore the demo queue.'}
        </p>
        {filtersActive ? (
          <button type="button" className="btn btn--primary" onClick={onClearFilters}>
            Clear filters
          </button>
        ) : null}
      </section>
    );
  }

  const statusNow = statusOf(statuses, notice.id);
  const contributions = scoreContributions(notice);
  const segments = splitHighlightedSummary(notice.summary, notice.signals);
  const totalPoints = contributions.reduce((sum, item) => sum + item.points, 0);

  function handleAction(next: NoticeStatus, actionId: string) {
    if (!notice) return;
    pendingFocusFor.current = actionId;
    onAction(next);
  }

  const detailFor = (key: 'reader' | 'count' | 'past', raw: number, weightPct: number): string => {
    if (key === 'reader') return `${raw}/100 × ${weightPct}%`;
    if (key === 'count') {
      const triggers = notice.triggerCount;
      return `${triggers} ${triggers === 1 ? 'trigger' : 'triggers'} → ${raw}/100 × ${weightPct}%`;
    }
    return `${raw}% × ${weightPct}%`;
  };

  return (
    <section className="detail" id="notice-detail" aria-labelledby="notice-detail-title" ref={sectionRef}>
      <div className="detail__block detail__head">
        <p className="mono-label detail__eyebrow">Why this notice is flagged</p>
        <h3 id="notice-detail-title" className="detail__title" tabIndex={-1} ref={headingRef}>
          {notice.category}
        </h3>
        <p className="detail__meta">
          {notice.id} · Rank {notice.rank} of {totalNotices} · Blend score {formatOne(notice.blendScore)}
        </p>
        <div className="detail__tags">
          {notice.priority ? <PriorityTag /> : null}
          <ClassTag label={notice.classLabel} />
          <IllustrativeTag />
          <StatusTag status={statusNow} />
        </div>
      </div>

      <dl className="detail__facts">
        <div className="fact">
          <dt>Lead time · illustrative</dt>
          <dd>
            <span className="fact__value">{notice.daysBeforeGrade} days</span>
            <span className="fact__sub">before FDA grade. Verified median: 32 days.</span>
          </dd>
        </div>
        <div className="fact">
          <dt>Past Class I rate · illustrative</dt>
          <dd>
            <span className="fact__value">{notice.pastRate}%</span>
            <span className="fact__sub">for this product type. Demo queue average: {formatOne(averagePastRate)}%.</span>
          </dd>
        </div>
        <div className="fact">
          <dt>Demo blend score</dt>
          <dd>
            <span className="fact__value">{formatOne(notice.blendScore)}</span>
            <span className="fact__sub">out of 100. Priority cutoff: top 15% (2 of 12).</span>
          </dd>
        </div>
      </dl>

      <div className="detail__block">
        <h4 className="detail__h4">Signals in this notice</h4>
        <p className="detail__note-line">
          Illustrative notice summary. Highlighted phrases are the counted warning words. The
          numbered list explains each one in text, not by color.
        </p>
        <p className="notice-text">
          {segments.map((segment, index) =>
            segment.signalIndex === null ? (
              <span key={index}>{segment.text}</span>
            ) : (
              <mark className="hl" key={index}>
                {segment.text}
                <sup aria-hidden="true">{segment.signalIndex + 1}</sup>
                <span className="sr-only"> (signal {segment.signalIndex + 1})</span>
              </mark>
            ),
          )}
        </p>
        <ol className="signal-list">
          {notice.signals.map((signal, index) => (
            <li key={signal.phrase}>
              <span className="signal-list__num" aria-hidden="true">
                {index + 1}
              </span>
              <span>
                <strong>“{signal.phrase}”</strong> — {signal.explanation}
              </span>
            </li>
          ))}
        </ol>
      </div>

      <div className="detail__block">
        <h4 className="detail__h4">How the demo score adds up</h4>
        <p className="detail__note-line">{notice.readerNote}</p>
        <ul className="score-list">
          {contributions.map((item) => (
            <li key={item.key} className="score-row">
              <span className="score-row__label">
                {item.label}
                <span className="score-row__formula">{detailFor(item.key, item.raw, item.weightPct)}</span>
              </span>
              <span className="score-row__bar" aria-hidden="true">
                <span
                  className={`score-row__fill score-row__fill--${item.key}`}
                  style={{ width: `${item.raw}%` }}
                />
              </span>
              <span className="score-row__points">+{formatOne(item.points)}</span>
            </li>
          ))}
        </ul>
        <p className="score-total">
          {contributions.map((item) => formatOne(item.points)).join(' + ')} ={' '}
          <strong>{formatOne(Math.round(totalPoints * 10) / 10)}</strong> blend score
        </p>
        <p className="detail__note-line detail__note-line--fine">
          Illustrative demo weights: 45% notice read, 25% warning-word count, 30% past Class I
          rate. These weights order the demo queue only; the verified test&rsquo;s weights are not
          in this workspace.
        </p>
      </div>

      <div className="detail__block detail__block--uncertain">
        <h4 className="detail__h4">What could change the call</h4>
        <p className="detail__body">{notice.uncertainty}</p>
        <p className="detail__note-line detail__note-line--fine">
          Uncertainty is part of the result. A ranking flag is a prompt to look, not a grade.
        </p>
      </div>

      <div className="detail__block detail__block--next">
        <h4 className="detail__h4">Recommended human next step</h4>
        <p className="detail__body detail__body--strong">{notice.nextStep}</p>
      </div>

      <div className="detail__block detail__actions">
        <p className="mono-label">Mark this notice</p>
        <div className="detail__buttons">
          {statusNow === 'new' ? (
            <>
              <button
                type="button"
                className="btn btn--primary btn--small"
                ref={primaryActionRef}
                onClick={() => handleAction('reviewed', notice.id)}
              >
                Mark reviewed
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--small"
                onClick={() => handleAction('escalated', notice.id)}
              >
                Escalate
              </button>
            </>
          ) : null}
          {statusNow === 'reviewed' ? (
            <>
              <button
                type="button"
                className="btn btn--primary btn--small"
                ref={primaryActionRef}
                onClick={() => handleAction('escalated', notice.id)}
              >
                Escalate
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--small"
                onClick={() => handleAction('new', notice.id)}
              >
                Return to unreviewed
              </button>
            </>
          ) : null}
          {statusNow === 'escalated' ? (
            <>
              <button
                type="button"
                className="btn btn--primary btn--small"
                ref={primaryActionRef}
                onClick={() => handleAction('reviewed', notice.id)}
              >
                Mark reviewed
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--small"
                onClick={() => handleAction('new', notice.id)}
              >
                Return to unreviewed
              </button>
            </>
          ) : null}
        </div>
        <div className="detail__nav">
          <button
            type="button"
            className="btn btn--text"
            onClick={onPrev}
            disabled={!hasPrev}
          >
            <span aria-hidden="true">← </span>Previous notice
          </button>
          <span className="detail__position">
            {positionInView} of {totalInView} in view
          </span>
          <button
            type="button"
            className="btn btn--text"
            onClick={onNext}
            disabled={!hasNext}
          >
            Next notice<span aria-hidden="true"> →</span>
          </button>
        </div>
      </div>

      <p className="detail__disclaimer">
        Illustrative record — not a real recall notice. It shows how a flagged notice is explained.
        The queue prioritizes human review; it does not replace clinical judgment, regulatory
        review, or hospital recall procedure.
      </p>
    </section>
  );
}
