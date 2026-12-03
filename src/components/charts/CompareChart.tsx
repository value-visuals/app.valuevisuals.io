"use client";

import React from "react";
import useSWR from "swr";
import { clientApiUrl } from "@/lib/clientApiUrl";
import { useAuth } from "@/components/auth/AuthProvider";

import HistoryChart from "./HistoryChart";
import styles from "./HistoryChart.module.css";
import AssetMark from "@/components/market/AssetMark";

type Coin =
  | "bitcoin"
  | "ethereum"
  | "monero";

type ChartPoint = {
  t: number;
  price: number;
};

type CoinMeta = {
  name: string;
  color: string;
  logo: string;
  symbol: string;
};

const COIN_META: Record<Coin, CoinMeta> = {
  bitcoin: {
    name: "Bitcoin",
    color: "#F7931A",
    logo: "/bitcoin.svg",
    symbol: "BTC",
  },

  ethereum: {
    name: "Ethereum",
    color: "#627EEA",
    logo: "/ethereum.png",
    symbol: "ETH",
  },

  monero: {
    name: "Monero",
    color: "#FF6600",
    logo: "/monero.svg",
    symbol: "XMR",
  },
};

const RANGES = [
  { label: "1D", value: "1", days: 1 },
  { label: "2D", value: "2", days: 2 },
  { label: "3D", value: "3", days: 3 },
  { label: "1W", value: "7", days: 7 },
  { label: "2W", value: "14", days: 14 },
  { label: "1M", value: "30", days: 30 },
  { label: "2M", value: "60", days: 60 },
  { label: "3M", value: "90", days: 90 },
  { label: "6M", value: "180", days: 180 },
  { label: "1Y", value: "365", days: 365 },
];

function formatRatio(value: number) {
  if (!Number.isFinite(value)) {
    return "—";
  }

  if (value >= 100) {
    return value.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  if (value >= 10) {
    return value.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
    });
  }

  if (value >= 1) {
    return value.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 5,
    });
  }

  if (value >= 0.1) {
    return value.toLocaleString(undefined, {
      minimumFractionDigits: 3,
      maximumFractionDigits: 6,
    });
  }

  return value.toLocaleString(undefined, {
    maximumSignificantDigits: 7,
  });
}

