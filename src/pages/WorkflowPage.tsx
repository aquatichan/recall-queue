import { Link } from 'react-router-dom';
import { FACTS } from '../data/facts';
import { PROOF, priorityQuota } from '../lib/proof';

const MECHANISM = [
  {
    step: '01',
    name: 'Notice reader',
    text: 'Reads the notice text for how serious the failure sounds and how hard it is to work around.',
  },
  {
    step: '02',
    name: 'Word counting',
    text: 'Counts warning and outcome words, such as “serious injury”, “death”, and “failure”.',
  },
  {
    step: '03',
    name: 'Past rates',
    text: 'Adds how often past recalls in this product type were Class I.',
  },
  {
    step: '04',
    name: 'Blend + top 15%',
    text: 'Combines the three signals into one score and flags the top 15% for priority review.',
  },
  {
    step: '05',
    name: 'Your morning queue',
    text: 'A ranked list with reasons, uncertainty, and lead time. A person decides the action.',
  },
];

const MORNING_STEPS = [
  {
    title: 'Start at rank 1 in Today’s Queue.',
    text: 'Priority notices carry a priority flag and sit at the top. Use the filters to see only priority, unreviewed, one category, or a lead-time window. Search finds a notice by ID, category, or phrase.',
  },
  {
    title: 'Read the why-flagged card before acting.',
    text: 'It shows the illustrative notice text with each counted phrase explained in words, the notice read in plain language, the past Class I rate, the score arithmetic, and what could change the call.',
  },
  {
    title: 'Take the human step under hospital procedure.',
    text: 'Check inventory, contact clinical engineering, or escalate. The card suggests a starting step. Your hospital’s procedure decides the rest.',
  },
  {
    title: 'Mark reviewed or escalated and keep your place.',
    text: 'Progress updates across the full queue, your selected notice stays in view, and the state survives a reload in the same browser tab. Reset review starts the morning over.',
  },
  {
    title: 'Export the notices in view as CSV.',
    text: 'Each row carries rank, priority, reasons, lead time, review status, and an Illustrative evidence label, so a handoff log never passes demo records off as real recalls.',
  },
];

const LIMITS = [
  {
    title: 'Notice text can change after the recall.',
    text: 'FDA notice text may have been edited after the recall, so the historical text the reader saw may not match what staff saw on day one. A live deployment would need to archive notice text exactly as it was published.',
  },
  {
    title: 'No early-alert comparison was run.',
    text: 'We did not compare Recall Queue with FDA alerts, hospital systems, or commercial recall platforms. The test compares ranking rules on the same notices. It does not measure who tells a hospital first.',
  },
  {
    title: 'A held-back test, not a live trial.',
    text: `The result is a historical backtest on ${FACTS.evaluation.totalHeldBackNotices.toLocaleString('en-US')} notices from ${FACTS.evaluation.period}. It is not a prediction about today’s notices, and it is not clinical validation.`,
  },
  {
    title: 'Word counting alone nearly matched the blend.',
    text: `Counting missed ${FACTS.missedClassI.counting} Class I recalls; the blend missed ${FACTS.missedClassI.blend}. That is ${PROOF.blendVsCountingPercentFewer.toFixed(1)}% fewer missed, with a confidence interval that crosses zero. The reader’s added value is not proven by this test.`,
  },
  {
    title: 'The demo queue is illustrative, not real.',
    text: 'The 12 notices in Today’s Queue are demo records written to show ranking, explanations, and review states. They are not real recalls and are labeled Illustrative everywhere they appear. The proof pages show the verified aggregate test result, not demo records.',
  },
];

const PROSPECTIVE = [
  'Freeze the queue snapshot before FDA posts each grade, with a timestamp anyone can check.',
  'Archive the exact notice text staff saw on day one, so later edits cannot blur what the system read.',
  'Compare against early-alert baselines: FDA alerts, hospital systems, and commercial recall platforms.',
  'Track what staff did after each flag: verified inventory, contacted clinical engineering, escalated, or closed as not applicable.',
  'Measure false positives and daily queue size, so the top-15% workload is known for a real hospital, not only for the evaluation set.',
  'Run a prospective study with biomedical and clinical engineering staff before claiming workflow or safety benefit.',
];

