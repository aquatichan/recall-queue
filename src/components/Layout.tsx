import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { FACTS } from '../data/facts';

const NAV_ITEMS = [
  { to: '/', label: "Today's Queue", end: true },
  { to: '/test', label: 'The Test', end: false },
  { to: '/ablation', label: 'The Ablation', end: false },
  { to: '/workflow', label: 'Workflow & Limits', end: false },
];

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <span className={`wordmark${className ? ` ${className}` : ''}`}>
      <svg className="wordmark__mark" viewBox="0 0 26 26" width="26" height="26" aria-hidden="true" focusable="false">
        <rect x="2" y="3" width="22" height="6" rx="1" fill="#b3261e" />
        <rect x="2" y="11.5" width="16" height="4.5" rx="1" fill="#16191d" />
        <rect x="2" y="18" width="11" height="4.5" rx="1" fill="#16191d" />
      </svg>
      <span className="wordmark__text">Recall Queue</span>
    </span>
  );
}

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="wrap site-header__inner">
        <Link to="/" className="site-header__brand" aria-label="Recall Queue home">
          <Wordmark />
        </Link>
        <nav className="site-nav" aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `site-nav__link${isActive ? ' is-active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap site-footer__grid">
        <div className="site-footer__about">
          <Wordmark />
          <p>
            Recall Queue puts the notices most likely to be dangerous at the top of a staffer&rsquo;s
            morning review. A person makes the call.
          </p>
          <p className="site-footer__boundary">
            It does not replace clinical judgment, regulatory review, or hospital recall procedure.
            It prioritizes human review.
          </p>
        </div>
        <nav className="site-footer__nav" aria-label="Footer">
          <p className="mono-label">Pages</p>
          <ul>
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <Link to={item.to}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="site-footer__data">
          <p className="mono-label">Data &amp; evidence</p>
          <p>
            <strong>Proof:</strong> 1,792 held-back device recalls, 2025–26 (217 Class I). Real
            public data, held-out test.
          </p>
          <p>
            <strong>Queue:</strong> 12 illustrative demo notices. Not real recalls.
          </p>
          <p>
            <strong>Source:</strong> {FACTS.source.creditShort}, as recorded in the project record.
          </p>
          <p>
            openFDA is a public U.S. Food and Drug Administration data service. This project is not
            endorsed by or affiliated with the FDA.
          </p>
        </div>
      </div>
      <div className="wrap site-footer__base">
        <span>Recall Queue · hackathon entry · December 2026</span>
        <span>No patient data. No real recall notices in the demo queue.</span>
      </div>
    </footer>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="site">
      <a
        className="skip-link"
        href="#main-content"
        onClick={(event) => {
          // HashRouter owns the URL hash, so a plain in-page anchor would navigate to a 404.
          // Move focus and scroll directly instead.
          event.preventDefault();
          const main = document.getElementById('main-content');
          if (!main) return;
          main.focus({ preventScroll: true });
          main.scrollIntoView?.({ block: 'start' });
        }}
      >
        Skip to main content
      </a>
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}
