import { Link } from 'react-router-dom';
import {
  HistoryMarginPlot,
  MissedBarChart,
  WarningTimeStrip,
  WorkloadGrid,
} from '../components/Charts';
import { FACTS } from '../data/facts';
import { MISSED_METHOD_ROWS, PROOF, notMissed, priorityQuota, standardQuota } from '../lib/proof';

const n = (value: number) => value.toLocaleString('en-US');

export function TestPage() {
  const total = FACTS.evaluation.totalHeldBackNotices;
  const classI = FACTS.evaluation.classICount;
  const flagged = priorityQuota(total);
  const standard = standardQuota(total);

  return (
    <>
      <header className="page-hero">
        <div className="wrap">
          <p className="eyebrow">02 · The Test</p>
          <h1 className="page-title page-title--claim">{FACTS.headlineClaim}</h1>
          <p className="lede lede--page">
            A held-out test on {n(total)} device recall notices from {FACTS.evaluation.period}. Each
            method ranked the same held-back notices, and the queue rule flagged its top{' '}
            {FACTS.evaluation.queueRulePercent}% for priority review. A Class I recall counts as{' '}
            <strong>missed</strong> when it falls outside that flagged top{' '}
            {FACTS.evaluation.queueRulePercent}%.
          </p>
          <p className="evidence-note">
            <span className="evidence-note__label">Evidence</span>
            Real public data, held-out test, {n(total)} notices, {FACTS.evaluation.period}. Results
            shown here are the verified aggregate values from the project record; row-level results
            are not in this workspace.
          </p>

          <dl className="stat-row">
            <div className="stat">
              <dt>Class I recalls missed · blend vs product-type history</dt>
              <dd>
                <span className="stat__value">
                  {FACTS.missedClassI.blend} vs {FACTS.missedClassI.productTypeHistory}
                </span>
                <span className="stat__sub">out of {classI} Class I recalls. Lower is better.</span>
              </dd>
            </div>
            <div className="stat">
              <dt>Fewer missed than product-type history</dt>
              <dd>
                <span className="stat__value">{PROOF.blendVsHistoryPercentFewer.toFixed(1)}%</span>
                <span className="stat__sub">Confidence interval {PROOF.ciText}</span>
              </dd>
            </div>
            <div className="stat">
              <dt>Median warning before FDA&rsquo;s grade</dt>
              <dd>
                <span className="stat__value">{FACTS.timing.medianDaysBeforeGrade} days</span>
                <span className="stat__sub">Median of the held-back test</span>
              </dd>
            </div>
            <div className="stat">
              <dt>Queue rule</dt>
              <dd>
                <span className="stat__value">Top {FACTS.evaluation.queueRulePercent}%</span>
                <span className="stat__sub">
                  {flagged} of {n(total)} notices flagged for priority review
                </span>
              </dd>
            </div>
          </dl>
        </div>
      </header>

      <section className="page-section" aria-labelledby="finding-1-title">
        <div className="wrap">
          <div className="section-head">
            <div>
              <p className="eyebrow eyebrow--ink">Finding 1 · Missed dangerous recalls</p>
              <h2 id="finding-1-title" className="section-title">
                The blend missed the fewest Class I recalls: {FACTS.missedClassI.blend} of {classI}.
              </h2>
              <p className="section-sub">
                Lower is better. The blend missed {FACTS.missedClassI.blend}, word counting alone
                missed {FACTS.missedClassI.counting}, and the best simple rule (product-type history)
                missed {FACTS.missedClassI.productTypeHistory}.
              </p>
            </div>
          </div>

          <div className="chart-layout">
            <div className="chart-layout__chart">
              <MissedBarChart
                id="missed-methods"
                rows={MISSED_METHOD_ROWS}
                caption={`Missed Class I recalls by method, out of ${classI} Class I recalls in ${n(total)} held-back ${FACTS.evaluation.period} notices. Each full bar is all ${classI} Class I recalls; the filled part is missed. Lower is better.`}
                annotation={`Blend vs product-type history: ${FACTS.missedClassI.productTypeHistory} − ${FACTS.missedClassI.blend} = ${PROOF.fewerMissedVsHistory} fewer Class I recalls missed, which is ${PROOF.blendVsHistoryPercentFewer.toFixed(1)}% fewer (CI ${PROOF.ciText}).`}
              />
            </div>
            <div className="chart-layout__table">
              <div
                className="table-scroll"
                role="region"
                aria-label="Data table: Class I recalls by method"
                tabIndex={0}
              >
              <table className="data-table">
                <caption>Data for Finding 1: Class I recalls by method</caption>
                <thead>
                  <tr>
                    <th scope="col">Method</th>
                    <th scope="col">Missed</th>
                    <th scope="col">Not missed</th>
                    <th scope="col">Class I total</th>
                    <th scope="col">Vs product-type history</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="is-ours">
                    <th scope="row">
                      Blend (ours)
                      <span className="data-table__sub">Notice reader + word counting + past rates</span>
                    </th>
                    <td>{FACTS.missedClassI.blend}</td>
                    <td>{notMissed(FACTS.missedClassI.blend)}</td>
                    <td>{classI}</td>
                    <td>
                      {PROOF.fewerMissedVsHistory} fewer missed (
                      {PROOF.blendVsHistoryPercentFewer.toFixed(1)}% fewer; CI {PROOF.ciText})
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">
                      Word counting alone
                      <span className="data-table__sub">Warning and outcome words only</span>
                    </th>
                    <td>{FACTS.missedClassI.counting}</td>
                    <td>{notMissed(FACTS.missedClassI.counting)}</td>
                    <td>{classI}</td>
                    <td>
                      {FACTS.missedClassI.productTypeHistory - FACTS.missedClassI.counting} fewer
                      missed (no interval in the verified record)
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">
                      Product-type history
                      <span className="data-table__sub">Best simple rule: past Class I rate by product type</span>
                    </th>
                    <td>{FACTS.missedClassI.productTypeHistory}</td>
                    <td>{notMissed(FACTS.missedClassI.productTypeHistory)}</td>
                    <td>{classI}</td>
                    <td>Baseline for the headline comparison</td>
                  </tr>
                </tbody>
              </table>
              </div>
              <p className="table-scroll__hint">Scroll the table sideways to see every column.</p>
              <p className="table-note">
                Not missed = {classI} − missed. Comparison percentages use the{' '}
                {FACTS.missedClassI.productTypeHistory} missed by product-type history as the
                baseline. Ours is listed first; lower is better.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="page-section page-section--tint" aria-labelledby="finding-2-title">
        <div className="wrap">
          <p className="eyebrow eyebrow--ink">Finding 2 · The headline margin</p>
          <h2 id="finding-2-title" className="section-title">
            The blend missed {PROOF.blendVsHistoryPercentFewer.toFixed(1)}% fewer Class I recalls
            than product-type history.
          </h2>
          <p className="section-sub section-sub--wide">
            The confidence interval runs from {FACTS.blendVsHistory.ciLow.toFixed(1)}% to{' '}
            {FACTS.blendVsHistory.ciHigh.toFixed(1)}% and stays above zero. The headline says
            &ldquo;22% fewer&rdquo; because {PROOF.blendVsHistoryPercentFewer.toFixed(1)}% rounds to
            22%.
          </p>
          <HistoryMarginPlot />
          <div className="callout callout--ablation">
            <div>
              <p className="mono-label">Narrower comparison</p>
              <p>
                Blend vs word counting alone: {FACTS.missedClassI.blend} vs{' '}
                {FACTS.missedClassI.counting} missed out of {classI} —{' '}
                {PROOF.blendVsCountingPercentFewer.toFixed(1)}% fewer missed, with a confidence
                interval that crosses zero.
              </p>
            </div>
            <Link className="btn btn--ghost btn--small" to="/ablation">
              Read the ablation <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="page-section" aria-labelledby="finding-3-title">
        <div className="wrap">
          <p className="eyebrow eyebrow--ink">Finding 3 · Warning time</p>
          <h2 id="finding-3-title" className="section-title">
            The median warning came {FACTS.timing.medianDaysBeforeGrade} days before FDA&rsquo;s
            grade.
          </h2>
          <p className="section-sub section-sub--wide">
            About a month of lead time for a staffer to check inventory, contact clinical
            engineering, or escalate under hospital procedure before the official grade posts.
          </p>
          <WarningTimeStrip />
          <div className="boundary-note">
            <p>
              <strong>What this median does not say.</strong> It is one summary of the held-back
              test, not a promise for any single notice. FDA notice text may have been edited after
              the recall, so the historical text the reader saw may not match what staff saw on day
              one. And no early-alert comparison was run: this test does not compare Recall Queue
              with FDA alerts, hospital systems, or commercial recall platforms.
            </p>
          </div>
        </div>
      </section>

      <section className="page-section page-section--tint" aria-labelledby="finding-4-title">
        <div className="wrap">
          <p className="eyebrow eyebrow--ink">Finding 4 · The tradeoff</p>
          <h2 id="finding-4-title" className="section-title">
            Fewer misses at a bounded review burden.
          </h2>
          <p className="section-sub section-sub--wide">
            The queue rule flags the top {FACTS.evaluation.queueRulePercent}% for priority review.
            Across the {n(total)} held-back notices, that is {flagged} notices flagged and{' '}
            {n(standard)} left in the standard list. The missed counts on this page come from that
            same top-{FACTS.evaluation.queueRulePercent}% queue rule.
          </p>
          <div className="chart-layout chart-layout--workload">
            <div className="chart-layout__chart">
              <WorkloadGrid />
            </div>
            <div className="chart-layout__table">
              <div
                className="table-scroll"
                role="region"
                aria-label="Data table: top-15% queue workload on 1,792 held-back notices"
                tabIndex={0}
              >
              <table className="data-table">
                <caption>Data for Finding 4: top-15% queue workload on 1,792 held-back notices</caption>
                <thead>
                  <tr>
                    <th scope="col">Queue outcome</th>
                    <th scope="col">Notices</th>
                    <th scope="col">Share</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="is-ours">
                    <th scope="row">Flagged for priority review (top 15%)</th>
                    <td>{flagged}</td>
                    <td>{FACTS.evaluation.queueRulePercent}%</td>
                  </tr>
                  <tr>
                    <th scope="row">Not flagged (standard list)</th>
                    <td>{n(standard)}</td>
                    <td>{100 - FACTS.evaluation.queueRulePercent}%</td>
                  </tr>
                  <tr>
                    <th scope="row">Total held-back notices</th>
                    <td>{n(total)}</td>
                    <td>100%</td>
                  </tr>
                </tbody>
              </table>
              </div>
              <p className="table-scroll__hint">Scroll the table sideways to see every column.</p>
              <p className="table-note">
                {FACTS.evaluation.queueRulePercent}% of {n(total)} is 268.8, rounded to {flagged}.
                This is the workload across the whole evaluation period, not one morning&rsquo;s
                volume. A live deployment would need to measure daily queue size.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="page-section" aria-labelledby="establishes-title">
        <div className="wrap">
          <p className="eyebrow eyebrow--ink">Reading the evidence</p>
          <h2 id="establishes-title" className="section-title">
            What this test does and does not establish.
          </h2>
          <div className="two-col">
            <div className="two-col__item two-col__item--yes">
              <h3>What it establishes</h3>
              <ul className="check-list">
                <li>
                  On {n(total)} held-back {FACTS.evaluation.period} notices, the blend&rsquo;s
                  top-{FACTS.evaluation.queueRulePercent}% queue missed {FACTS.missedClassI.blend} of{' '}
                  {classI} Class I recalls, versus {FACTS.missedClassI.productTypeHistory} for
                  product-type history: {PROOF.blendVsHistoryPercentFewer.toFixed(1)}% fewer missed
                  (CI {PROOF.ciText}).
                </li>
                <li>
                  In the same test, the median warning came {FACTS.timing.medianDaysBeforeGrade} days
                  before FDA&rsquo;s grade.
                </li>
                <li>
                  The queue flagged a bounded top slice: {flagged} of {n(total)} notices under the
                  top-{FACTS.evaluation.queueRulePercent}% rule.
                </li>
              </ul>
            </div>
            <div className="two-col__item two-col__item--no">
              <h3>What it does not establish</h3>
              <ul className="cross-list">
                <li>
                  That the reader reliably beats word counting. Counting alone missed{' '}
                  {FACTS.missedClassI.counting}; the comparison is{' '}
                  {PROOF.blendVsCountingPercentFewer.toFixed(1)}% fewer missed and the confidence
                  interval crosses zero.
                </li>
                <li>
                  That Recall Queue beats FDA alerts, hospital systems, or commercial recall
                  platforms. No early-alert comparison was run.
                </li>
                <li>
                  That it predicts today&rsquo;s notices or improves patient outcomes. This is a
                  historical backtest, not a live trial and not clinical validation.
                </li>
                <li>
                  That FDA notice text was the same on day one. Notice text may have been edited
                  after the recall.
                </li>
              </ul>
            </div>
          </div>

          <blockquote className="claim-box">
            <p className="mono-label">The claim, in one sentence</p>
            <p className="claim-box__text">{FACTS.headlineClaim}</p>
          </blockquote>

          <div className="cta-band">
            <Link className="btn btn--primary" to="/">
              Use today&rsquo;s queue <span aria-hidden="true">→</span>
            </Link>
            <Link className="btn btn--ghost" to="/ablation">
              Read the honest ablation
            </Link>
            <Link className="btn btn--text" to="/workflow">
              Workflow and limits
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