export function WorkflowPage() {
  const total = FACTS.evaluation.totalHeldBackNotices.toLocaleString('en-US');
  const classI = FACTS.evaluation.classICount;
  const flagged = priorityQuota(FACTS.evaluation.totalHeldBackNotices);

  return (
    <>
      <header className="page-hero">
        <div className="wrap">
          <p className="eyebrow">04 · Workflow &amp; Limits</p>
          <h1 className="page-title">
            A person reviews the queue. The limits are written down.
          </h1>
          <p className="lede lede--page">
            Recall Queue decides what to read first, not what to do. Every morning a staffer works
            the queue, reads the why-flagged card, and acts under hospital procedure. This page
            shows the workflow, the mechanism, and the places where the evidence stops.
          </p>
          <p className="evidence-note">
            <span className="evidence-note__label">Status</span>
            The held-back test result is verified. The queue, cards, and CSV export use 12
            illustrative demo notices. The workflow below is designed, not field-tested.
          </p>
        </div>
      </header>

      <section className="page-section" aria-labelledby="mechanism-title">
        <div className="wrap">
          <p className="eyebrow eyebrow--ink">Mechanism</p>
          <h2 id="mechanism-title" className="section-title">
            Three signals become one ranked morning queue.
          </h2>
          <p className="section-sub section-sub--wide">
            In the held-back test, the blend of these three inputs flagged the top{' '}
            {FACTS.evaluation.queueRulePercent}% of each ranking and missed{' '}
            {FACTS.missedClassI.blend} of {classI} Class I recalls. Product-type history missed{' '}
            {FACTS.missedClassI.productTypeHistory}: {PROOF.blendVsHistoryPercentFewer.toFixed(1)}%
            fewer missed (CI {PROOF.ciText}).
          </p>
          <ol className="chain">
            {MECHANISM.map((item) => (
              <li className="chain__step" key={item.step}>
                <span className="chain__num" aria-hidden="true">
                  {item.step}
                </span>
                <h3 className="chain__name">{item.name}</h3>
                <p className="chain__text">{item.text}</p>
              </li>
            ))}
          </ol>
          <p className="table-note table-note--wide">
            In this app, the three inputs for the demo queue are illustrative values combined with
            illustrative weights (45% notice read, 25% warning-word count, 30% past rate). Those
            weights order the 12 demo notices only. The verified test&rsquo;s exact weights and
            model details come from the project record and are not re-derived in this app.
          </p>
        </div>
      </section>

      <section className="page-section page-section--tint" aria-labelledby="morning-title">
        <div className="wrap">
          <p className="eyebrow eyebrow--ink">The morning</p>
          <h2 id="morning-title" className="section-title">
            Five steps from notice to action.
          </h2>
          <ol className="steps">
            {MORNING_STEPS.map((step, index) => (
              <li className="steps__item" key={step.title}>
                <span className="steps__num" aria-hidden="true">
                  {index + 1}
                </span>
                <div>
                  <h3 className="steps__title">{step.title}</h3>
                  <p className="steps__text">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="table-note table-note--wide">
            This workflow is designed, not field-tested. No hospital staff have used it yet, and the
            held-back test measured ranking quality, not workflow outcomes.
          </p>
        </div>
      </section>

      <section className="page-section" aria-labelledby="limits-title">
        <div className="wrap">
          <p className="eyebrow eyebrow--ink">Limits, plainly</p>
          <h2 id="limits-title" className="section-title">
            What you should not assume.
          </h2>
          <div className="limits-grid">
            {LIMITS.map((limit, index) => (
              <article className="limit" key={limit.title}>
                <span className="limit__num" aria-hidden="true">
                  L{index + 1}
                </span>
                <h3 className="limit__title">{limit.title}</h3>
                <p className="limit__text">{limit.text}</p>
              </article>
            ))}
          </div>
          <div className="boundary-note boundary-note--spaced">
            <p>
              <strong>Human oversight is the design.</strong> The queue prioritizes human review.
              It does not replace clinical judgment, regulatory review, or hospital recall
              procedure. It does not file anything with FDA or any regulator, does not connect to
              hospital inventory systems, and does not use patient records.
            </p>
          </div>
        </div>
      </section>

      <section className="page-section page-section--tint" aria-labelledby="prospective-title">
        <div className="wrap">
          <p className="eyebrow eyebrow--ink">What is next · future work, not done</p>
          <h2 id="prospective-title" className="section-title">
            What prospective validation would require.
          </h2>
          <p className="section-sub section-sub--wide">
            None of the following has been done. They are the checks that would turn a held-back
            result into something a hospital could rely on.
          </p>
          <ol className="prospective-list">
            {PROSPECTIVE.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </div>
      </section>

      <section className="page-section" aria-labelledby="credit-title">
        <div className="wrap">
          <p className="eyebrow eyebrow--ink">Data &amp; credit</p>
          <h2 id="credit-title" className="section-title">
            Where the notices come from.
          </h2>
          <div className="credit-grid">
            <div className="credit-card">
              <h3>Source and license</h3>
              <p>
                Device recall notices come from <strong>openFDA</strong>, accessed through a{' '}
                <strong>CC0-licensed Hugging Face copy</strong> of the openFDA device recall data,
                as recorded in the project record.
              </p>
              <p>
                openFDA is a public U.S. Food and Drug Administration data service. This project is
                not endorsed by or affiliated with the FDA, and it uses no FDA seal, logo, or
                government branding.
              </p>
              <p className="credit-card__note">
                The exact Hugging Face dataset URL is not stored in this workspace. It is flagged
                for confirmation in the submission packet before publishing.
              </p>
            </div>
            <div className="credit-card">
              <h3>What the evaluation covered</h3>
              <p>
                {total} held-back device recall notices from {FACTS.evaluation.period}, including{' '}
                {classI} Class I recalls. The queue rule flagged the top{' '}
                {FACTS.evaluation.queueRulePercent}% ({flagged} notices) for priority review.
              </p>
              <p>
                The verified numbers used throughout this app: {FACTS.missedClassI.blend} missed
                (blend), {FACTS.missedClassI.counting} missed (word counting alone), and{' '}
                {FACTS.missedClassI.productTypeHistory} missed (product-type history), each out of{' '}
                {classI} Class I recalls.
              </p>
            </div>
          </div>

          <div className="not-list">
            <h3>What Recall Queue is not</h3>
            <ul className="cross-list cross-list--inline">
              <li>A replacement for clinical judgment, regulatory review, or hospital recall procedure</li>
              <li>A regulatory filing tool or an FDA submission channel</li>
              <li>An inventory, EHR, or patient-record integration</li>
              <li>A validated clinical or prospective prediction tool</li>
              <li>An FDA-endorsed or FDA-affiliated product</li>
            </ul>
          </div>

          <div className="cta-band">
            <Link className="btn btn--primary" to="/">
              Back to today&rsquo;s queue <span aria-hidden="true">→</span>
            </Link>
            <Link className="btn btn--ghost" to="/test">
              Re-read the held-back test
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
