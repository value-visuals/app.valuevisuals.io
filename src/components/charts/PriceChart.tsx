"use client";
import { authenticatedFetch } from "@/lib/auth/authenticatedFetch";

import React from "react";
import useSWR from "swr";
import { useCurrency } from "@/components/Currency";

import HistoryChart from "./HistoryChart";
import AssetMark from "@/components/market/AssetMark";
import AssetPriceTooltip from "./AssetPriceTooltip";

/* =========================================================
 * Types
 * ======================================================= */

type ChartPoint = {
  t: number;
  price: number;
};

type ChartCandle =
  | number[]
  | {
      time?: number | string;
      t?: number | string;
      timestamp?: number | string;

      close?: number | string;
      c?: number | string;
      price?: number | string;

      open?: number | string;
      o?: number | string;

      high?: number | string;
      h?: number | string;

      low?: number | string;
      l?: number | string;
    };

type CryptoChartResponse = {
  symbol?: string;
  currency?: string;
  interval?: string;
  range?: string;
  days?: number;

  candles?: ChartCandle[];
  prices?: [number, number][];

  provider?: string;
  convertedFrom?: string;
  updatedAt?: string | number;

  error?: string;
  detail?: string;

  [key: string]: unknown;
};

/* =========================================================
 * Coin metadata
 * ======================================================= */

const COIN_META: Record<
  "bitcoin" | "ethereum" | "monero",
  {
    name: string;
    color: string;
    logo: string;
    symbol: "BTC" | "ETH" | "XMR";
  }
> = {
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

/* =========================================================
 * Ranges
 * ======================================================= */

const RANGES = [
  {
    label: "1D",
    value: "1d",
    days: 1,
  },
  {
    label: "2D",
    value: "2d",
    days: 2,
  },
  {
    label: "3D",
    value: "3d",
    days: 3,
  },
  {
    label: "1W",
    value: "7d",
    days: 7,
  },
  {
    label: "2W",
    value: "14d",
    days: 14,
  },
  {
    label: "1M",
    value: "30d",
    days: 30,
  },
  {
    label: "2M",
    value: "60d",
    days: 60,
  },
  {
    label: "3M",
    value: "90d",
    days: 90,
  },
  {
    label: "6M",
    value: "180d",
    days: 180,
  },
  {
    label: "1Y",
    value: "365d",
    days: 365,
  },
];

/* =========================================================
 * Timestamp normalization
 *
 * Backend data can arrive in:
 *
 *   seconds
 *   milliseconds
 * ======================================================= */

function normalizeTimestamp(
  value: unknown
): number {
  const n = Number(value);

  if (!Number.isFinite(n)) {
    return NaN;
  }

  /*
   * Unix seconds are currently ~1.7 billion.
   * Unix milliseconds are ~1.7 trillion.
   */
  if (n > 0 && n < 100_000_000_000) {
    return n * 1000;
  }

  return n;
}

/* =========================================================
 * Chart response → chart points
 * ======================================================= */

function toChartData(
  payload: CryptoChartResponse | undefined
): ChartPoint[] {
  if (!payload) {
    return [];
  }

  /*
   * -------------------------------------------------------
   * Format 1:
   *
   * {
   *   prices: [
   *     [timestamp, price],
   *     ...
   *   ]
   * }
   * -------------------------------------------------------
   */

  if (Array.isArray(payload.prices)) {
    return payload.prices
      .map((point) => {
        if (
          !Array.isArray(point) ||
          point.length < 2
        ) {
          return null;
        }

        const t =
          normalizeTimestamp(point[0]);

        const price =
          Number(point[1]);

        if (
          !Number.isFinite(t) ||
          !Number.isFinite(price)
        ) {
          return null;
        }

        return {
          t,
          price,
        };
      })
      .filter(
        (
          point
        ): point is ChartPoint =>
          point !== null
      );
  }

  /*
   * -------------------------------------------------------
   * Format 2:
   *
   * candles: [
   *   {
   *     timestamp,
   *     open,
   *     high,
   *     low,
   *     close
   *   }
   * ]
   *
   * Also supports aliases:
   *
   * t / time
   * c / close
   * -------------------------------------------------------
   */

  if (!Array.isArray(payload.candles)) {
    return [];
  }

  return payload.candles
    .map(
      (
        candle
      ): ChartPoint | null => {
        /*
         * -------------------------------------------------
         * Array candle
         *
         * [timestamp, close]
         *
         * OR standard OHLC:
         *
         * [timestamp, open, high, low, close]
         * -------------------------------------------------
         */

        if (Array.isArray(candle)) {
          if (candle.length < 2) {
            return null;
          }

          const t =
            normalizeTimestamp(candle[0]);

          let price: number;

          if (candle.length >= 5) {
            price =
              Number(candle[4]);
          } else {
            price =
              Number(candle[1]);
          }

          if (
            !Number.isFinite(t) ||
            !Number.isFinite(price)
          ) {
            return null;
          }

          return {
            t,
            price,
          };
        }

        /*
         * -------------------------------------------------
         * Object candle
         * -------------------------------------------------
         */

        const t =
          normalizeTimestamp(
            candle.time ??
              candle.t ??
              candle.timestamp
          );

        const price =
          Number(
            candle.close ??
              candle.c ??
              candle.price ??
              candle.o
          );

        if (
          !Number.isFinite(t) ||
          !Number.isFinite(price)
        ) {
          return null;
        }

        return {
          t,
          price,
        };
      }
    )
    .filter(
      (
        point
      ): point is ChartPoint =>
        point !== null
    );
}

/* =========================================================
 * Formatting
 * ======================================================= */

function formatMoney(
  n: number,
  currency: string
) {
  const v = Number(n);

  if (!Number.isFinite(v)) {
    return "";
  }

  try {
    return new Intl.NumberFormat(
      undefined,
      {
        style: "currency",
        currency,
        notation: "compact",
        maximumFractionDigits: 2,
      }
    ).format(v);
  } catch {
    return String(v);
  }
}

function formatFullMoney(
  n: number,
  currency: string
) {
  const v = Number(n);

  if (!Number.isFinite(v)) {
    return "";
  }

  try {
    return new Intl.NumberFormat(
      undefined,
      {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }
    ).format(v);
  } catch {
    return String(v);
  }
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
    return d.toLocaleTimeString(
      undefined,
      {
        hour: "numeric",
        minute: "2-digit",
      }
    );
  }

  if (totalDays <= 3) {
    return d.toLocaleString(
      undefined,
      {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }
    );
  }

  return d.toLocaleDateString(
    undefined,
    {
      month: "short",
      day: "numeric",
    }
  );
}

