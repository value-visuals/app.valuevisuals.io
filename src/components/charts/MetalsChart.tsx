"use client";
import { authenticatedFetch } from "@/lib/auth/authenticatedFetch";
// src/components/charts/MetalsChart.tsx



import React from "react";
import useSWR from "swr";
import { useCurrency } from "@/components/Currency";
import {
  filterChartPointsByWindow,
  parseChartTimestamp,
} from "@/lib/market/chartWindow";
import HistoryChart from "./HistoryChart";
import AssetMark from "@/components/market/AssetMark";
import AssetPriceTooltip from "./AssetPriceTooltip";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type Metal = "gold" | "silver" | "platinum" | "palladium";

type ChartPoint = {
  t: number;
  price: number;
};

/* -------------------------------------------------------------------------- */
/* Metadata                                                                   */
/* -------------------------------------------------------------------------- */

const METAL_META: Record<
  Metal,
  { name: string; color: string; symbol: "XAU" | "XAG" | "XPT" | "XPD" }
> = {
  gold: { name: "Gold", color: "#c99d35", symbol: "XAU" },
  silver: { name: "Silver", color: "#93a3b3", symbol: "XAG" },
  platinum: { name: "Platinum", color: "#E5E4E2", symbol: "XPT" },
  palladium: { name: "Palladium", color: "#B0C4DE", symbol: "XPD" },
};

/* -------------------------------------------------------------------------- */
/* Ranges                                                                     */
/* -------------------------------------------------------------------------- */

const RANGES = [
  { label: "1D", value: "1d", days: 1 },
  { label: "2D", value: "2d", days: 2 },
  { label: "3D", value: "3d", days: 3 },
  { label: "1W", value: "7d", days: 7 },
  { label: "2W", value: "14d", days: 14 },
  { label: "1M", value: "30d", days: 30 },
  { label: "2M", value: "60d", days: 60 },
  { label: "3M", value: "90d", days: 90 },
  { label: "6M", value: "180d", days: 180 },
  { label: "1Y", value: "365d", days: 365 },
];

/* -------------------------------------------------------------------------- */
/* Data helpers                                                               */
/* -------------------------------------------------------------------------- */

function toChartData(payload: any): ChartPoint[] {
  const source = Array.isArray(payload?.points)
    ? payload.points
    : Array.isArray(payload?.prices)
      ? payload.prices
      : Array.isArray(payload?.candles)
        ? payload.candles
        : [];

  if (!Array.isArray(source)) return [];

  const out = source
    .map((row: any): ChartPoint | null => {
      if (Array.isArray(row)) {
        const t = parseChartTimestamp(row[0]);
        const price = Number(row.length >= 5 ? row[4] : row[1]);

        if (!Number.isFinite(t) || !Number.isFinite(price)) return null;

        return { t, price };
      }

      if (row && typeof row === "object") {
        const t = parseChartTimestamp(
          row.t ?? row.time ?? row.timestamp ?? row.datetime ?? row[0]
        );

        const price = Number(
          row.p ?? row.price ?? row.value ?? row.c ?? row.close ?? row[1]
        );

        if (!Number.isFinite(t) || !Number.isFinite(price)) return null;

        return { t, price };
      }

      return null;
    })
    .filter((point): point is ChartPoint => point !== null);

  out.sort((a, b) => a.t - b.t);
  return out;
}

/* -------------------------------------------------------------------------- */
/* Formatting                                                                 */
/* -------------------------------------------------------------------------- */

