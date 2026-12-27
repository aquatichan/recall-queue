import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../App';

/** Render the full app (layout + routes) at a given in-memory path. */
export function renderAt(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

/** Normalized text content of a node, for checking composed sentences. */
export function textOf(node: Element | null): string {
  return (node?.textContent ?? '').replace(/\s+/g, ' ').trim();
}

/** Full page text, normalized. */
export function pageText(): string {
  return textOf(document.body);
}
