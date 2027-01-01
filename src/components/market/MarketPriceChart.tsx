"use client";

import { useEffect, useMemo } from "react";
import useSWR from "swr";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { clientApiUrl } from "@/lib/clientApiUrl";
import { CHART_REFRESH_MS, formatChartAxis, formatChartTimestamp } from "@/lib/market/chartTime";
import { filterChartPointsByWindow, parseChartTimestamp } from "@/lib/market/chartWindow";
import type { MarketQuoteCurrency, MarketAssetId } from "@/lib/market/publicMarketTypes";

type Point = {
  time: number;
  price: number;
};

const ranges = [
  { label: "24H", days: "1" },
  { label: "7D", days: "7" },
  { label: "30D", days: "30" },
  { label: "90D", days: "90" },
] as const;

export type ChartRangeDays = (typeof ranges)[number]["days"];

export type ChartPerformance = {
  asset: MarketAssetId;
  currency: MarketQuoteCurrency;
  days: ChartRangeDays;
  change: number | null;
};

function normalizePoints(
  payload: unknown,
  metal: boolean,
  range: string
): Point[] {
  const result =
    payload && typeof payload === "object"
      ? payload as Record<string, unknown>
      : {};

  const raw = [
    result.points,
    result.prices,
    result.candles,
  ].find(Array.isArray);

  if (!Array.isArray(raw)) return [];

  const values = raw
    .map((row: unknown): Point | null => {
      const item =
        row && typeof row === "object"
          ? row as Record<string, unknown>
          : {};

      const timeRaw = Array.isArray(row)
        ? row[0]
        : item.time ?? item.t ?? item.timestamp ?? item.datetime;

      const priceRaw = Array.isArray(row)
        ? metal
          ? row[4] ?? row[1]
          : row[1]
        : item.price ?? item.p ?? item.c ?? item.close ?? item.value;

      const time = parseChartTimestamp(timeRaw);
      const price = Number(priceRaw);

      return Number.isFinite(time) &&
        time > 0 &&
        Number.isFinite(price) &&
        price > 0
        ? { time, price }
        : null;
    })
    .filter((item: Point | null): item is Point => item !== null)
    .sort((a: Point, b: Point) => a.time - b.time);

  const distinct = values.filter(
    (point: Point, index: number) =>
      index === 0 || point.time !== values[index - 1].time
  );

  if (!metal) return distinct;

  return filterChartPointsByWindow(
    distinct.map(point => ({
      t: point.time,
      price: point.price,
    })),
    `${range}d`
  ).map(point => ({
    time: point.t,
    price: point.price,
  }));
}

export default function MarketPriceChart({
  asset,
  currency,
  days,
  onRangeChange,
  onPerformanceChange,
}: {
  asset: MarketAssetId;
  currency: MarketQuoteCurrency;
  days: ChartRangeDays;
  onRangeChange: (days: ChartRangeDays) => void;
  onPerformanceChange: (value: ChartPerformance) => void;
}) {
  const isMetal = asset === "gold" || asset === "silver";

  const url =
    `/api/public/chart?asset=${asset}&currency=${currency}&days=${days}`;

  const { data, error, isLoading, isValidating } = useSWR(
    url,
    async (path: string) => {
      const response = await fetch(clientApiUrl(path), {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Price history is temporarily unavailable.");
      }

      return response.json();
    },
    {
      refreshInterval: CHART_REFRESH_MS,
      revalidateOnFocus: true,
      revalidateOnReconnect: true,
      keepPreviousData: false,
    }
  );

  const points = useMemo(
    () => normalizePoints(data, isMetal, days),
    [data, isMetal, days]
  );

  useEffect(() => {
    const first = points[0]?.price;
    const last = points.at(-1)?.price;

    onPerformanceChange({
      asset,
      currency,
      days,
      change:
        points.length >= 2 &&
        first != null &&
        first > 0 &&
        last != null
          ? ((last / first) - 1) * 100
          : null,
    });
  }, [points, asset, currency, days, onPerformanceChange]);

  const first = points[0]?.price ?? 0;
  const last = points[points.length - 1]?.price ?? 0;
  const up = last >= first;
  const gradient = "vv-detail-chart-gradient";

  const chartPoints = useMemo(
    () => points.filter(
      point =>
        Number.isFinite(point.time) &&
        Number.isFinite(point.price)
    ),
    [points]
  );

  const formatPrice = (value: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits:
        value >= 100 ? 0 : value >= 1 ? 2 : 5,
    }).format(value);

  return (
    <div className="vv-chart-wrapper">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <p className="text-xs text-muted-foreground">
            Price performance
          </p>

          <p className="text-sm font-semibold">
            {`${ranges.find(r => r.days === days)?.label} price history`}
          </p>
        </div>

        <div className="vv-range-controls" aria-label="Chart range">
          {ranges.map(range => (
            <button
              type="button"
              key={range.days}
              aria-pressed={days === range.days}
              onClick={() => onRangeChange(range.days)}
              className={days === range.days ? "active" : ""}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      <div className="h-[240px] sm:h-[275px] w-full min-w-0">
        {isLoading && !chartPoints.length ? (
          <div className="vv-chart-empty animate-pulse" role="status">
            Loading historical prices…
          </div>
        ) : chartPoints.length < 2 ? (
          <div role="status" className="vv-chart-empty">
            {error
              ? "Chart feed temporarily unavailable."
              : "No real historical prices available for this range."}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartPoints}
              margin={{ top: 8, right: 2, left: -21, bottom: 0 }}
            >
              <defs>
                <linearGradient
                  id={gradient}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor={up ? "#667a90" : "#ea747b"}
                    stopOpacity={0.24}
                  />

                  <stop
                    offset="100%"
                    stopColor={up ? "#667a90" : "#ea747b"}
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>

              <CartesianGrid
                stroke="var(--chart-grid)"
                strokeDasharray="3 6"
                vertical={false}
              />

              <XAxis
                dataKey="time"
                type="number"
                domain={["dataMin", "dataMax"]}
                tickFormatter={value =>
                  formatChartAxis(Number(value), Number(days))
                }
                tick={{
                  fontSize: 11,
                  fill: "var(--muted-foreground)",
                }}
                tickLine={false}
                axisLine={false}
                minTickGap={28}
              />

              <YAxis
                domain={["auto", "auto"]}
                tickFormatter={value =>
                  Number(value) >= 1_000
                    ? `${(Number(value) / 1_000).toFixed(0)}k`
                    : Number(value).toFixed(0)
                }
                tick={{
                  fontSize: 11,
                  fill: "var(--muted-foreground)",
                }}
                tickLine={false}
                axisLine={false}
              />

              <Tooltip
                contentStyle={{
                  background: "var(--card)",
                  border: "1px solid var(--border)",
                  borderRadius: 12,
                  color: "var(--foreground)",
                  fontSize: 12,
                }}
                labelFormatter={value =>
                  formatChartTimestamp(Number(value))
                }
                formatter={value => [
                  formatPrice(Number(value)),
                  "Price",
                ]}
              />

              <Area
                type="monotone"
                dataKey="price"
                stroke={up ? "#667a90" : "#ea747b"}
                strokeWidth={2.5}
                fill={`url(#${gradient})`}
                dot={false}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {points.length > 0 && (
        <p className="mt-2 text-xs text-muted-foreground" role="status">
          Last observation: {formatChartTimestamp(points.at(-1)!.time)}
          {error
            ? " · Refresh unavailable"
            : isValidating
              ? " · Updating…"
              : ""}
        </p>
      )}
    </div>
  );
}