function formatMoney(n: number, currency: string) {
  const value = Number(n);
  if (!Number.isFinite(value)) return "";

  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatFullMoney(n: number, currency: string) {
  const value = Number(n);
  if (!Number.isFinite(value)) return "";

  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatXAxis(ts: number, totalDays: number) {
  const date = new Date(ts);
  if (!Number.isFinite(date.getTime())) return "";

  if (totalDays <= 1) {
    return date.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
  }

  if (totalDays <= 3) {
    return date.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  }

  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function formatPercent(value: number) {
  if (!Number.isFinite(value)) return "0.00%";
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}%`;
}

function getChange(data: ChartPoint[]) {
  if (data.length < 2) return { change: 0, percent: 0 };

  const first = data[0].price;
  const last = data[data.length - 1].price;

  if (!Number.isFinite(first) || !Number.isFinite(last) || first === 0) {
    return { change: 0, percent: 0 };
  }

  const change = last - first;
  return { change, percent: (change / first) * 100 };
}

/* -------------------------------------------------------------------------- */
/* X-axis ticks                                                               */
/* -------------------------------------------------------------------------- */

function generateLocalTimeTicks(min: number, max: number, hours: number): number[] {
  const ticks: number[] = [];
  const start = new Date(min);

  start.setMinutes(0, 0, 0);

  const remainder = start.getHours() % hours;

  if (remainder !== 0) {
    start.setHours(start.getHours() + (hours - remainder));
  }

  let cursor = start.getTime();

  while (cursor <= max) {
    if (cursor >= min) ticks.push(cursor);

    const nextDate = new Date(cursor);
    nextDate.setHours(nextDate.getHours() + hours);

    const next = nextDate.getTime();
    if (next <= cursor) break;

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
    start.setDate(start.getDate() + everyDays);
  }

  let cursor = start.getTime();

  while (cursor <= max) {
    if (cursor >= min) ticks.push(cursor);

    const nextDate = new Date(cursor);
    nextDate.setDate(nextDate.getDate() + everyDays);

    const next = nextDate.getTime();
    if (next <= cursor) break;

    cursor = next;
  }

  return ticks;
}

function generateLocalMonthTicks(min: number, max: number): number[] {
  const ticks: number[] = [];
  const start = new Date(min);

  start.setDate(1);
  start.setHours(0, 0, 0, 0);

  if (start.getTime() < min) {
    start.setMonth(start.getMonth() + 1);
  }

  let cursor = start.getTime();

  while (cursor <= max) {
    if (cursor >= min) ticks.push(cursor);

    const nextDate = new Date(cursor);
    nextDate.setMonth(nextDate.getMonth() + 1);

    const next = nextDate.getTime();
    if (next <= cursor) break;

    cursor = next;
  }

  return ticks;
}

function getXAxisTicks(points: ChartPoint[], totalDays: number): number[] {
  if (!points.length) return [];

  const min = points[0].t;
  const max = points[points.length - 1].t;

  if (!Number.isFinite(min) || !Number.isFinite(max) || min >= max) {
    return [min];
  }

  if (totalDays <= 1) return generateLocalTimeTicks(min, max, 4);
  if (totalDays <= 3) return generateLocalTimeTicks(min, max, 6);
  if (totalDays <= 14) return generateLocalDayTicks(min, max, 2);
  if (totalDays <= 90) return generateLocalDayTicks(min, max, 7);
  if (totalDays <= 180) return generateLocalDayTicks(min, max, 14);

  return generateLocalMonthTicks(min, max);
}

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export default function MetalsChart({
  metal,
  className = "",
}: {
  metal: Metal;
  className?: string;
}) {
  const meta = METAL_META[metal];

  const [range, setRange] = React.useState<string>("1d");
  const [justUpdated, setJustUpdated] = React.useState(false);
  const [displayMode, setDisplayMode] = React.useState<"area" | "line">("area");

  const selected = RANGES.find((item) => item.value === range) ?? RANGES[0];
  const { currency } = useCurrency();

  /* ------------------------------------------------------------------------ */
  /* Currency                                                                  */
  /* ------------------------------------------------------------------------ */

  const normalizedCurrency = ["USD", "EUR", "GBP"].includes(
    String(currency).toUpperCase()
  )
    ? String(currency).toUpperCase()
    : "USD";

  /* ------------------------------------------------------------------------ */
  /* API URL                                                                   */
  /* ------------------------------------------------------------------------ */

  const url =
    `/api/metals/chart` +
    `?metal=${encodeURIComponent(metal)}` +
    `&symbol=${encodeURIComponent(`${meta.symbol}/${normalizedCurrency}`)}` +
    `&range=${encodeURIComponent(range)}` +
    `&days=${selected.days}` +
    `&currency=${encodeURIComponent(normalizedCurrency)}`;

  /* ------------------------------------------------------------------------ */
  /* SWR                                                                       */
  /* ------------------------------------------------------------------------ */

  const { data, isLoading, isValidating, error } = useSWR<any>(
    url,
    async (requestUrl) => {
      const response = await authenticatedFetch(requestUrl, {
        cache: "no-store",
        
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error || `Request failed: ${response.status}`);
      }

      return response.json();
    },
    {
      refreshInterval: 60_000,
      revalidateOnFocus: false,
      onSuccess: () => {
        setJustUpdated(true);
        window.setTimeout(() => setJustUpdated(false), 1500);
      },
    }
  );

  /* ------------------------------------------------------------------------ */
  /* Chart data                                                                */
  /* ------------------------------------------------------------------------ */

  const rawChartData = React.useMemo(() => toChartData(data), [data]);

  const chartData = React.useMemo(
    () => filterChartPointsByWindow(rawChartData, range),
    [rawChartData, range]
  );

  /* ------------------------------------------------------------------------ */
  /* Derived values                                                            */
  /* ------------------------------------------------------------------------ */

  const latestPrice = chartData.length > 0 ? chartData[chartData.length - 1].price : null;
  const { change, percent } = getChange(chartData);
  const isPositive = percent >= 0;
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

  const xAxisTicks = React.useMemo(
    () => getXAxisTicks(chartData, selected.days),
    [chartData, selected.days]
  );

  /* ------------------------------------------------------------------------ */
  /* Render                                                                    */
  /* ------------------------------------------------------------------------ */

  return (
    <HistoryChart
      className={className}
      identity={metal === "gold" || metal === "silver" ? <AssetMark asset={metal} size={36} /> : <span className="market-asset-icon" style={{ width: 36, height: 36 }}>{meta.symbol}</span>}
      title={`${meta.name} price history`}
      subtitle={`${meta.symbol} / ${normalizedCurrency} · Per troy ounce`}
      priceLabel="RANGE CLOSE"
      price={latestPrice === null ? "—" : formatFullMoney(latestPrice, normalizedCurrency)}
      change={chartData.length > 1 ? `${isPositive ? "+" : ""}${formatFullMoney(change, normalizedCurrency)}` : null}
      changePercent={chartData.length > 1 ? formatPercent(percent) : null}
      positive={isPositive}
      ranges={RANGES} range={range} onRangeChange={setRange}
      displayMode={displayMode} onDisplayModeChange={setDisplayMode}
      points={chartData} ticks={xAxisTicks}
      formatTime={value => formatXAxis(value, selected.days)}
      formatAxis={value => formatMoney(value, normalizedCurrency)}
      tooltip={<AssetPriceTooltip currency={normalizedCurrency} startingPrice={firstPrice} />}
      low={rangeExtremes ? formatFullMoney(rangeExtremes.low, normalizedCurrency) : null}
      high={rangeExtremes ? formatFullMoney(rangeExtremes.high, normalizedCurrency) : null}
      loading={isLoading} refreshing={isValidating} updated={justUpdated} error={Boolean(error)}
      errorMessage="Unable to load chart data."
    />
  );
}
