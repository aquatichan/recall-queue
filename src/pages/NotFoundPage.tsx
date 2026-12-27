import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="page-hero page-hero--notfound" aria-labelledby="notfound-title">
      <div className="wrap">
        <p className="eyebrow">404 · Not in the queue</p>
        <h1 id="notfound-title" className="page-title">
          This page is not on the morning list.
        </h1>
        <p className="lede lede--page">
          The address does not match a page in Recall Queue. Use one of these four instead.
        </p>
        <div className="notfound-links">
          <Link className="notfound-link" to="/">
            <span className="mono-label">01</span>
            <strong>Today&rsquo;s Queue</strong>
            <span>Which recalls do you act on today?</span>
          </Link>
          <Link className="notfound-link" to="/test">
            <span className="mono-label">02</span>
            <strong>The Test</strong>
            <span>90 vs 116 Class I recalls missed out of 217.</span>
          </Link>
          <Link className="notfound-link" to="/ablation">
            <span className="mono-label">03</span>
            <strong>The Ablation</strong>
            <span>Counting alone nearly matched the blend: 94 vs 90.</span>
          </Link>
          <Link className="notfound-link" to="/workflow">
            <span className="mono-label">04</span>
            <strong>Workflow &amp; Limits</strong>
            <span>How a staffer uses the queue, and where the evidence stops.</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
