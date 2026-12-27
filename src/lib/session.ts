import {
  DEFAULT_FILTERS,
  type Filters,
  type NoticeStatus,
  type PriorityFilter,
  type StatusFilter,
  type StatusMap,
  type WindowFilter,
} from './queue';

export const SESSION_KEY = 'recall-queue-session-v1';

export interface SessionState {
  statuses: StatusMap;
  selectedId: string | null;
  filters: Filters;
}

export function defaultSession(): SessionState {
  return { statuses: {}, selectedId: null, filters: { ...DEFAULT_FILTERS } };
}

const STATUS_VALUES: readonly NoticeStatus[] = ['new', 'reviewed', 'escalated'];
const STATUS_FILTERS: readonly StatusFilter[] = ['all', 'unreviewed', 'reviewed', 'escalated'];
const PRIORITY_FILTERS: readonly PriorityFilter[] = ['all', 'priority', 'standard'];
const WINDOW_FILTERS: readonly WindowFilter[] = ['all', 'medianPlus', 'belowMedian'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Parse saved session JSON. Invalid or missing fields fall back to defaults so
 * a corrupted session never breaks the queue.
 */
export function parseSession(
  raw: string | null,
  validIds: readonly string[],
  validCategories: readonly string[],
): SessionState {
  const session = defaultSession();
  if (raw === null || raw === '') return session;

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return session;
  }
  if (!isRecord(data)) return session;

  const idSet = new Set(validIds);

  if (isRecord(data.statuses)) {
    for (const [id, value] of Object.entries(data.statuses)) {
      if (idSet.has(id) && typeof value === 'string' && STATUS_VALUES.includes(value as NoticeStatus)) {
        // 'new' is the default, so it is not stored.
        if (value !== 'new') session.statuses[id] = value as NoticeStatus;
      }
    }
  }

  if (typeof data.selectedId === 'string' && idSet.has(data.selectedId)) {
    session.selectedId = data.selectedId;
  }

  if (isRecord(data.filters)) {
    const f = data.filters;
    if (typeof f.query === 'string') session.filters.query = f.query.slice(0, 120);
    if (typeof f.status === 'string' && STATUS_FILTERS.includes(f.status as StatusFilter)) {
      session.filters.status = f.status as StatusFilter;
    }
    if (typeof f.priority === 'string' && PRIORITY_FILTERS.includes(f.priority as PriorityFilter)) {
      session.filters.priority = f.priority as PriorityFilter;
    }
    if (
      typeof f.category === 'string' &&
      (f.category === 'all' || validCategories.includes(f.category))
    ) {
      session.filters.category = f.category;
    }
    if (typeof f.window === 'string' && WINDOW_FILTERS.includes(f.window as WindowFilter)) {
      session.filters.window = f.window as WindowFilter;
    }
  }

  return session;
}

export function loadSession(
  storage: Storage | null | undefined,
  validIds: readonly string[],
  validCategories: readonly string[],
): SessionState {
  if (!storage) return defaultSession();
  try {
    return parseSession(storage.getItem(SESSION_KEY), validIds, validCategories);
  } catch {
    return defaultSession();
  }
}

export function saveSession(
  storage: Storage | null | undefined,
  state: SessionState,
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(SESSION_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearSession(storage: Storage | null | undefined): void {
  if (!storage) return;
  try {
    storage.removeItem(SESSION_KEY);
  } catch {
    // Storage may be unavailable (private mode); the app keeps working in memory.
  }
}

/** Access sessionStorage without throwing when the browser blocks storage. */
export function getSessionStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}
