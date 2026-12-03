"use client";

import { useId, useMemo, useState, type ReactElement, type ReactNode } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import styles from "./HistoryChart.module.css";

export type HistoryChartPoint = { t: number; price: number };
type Range = { label: string; value: string; days: number };
type DisplayMode = "area" | "line";

type Props = {
  className?: string;
  identity: ReactNode;
  title: string;
  subtitle: string;
  priceLabel: string;
  price: string;
  change: string | null;
  changePercent: string | null;
  positive: boolean;
  ranges: readonly Range[];
  range: string;
  onRangeChange: (range: string) => void;
  displayMode: DisplayMode;
  onDisplayModeChange: (mode: DisplayMode) => void;
  pairControls?: ReactNode;
  points: HistoryChartPoint[];
  ticks: number[];
  formatTime: (value: number) => string;
  formatAxis: (value: number) => string;
  axisWidth?: number;
  tooltip: ReactElement;
  low: string | null;
  high: string | null;
  loading: boolean;
  refreshing?: boolean;
  updated: boolean;
  error?: boolean;
  errorMessage?: string;
};

function rangeLabel(range: Range) {
  return range.days === 1 ? "24H" : range.days === 365 ? "1Y" : `${range.days}D`;
}

/** Compact, unitless axis labels, like the public asset chart. Keep enough
 * precision for narrow price ranges and inverse asset pairs. Full values
 * and quote units remain in the summary, tooltip and range statistics. */
function createCompactAxisFormatter(points: HistoryChartPoint[]) {
  let min = Infinity;
  let max = -Infinity;
  for (const { price } of points) {
    if (!Number.isFinite(price)) continue;
    min = Math.min(min, price);
    max = Math.max(max, price);
  }
  const magnitude = Number.isFinite(min) && Number.isFinite(max)
    ? Math.max(Math.abs(min), Math.abs(max)) : 0;
  const rawSpan = max - min;
  // Avoid a suffix when it would require more characters than the original
  // value (for example, a narrow gold or Bitcoin price range).
  const useScale = (unit: number) => !Number.isFinite(rawSpan) || rawSpan === 0 || rawSpan >= unit / 100;
  const [scale, suffix] = magnitude >= 1e12 && useScale(1e12) ? [1e12, "T"] as const
    : magnitude >= 1e9 && useScale(1e9) ? [1e9, "B"] as const
    : magnitude >= 1e6 && useScale(1e6) ? [1e6, "M"] as const
    : magnitude >= 1e4 && useScale(1e3) ? [1e3, "k"] as const
    : [1, ""] as const;
  const span = (max - min) / scale;
  const step = Number.isFinite(span) && span > 0 ? span / 4 : magnitude / scale / 100;
  const precision = step > 0 ? Math.max(0, Math.ceil(-Math.log10(step)) + 1) : 2;
  const formatter = new Intl.NumberFormat(undefined, {
    useGrouping: false,
    maximumFractionDigits: Math.min(precision, 15),
  });

  return (value: number) => {
    if (!Number.isFinite(value)) return "";
    if (value === 0) return "0";
    // Scientific notation avoids long strings of leading zeros for tiny ratios.
    // Retain additional significant digits when the selected range is very narrow.
    if (precision > 15 || (scale === 1 && Math.abs(value) < 0.0001)) {
      const significantDigits = step > 0
        ? Math.max(2, Math.ceil(Math.log10(Math.abs(value / scale) / step)) + 2) : 4;
      return value.toExponential(Math.min(12, significantDigits - 1))
        .replace(/(?:\.0+|(\.\d*?[1-9])0+)e/, "$1e");
    }
    return `${formatter.format(value / scale)}${suffix}`;
  };
}

