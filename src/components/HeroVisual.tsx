import { useState } from 'react';
import type { RankedNotice } from '../lib/queue';
import { ClassTag, IllustrativeTag, LeadBadge, PriorityTag } from './Tags';

interface HeroVisualProps {
  ranked: readonly RankedNotice[];
  selectedId: string | null;
  onOpenNotice: (id: string) => void;
}

function stampLabel(notice: RankedNotice): string {
  return notice.classLabel === 'Class I' ? 'I' : 'II';
}

/**
 * Hero visual: the morning tray in arrival order becomes the ranked queue.
 * The top 15% (2 of 12) are pulled forward as priority tickets with their
 * lead time visible. Every slip is an illustrative demo record.
 */
export function HeroVisual({ ranked, selectedId, onOpenNotice }: HeroVisualProps) {
  const [mode, setMode] = useState<'queue' | 'arrival'>('queue');
  const priority = ranked.filter((notice) => notice.priority);
  const standard = ranked.filter((notice) => !notice.priority);
  const byArrival = [...ranked].sort((a, b) => a.arrivalPosition - b.arrivalPosition);
  const standardRange =
    standard.length > 0 ? `ranks ${standard[0].rank}–${standard[standard.length - 1].rank}` : 'none';

  return (
    <aside className="tray-panel" aria-labelledby="tray-title">
      <div className="tray-panel__head">
        <h2 id="tray-title" className="tray-panel__title">
          From tray to queue
        </h2>
        <div className="seg" role="group" aria-label="Choose how to view the illustrative notices">
          <button
            type="button"
            className="seg__btn"
            aria-pressed={mode === 'queue'}
            onClick={() => setMode('queue')}
          >
            Queue order
          </button>
          <button
            type="button"
            className="seg__btn"
            aria-pressed={mode === 'arrival'}
            onClick={() => setMode('arrival')}
          >
            Arrival order
          </button>
        </div>
      </div>
      <p className="tray-panel__sub">
        <IllustrativeTag />
        <span>12 demo notices. Not real recalls. Select any slip to open it in the queue.</span>
      </p>

      {mode === 'queue' ? (
        <div className="tray-view" key="queue">
          <p className="tray-label">
            <span>Incoming tray</span>
            <span>Arrival order · 12 notices</span>
          </p>
          <ul className="tray-slips" aria-label="Incoming tray: 12 illustrative notices in arrival order">
            {byArrival.map((notice) => (
              <li key={notice.id}>
                <button
                  type="button"
                  className={`slip${selectedId === notice.id ? ' is-selected' : ''}`}
                  onClick={() => onOpenNotice(notice.id)}
                  aria-label={`Tray position ${notice.arrivalPosition}: ${notice.id}, ${notice.category}, ${notice.classLabel}, illustrative. Open in queue.`}
                >
                  <span
                    className={`slip__stamp${notice.classLabel === 'Class I' ? ' slip__stamp--one' : ''}`}
                    aria-hidden="true"
                  >
                    {stampLabel(notice)}
                  </span>
                  <span className="slip__lines" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <p className="tray-label tray-label--queue">
            <span>Morning queue</span>
            <span>
              Blend order · top 15% flagged: {priority.length} of {ranked.length}
            </span>
          </p>
          <ul className="priority-tickets" aria-label="Priority notices: top 15% of the queue">
            {priority.map((notice) => (
              <li key={notice.id}>
                <button
                  type="button"
                  className={`priority-ticket${selectedId === notice.id ? ' is-selected' : ''}`}
                  onClick={() => onOpenNotice(notice.id)}
                  aria-label={`Rank ${notice.rank}: ${notice.category}, ${notice.classLabel}, ${notice.daysBeforeGrade} days before FDA grade, illustrative. Open why-flagged card.`}
                >
                  <span className="priority-ticket__top">
                    <span className="priority-ticket__rank">Rank {notice.rank}</span>
                    <PriorityTag />
                  </span>
                  <span className="priority-ticket__cat">{notice.category}</span>
                  <span className="priority-ticket__tags">
                    <ClassTag label={notice.classLabel} />
                    <IllustrativeTag />
                  </span>
                  <LeadBadge days={notice.daysBeforeGrade} />
                </button>
              </li>
            ))}
          </ul>
          <ul
            className="tray-slips tray-slips--standard"
            aria-label={`Standard queue: ${standardRange}, illustrative`}
          >
            {standard.map((notice) => (
              <li key={notice.id}>
                <button
                  type="button"
                  className={`slip slip--ranked${selectedId === notice.id ? ' is-selected' : ''}`}
                  onClick={() => onOpenNotice(notice.id)}
                  aria-label={`Rank ${notice.rank}: ${notice.category}, ${notice.classLabel}, ${notice.daysBeforeGrade} days before FDA grade, illustrative. Open in queue.`}
                >
                  <span className="slip__rank" aria-hidden="true">
                    {notice.rank}
                  </span>
                  <span
                    className={`slip__stamp${notice.classLabel === 'Class I' ? ' slip__stamp--one' : ''}`}
                    aria-hidden="true"
                  >
                    {stampLabel(notice)}
                  </span>
                  <span className="slip__lines slip__lines--short" aria-hidden="true">
                    <i />
                    <i />
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="tray-note">
            Both Class I demo notices move to ranks 1 and 2. Verified median warning in the
            held-back test: <strong>32 days</strong> before FDA&rsquo;s grade. Demo lead times are
            illustrative.
          </p>
        </div>
      ) : (
        <div className="tray-view" key="arrival">
          <p className="tray-label">
            <span>Arrival order</span>
            <span>12 notices · no ranking</span>
          </p>
          <ul className="arrival-grid" aria-label="12 illustrative notices in arrival order">
            {byArrival.map((notice) => (
              <li key={notice.id}>
                <button
                  type="button"
                  className={`arrival-slip${selectedId === notice.id ? ' is-selected' : ''}`}
                  onClick={() => onOpenNotice(notice.id)}
                  aria-label={`Arrival position ${notice.arrivalPosition}: ${notice.id}, ${notice.category}, ${notice.classLabel}, illustrative. Open in queue.`}
                >
                  <span className="arrival-slip__top">
                    <span className="arrival-slip__pos" aria-hidden="true">
                      {String(notice.arrivalPosition).padStart(2, '0')}
                    </span>
                    <span
                      className={`slip__stamp${notice.classLabel === 'Class I' ? ' slip__stamp--one' : ''}`}
                      aria-hidden="true"
                    >
                      {stampLabel(notice)}
                    </span>
                  </span>
                  <span className="arrival-slip__cat" aria-hidden="true">
                    {notice.category}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="tray-note">
            Positions 4 and 7 hold the two Class I demo notices. In arrival order they get the same
            size, no priority flag, and no lead-time badge. Switch to queue order to see them pulled
            to ranks 1 and 2.
          </p>
        </div>
      )}
    </aside>
  );
}
