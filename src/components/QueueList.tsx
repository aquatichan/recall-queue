import { useEffect, useRef, type KeyboardEvent } from 'react';
import {
  statusOf,
  type RankedNotice,
  type StatusMap,
} from '../lib/queue';
import { ClassTag, LeadBadge, PriorityTag, StatusTag } from './Tags';

export type SelectSource = 'pointer' | 'keyboard';

interface QueueListProps {
  notices: readonly RankedNotice[];
  selectedId: string | null;
  statuses: StatusMap;
  onSelect: (id: string, source: SelectSource) => void;
  /** Increment to move keyboard focus onto the listbox (e.g. after the active notice leaves view). */
  focusToken: number;
}

function optionId(id: string): string {
  return `queue-option-${id}`;
}

/**
 * Ranked queue as an ARIA listbox. Focus stays on the listbox; arrow keys,
 * Home, End, PageUp, and PageDown move the active option and open its
 * why-flagged card in the detail panel.
 */
export function QueueList({ notices, selectedId, statuses, onSelect, focusToken }: QueueListProps) {
  const listRef = useRef<HTMLUListElement>(null);
  const activeId =
    selectedId !== null && notices.some((notice) => notice.id === selectedId) ? selectedId : null;

  useEffect(() => {
    if (focusToken > 0) listRef.current?.focus();
  }, [focusToken]);

  useEffect(() => {
    if (document.activeElement !== listRef.current) return;
    const active = listRef.current?.querySelector<HTMLElement>('[role="option"][aria-selected="true"]');
    active?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);

  function handleKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    if (notices.length === 0) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const current = notices.findIndex((notice) => notice.id === activeId);
    const start = current === -1 ? 0 : current;
    let next = -1;
    switch (event.key) {
      case 'ArrowDown':
        next = current === -1 ? 0 : Math.min(notices.length - 1, start + 1);
        break;
      case 'ArrowUp':
        next = current === -1 ? notices.length - 1 : Math.max(0, start - 1);
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = notices.length - 1;
        break;
      case 'PageDown':
        next = Math.min(notices.length - 1, start + 5);
        break;
      case 'PageUp':
        next = Math.max(0, start - 5);
        break;
      case 'Enter':
      case ' ':
        // Selection follows focus, so Enter/Space confirm the current notice
        // (re-announcing its open why-flagged card) instead of scrolling the page.
        event.preventDefault();
        if (activeId) onSelect(activeId, 'keyboard');
        return;
      default:
        return;
    }
    event.preventDefault();
    const target = notices[next];
    if (target && target.id !== activeId) onSelect(target.id, 'keyboard');
  }

  return (
    <ul
      ref={listRef}
      className="queue-list"
      role="listbox"
      aria-label="Ranked recall notices. Illustrative demo records, not real recalls."
      tabIndex={0}
      aria-activedescendant={activeId ? optionId(activeId) : undefined}
      onKeyDown={handleKeyDown}
    >
      {notices.map((notice) => {
        const status = statusOf(statuses, notice.id);
        const selected = notice.id === activeId;
        return (
          <li
            key={notice.id}
            id={optionId(notice.id)}
            role="option"
            aria-selected={selected}
            className={`queue-option${selected ? ' is-selected' : ''}${notice.priority ? ' is-priority' : ''}`}
            onClick={() => onSelect(notice.id, 'pointer')}
          >
            <span className="queue-option__rank">
              <span className="sr-only">Rank </span>
              {notice.rank}
            </span>
            <span className="queue-option__main">
              <span className="queue-option__tags">
                {notice.priority ? <PriorityTag /> : null}
                <ClassTag label={notice.classLabel} />
                <LeadBadge days={notice.daysBeforeGrade} />
                {selected ? <span className="tag tag--viewing">Viewing</span> : null}
                <StatusTag status={status} className="queue-option__status" />
              </span>
              <span className="queue-option__title">
                {notice.category}{' '}
                <span className="queue-option__id">
                  {notice.id} · Illustrative
                </span>
              </span>
              <span className="queue-option__why">{notice.readerNote}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
