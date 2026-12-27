import { FACTS } from '../data/facts';
import { PROOF, type MethodRow } from '../lib/proof';

const AXIS_TICKS = [0, 50, 100, 150, 217] as const;

interface MissedBarChartProps {
  id: string;
  rows: readonly MethodRow[];
  caption: string;
  annotation?: string;
}

/**
 * Horizontal stacked bars, full width = all 217 Class I recalls in the held-back
 * set. Filled segment = missed; light segment = not missed (217 − missed).
 * Every bar is directly labeled and a full data table is shown next to it.
 */
export function MissedBarChart({ id, rows, caption, annotation }: MissedBarChartProps) {
  const denominator = rows[0]?.denominator ?? FACTS.evaluation.classICount;
  return (
    <figure className="chart" aria-labelledby={`${id}-caption`}>
      <div className="chart__plot" aria-hidden="true">
        {rows.map((row) => (
          <div className="chart-row" key={row.id}>
            <div className="chart-row__label">
              <span className="chart-row__name">{row.shortName}</span>
              <span className="chart-row__role">{row.role}</span>
            </div>
            <div className="chart-row__bar">
              <div
                className={`bar-seg bar-seg--missed bar-seg--${row.id}`}
                style={{ width: `${(row.missed / denominator) * 100}%` }}
              >
                <span className="bar-seg__label">{row.missed} missed</span>
              </div>
              <div
                className={`bar-seg bar-seg--kept bar-seg--kept-${row.id}`}
                style={{ width: `${(row.notMissed / denominator) * 100}%` }}
              >
                <span className="bar-seg__label bar-seg__label--kept">
                  {row.notMissed} not missed
                </span>
              </div>
            </div>
          </div>
        ))}
        <div className="chart-axis">
          <div className="chart-axis__spacer" />
          <div className="chart-axis__track">
            {AXIS_TICKS.map((tick) => (
              <span
                key={tick}
                className={`chart-axis__tick${tick === 0 ? ' is-first' : ''}${tick === denominator ? ' is-last' : ''}`}
                style={{ left: `${(tick / denominator) * 100}%` }}
              >
                {tick}
              </span>
            ))}
          </div>
        </div>
        <p className="chart-axis__title">
          Class I recalls in the held-back set (n = 217). Full bar = 217 Class I recalls.
        </p>
      </div>
      <figcaption id={`${id}-caption`} className="chart__caption">
        {caption}
      </figcaption>
      {annotation ? <p className="chart__annotation">{annotation}</p> : null}
      <div className="chart__legend" aria-hidden="true">
        {rows.map((row) => (
          <span className="legend-item" key={row.id}>
            <span className={`legend-swatch legend-swatch--${row.id}`} />
            {row.shortName}
          </span>
        ))}
        <span className="legend-item">
          <span className="legend-swatch legend-swatch--kept" />
          Not missed (217 − missed)
        </span>
      </div>
    </figure>
  );
}

/**
 * Headline comparison: percent fewer Class I recalls missed than product-type
 * history, with the confidence interval drawn on a 0–40% axis.
 */