function formatPercent(value: number) {
  if (!Number.isFinite(value)) {
    return "0.00%";
  }

  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

function getChange(data: ChartPoint[]) {
  if (data.length < 2) {
    return {
      change: 0,
      percent: 0,
    };
  }

  const first = data[0].price;
  const last = data[data.length - 1].price;

  if (
    !Number.isFinite(first) ||
    !Number.isFinite(last) ||
    first === 0
  ) {
    return {
      change: 0,
      percent: 0,
    };
  }

  const change = last - first;
  const percent = (change / first) * 100;

  return {
    change,
    percent,
  };
}

function formatXAxis(
  ts: number,
  totalDays: number
) {
  const d = new Date(ts);

  if (!Number.isFinite(d.getTime())) {
    return "";
  }

  if (totalDays <= 1) {
    return d.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
  }

  if (totalDays <= 3) {
    return d.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function generateLocalTimeTicks(
  min: number,
  max: number,
  hours: number
): number[] {
  const ticks: number[] = [];

  const start = new Date(min);

  start.setMinutes(0, 0, 0);

  const remainder =
    start.getHours() % hours;

  if (remainder !== 0) {
    start.setHours(
      start.getHours() + (hours - remainder)
    );
  }

  let cursor = start.getTime();

  while (cursor <= max) {
    if (cursor >= min) {
      ticks.push(cursor);
    }

    const nextDate = new Date(cursor);

    nextDate.setHours(
      nextDate.getHours() + hours
    );

    const next = nextDate.getTime();

    if (next <= cursor) {
      break;
    }

    cursor = next;
  }

  return ticks;
}

function generateLocalDayTicks(
  min: number,
  max: number,
  everyDays: number
): number[] {
  const ticks: number[] = [];

  const start = new Date(min);

  start.setHours(0, 0, 0, 0);

  while (start.getTime() < min) {
    start.setDate(
      start.getDate() + everyDays
    );
  }

  let cursor = start.getTime();

  while (cursor <= max) {
    if (cursor >= min) {
      ticks.push(cursor);
    }

    const nextDate = new Date(cursor);

    nextDate.setDate(
      nextDate.getDate() + everyDays
    );

    const next = nextDate.getTime();

    if (next <= cursor) {
      break;
    }

    cursor = next;
  }

  return ticks;
}

function generateLocalMonthTicks(
  min: number,
  max: number
): number[] {
  const ticks: number[] = [];

  const start = new Date(min);

  start.setDate(1);
  start.setHours(0, 0, 0, 0);

  if (start.getTime() < min) {
    start.setMonth(
      start.getMonth() + 1
    );
  }

  let cursor = start.getTime();

  while (cursor <= max) {
    if (cursor >= min) {
      ticks.push(cursor);
    }

    const nextDate = new Date(cursor);

    nextDate.setMonth(
      nextDate.getMonth() + 1
    );

    const next = nextDate.getTime();

    if (next <= cursor) {
      break;
    }

    cursor = next;
  }

  return ticks;
}

function getXAxisTicks(
  points: ChartPoint[],
  totalDays: number
): number[] {
  if (!points.length) {
    return [];
  }

  const min = points[0].t;
  const max = points[points.length - 1].t;

  if (
    !Number.isFinite(min) ||
    !Number.isFinite(max) ||
    min >= max
  ) {
    return [min];
  }

  if (totalDays <= 1) {
    return generateLocalTimeTicks(
      min,
      max,
      4
    );
  }

  if (totalDays <= 3) {
    return generateLocalTimeTicks(
      min,
      max,
      6
    );
  }

  if (totalDays <= 14) {
    return generateLocalDayTicks(
      min,
      max,
      2
    );
  }

  if (totalDays <= 90) {
    return generateLocalDayTicks(
      min,
      max,
      7
    );
  }

  if (totalDays <= 180) {
    return generateLocalDayTicks(
      min,
      max,
      14
    );
  }

  return generateLocalMonthTicks(
    min,
    max
  );
}

function formatPairValue(value: number, quote: Coin) {
  return `${formatRatio(value)} ${COIN_META[quote].symbol}`;
}

function formatSignedPairValue(value: number, quote: Coin) {
  return `${value >= 0 ? "+" : "−"}${formatPairValue(Math.abs(value), quote)}`;
}

// Both chart series represent the same ratio. Show only one readout.
type RatioEntry = {
  dataKey?: string | number;
  value?: number | string | null;
  payload?: { t?: number | string; price?: number | string };
};

function ComparisonTooltip({
  active,
  payload,
  label,
  base,
  quote,
  startingPrice,
}: {
  active?: boolean;
  payload?: readonly RatioEntry[];
  label?: number | string;
  base: Coin;
  quote: Coin;
  startingPrice: number | null;
}) {
  if (!active || !payload?.length) return null;

  const point = payload.find((entry) => entry.dataKey === "price") ?? payload[0];
  const price = Number(point?.payload?.price ?? point?.value);
  const timestamp = Number(point?.payload?.t ?? label);
  if (!Number.isFinite(price) || !Number.isFinite(timestamp)) return null;

  const date = new Date(timestamp);
  const baseline = startingPrice !== null && Number.isFinite(startingPrice) && startingPrice > 0
    ? startingPrice
    : null;
  const difference = baseline === null ? null : price - baseline;
  const changePercent = baseline === null ? null : ((price - baseline) / baseline) * 100;

  return (
    <div className={styles.tooltip} role="status">
      <div className="text-[11px] font-medium text-muted-foreground">
        {date.toLocaleString(undefined, {
          month: "short", day: "numeric", year: "numeric",
          hour: "numeric", minute: "2-digit",
        })}
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <span className="text-[11px] text-muted-foreground">{COIN_META[base].symbol}/{COIN_META[quote].symbol}</span>
        <strong className="text-sm font-bold tabular-nums text-right break-words">{formatPairValue(price, quote)}</strong>
      </div>
      {difference !== null && changePercent !== null && (
        <div className="mt-2 flex items-start justify-between gap-2 border-t border-border/60 pt-2">
          <span className="text-[11px] leading-4 text-muted-foreground">Since range start</span>
          <div className={`text-right text-[11px] font-semibold tabular-nums ${difference < 0 ? "negative" : "positive"}`}>
            <div>{formatSignedPairValue(difference, quote)}</div>
            <div>{formatPercent(changePercent)}</div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CryptoComparisonChart({
  initialBase = "ethereum",
  initialQuote = "bitcoin",
  className = "",
}: {
  initialBase?: Coin;
  initialQuote?: Coin;
  className?: string;
}) {
  const { user } = useAuth();
  const [base, setBase] =
    React.useState<Coin>(
      initialBase
    );

  const [quote, setQuote] =
    React.useState<Coin>(
      initialQuote
    );

  const [range, setRange] =
    React.useState("3");

  const [displayMode, setDisplayMode] = React.useState<"area" | "line">("area");
  const [justUpdated, setJustUpdated] = React.useState(false);
  const updateTimer = React.useRef<number | null>(null);

  React.useEffect(() => () => {
    if (updateTimer.current !== null) window.clearTimeout(updateTimer.current);
  }, []);

  const selected =
    RANGES.find(
      (r) => r.value === range
    ) ?? RANGES[0];

  const [isSwapping, setIsSwapping] =
    React.useState(false);

  const baseMeta =
    COIN_META[base];

  const quoteMeta =
    COIN_META[quote];


  const url =
    `/api/crypto/compare` +
    `?base=${base}` +
    `&quote=${quote}` +
    `&days=${selected.value}`;

  const { data, error, isLoading, isValidating } =
    useSWR<any>(
      user ? [url, user.uid] : null,
      ([path]: [string, string]) =>
        fetch(clientApiUrl(path)).then((r) => {
          if (!r.ok) throw new Error("Market comparison unavailable");
          return r.json();
        }),
      {
        refreshInterval: 60_000,
        dedupingInterval: 40_000,
        revalidateOnFocus: false,
        // Avoid showing a previous pair or range under newly selected controls.
        keepPreviousData: false,
        onSuccess: () => {
          setJustUpdated(true);
          if (updateTimer.current !== null) window.clearTimeout(updateTimer.current);
          updateTimer.current = window.setTimeout(() => setJustUpdated(false), 1500);
        },
      }
    );

  const chartData = React.useMemo<ChartPoint[]>(() =>
    Array.isArray(data?.prices)
      ? data.prices
          .map((p: any) => ({
            t: Number(p.t),
            price: Number(p.price),
          }))
          .filter(
            (p: ChartPoint) =>
              Number.isFinite(p.t) &&
              Number.isFinite(p.price) &&
              p.price > 0
          )
          .sort(
            (a: ChartPoint, b: ChartPoint) =>
              a.t - b.t
          )
      : [], [data]);

  const latestPrice =
    chartData.length > 0
      ? chartData[
          chartData.length - 1
        ].price
      : null;

  const {
    change,
    percent,
  } = getChange(chartData);

  const isPositive =
    percent >= 0;

  const firstPrice = chartData.length ? chartData[0].price : null;
  const rangeExtremes = React.useMemo(() => {
    if (!chartData.length) return null;
    let low = Infinity;
    let high = -Infinity;
    for (const { price } of chartData) {
      low = Math.min(low, price);
      high = Math.max(high, price);
    }
    return { low, high };
  }, [chartData]);

  const xAxisTicks =
    React.useMemo(
      () =>
        getXAxisTicks(
          chartData,
          selected.days
        ),
      [
        chartData,
        selected.days,
      ]
    );

  const swapPair = () => {
    if (isSwapping) {
      return;
    }

    setIsSwapping(true);

    setBase(quote);
    setQuote(base);

    window.setTimeout(() => {
      setIsSwapping(false);
    }, 150);
  };

  return (
    <HistoryChart
      className={className}
      identity={<div className={styles.pairMarks}><AssetMark asset={base} size={34} /><AssetMark asset={quote} size={30} /></div>}
      title={`${baseMeta.symbol} / ${quoteMeta.symbol}`}
      subtitle={`${baseMeta.name} priced in ${quoteMeta.name}`}
      priceLabel="RANGE CLOSE / RATIO"
      price={latestPrice === null ? "—" : formatPairValue(latestPrice, quote)}
      change={chartData.length > 1 ? formatSignedPairValue(change, quote) : null}
      changePercent={chartData.length > 1 ? formatPercent(percent) : null}
      positive={isPositive}
      ranges={RANGES} range={range} onRangeChange={setRange}
      displayMode={displayMode} onDisplayModeChange={setDisplayMode}
      pairControls={<>
        <label className={styles.pairField}>
          <span>Base asset</span>
          <select aria-label="Base asset" value={base} onChange={event => setBase(event.target.value as Coin)}>
            {(Object.keys(COIN_META) as Coin[]).map(coin => <option key={coin} value={coin} disabled={coin === quote}>{COIN_META[coin].symbol} — {COIN_META[coin].name}</option>)}
          </select>
        </label>
        <button type="button" className={styles.swap} onClick={swapPair} disabled={isSwapping} aria-label="Swap comparison pair" title="Swap pair">⇄</button>
        <label className={styles.pairField}>
          <span>Quote asset</span>
          <select aria-label="Quote asset" value={quote} onChange={event => setQuote(event.target.value as Coin)}>
            {(Object.keys(COIN_META) as Coin[]).map(coin => <option key={coin} value={coin} disabled={coin === base}>{COIN_META[coin].symbol} — {COIN_META[coin].name}</option>)}
          </select>
        </label>
      </>}
      points={chartData} ticks={xAxisTicks}
      formatTime={value => formatXAxis(value, selected.days)} formatAxis={formatRatio} axisWidth={88}
      tooltip={<ComparisonTooltip base={base} quote={quote} startingPrice={firstPrice} />}
      low={rangeExtremes ? formatPairValue(rangeExtremes.low, quote) : null}
      high={rangeExtremes ? formatPairValue(rangeExtremes.high, quote) : null}
      loading={isLoading} refreshing={isValidating} updated={justUpdated} error={Boolean(error)}
      errorMessage="Unable to load comparison data."
    />
  );
}