/** Presentation only: callers retain their own API, currency and range logic. */
export default function HistoryChart({
  className = "", identity, title, subtitle, priceLabel, price, change, changePercent,
  positive, ranges, range, onRangeChange, displayMode, onDisplayModeChange, pairControls,
  points, ticks, formatTime, formatAxis, axisWidth = 60, tooltip, low, high,
  loading, refreshing = false, updated, error = false, errorMessage,
}: Props) {
  const id = useId();
  const [compact, setCompact] = useState(false);
  const gradientId = `vv-history-${id.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const selection = ranges.find(item => item.value === range);
  const period = selection ? rangeLabel(selection) : "Selected range";
  const hasData = points.length > 0;
  const waiting = loading && !hasData;
  const status = waiting ? "Loading" : error ? (hasData ? "Refresh unavailable" : "Unavailable")
    : refreshing ? "Updating" : hasData ? (updated ? "Updated" : "History") : "No data";
  const tone = positive ? "positive" : "negative";
  const stroke = positive ? "var(--history-up)" : "var(--history-down)";
  const axisTick = { fontSize: 11, fill: "var(--muted-foreground)" };
  const formatCompactAxis = useMemo(() => createCompactAxisFormatter(points), [points]);

  // Keep intraday context on narrow screens without repeating :00 on every tick.
  // The tooltip retains its original, more detailed timestamp.
  const formatChartTime = (value: number) => {
    if (compact && selection && selection.days > 1 && selection.days <= 3) {
      const date = new Date(value);
      if (Number.isFinite(date.getTime())) {
        return date.toLocaleString(undefined, {
          month: "short", day: "numeric", hour: "numeric",
          ...(date.getMinutes() !== 0 ? { minute: "2-digit" as const } : {}),
        });
      }
    }
    return formatTime(value);
  };

  return (
    <div className={`${styles.panel} ${className}`} aria-label={title}>
      <div className={styles.header}>
        <div className={styles.identity}>
          {identity}
          <div>
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>
        </div>
        <span className={styles.status} role="status"><span className={styles.statusDot} />{status}</span>
      </div>

      <div className={styles.summary}>
        <div className="detail-label">{priceLabel}</div>
        <div className={styles.price}>{price}</div>
        <div className={styles.change}>
          {changePercent !== null && <strong className={tone}>{changePercent}</strong>}
          {change !== null && <span>{change}</span>}
          <span>{period} performance</span>
        </div>
      </div>

      {pairControls && <div className={styles.pairControls}>{pairControls}</div>}

      <div className={styles.toolbar}>
        <div className={styles.rangeHeading}>
          <span className="text-xs text-muted-foreground">{pairControls ? "Ratio performance" : "Price performance"}</span>
          <strong>{period} {pairControls ? "ratio" : "price"} history</strong>
        </div>
        <div className={styles.controls}>
          <div className={`vv-range-controls ${styles.ranges}`} role="group" aria-label={`${title} range`}>
            {ranges.map(item => (
              <button key={item.value} type="button" aria-pressed={item.value === range}
                className={item.value === range ? "active" : ""} onClick={() => onRangeChange(item.value)}>
                {rangeLabel(item)}
              </button>
            ))}
          </div>
          <div className={`vv-range-controls ${styles.modes}`} role="group" aria-label="Chart display">
            {(["area", "line"] as const).map(mode => (
              <button key={mode} type="button" aria-pressed={displayMode === mode}
                className={displayMode === mode ? "active" : ""} onClick={() => onDisplayModeChange(mode)}>
                {mode === "area" ? "Area" : "Line"}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.plot}>
        {waiting ? <div className="vv-chart-empty" role="status">Loading historical data…</div>
          : !hasData ? <div className="vv-chart-empty" role="status">{error ? errorMessage || "Chart feed temporarily unavailable." : "No historical data available for this range."}</div>
          : <ResponsiveContainer width="100%" height="100%" minWidth={0}
              onResize={width => setCompact(width <= 518)}>
            <AreaChart data={points} margin={{ top: 8, right: compact ? 2 : 12, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={stroke} stopOpacity={0.24} />
                  <stop offset="100%" stopColor={stroke} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 6" vertical={false} />
              <XAxis type="number" dataKey="t" domain={["dataMin", "dataMax"]} scale="time"
                ticks={ticks.length ? ticks : undefined} tickFormatter={value => formatChartTime(Number(value))}
                tick={axisTick} axisLine={false} tickLine={false}
                minTickGap={compact ? 16 : 28} tickMargin={compact ? 6 : 8}
                height={compact ? 24 : 30} padding={{ left: compact ? 0 : 4, right: compact ? 0 : 4 }} />
              <YAxis domain={["auto", "auto"]} width={compact ? "auto" : axisWidth} tickCount={compact ? 4 : 5}
                tickFormatter={value => compact ? formatCompactAxis(Number(value)) : formatAxis(Number(value))}
                tick={axisTick} axisLine={false} tickLine={false} tickMargin={compact ? 3 : 6} />
              <Tooltip content={tooltip} cursor={{ stroke: "var(--muted-foreground)", strokeDasharray: "3 6", strokeOpacity: 0.5 }}
                allowEscapeViewBox={{ x: false, y: false }} wrapperStyle={{ outline: "none", zIndex: 10 }} />
              <Area type="monotone" dataKey="price" stroke={stroke} strokeWidth={compact ? 2 : 2.5}
                fill={displayMode === "area" ? `url(#${gradientId})` : "none"} fillOpacity={1}
                dot={points.length === 1 ? { r: 3, fill: stroke, stroke: "var(--card)" } : false}
                activeDot={{ r: 4, fill: stroke, stroke: "var(--card)", strokeWidth: 2 }} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>}
      </div>
      <dl className={styles.stats}>
        <div><dt>Range low</dt><dd>{low ?? "—"}</dd></div>
        <div><dt>Range high</dt><dd>{high ?? "—"}</dd></div>
        <div><dt>Data points</dt><dd>{hasData ? points.length.toLocaleString() : "—"}</dd></div>
      </dl>
    </div>
  );
}
