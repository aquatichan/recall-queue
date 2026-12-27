import type { NoticeStatus } from '../lib/queue';
import { STATUS_LABELS } from '../lib/queue';

/** Illustrative evidence marker. Used anywhere demo records appear. */
export function IllustrativeTag({ className = '' }: { className?: string }) {
  return <span className={`tag tag--illustrative${className ? ` ${className}` : ''}`}>Illustrative</span>;
}

/** Priority flag for the top 15% of the queue. Text + shape, never color alone. */
export function PriorityTag({ className = '' }: { className?: string }) {
  return (
    <span className={`tag tag--priority${className ? ` ${className}` : ''}`}>
      <span className="tag__mark" aria-hidden="true" />
      Priority · top 15%
    </span>
  );
}

/**
 * FDA recall class as shown on illustrative records. The written class label
 * is the non-color cue: solid red for Class I, outlined for Class II.
 */
export function ClassTag({
  label,
  className = '',
}: {
  label: 'Class I' | 'Class II';
  className?: string;
}) {
  const isOne = label === 'Class I';
  return (
    <span
      className={`tag class-tag ${isOne ? 'class-tag--one' : 'class-tag--two'}${className ? ` ${className}` : ''}`}
    >
      {label}
    </span>
  );
}

/** Review status: icon + text, never color alone. */
export function StatusTag({ status, className = '' }: { status: NoticeStatus; className?: string }) {
  const icon = status === 'reviewed' ? '✓' : status === 'escalated' ? '↑' : '○';
  return (
    <span className={`tag status-tag status-tag--${status}${className ? ` ${className}` : ''}`}>
      <span className="status-tag__icon" aria-hidden="true">
        {icon}
      </span>
      {STATUS_LABELS[status]}
    </span>
  );
}

/** Days-before-grade badge. Demo values are illustrative; the verified median is 32 days. */
export function LeadBadge({ days, className = '' }: { days: number; className?: string }) {
  return (
    <span className={`lead-badge${className ? ` ${className}` : ''}`}>
      <svg className="lead-badge__icon" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" focusable="false">
        <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 4.5V8l2.4 1.6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      {days} days before FDA grade
    </span>
  );
}
