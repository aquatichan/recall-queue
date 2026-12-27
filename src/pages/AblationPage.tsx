import { Link } from 'react-router-dom';
import { MissedBarChart } from '../components/Charts';
import { FACTS } from '../data/facts';
import { MISSED_METHOD_ROWS, PROOF, notMissed } from '../lib/proof';

export function AblationPage() {
  const classI = FACTS.evaluation.classICount;
  const total = FACTS.evaluation.totalHeldBackNotices.toLocaleString('en-US');
  const rows = MISSED_METHOD_ROWS.filter((row) => row.id === 'blend' || row.id === 'counting');
  const blend = FACTS.missedClassI.blend;
  const counting = FACTS.missedClassI.counting;
  const history = FACTS.missedClassI.productTypeHistory;

  return (
    <>
      <header className="page-hero">
        <div className="wrap">
          <p className="eyebrow">03 · The Ablation</p>
          <h1 className="page-title">
            Counting alone nearly matched the blend. We show it anyway.
          </h1>
          <p className="lede lede--page">
            Word counting alone missed {counting} of {classI} Class I recalls. The full blend —
            notice reader, word counting, and past rates — missed {blend}. That is{' '}
            {PROOF.blendVsCountingPercentFewer.toFixed(1)}% fewer missed, and the confidence
            interval crosses zero. So we do not claim the reader reliably beats word counting.
          </p>
          <p className="evidence-note">
            <span className="evidence-note__label">Evidence</span>
            Same held-out test: {total} device recall notices, {FACTS.evaluation.period}, {classI}{' '}
            Class I recalls. Verified aggregate values from the project record.
          </p>

          <dl className="stat-row stat-row--three">
            <div className="stat">
              <dt>Class I recalls missed · blend vs counting alone</dt>
              <dd>
                <span className="stat__value">
                  {blend} vs {counting}
                </span>
                <span className="stat__sub">out of {classI}. Ours first; lower is better.</span>
              </dd>
            </div>
            <div className="stat">
              <dt>Fewer missed than counting alone</dt>
              <dd>
                <span className="stat__value">
                  {PROOF.blendVsCountingPercentFewer.toFixed(1)}%
                </span>
                <span className="stat__sub">Confidence interval crosses zero</span>
              </dd>
            </div>
            <div className="stat">
              <dt>Count difference</dt>
              <dd>
                <span className="stat__value">{PROOF.fewerMissedVsCounting} fewer</span>
                <span className="stat__sub">
                  {counting} − {blend} = {PROOF.fewerMissedVsCounting} Class I recalls
                </span>
              </dd>
            </div>
          </dl>
        </div>
      </header>

      <section className="page-section" aria-labelledby="ablation-chart-title">
        <div className="wrap">
          <p className="eyebrow eyebrow--ink">The narrow comparison</p>
          <h2 id="ablation-chart-title" className="section-title">
            Two methods, {classI} dangerous recalls, a {PROOF.fewerMissedVsCounting}-recall gap.
          </h2>
          <p className="section-sub section-sub--wide">
            Both rows use the same held-back notices and the same top-
            {FACTS.evaluation.queueRulePercent}% queue rule. The four-recall difference is small
            enough that the confidence interval for the comparison includes zero.
          </p>
          <div className="chart-layout">
            <div className="chart-layout__chart">
              <MissedBarChart
                id="ablation-methods"
                rows={rows}
                caption={`Blend vs word counting alone, out of ${classI} Class I recalls in ${total} held-back ${FACTS.evaluation.period} notices. Each full bar is all ${classI} Class I recalls; the filled part is missed. Lower is better.`}
                annotation={`Blend: ${blend} missed. Counting alone: ${counting} missed. Difference: ${PROOF.fewerMissedVsCounting} fewer missed — ${PROOF.blendVsCountingPercentFewer.toFixed(1)}% fewer, confidence interval crosses zero.`}
              />
            </div>
            <div className="chart-layout__table">
              <div
                className="table-scroll"
                role="region"
                aria-label="Data table: blend vs word counting alone"
                tabIndex={0}
              >
              <table className="data-table">
                <caption>Data for the ablation: blend vs word counting alone</caption>
                <thead>
                  <tr>
                    <th scope="col">Method</th>
                    <th scope="col">Missed</th>
                    <th scope="col">Not missed</th>
                    <th scope="col">Class I total</th>
                    <th scope="col">Blend vs counting alone</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="is-ours">
                    <th scope="row">
                      Blend (ours)
                      <span className="data-table__sub">Notice reader + word counting + past rates</span>
                    </th>
                    <td>{blend}</td>
                    <td>{notMissed(blend)}</td>
                    <td>{classI}</td>
                    <td>Ours: {PROOF.fewerMissedVsCounting} fewer missed; CI crosses zero.</td>
                  </tr>
                  <tr>
                    <th scope="row">
                      Word counting alone
                      <span className="data-table__sub">Warning and outcome words only</span>
                    </th>
                    <td>{counting}</td>
                    <td>{notMissed(counting)}</td>
                    <td>{classI}</td>
                    <td>
                      {PROOF.fewerMissedVsCounting} more missed (
                      {PROOF.blendVsCountingPercentFewer.toFixed(1)}% more than the blend; CI crosses
                      zero)
                    </td>
                  </tr>
                </tbody>
              </table>
              </div>
              <p className="table-scroll__hint">Scroll the table sideways to see every column.</p>
              <p className="table-note">
                Not missed = {classI} − missed. Percent fewer = ({counting} − {blend}) / {counting}.
                The interval bounds for this comparison are not in the verified record; only the
                fact that it crosses zero is.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="page-section page-section--tint" aria-labelledby="ablation-read-title">
        <div className="wrap">
          <p className="eyebrow eyebrow--ink">How to read it</p>
          <h2 id="ablation-read-title" className="section-title">
            What holds up, what does not, and what the blend still adds.
          </h2>
          <div className="three-col">
            <article className="read-card read-card--yes">
              <p className="mono-label">What holds up</p>
              <h3>The margin over product-type history</h3>
              <p>
                Against the best simple rule, the blend missed {PROOF.fewerMissedVsHistory} fewer Class I
                recalls: {blend} vs {history} of {classI}. That is{' '}
                {PROOF.blendVsHistoryPercentFewer.toFixed(1)}% fewer missed, with a confidence
                interval of {PROOF.ciText} that stays above zero.
              </p>
              <Link to="/test">See the full test</Link>
            </article>
            <article className="read-card read-card--no">
              <p className="mono-label">What does not hold up</p>
              <h3>&ldquo;The reader beats word counting&rdquo;</h3>
              <p>
                {blend} vs {counting} missed is {PROOF.fewerMissedVsCounting} recalls and{' '}
                {PROOF.blendVsCountingPercentFewer.toFixed(1)}% fewer, and the confidence interval
                crosses zero. Counting warning words is cheap and strong. On this test, most of the
                ranking signal could come from counting alone.
              </p>
              <p className="read-card__note">
                We state that here so nobody has to discover it by reading footnotes.
              </p>
            </article>
            <article className="read-card read-card--add">
              <p className="mono-label">What the blend still adds</p>
              <h3>A usable morning decision, not just a score</h3>
              <ul className="plain-list">
                <li>
                  <strong>Fewest misses tested:</strong> {blend} of {classI} Class I recalls, ahead
                  of both counting ({counting}) and product-type history ({history}).
                </li>
                <li>
                  <strong>Reasons a staffer can check:</strong> the notice read, the counted phrases
                  with text explanations, and the past Class I rate. In this demo those reasons are
                  illustrative; they show the shape of the real card.
                </li>
                <li>
                  <strong>A bounded queue and timing:</strong> top{' '}
                  {FACTS.evaluation.queueRulePercent}% flagged for priority review, with a median{' '}
                  {FACTS.timing.medianDaysBeforeGrade}-day warning in the held-back test.
                </li>
              </ul>
              <p className="read-card__note">
                Those are product capabilities, not extra accuracy. We do not count them as proof
                that the reader helps.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="page-section" aria-labelledby="ablation-why-title">
        <div className="wrap">
          <div className="prose">
            <p className="eyebrow eyebrow--ink">Why publish a result that weakens the story?</p>
            <h2 id="ablation-why-title" className="section-title">
              Because trust in a queue depends on where its advantage comes from.
            </h2>
            <p>
              A hospital staffer needs to know whether the queue is right for the right reason. If
              the headline was built on a hidden comparison, the first reviewer who asked
              &ldquo;how much of this is just counting?&rdquo; would find the {counting} and stop
              trusting the {blend}. Showing both numbers tells you what Recall Queue is: a careful
              ranking that combines three signals, gets more dangerous recalls into the top{' '}
              {FACTS.evaluation.queueRulePercent}% than product-type history, and explains its
              flags so a person can act.
            </p>
            <p>
              It also tells you what to do if you want the simplest system. Word counting alone is a
              reasonable option to evaluate, and on this test it nearly matched the blend.
            </p>
            <p>
              <strong>What is missing:</strong> row-level results are not in this workspace, so we
              cannot show which notices the reader caught that counting missed, or where the reader
              added noise. A per-notice error breakdown and a reader-only ablation are the next
              analyses we would run. They are not part of the verified results.
            </p>
            <div className="cta-band">
              <Link className="btn btn--primary" to="/">
                Use today&rsquo;s queue <span aria-hidden="true">→</span>
              </Link>
              <Link className="btn btn--ghost" to="/workflow">
                Read workflow and limits
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