export function HistoryMarginPlot() {
  const scaleMax = 40;
  const pct = (value: number) => `${(value / scaleMax) * 100}%`;
  const ciLow = FACTS.blendVsHistory.ciLow;
  const ciHigh = FACTS.blendVsHistory.ciHigh;
  const margin = PROOF.blendVsHistoryPercentFewer;

  return (
    <figure className="chart chart--interval" aria-labelledby="history-margin-caption">
      <div className="interval" aria-hidden="true">
        <div className="interval__plot">
          <div className="interval__grid">
            {[0, 10, 20, 30, 40].map((tick) => (
              <span key={tick} className="interval__gridline" style={{ left: pct(tick) }} />
            ))}
          </div>
          <div className="interval__zero" style={{ left: pct(0) }} />
          <div
            className="interval__ci"
            style={{ left: pct(ciLow), width: pct(ciHigh - ciLow) }}
          />
          <div className="interval__ci-cap" style={{ left: pct(ciLow) }} />
          <div className="interval__ci-cap" style={{ left: pct(ciHigh) }} />
          <div className="interval__marker" style={{ left: pct(margin) }} />
          <div className="interval__callout" style={{ left: pct(margin) }}>
            <strong>{margin.toFixed(1)}% fewer missed</strong>
            <span>
              CI {ciLow.toFixed(1)}–{ciHigh.toFixed(1)}%
            </span>
          </div>
        </div>
        <div className="interval__axis">
          {[0, 10, 20, 30, 40].map((tick) => (
            <span
              key={tick}
              className={`interval__tick${tick === 0 ? ' is-first' : ''}${tick === 40 ? ' is-last' : ''}`}
              style={{ left: pct(tick) }}
            >
              {tick}%
            </span>
          ))}
        </div>
        <p className="interval__floor">0% = no difference from product-type history</p>
      </div>
      <figcaption id="history-margin-caption" className="chart__caption">
        Percent fewer Class I recalls missed than product-type history (116 missed → 90 missed, out
        of 217). Marker = 22.4% fewer; bar = confidence interval 12.0–33.6%. The whole interval sits
        above zero.
      </figcaption>
    </figure>
  );
}

/**
 * Top-15% queue workload on the 1,792-notice evaluation set drawn as a 10×10
 * grid of percent cells (1 cell = 1% ≈ 18 notices). Fill vs hollow, not color alone.
 */
export function WorkloadGrid() {
  const flaggedPct = FACTS.evaluation.queueRulePercent;
  const total = FACTS.evaluation.totalHeldBackNotices;
  const flagged = PROOF.flaggedInEvaluation;
  const standard = PROOF.standardInEvaluation;
  const perCell = total / 100;

  return (
    <figure className="chart chart--waffle" aria-labelledby="workload-caption">
      <div className="waffle" aria-hidden="true">
        {Array.from({ length: 100 }, (_, index) => (
          <span key={index} className={`waffle__cell${index < flaggedPct ? ' is-flagged' : ''}`} />
        ))}
      </div>
      <div className="waffle__legend" aria-hidden="true">
        <span className="legend-item">
          <span className="legend-swatch legend-swatch--flagged" />
          Filled: flagged for priority review
        </span>
        <span className="legend-item">
          <span className="legend-swatch legend-swatch--hollow" />
          Hollow: not flagged
        </span>
      </div>
      <figcaption id="workload-caption" className="chart__caption">
        Each cell is 1% of the 1,792 held-back notices (about {Math.round(perCell)} notices). The
        top-15% queue rule fills 15 cells: {flagged.toLocaleString('en-US')} notices flagged for priority
        review and {standard.toLocaleString('en-US')} not flagged. 15% of 1,792 is 268.8, rounded to{' '}
        {flagged}.
      </figcaption>
    </figure>
  );
}

/**
 * Median warning time drawn as a single span. The workspace has no timing
 * distribution, so only the verified median is shown and the gap is stated.
 */
export function WarningTimeStrip() {
  const median = FACTS.timing.medianDaysBeforeGrade;
  return (
    <figure className="chart chart--timeline" aria-labelledby="warning-time-caption">
      <div className="timeline" aria-hidden="true">
        <div className="timeline__ends">
          <span>Queue flag</span>
          <span>FDA grade posted</span>
        </div>
        <div className="timeline__track">
          <div className="timeline__span" />
          <span className="timeline__dot timeline__dot--start" />
          <span className="timeline__dot timeline__dot--end" />
          <span className="timeline__middle">
            <strong>{median} days</strong> median
          </span>
        </div>
        <div className="timeline__ends timeline__ends--bottom">
          <span>32 days before grade</span>
          <span>0 days</span>
        </div>
      </div>
      <figcaption id="warning-time-caption" className="chart__caption">
        Median warning: {median} days before FDA&rsquo;s grade. This is a median summary of the
        held-back test, not a prediction for any single notice. The workspace has no row-level
        timing file, so the full distribution is not plotted.
      </figcaption>
    </figure>
  );
}