function formatPercent(
  value: number
) {
  if (!Number.isFinite(value)) {
    return "0.00%";
  }

  return `${
    value >= 0 ? "+" : ""
  }${value.toFixed(2)}%`;
}

/* =========================================================
 * Change calculation
 * ======================================================= */

function getChange(
  data: ChartPoint[]
) {
  if (data.length < 2) {
    return {
      change: 0,
      percent: 0,
    };
  }

  const first =
    data[0].price;

  const last =
    data[data.length - 1].price;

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

  const change =
    last - first;

  const percent =
    (change / first) * 100;

  return {
    change,
    percent,
  };
}

/* =========================================================
 * X-axis tick generation
 * ======================================================= */

function generateLocalTimeTicks(
  min: number,
  max: number,
  hours: number
): number[] {
  const ticks: number[] = [];

  const start =
    new Date(min);

  start.setMinutes(
    0,
    0,
    0
  );

  const remainder =
    start.getHours() % hours;

  if (remainder !== 0) {
    start.setHours(
      start.getHours() +
        (hours - remainder)
    );
  }

  let cursor =
    start.getTime();

  while (cursor <= max) {
    if (cursor >= min) {
      ticks.push(cursor);
    }

    const nextDate =
      new Date(cursor);

    nextDate.setHours(
      nextDate.getHours() +
        hours
    );

    const next =
      nextDate.getTime();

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

  const start =
    new Date(min);

  start.setHours(
    0,
    0,
    0,
    0
  );

  while (
    start.getTime() < min
  ) {
    start.setDate(
      start.getDate() +
        everyDays
    );
  }

  let cursor =
    start.getTime();

  while (cursor <= max) {
    if (cursor >= min) {
      ticks.push(cursor);
    }

    const nextDate =
      new Date(cursor);

    nextDate.setDate(
      nextDate.getDate() +
        everyDays
    );

    const next =
      nextDate.getTime();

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

  const start =
    new Date(min);

  start.setDate(1);
  start.setHours(
    0,
    0,
    0,
    0
  );

  if (
    start.getTime() < min
  ) {
    start.setMonth(
      start.getMonth() + 1
    );
  }

  let cursor =
    start.getTime();

  while (cursor <= max) {
    if (cursor >= min) {
      ticks.push(cursor);
    }

    const nextDate =
      new Date(cursor);

    nextDate.setMonth(
      nextDate.getMonth() + 1
    );

    const next =
      nextDate.getTime();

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

  const min =
    points[0].t;

  const max =
    points[
      points.length - 1
    ].t;

  if (
    !Number.isFinite(min) ||
    !Number.isFinite(max) ||
    min >= max
  ) {
    return [min];
  }

  /*
   * 1D:
   * every 4 hours
   */
  if (totalDays <= 1) {
    return generateLocalTimeTicks(
      min,
      max,
      4
    );
  }

  /*
   * 2D / 3D:
   * every 6 hours
   */
  if (totalDays <= 3) {
    return generateLocalTimeTicks(
      min,
      max,
      6
    );
  }

  /*
   * 1W / 2W:
   * every 2 days
   */
  if (totalDays <= 14) {
    return generateLocalDayTicks(
      min,
      max,
      2
    );
  }

  /*
   * 1M / 2M / 3M:
   * every week
   */
  if (totalDays <= 90) {
    return generateLocalDayTicks(
      min,
      max,
      7
    );
  }

  /*
   * 6M:
   * every 2 weeks
   */
  if (totalDays <= 180) {
    return generateLocalDayTicks(
      min,
      max,
      14
    );
  }

  /*
   * 1Y:
   * monthly
   */
  return generateLocalMonthTicks(
    min,
    max
  );
}

/* =========================================================
 * SWR fetcher
 * ======================================================= */

async function fetchChart(
  url: string
): Promise<CryptoChartResponse> {
  const response =
    await authenticatedFetch(url, {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept:
          "application/json",
      },
    });

  const body =
    await response
      .json()
      .catch(() => ({}));

  /*
   * HTTP failure.
   */
  if (!response.ok) {
    const message =
      body?.error ||
      body?.detail ||
      `Chart request failed: ${response.status} ${response.statusText}`;

    throw new Error(message);
  }

  /*
   * The route returned HTTP 200,
   * but protect against an API-level
   * error payload anyway.
   */
  if (
    body &&
    typeof body === "object" &&
    typeof body.error === "string"
  ) {
    throw new Error(
      body.error
    );
  }

  return body as CryptoChartResponse;
}

/* =========================================================
 * Component
 * ======================================================= */

export default function PriceChart({
  coin,
  className = "",
}: {
  coin:
    | "bitcoin"
    | "ethereum"
    | "monero";

  className?: string;
}) {
  const meta =
    COIN_META[coin];

  const [
    range,
    setRange,
  ] = React.useState<string>(
    "1d"
  );

  const [
    justUpdated,
    setJustUpdated,
  ] = React.useState(false);

  const [displayMode, setDisplayMode] = React.useState<"area" | "line">("area");

  const selected =
    RANGES.find(
      (r) => r.value === range
    ) ?? RANGES[0];

  const { currency } =
    useCurrency();

  /*
   * IMPORTANT:
   *
   * Keep currency uppercase when
   * sending it to the backend.
   */
  const normalizedCurrency =
    String(currency).toUpperCase();

  /*
   * The frontend route accepts both
   * the old coin/days parameters and
   * the new symbol/range parameters.
   *
   * We send the complete request so
   * the route has everything it needs.
   */
  const url = React.useMemo(
    () =>
      `/api/crypto/chart` +
      `?symbol=${encodeURIComponent(
        meta.symbol
      )}` +
      `&range=${encodeURIComponent(
        range
      )}` +
      `&interval=auto` +
      `&currency=${encodeURIComponent(
        normalizedCurrency
      )}` +
      `&coin=${encodeURIComponent(
        coin
      )}` +
      `&days=${selected.days}`,
    [
      meta.symbol,
      range,
      normalizedCurrency,
      coin,
      selected.days,
    ]
  );

  const {
    data,
    error,
    isLoading,
    isValidating,
  } = useSWR<CryptoChartResponse>(
    url,
    fetchChart,
    {
      refreshInterval:
        60_000,

      revalidateOnFocus:
        false,

      // Do not display an old currency or range under newly selected controls.
      keepPreviousData:
        false,

      onSuccess: () => {
        setJustUpdated(
          true
        );

        window.setTimeout(
          () => {
            setJustUpdated(
              false
            );
          },
          1500
        );
      },
    }
  );

  /*
   * Convert API response into
   * the exact structure Recharts
   * expects.
   */
  const chartData =
    React.useMemo(() => {
      const points =
        toChartData(data);

      return points
        .filter(
          (point) =>
            Number.isFinite(
              point.t
            ) &&
            Number.isFinite(
              point.price
            ) &&
            point.price >= 0
        )
        .sort(
          (a, b) =>
            a.t - b.t
        );
    }, [data]);

  /*
   * Latest price.
   */
  const latestPrice =
    chartData.length > 0
      ? chartData[
          chartData.length - 1
        ].price
      : null;

  /*
   * Change.
   */
  const {
    change,
    percent,
  } =
    getChange(chartData);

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


  /*
   * X-axis ticks.
   */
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


  /*
   * Debug information is intentionally
   * only emitted when something is wrong.
   */
  React.useEffect(() => {
    if (error) {
      console.error(
        `[PriceChart:${meta.symbol}] chart request failed`,
        {
          url,
          error,
        }
      );

      return;
    }

    if (
      data &&
      chartData.length === 0
    ) {
      console.warn(
        `[PriceChart:${meta.symbol}] API returned successfully but no chart points were parsed`,
        {
          url,
          response: data,
        }
      );
    }
  }, [
    error,
    data,
    chartData.length,
    meta.symbol,
    url,
  ]);

  return (
    <HistoryChart
      className={className}
      identity={<AssetMark asset={coin} size={36} />}
      title={`${meta.name} price history`}
      subtitle={`${meta.symbol} / ${normalizedCurrency}`}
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
