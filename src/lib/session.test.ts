import { describe, expect, it } from 'vitest';
import {
  SESSION_KEY,
  clearSession,
  defaultSession,
  loadSession,
  parseSession,
  saveSession,
  type SessionState,
} from './session';
import { noticeCategories, rankNotices } from './queue';

const ranked = rankNotices();
const validIds = ranked.map((n) => n.id);
const validCategories = noticeCategories(ranked);

class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length(): number {
    return this.data.size;
  }
  clear(): void {
    this.data.clear();
  }
  getItem(key: string): string | null {
    return this.data.has(key) ? (this.data.get(key) as string) : null;
  }
  key(index: number): string | null {
    return [...this.data.keys()][index] ?? null;
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
  raw(key: string): string | null {
    return this.getItem(key);
  }
}

describe('session persistence', () => {
  it('returns defaults when nothing is stored', () => {
    expect(loadSession(new MemoryStorage(), validIds, validCategories)).toEqual(defaultSession());
    expect(loadSession(null, validIds, validCategories)).toEqual(defaultSession());
  });

  it('round-trips statuses, selection, and filters', () => {
    const storage = new MemoryStorage();
    const state: SessionState = {
      statuses: { 'DEMO-04': 'reviewed', 'DEMO-09': 'escalated' },
      selectedId: 'DEMO-09',
      filters: {
        query: 'vent',
        status: 'unreviewed',
        priority: 'priority',
        category: 'Ventilators',
        window: 'belowMedian',
      },
    };
    expect(saveSession(storage, state)).toBe(true);
    expect(storage.raw(SESSION_KEY)).not.toBeNull();
    expect(loadSession(storage, validIds, validCategories)).toEqual(state);
  });

  it('clears the stored session', () => {
    const storage = new MemoryStorage();
    saveSession(storage, { ...defaultSession(), selectedId: 'DEMO-04' });
    clearSession(storage);
    expect(storage.getItem(SESSION_KEY)).toBeNull();
  });

  it('falls back to defaults for corrupt JSON or non-object JSON', () => {
    expect(parseSession('{not json', validIds, validCategories)).toEqual(defaultSession());
    expect(parseSession('[]', validIds, validCategories)).toEqual(defaultSession());
    expect(parseSession('"text"', validIds, validCategories)).toEqual(defaultSession());
    expect(parseSession('null', validIds, validCategories)).toEqual(defaultSession());
  });

  it('drops unknown ids, bad statuses, and invalid filter values field by field', () => {
    const raw = JSON.stringify({
      statuses: { 'DEMO-04': 'reviewed', 'FAKE-99': 'reviewed', 'DEMO-02': 'exploded', 'DEMO-05': 'new' },
      selectedId: 'FAKE-99',
      filters: {
        query: 42,
        status: 'done',
        priority: 'priority',
        category: 'Not a category',
        window: 'someday',
      },
    });
    const session = parseSession(raw, validIds, validCategories);
    expect(session.statuses).toEqual({ 'DEMO-04': 'reviewed' });
    expect(session.selectedId).toBeNull();
    expect(session.filters).toEqual({
      query: '',
      status: 'all',
      priority: 'priority',
      category: 'all',
      window: 'all',
    });
  });

  it('truncates very long search queries and keeps valid categories', () => {
    const raw = JSON.stringify({
      filters: { query: 'x'.repeat(500), category: 'Ventilators' },
    });
    const session = parseSession(raw, validIds, validCategories);
    expect(session.filters.query).toHaveLength(120);
    expect(session.filters.category).toBe('Ventilators');
  });

  it('does not throw when storage is unavailable', () => {
    const throwing = {
      getItem() {
        throw new Error('blocked');
      },
      setItem() {
        throw new Error('blocked');
      },
      removeItem() {
        throw new Error('blocked');
      },
    } as unknown as Storage;
    expect(loadSession(throwing, validIds, validCategories)).toEqual(defaultSession());
    expect(saveSession(throwing, defaultSession())).toBe(false);
    expect(() => clearSession(throwing)).not.toThrow();
  });
});
