"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import Link from "next/link";
import {
  Activity,
  TrendingUp,
  DollarSign,
  Wallet,
  Users,
  PackageCheck,
  Server,
  Layers,
  ArrowRight,
  ChevronRight,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Coins,
  ShieldCheck,
  Database,
  Sparkles,
  LifeBuoy,
  MessageSquare,
  ExternalLink,
  Copy,
  Check,
  Radio,
  Zap,
  BarChart3,
  ArrowUpRight,
  HardDrive,
  Filter,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  ChevronDown,
  CreditCard,
  ShoppingCart,
} from "lucide-react";
import { useToast } from "@/app/admin/components/toast-context";

// Data types matching /api/admin/stats
interface ProviderData {
  id: number;
  uuid: string;
  name: string;
  slug: string;
  url: string;
  balance: number;
  update_at: string;
  status: "healthy" | "low" | "critical";
}

interface ServerNodeData {
  id: string;
  group: string;
  regionName: string;
  flag: string;
  isOnline: boolean;
  pingMs: number | null;
  ordersCount: number;
}

interface RecentOrderData {
  id: number;
  invoice: string;
  order_id: string | null;
  service_id: string;
  service_name: string;
  category_name: string;
  user_username: string;
  user_level: string;
  target: string;
  amount: number;
  price_sale: number;
  price_api: number;
  profit: number;
  status: string;
  server_area?: string | null;
  create_at: string;
}

interface RecentUserData {
  id: number;
  username: string;
  email: string;
  level: string;
  balance: number | string;
  create_at: string;
}

interface PlatformData {
  id: number;
  name: string;
  slug: string;
  _count: { categories: number };
}

interface SystemAlert {
  type: "info" | "warning" | "danger" | "success";
  title: string;
  message: string;
  actionLink?: string;
  actionText?: string;
}

interface DashboardStats {
  // Orders & Volume
  totalOrders: number;
  todayOrdersCount: number;
  totalOmset: number;
  todayOmset: number;
  totalModal: number;
  totalProfit: number;
  todayProfit: number;
  statusCounts: Record<string, number>;
  recentOrders: RecentOrderData[];

  // Server Clusters
  activeServers: ServerNodeData[];

  // Providers
  providers: ProviderData[];
  totalProviderBalance: number;
  lowBalanceCount: number;

  // Users
  usersCount: number;
  usersTodayCount: number;
  totalUserBalance: number;
  recentUsers: RecentUserData[];

  // Catalog
  servicesCount: number;
  platformsCount: number;
  categoriesCount: number;
  platforms: PlatformData[];

  // Financials & Deposits
  totalDepositsPaid: number;
  totalDepositsCount: number;
  pendingDepositsCount: number;

  // Realtime Chart Series
  chartData?: ChartDataPoint[];

  // Support
  openTicketsCount: number;
  urgentTicketsCount: number;
  totalTicketsCount: number;

  // Diagnostics
  systemStatus: "operational" | "warning" | "critical";
  systemAlerts: SystemAlert[];
  lastUpdated: string;
}

export interface ChartDataPoint {
  date: string;
  label: string;
  dayName: string;
  ordersCount: number;
  ordersVolume: number;
  depositsCount: number;
  depositsVolume: number;
}

/**
 * Builds a smooth, non-overshooting cubic bezier path using Fritsch–Carlson
 * monotone interpolation. Unlike a naive Catmull-Rom spline, the curve never
 * dips below zero or overshoots between two data points.
 */
function getSmoothPath(points: Array<{ x: number; y: number }>) {
  const n = points.length;
  if (n === 0) return "";
  if (n === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  if (n === 2) {
    return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)} L ${points[1].x.toFixed(1)} ${points[1].y.toFixed(1)}`;
  }

  const dx: number[] = [];
  const slopes: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const deltaX = points[i + 1].x - points[i].x;
    dx.push(deltaX);
    slopes.push(deltaX === 0 ? 0 : (points[i + 1].y - points[i].y) / deltaX);
  }

  const tangents: number[] = new Array(n);
  tangents[0] = slopes[0];
  tangents[n - 1] = slopes[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (slopes[i - 1] * slopes[i] <= 0) {
      tangents[i] = 0;
    } else {
      const w1 = 2 * dx[i] + dx[i - 1];
      const w2 = dx[i] + 2 * dx[i - 1];
      tangents[i] = (w1 + w2) / (w1 / slopes[i - 1] + w2 / slopes[i]);
    }
  }

  let path = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const cp1x = points[i].x + dx[i] / 3;
    const cp1y = points[i].y + (tangents[i] * dx[i]) / 3;
    const cp2x = points[i + 1].x - dx[i] / 3;
    const cp2y = points[i + 1].y - (tangents[i + 1] * dx[i]) / 3;
    path += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${points[i + 1].x.toFixed(1)} ${points[i + 1].y.toFixed(1)}`;
  }
  return path;
}

/** Rounds a value up to a "nice" tick step: 1, 2, 2.5, 5 or 10 × 10^n. */
function niceTickStep(value: number) {
  if (!Number.isFinite(value) || value <= 0) return 1;
  const magnitude = Math.pow(10, Math.floor(Math.log10(value)));
  const normalized = value / magnitude;
  const nice =
    normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
  return nice * magnitude;
}

/** Compact axis label e.g. $1.2k, $25, 12 */
function formatAxisValue(value: number, decimals: number, currency: boolean) {
  const prefix = currency ? "$" : "";
  const abs = Math.abs(value);
  if (abs >= 1_000_000) return `${prefix}${(value / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1)}M`;
  if (abs >= 1_000) return `${prefix}${(value / 1_000).toFixed(abs >= 10_000 ? 0 : 1)}k`;
  return `${prefix}${value.toFixed(decimals)}`;
}

/**
 * Interactive Real-Time Multi-Transaction Chart:
 * Displays SMM orders and member deposits over the last 7 days.
 */
function RealtimeTransactionChart({
  chartData,
  todayOmset,
  todayOrdersCount,
  formatUSD,
}: {
  chartData?: ChartDataPoint[];
  todayOmset: number;
  todayOrdersCount: number;
  formatUSD: (val: number | string | null | undefined) => string;
}) {
  const [metricMode, setMetricMode] = useState<"volume" | "count">("volume");
  const [activeSeries, setActiveSeries] = useState<"all" | "orders" | "deposits">("all");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [chartWidth, setChartWidth] = useState(0);
  const chartRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Keep the SVG coordinate system in real pixels so labels/strokes stay crisp
  // and the chart always fills its container edge to edge.
  useEffect(() => {
    const el = chartRef.current;
    if (!el) return;
    const update = () => setChartWidth(Math.round(el.getBoundingClientRect().width));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const points: ChartDataPoint[] = useMemo(() => {
    if (chartData && chartData.length > 0) return chartData;
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return {
        date: d.toISOString().slice(0, 10),
        label: i === 6 ? "Hari ini" : d.toLocaleDateString("id-ID", { day: "numeric", month: "short" }),
        dayName: d.toLocaleDateString("id-ID", { weekday: "short" }),
        ordersCount: 0,
        ordersVolume: 0,
        depositsCount: 0,
        depositsVolume: 0,
      };
    });
  }, [chartData]);

  const totals = useMemo(
    () =>
      points.reduce(
        (acc, pt) => ({
          ordersVolume: acc.ordersVolume + pt.ordersVolume,
          ordersCount: acc.ordersCount + pt.ordersCount,
          depositsVolume: acc.depositsVolume + pt.depositsVolume,
          depositsCount: acc.depositsCount + pt.depositsCount,
        }),
        { ordersVolume: 0, ordersCount: 0, depositsVolume: 0, depositsCount: 0 }
      ),
    [points]
  );

  const lastPoint = points[points.length - 1];
  const todayDepVol = lastPoint ? lastPoint.depositsVolume : 0;
  const todayDepCount = lastPoint ? lastPoint.depositsCount : 0;

  const hasData =
    totals.ordersVolume + totals.depositsVolume + totals.ordersCount + totals.depositsCount > 0;

  // Canvas geometry (width follows the container, height follows the width)
  const width = chartWidth > 0 ? chartWidth : 720;
  const isCompact = width < 520;
  const svgH = Math.min(320, Math.max(220, Math.round(width * 0.3)));
  const padL = isCompact ? 46 : 58;
  const padR = isCompact ? 12 : 18;
  const padT = 16;
  const padB = isCompact ? 30 : 34;
  const plotW = Math.max(width - padL - padR, 10);
  const plotH = svgH - padT - padB;
  const baselineY = padT + plotH;

  const numPoints = points.length;

  const { axisMax, ticks } = useMemo(() => {
    let max = 0;
    for (const pt of points) {
      if (metricMode === "volume") {
        if (activeSeries !== "deposits") max = Math.max(max, pt.ordersVolume);
        if (activeSeries !== "orders") max = Math.max(max, pt.depositsVolume);
      } else {
        if (activeSeries !== "deposits") max = Math.max(max, pt.ordersCount);
        if (activeSeries !== "orders") max = Math.max(max, pt.depositsCount);
      }
    }

    const tickCount = 5;
    const fallbackMax = metricMode === "volume" ? 10 : 4;
    const step = niceTickStep(Math.max(max * 1.1, fallbackMax) / tickCount);
    const axisMax = step * tickCount;
    const decimals = step % 1 === 0 ? 0 : step < 0.1 ? 2 : 1;
    const ticks = Array.from({ length: tickCount + 1 }, (_, i) => {
      const value = axisMax - step * i;
      return {
        value,
        y: padT + (plotH / tickCount) * i,
        label: formatAxisValue(value, decimals, metricMode === "volume"),
      };
    });

    return { axisMax, ticks };
  }, [points, metricMode, activeSeries, padT, plotH]);

  const { orderCoords, depositCoords } = useMemo(() => {
    const toCoords = (getValue: (pt: ChartDataPoint) => number) =>
      points.map((pt, i) => {
        const x = padL + (i / Math.max(numPoints - 1, 1)) * plotW;
        const value = Math.max(0, getValue(pt));
        const y = baselineY - (value / axisMax) * plotH;
        return { x, y, value, pt };
      });

    return {
      orderCoords: toCoords((pt) => (metricMode === "volume" ? pt.ordersVolume : pt.ordersCount)),
      depositCoords: toCoords((pt) => (metricMode === "volume" ? pt.depositsVolume : pt.depositsCount)),
    };
  }, [points, metricMode, axisMax, numPoints, padL, plotW, baselineY, plotH]);

  const orderLine = useMemo(() => getSmoothPath(orderCoords), [orderCoords]);
  const depositLine = useMemo(() => getSmoothPath(depositCoords), [depositCoords]);

  const orderArea = useMemo(() => {
    if (orderCoords.length === 0) return "";
    return `${orderLine} L ${orderCoords[orderCoords.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)} L ${orderCoords[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`;
  }, [orderLine, orderCoords, baselineY]);

  const depositArea = useMemo(() => {
    if (depositCoords.length === 0) return "";
    return `${depositLine} L ${depositCoords[depositCoords.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)} L ${depositCoords[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`;
  }, [depositLine, depositCoords, baselineY]);

  const handlePointerX = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg || numPoints === 0) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0) return;
    const svgX = ((clientX - rect.left) / rect.width) * width;

    let closestIdx = 0;
    let minDist = Infinity;
    for (let i = 0; i < numPoints; i++) {
      const pointX = padL + (i / Math.max(numPoints - 1, 1)) * plotW;
      const dist = Math.abs(svgX - pointX);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = i;
      }
    }
    setHoveredIndex(closestIdx);
  };

  const hoveredPoint = hoveredIndex !== null ? points[hoveredIndex] : null;
  const hoveredX =
    hoveredIndex !== null ? padL + (hoveredIndex / Math.max(numPoints - 1, 1)) * plotW : null;
  const columnWidth = plotW / Math.max(numPoints - 1, 1);
  const tooltipWidth = isCompact ? 176 : 200;
  const tooltipLeft =
    hoveredX !== null
      ? Math.min(Math.max(hoveredX, tooltipWidth / 2 + 2), Math.max(width - tooltipWidth / 2 - 2, tooltipWidth / 2 + 2))
      : 0;

  return (
    <div className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs space-y-5">
      {/* 1. Header Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
              <TrendingUp className="w-4 h-4" />
            </div>
            <h3 className="font-black text-slate-900 text-sm sm:text-base tracking-tight">
              Grafik Transaksi Real-time
            </h3>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Live Pusher</span>
            </span>
          </div>
          <p className="text-xs text-slate-400 font-medium mt-1">
            Monitoring aktivitas 7 hari terakhir untuk Pesanan SMM dan Deposit Saldo
          </p>
        </div>

        {/* Series Filter Tabs & Metric Selector */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Series Tabs */}
          <div className="flex items-center bg-slate-100/90 p-1 rounded-2xl border border-slate-200/80 text-xs font-bold text-slate-600">
            <button
              onClick={() => setActiveSeries("all")}
              className={`px-2.5 py-1 rounded-xl transition-all cursor-pointer text-[11px] ${
                activeSeries === "all"
                  ? "bg-white text-slate-900 shadow-xs font-extrabold"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Semua
            </button>
            <button
              onClick={() => setActiveSeries("orders")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl transition-all cursor-pointer text-[11px] ${
                activeSeries === "orders"
                  ? "bg-white text-emerald-700 shadow-xs font-extrabold"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>Pesanan</span>
            </button>
            <button
              onClick={() => setActiveSeries("deposits")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl transition-all cursor-pointer text-[11px] ${
                activeSeries === "deposits"
                  ? "bg-white text-sky-700 shadow-xs font-extrabold"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-sky-500" />
              <span>Deposit</span>
            </button>
          </div>

          {/* Metric Toggle: Volume ($) vs Count */}
          <div className="flex items-center bg-slate-100/90 p-1 rounded-2xl border border-slate-200/80 text-xs font-bold text-slate-600">
            <button
              onClick={() => setMetricMode("volume")}
              className={`px-2.5 py-1 rounded-xl transition-all cursor-pointer text-[11px] ${
                metricMode === "volume"
                  ? "bg-white text-emerald-700 shadow-xs font-extrabold"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Volume ($)
            </button>
            <button
              onClick={() => setMetricMode("count")}
              className={`px-2.5 py-1 rounded-xl transition-all cursor-pointer text-[11px] ${
                metricMode === "count"
                  ? "bg-white text-emerald-700 shadow-xs font-extrabold"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              Frekuensi
            </button>
          </div>
        </div>
      </div>

      {/* 2. Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Metric 1: SMM Orders */}
        <button
          type="button"
          onClick={() => setActiveSeries(activeSeries === "orders" ? "all" : "orders")}
          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col ${
            activeSeries === "orders" || activeSeries === "all"
              ? "bg-emerald-50/40 border-emerald-200/80 hover:border-emerald-300"
              : "bg-slate-50/50 border-slate-200/60 opacity-60 hover:opacity-100"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
                <ShoppingCart className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-800 truncate">Pesanan SMM</span>
            </div>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/70 px-1.5 py-0.5 rounded whitespace-nowrap">
              +{todayOrdersCount} hari ini
            </span>
          </div>

          <div className="mt-3">
            <div className="text-lg font-black text-slate-900 font-mono tracking-tight truncate">
              {formatUSD(todayOmset)}
            </div>
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mt-0.5">
              Omset hari ini
            </div>
          </div>

          <div className="mt-2.5 pt-2 border-t border-emerald-200/60 flex items-center justify-between gap-2 text-[11px]">
            <span className="text-slate-500 font-medium">7 hari</span>
            <span className="font-bold text-emerald-700 font-mono truncate">
              {formatUSD(totals.ordersVolume)}
              <span className="text-slate-400 font-medium"> · {totals.ordersCount} order</span>
            </span>
          </div>
        </button>

        {/* Metric 2: Cryptomus Deposits */}
        <button
          type="button"
          onClick={() => setActiveSeries(activeSeries === "deposits" ? "all" : "deposits")}
          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col ${
            activeSeries === "deposits" || activeSeries === "all"
              ? "bg-sky-50/40 border-sky-200/80 hover:border-sky-300"
              : "bg-slate-50/50 border-slate-200/60 opacity-60 hover:opacity-100"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 shrink-0">
                <Wallet className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-800 truncate">Deposit Cryptomus</span>
            </div>
            <span className="text-[10px] font-bold text-sky-700 bg-sky-100/70 px-1.5 py-0.5 rounded whitespace-nowrap">
              +{todayDepCount} hari ini
            </span>
          </div>

          <div className="mt-3">
            <div className="text-lg font-black text-slate-900 font-mono tracking-tight truncate">
              {formatUSD(todayDepVol)}
            </div>
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mt-0.5">
              Deposit hari ini
            </div>
          </div>

          <div className="mt-2.5 pt-2 border-t border-sky-200/60 flex items-center justify-between gap-2 text-[11px]">
            <span className="text-slate-500 font-medium">7 hari</span>
            <span className="font-bold text-sky-700 font-mono truncate">
              {formatUSD(totals.depositsVolume)}
              <span className="text-slate-400 font-medium"> · {totals.depositsCount} deposit</span>
            </span>
          </div>
        </button>

        {/* Metric 3: Combined 7-day total */}
        <button
          type="button"
          onClick={() => setActiveSeries("all")}
          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer flex flex-col ${
            activeSeries === "all"
              ? "bg-slate-50 border-slate-300/80 hover:border-slate-400"
              : "bg-slate-50/50 border-slate-200/60 opacity-60 hover:opacity-100"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-900 flex items-center justify-center text-white shrink-0">
                <BarChart3 className="w-3.5 h-3.5" />
              </div>
              <span className="text-xs font-bold text-slate-800 truncate">Total 7 Hari</span>
            </div>
            <span className="text-[10px] font-bold text-slate-600 bg-slate-200/70 px-1.5 py-0.5 rounded whitespace-nowrap">
              {totals.ordersCount + totals.depositsCount} transaksi
            </span>
          </div>

          <div className="mt-3">
            <div className="text-lg font-black text-slate-900 font-mono tracking-tight truncate">
              {formatUSD(totals.ordersVolume + totals.depositsVolume)}
            </div>
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide mt-0.5">
              Omset pesanan + deposit
            </div>
          </div>

          <div className="mt-2.5 pt-2 border-t border-slate-200 flex items-center justify-between gap-2 text-[11px]">
            <span className="text-slate-500 font-medium">Pesanan</span>
            <span className="font-bold text-emerald-700 font-mono truncate">
              {formatUSD(totals.ordersVolume)}
            </span>
          </div>
        </button>
      </div>

      {/* 3. Interactive SVG Chart Canvas */}
      <div className="relative bg-slate-50/60 border border-slate-200/70 rounded-2xl p-2 sm:p-3">
        <div ref={chartRef} className="relative w-full">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${width} ${svgH}`}
            width={width}
            height={svgH}
            role="img"
            aria-label="Grafik transaksi pesanan dan deposit 7 hari terakhir"
            className="block w-full cursor-crosshair select-none touch-pan-y"
            onMouseMove={(e) => handlePointerX(e.clientX)}
            onMouseLeave={() => setHoveredIndex(null)}
            onTouchStart={(e) => handlePointerX(e.touches[0].clientX)}
            onTouchMove={(e) => handlePointerX(e.touches[0].clientX)}
            onTouchEnd={() => setHoveredIndex(null)}
          >
            <defs>
              <linearGradient id="orderGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.02" />
              </linearGradient>

              <linearGradient id="depositGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0ea5e9" stopOpacity="0.26" />
                <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Horizontal grid + Y-axis labels */}
            {ticks.map((tick, idx) => (
              <g key={idx}>
                <line
                  x1={padL}
                  y1={tick.y}
                  x2={width - padR}
                  y2={tick.y}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                  strokeDasharray={idx === ticks.length - 1 ? undefined : "4 4"}
                />
                <text
                  x={padL - 8}
                  y={tick.y + 3.5}
                  textAnchor="end"
                  fontSize={isCompact ? 9 : 10}
                  className="fill-slate-400 font-mono font-medium"
                >
                  {tick.label}
                </text>
              </g>
            ))}

            {/* Hover column highlight */}
            {hoveredX !== null && (
              <rect
                x={hoveredX - columnWidth / 2}
                y={padT}
                width={columnWidth}
                height={plotH}
                rx={6}
                fill="#cbd5e1"
                opacity={0.25}
              />
            )}

            {/* Area fills */}
            {(activeSeries === "all" || activeSeries === "deposits") && depositArea && (
              <path d={depositArea} fill="url(#depositGrad)" />
            )}

            {(activeSeries === "all" || activeSeries === "orders") && orderArea && (
              <path d={orderArea} fill="url(#orderGrad)" />
            )}

            {/* Line strokes */}
            {(activeSeries === "all" || activeSeries === "deposits") && depositLine && (
              <>
                <path
                  d={depositLine}
                  fill="none"
                  stroke="#0ea5e9"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}

            {(activeSeries === "all" || activeSeries === "orders") && orderLine && (
              <path
                d={orderLine}
                fill="none"
                stroke="#10b981"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Data points */}
            {points.map((_, i) => {
              const isHovered = hoveredIndex === i;
              const oPt = orderCoords[i];
              const dPt = depositCoords[i];
              return (
                <g key={i}>
                  {(activeSeries === "all" || activeSeries === "deposits") && dPt && (
                    <circle
                      cx={dPt.x}
                      cy={dPt.y}
                      r={isHovered ? 5 : 2.5}
                      fill="#0ea5e9"
                      stroke="#ffffff"
                      strokeWidth={isHovered ? 2.5 : 1.5}
                    />
                  )}

                  {(activeSeries === "all" || activeSeries === "orders") && oPt && (
                    <circle
                      cx={oPt.x}
                      cy={oPt.y}
                      r={isHovered ? 5 : 2.5}
                      fill="#10b981"
                      stroke="#ffffff"
                      strokeWidth={isHovered ? 2.5 : 1.5}
                    />
                  )}
                </g>
              );
            })}

            {/* X-axis labels */}
            {points.map((pt, i) => {
              const x = padL + (i / Math.max(numPoints - 1, 1)) * plotW;
              const isHovered = hoveredIndex === i;
              return (
                <text
                  key={i}
                  x={x}
                  y={baselineY + (isCompact ? 17 : 20)}
                  textAnchor="middle"
                  fontSize={isCompact ? 9 : 10}
                  className={`transition-colors ${
                    isHovered ? "fill-emerald-700 font-bold" : "fill-slate-400 font-medium"
                  }`}
                >
                  {pt.label}
                </text>
              );
            })}
          </svg>

          {/* Follow-cursor tooltip */}
          {hoveredPoint && (
            <div
              className="absolute top-1 z-20 bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-xl rounded-2xl p-3 text-xs pointer-events-none"
              style={{ left: tooltipLeft, width: tooltipWidth, transform: "translateX(-50%)" }}
            >
              <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wide border-b border-slate-100 pb-1 mb-1.5">
                {hoveredPoint.dayName}, {hoveredPoint.label}
              </div>
              <div className="space-y-1.5 font-medium">
                <div className="flex items-center justify-between gap-3 text-slate-700">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span>Pesanan</span>
                  </span>
                  <span className="font-mono font-bold text-slate-900">
                    {metricMode === "volume"
                      ? formatUSD(hoveredPoint.ordersVolume)
                      : `${hoveredPoint.ordersCount} order`}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3 text-slate-700">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-sky-500" />
                    <span>Deposit</span>
                  </span>
                  <span className="font-mono font-bold text-slate-900">
                    {metricMode === "volume"
                      ? formatUSD(hoveredPoint.depositsVolume)
                      : `${hoveredPoint.depositsCount} deposit`}
                  </span>
                </div>

                <div className="border-t border-slate-100 pt-1.5 mt-1 flex items-center justify-between gap-3 text-slate-900 font-bold">
                  <span>Total</span>
                  <span className="font-mono text-emerald-700">
                    {metricMode === "volume"
                      ? formatUSD(hoveredPoint.ordersVolume + hoveredPoint.depositsVolume)
                      : `${hoveredPoint.ordersCount + hoveredPoint.depositsCount} transaksi`}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Empty state */}
          {!hasData && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 pointer-events-none">
              <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 shadow-xs">
                <BarChart3 className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-semibold text-slate-500">
                Belum ada transaksi pada 7 hari terakhir
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { toast } = useToast();

  // State
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Auto-refresh configuration
  const [refreshInterval, setRefreshInterval] = useState<number>(30); // 0 (pause), 10, 30, 60
  const [countdown, setCountdown] = useState<number>(30);

  // Provider sync state
  const [syncingProviderId, setSyncingProviderId] = useState<number | null>(null);
  const [isSyncingAllProviders, setIsSyncingAllProviders] = useState(false);

  // Copied clipboard helper
  const [copiedInvoice, setCopiedInvoice] = useState<string | null>(null);

  // Filter for recent orders table
  const [orderFilter, setOrderFilter] = useState<string>("ALL");

  // Server selection state for Cluster Database widget
  const [selectedServerId, setSelectedServerId] = useState<string>("ALL");

  // Format currency helper
  const formatUSD = (val: number | string | null | undefined) => {
    return `$${Number(val || 0).toFixed(2)}`;
  };

  // Format relative time helper
  const formatTimeAgo = (dateStr: string) => {
    try {
      const diffMs = Date.now() - new Date(dateStr).getTime();
      const mins = Math.floor(diffMs / 60000);
      if (mins < 1) return "Baru saja";
      if (mins < 60) return `${mins} mnt lalu`;
      const hours = Math.floor(mins / 60);
      if (hours < 24) return `${hours} jam lalu`;
      const days = Math.floor(hours / 24);
      return `${days} hari lalu`;
    } catch {
      return "-";
    }
  };

  // Copy to clipboard
  const handleCopy = (text: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedInvoice(text);
      toast.success("Tersalin", `Invoice ${text} berhasil disalin ke clipboard`);
      setTimeout(() => setCopiedInvoice(null), 2500);
    }
  };

  // Fetch Dashboard Stats
  const fetchStats = useCallback(
    async (isManual = false) => {
      if (isManual) {
        setIsRefreshing(true);
      }
      try {
        const url = isManual ? "/api/admin/stats?fresh=1" : "/api/admin/stats";
        const res = await fetch(url, { cache: "no-store" });
        const json = await res.json();
        if (json.success && json.data) {
          setStats(json.data);
          if (isManual) {
            toast.success("Data Diperbarui", "Analitik dan monitoring sistem berhasil disegarkan.");
          }
        } else {
          if (isManual) {
            toast.error("Gagal Memuat", json.message || "Gagal mengambil data statistik.");
          }
        }
      } catch (err: any) {
        console.error("Dashboard fetch error:", err);
        if (isManual) {
          toast.error("Koneksi Error", "Tidak dapat terhubung ke server API.");
        }
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
        if (refreshInterval > 0) {
          setCountdown(refreshInterval);
        }
      }
    },
    [refreshInterval, toast]
  );

  // Initial load
  useEffect(() => {
    fetchStats(false);
  }, []);

  // Realtime Pusher event listener for transactions and updates
  useEffect(() => {
    const handleTransactionChange = () => {
      fetchStats(false);
    };

    window.addEventListener("master_smm:admin_order_created", handleTransactionChange);
    window.addEventListener("master_smm:admin_order_updated", handleTransactionChange);
    window.addEventListener("master_smm:admin_deposit_created", handleTransactionChange);
    window.addEventListener("master_smm:admin_deposit_updated", handleTransactionChange);
    window.addEventListener("master_smm:user_registered", handleTransactionChange);

    return () => {
      window.removeEventListener("master_smm:admin_order_created", handleTransactionChange);
      window.removeEventListener("master_smm:admin_order_updated", handleTransactionChange);
      window.removeEventListener("master_smm:admin_deposit_created", handleTransactionChange);
      window.removeEventListener("master_smm:admin_deposit_updated", handleTransactionChange);
      window.removeEventListener("master_smm:user_registered", handleTransactionChange);
    };
  }, [fetchStats]);

  // Realtime countdown ticker
  useEffect(() => {
    if (refreshInterval <= 0) return;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          fetchStats(false);
          return refreshInterval;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [refreshInterval, fetchStats]);

  // Sync single provider balance
  const handleSyncProvider = async (id: number, name: string) => {
    setSyncingProviderId(id);
    try {
      const res = await fetch(`/api/admin/provider/${id}/sync-balance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ auto_save: true }),
      });
      const json = await res.json();
      if (json.success) {
        toast.success(
          "Saldo Diperbarui",
          `${name}: Saldo riil $${Number(json.balance || 0).toFixed(2)} berhasil disimpan.`
        );
        fetchStats(true);
      } else {
        toast.error("Gagal Sync", json.message || "Gagal mengambil saldo dari API supplier");
      }
    } catch (err: any) {
      toast.error("Error Koneksi", err.message || "Gagal terhubung ke API provider");
    } finally {
      setSyncingProviderId(null);
    }
  };

  // Sync all providers
  const handleSyncAllProviders = async () => {
    if (!stats?.providers || stats.providers.length === 0) return;
    setIsSyncingAllProviders(true);
    let successCount = 0;
    try {
      for (const prov of stats.providers) {
        try {
          const res = await fetch(`/api/admin/provider/${prov.id}/sync-balance`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ auto_save: true }),
          });
          const json = await res.json();
          if (json.success) successCount++;
        } catch {
          // ignore single fail and continue
        }
      }
      toast.success(
        "Sync Provider Selesai",
        `Berhasil menyinkronkan saldo ${successCount} dari ${stats.providers.length} provider.`
      );
      fetchStats(true);
    } catch (err: any) {
      toast.error("Gagal", err.message || "Proses sinkronisasi massal gagal.");
    } finally {
      setIsSyncingAllProviders(false);
    }
  };

  // Status badge styling helper
  const getStatusBadge = (status: string) => {
    const s = (status || "").toLowerCase();
    if (s === "completed" || s === "success") {
      return {
        bg: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
        dot: "bg-emerald-500",
        label: "Completed",
      };
    }
    if (s === "processing" || s === "in progress" || s === "in_progress") {
      return {
        bg: "bg-sky-50 text-sky-700 border-sky-200/80",
        dot: "bg-sky-500 animate-pulse",
        label: "Processing",
      };
    }
    if (s === "pending") {
      return {
        bg: "bg-amber-50 text-amber-700 border-amber-200/80",
        dot: "bg-amber-500",
        label: "Pending",
      };
    }
    if (s === "partial") {
      return {
        bg: "bg-orange-50 text-orange-700 border-orange-200/80",
        dot: "bg-orange-500",
        label: "Partial",
      };
    }
    if (s === "canceled" || s === "cancelled" || s === "error") {
      return {
        bg: "bg-rose-50 text-rose-700 border-rose-200/80",
        dot: "bg-rose-500",
        label: "Canceled",
      };
    }
    return {
      bg: "bg-slate-100 text-slate-700 border-slate-200/80",
      dot: "bg-slate-400",
      label: status,
    };
  };

  // Calculations for pipeline distribution
  const totalOrdersCount = stats?.totalOrders || 0;
  const statusCounts = stats?.statusCounts || {};
  const completedCount = statusCounts["Completed"] || 0;
  const processingCount =
    (statusCounts["Processing"] || 0) + (statusCounts["In progress"] || 0);
  const pendingCount = statusCounts["Pending"] || 0;
  const errorCount =
    (statusCounts["Canceled"] || 0) + (statusCounts["Partial"] || 0);

  const completedPct = totalOrdersCount > 0 ? (completedCount / totalOrdersCount) * 100 : 0;
  const processingPct = totalOrdersCount > 0 ? (processingCount / totalOrdersCount) * 100 : 0;
  const pendingPct = totalOrdersCount > 0 ? (pendingCount / totalOrdersCount) * 100 : 0;
  const errorPct = totalOrdersCount > 0 ? (errorCount / totalOrdersCount) * 100 : 0;

  // Margin calculation
  const marginPct =
    stats && stats.totalOmset > 0
      ? ((stats.totalProfit / stats.totalOmset) * 100).toFixed(1)
      : "0.0";

  // Filtered recent orders
  const filteredRecentOrders = (stats?.recentOrders || []).filter((ord) => {
    if (orderFilter === "ALL") return true;
    return ord.status.toLowerCase() === orderFilter.toLowerCase();
  });

  // Server cluster node calculations
  const totalClusterNodes = stats?.activeServers?.length || 0;
  const onlineClusterCount = (stats?.activeServers || []).filter((s) => s.isOnline).length;
  const totalClusterDocs = (stats?.activeServers || []).reduce((acc, s) => acc + (s.ordersCount || 0), 0);
  const onlineWithPing = (stats?.activeServers || []).filter((s) => s.isOnline && s.pingMs !== null);
  const clusterAvgLatency =
    onlineWithPing.length > 0
      ? Math.round(onlineWithPing.reduce((acc, s) => acc + (s.pingMs || 0), 0) / onlineWithPing.length)
      : 10;
  const selectedServer = (stats?.activeServers || []).find((s) => s.id === selectedServerId);

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Header & Realtime Command Bar */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-5">
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
              Dashboard Command Center
            </h1>

            {/* Realtime Health Status Beacon */}
            <div
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-black tracking-wide uppercase border ${
                stats?.systemStatus === "operational"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                  : stats?.systemStatus === "warning"
                  ? "bg-amber-50 text-amber-700 border-amber-200/80"
                  : "bg-rose-50 text-rose-700 border-rose-200/80"
              }`}
            >
              <span className="relative flex h-2 w-2">
                <span
                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    stats?.systemStatus === "operational"
                      ? "bg-emerald-400"
                      : stats?.systemStatus === "warning"
                      ? "bg-amber-400"
                      : "bg-rose-400"
                  }`}
                />
                <span
                  className={`relative inline-flex rounded-full h-2 w-2 ${
                    stats?.systemStatus === "operational"
                      ? "bg-emerald-500"
                      : stats?.systemStatus === "warning"
                      ? "bg-amber-500"
                      : "bg-rose-500"
                  }`}
                />
              </span>
              <span>
                {stats?.systemStatus === "operational"
                  ? "Sistem Operational"
                  : stats?.systemStatus === "warning"
                  ? "Perhatian Sistem"
                  : "Status Kritis"}
              </span>
            </div>
          </div>
        </div>

        {/* Realtime Controls & Quick Buttons */}
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Auto Refresh Interval Selector */}
          <div className="flex items-center bg-slate-100/80 p-1 rounded-2xl border border-slate-200/80 text-xs font-bold text-slate-600">
            <span className="px-2 text-[11px] text-slate-400 flex items-center gap-1 font-semibold">
              <Radio className="w-3 h-3 text-emerald-500 animate-pulse" />
              Live:
            </span>
            {[
              { label: "Off", value: 0 },
              { label: "10s", value: 10 },
              { label: "30s", value: 30 },
              { label: "60s", value: 60 },
            ].map((opt) => (
              <button
                key={opt.value}
                onClick={() => {
                  setRefreshInterval(opt.value);
                  if (opt.value > 0) setCountdown(opt.value);
                }}
                className={`px-2.5 py-1 rounded-xl transition-all cursor-pointer ${
                  refreshInterval === opt.value
                    ? "bg-white text-emerald-700 shadow-xs font-extrabold"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Manual Refresh Button with Countdown Progress */}
          <button
            onClick={() => fetchStats(true)}
            disabled={isLoading || isRefreshing}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-bold text-slate-700 bg-white border border-slate-200/80 hover:border-emerald-300 hover:text-emerald-700 transition-all cursor-pointer shadow-xs active:scale-95 disabled:opacity-60"
            title="Segarkan data sekarang"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-emerald-600" : ""}`} />
            <span>Segarkan</span>
            {refreshInterval > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-[10px] text-slate-500 font-mono">
                {countdown}s
              </span>
            )}
          </button>

          {/* Sync All Provider Balances Button */}
          <button
            onClick={handleSyncAllProviders}
            disabled={isSyncingAllProviders}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold text-slate-700 bg-emerald-50/80 border border-emerald-200/80 hover:bg-emerald-100/80 hover:text-emerald-800 transition-all cursor-pointer shadow-xs active:scale-95 disabled:opacity-60"
            title="Tarik saldo terbaru dari seluruh API Provider"
          >
            <Zap className={`w-3.5 h-3.5 text-emerald-600 ${isSyncingAllProviders ? "animate-bounce" : ""}`} />
            <span>{isSyncingAllProviders ? "Syncing..." : "Sync Provider"}</span>
          </button>

          {/* Quick Create Service */}
          <Link
            href="/admin/service/create"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 transition-all cursor-pointer shadow-xs shadow-emerald-600/20"
          >
            <PackageCheck className="w-3.5 h-3.5" />
            <span>+ Layanan</span>
          </Link>
        </div>
      </div>

      {/* 2. System Diagnostic & Alert Banners */}
      {stats?.systemAlerts && stats.systemAlerts.length > 0 && (
        <div className="space-y-2.5">
          {stats.systemAlerts.map((alert, idx) => {
            const isDanger = alert.type === "danger";
            const isWarning = alert.type === "warning";
            const isSuccess = alert.type === "success";

            return (
              <div
                key={idx}
                className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isDanger
                    ? "bg-rose-50/90 border-rose-200 text-rose-900"
                    : isWarning
                    ? "bg-amber-50/90 border-amber-200 text-amber-900"
                    : isSuccess
                    ? "bg-emerald-50/90 border-emerald-200 text-emerald-900"
                    : "bg-sky-50/90 border-sky-200 text-sky-900"
                }`}
              >
                <div className="flex items-start sm:items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                      isDanger
                        ? "bg-rose-100 border-rose-300 text-rose-700"
                        : isWarning
                        ? "bg-amber-100 border-amber-300 text-amber-700"
                        : isSuccess
                        ? "bg-emerald-100 border-emerald-300 text-emerald-700"
                        : "bg-sky-100 border-sky-300 text-sky-700"
                    }`}
                  >
                    {isDanger ? (
                      <AlertTriangle className="w-4 h-4" />
                    ) : isWarning ? (
                      <Clock className="w-4 h-4" />
                    ) : isSuccess ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <LifeBuoy className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm">{alert.title}</h4>
                    <p className="text-xs opacity-90 font-medium mt-0.5">{alert.message}</p>
                  </div>
                </div>

                {alert.actionLink && alert.actionText && (
                  <Link
                    href={alert.actionLink}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 self-start sm:self-auto shadow-xs ${
                      isDanger
                        ? "bg-rose-600 hover:bg-rose-700 text-white"
                        : isWarning
                        ? "bg-amber-600 hover:bg-amber-700 text-white"
                        : "bg-emerald-600 hover:bg-emerald-700 text-white"
                    }`}
                  >
                    <span>{alert.actionText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 3. Core Executive Analytics HUD (6 Cards Grid - Natural Height) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 items-start">
        {/* Card 1: Gross Sales / Turnover */}
        <div className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Total Omset
              </span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {stats ? formatUSD(stats.totalOmset) : "..."}
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Hari ini:</span>
            <span className="font-bold text-emerald-600 font-mono">
              +{stats ? formatUSD(stats.todayOmset) : "..."}
            </span>
          </div>
        </div>

        {/* Card 2: Net Profit & Margin */}
        <div className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Keuntungan Bersih
              </span>
              <div className="w-8 h-8 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-600 group-hover:scale-110 transition-transform">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {stats ? formatUSD(stats.totalProfit) : "..."}
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Margin: {marginPct}%</span>
            <span className="font-bold text-teal-600 font-mono">
              +{stats ? formatUSD(stats.todayProfit) : "..."}
            </span>
          </div>
        </div>

        {/* Card 3: Total Orders */}
        <div className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Total Pesanan
              </span>
              <div className="w-8 h-8 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 group-hover:scale-110 transition-transform">
                <PackageCheck className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {stats ? stats.totalOrders.toLocaleString() : "..."}
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Hari ini:</span>
            <span className="font-bold text-sky-600 font-mono">
              +{stats ? stats.todayOrdersCount.toLocaleString() : "..."} order
            </span>
          </div>
        </div>

        {/* Card 4: Provider API Balance */}
        <div className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Saldo Provider
              </span>
              <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {stats ? formatUSD(stats.totalProviderBalance) : "..."}
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">
              {stats ? `${stats.providers.length} Supplier` : "..."}
            </span>
            {stats && stats.lowBalanceCount > 0 ? (
              <span className="font-bold text-amber-600 text-[11px] bg-amber-50 px-1.5 py-0.5 rounded">
                {stats.lowBalanceCount} Menipis
              </span>
            ) : (
              <span className="font-bold text-emerald-600 text-[11px]">Aman</span>
            )}
          </div>
        </div>

        {/* Card 5: Registered Users */}
        <div className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Total Member
              </span>
              <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {stats ? stats.usersCount.toLocaleString() : "..."}
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">Hari ini:</span>
            <span className="font-bold text-indigo-600 font-mono">
              +{stats ? stats.usersTodayCount : "..."} baru
            </span>
          </div>
        </div>

        {/* Card 6: Support Tickets */}
        <div className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200/80 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all group flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Pusat Bantuan
              </span>
              <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 group-hover:scale-110 transition-transform">
                <LifeBuoy className="w-4 h-4" />
              </div>
            </div>
            <div className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {stats ? `${stats.openTicketsCount} Tiket` : "..."}
            </div>
          </div>
          <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
            <Link
              href="/admin/ticket"
              className="text-slate-500 hover:text-emerald-600 font-medium flex items-center gap-1"
            >
              <span>Kelola Tiket</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
            {stats && stats.urgentTicketsCount > 0 ? (
              <span className="font-bold text-rose-600 text-[11px] bg-rose-50 px-1.5 py-0.5 rounded animate-pulse">
                {stats.urgentTicketsCount} Urgent
              </span>
            ) : (
              <span className="font-bold text-slate-400 text-[11px]">Normal</span>
            )}
          </div>
        </div>
      </div>

      {/* Real-time Analytics Chart (Orders, Deposits) */}
      <RealtimeTransactionChart
        chartData={stats?.chartData}
        todayOmset={stats?.todayOmset || 0}
        todayOrdersCount={stats?.todayOrdersCount || 0}
        formatUSD={formatUSD}
      />

      {/* 4. Live Order Pipeline & Queue Distribution */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-black text-slate-900 text-sm sm:text-base tracking-tight flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-600" />
              Status Pesanan
            </h3>
          </div>

          <Link
            href="/admin/history-order"
            className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 self-start sm:self-auto"
          >
            <span>Buka Riwayat Order Lengkap</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Visual Multi-Segment Distribution Bar */}
        <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden flex mb-4 border border-slate-200/50">
          <div
            style={{ width: `${completedPct}%` }}
            className="bg-emerald-500 transition-all duration-500"
            title={`Completed: ${completedCount} (${completedPct.toFixed(1)}%)`}
          />
          <div
            style={{ width: `${processingPct}%` }}
            className="bg-sky-500 transition-all duration-500"
            title={`Processing: ${processingCount} (${processingPct.toFixed(1)}%)`}
          />
          <div
            style={{ width: `${pendingPct}%` }}
            className="bg-amber-400 transition-all duration-500"
            title={`Pending: ${pendingCount} (${pendingPct.toFixed(1)}%)`}
          />
          <div
            style={{ width: `${errorPct}%` }}
            className="bg-rose-500 transition-all duration-500"
            title={`Canceled/Partial: ${errorCount} (${errorPct.toFixed(1)}%)`}
          />
        </div>

        {/* Status Category Badges with Direct Filter links */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link
            href="/admin/history-order?status=Completed"
            className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-100 hover:bg-emerald-100/60 transition-all group"
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-emerald-700 uppercase">Selesai (Completed)</span>
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            </div>
            <div className="text-lg font-black text-emerald-950 font-mono">
              {completedCount.toLocaleString()}
            </div>
            <span className="text-[11px] text-emerald-600 font-medium">
              {completedPct.toFixed(1)}% dari total
            </span>
          </Link>

          <Link
            href="/admin/history-order?status=Processing"
            className="p-3.5 rounded-2xl bg-sky-50/60 border border-sky-100 hover:bg-sky-100/60 transition-all group"
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-sky-700 uppercase">Diproses (Processing)</span>
              <RefreshCw className="w-3.5 h-3.5 text-sky-600 group-hover:animate-spin" />
            </div>
            <div className="text-lg font-black text-sky-950 font-mono">
              {processingCount.toLocaleString()}
            </div>
            <span className="text-[11px] text-sky-600 font-medium">
              {processingPct.toFixed(1)}% di API Provider
            </span>
          </Link>

          <Link
            href="/admin/history-order?status=Pending"
            className="p-3.5 rounded-2xl bg-amber-50/60 border border-amber-100 hover:bg-amber-100/60 transition-all group"
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-amber-700 uppercase">Antrian (Pending)</span>
              <Clock className="w-3.5 h-3.5 text-amber-600" />
            </div>
            <div className="text-lg font-black text-amber-950 font-mono">
              {pendingCount.toLocaleString()}
            </div>
            <span className="text-[11px] text-amber-600 font-medium">
              {pendingPct.toFixed(1)}% menunggu kirim
            </span>
          </Link>

          <Link
            href="/admin/history-order?status=Canceled"
            className="p-3.5 rounded-2xl bg-rose-50/60 border border-rose-100 hover:bg-rose-100/60 transition-all group"
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[11px] font-bold text-rose-700 uppercase">Gagal / Dibatalkan</span>
              <XCircle className="w-3.5 h-3.5 text-rose-600" />
            </div>
            <div className="text-lg font-black text-rose-950 font-mono">
              {errorCount.toLocaleString()}
            </div>
            <span className="text-[11px] text-rose-600 font-medium">
              {errorPct.toFixed(1)}% pengembalian dana
            </span>
          </Link>
        </div>
      </div>

      {/* 5. Middle Grid: Multi-Cluster MongoDB Monitoring + API Provider Gateway */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (7 cols): API Provider Real-Time Gateway & 1-Click Sync */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-6 flex flex-col">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-black text-slate-900 text-sm sm:text-base tracking-tight flex items-center gap-2">
                  <Server className="w-4 h-4 text-emerald-600" />
                  Saldo Provider
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleSyncAllProviders}
                  disabled={isSyncingAllProviders}
                  className="px-2.5 py-1 rounded-xl text-[11px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 transition-all cursor-pointer"
                >
                  {isSyncingAllProviders ? "Menyinkronkan..." : "Sync Semua"}
                </button>
                <Link
                  href="/admin/provider"
                  className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
                >
                  <span>Kelola</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Provider List */}
            <div className="space-y-3">
              {stats && stats.providers.length > 0 ? (
                stats.providers.map((prov) => {
                  const isSyncingThis = syncingProviderId === prov.id;
                  const isLow = prov.status === "low";
                  const isCrit = prov.status === "critical";

                  return (
                    <div
                      key={prov.id}
                      className={`p-3.5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isCrit
                          ? "bg-rose-50/50 border-rose-200 hover:border-rose-300"
                          : isLow
                          ? "bg-amber-50/50 border-amber-200 hover:border-amber-300"
                          : "bg-slate-50/60 border-slate-200/80 hover:bg-white hover:border-emerald-300 hover:shadow-xs"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                            isCrit
                              ? "bg-rose-100 border-rose-200 text-rose-600"
                              : isLow
                              ? "bg-amber-100 border-amber-200 text-amber-600"
                              : "bg-emerald-50 border-emerald-100 text-emerald-600"
                          }`}
                        >
                          <Server className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-slate-900 text-xs sm:text-sm">{prov.name}</h4>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-500 font-semibold">
                              {prov.slug}
                            </span>
                            {isCrit && (
                              <span className="text-[10px] font-bold text-rose-600 bg-rose-100 px-1.5 py-0.5 rounded">
                                Kritis
                              </span>
                            )}
                            {isLow && (
                              <span className="text-[10px] font-bold text-amber-600 bg-amber-100 px-1.5 py-0.5 rounded">
                                Menipis
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-400 font-mono truncate max-w-xs mt-0.5">
                            {prov.url || "URL belum dikonfigurasi"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 self-end sm:self-auto w-full sm:w-auto">
                        <div className="text-right">
                          <span className="text-[10px] text-slate-400 block font-medium">Saldo Riil API</span>
                          <span className="text-sm sm:text-base font-black text-slate-900 font-mono">
                            {formatUSD(prov.balance)}
                          </span>
                        </div>

                        {/* 1-Click Sync Button */}
                        <button
                          onClick={() => handleSyncProvider(prov.id, prov.name)}
                          disabled={isSyncingThis || isSyncingAllProviders}
                          className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-emerald-50 border border-slate-200 text-slate-600 hover:text-emerald-700 text-xs font-bold transition-all shadow-xs cursor-pointer flex items-center gap-1 active:scale-95 disabled:opacity-50"
                          title="Tarik saldo terbaru dari API provider ini"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${isSyncingThis ? "animate-spin text-emerald-600" : ""}`}
                          />
                          <span className="hidden sm:inline">Sync</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  <p className="text-xs text-slate-500 font-medium">Belum ada API Provider yang terhubung.</p>
                  <Link
                    href="/admin/provider"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-emerald-600 hover:underline"
                  >
                    <span>Tambah Provider Sekarang</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Total Alokasi Modal Provider:</span>
            <span className="font-mono font-bold text-slate-900">
              {stats ? formatUSD(stats.totalProviderBalance) : "..."}
            </span>
          </div>
        </div>

        {/* Right Column (5 cols): Multi-Cluster MongoDB Infrastructure with Dropdown Selector */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
                <HardDrive className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-black text-slate-900 text-sm sm:text-base tracking-tight">
                  Cluster Database Node
                </h3>
                <span className="text-[11px] text-slate-400 font-medium">
                  {onlineClusterCount}/{totalClusterNodes} Node Online
                </span>
              </div>
            </div>

            <Link
              href="/admin/server"
              className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
            >
              <span>Konfigurasi</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Server Dropdown Selector */}
          <div className="bg-slate-50 p-2 rounded-2xl border border-slate-200/80">
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-emerald-600 shrink-0 ml-1" />
              <select
                value={selectedServerId}
                onChange={(e) => setSelectedServerId(e.target.value)}
                className="w-full bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer py-1"
              >
                <option value="ALL">🌐 Semua Klaster ({totalClusterNodes} Node Terhubung)</option>
                {(stats?.activeServers || []).map((srv) => (
                  <option key={srv.id} value={srv.id}>
                    {srv.flag || "🌐"} {srv.id} &bull; {srv.regionName} ({srv.isOnline ? `${srv.pingMs || 10}ms` : "Offline"})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Selected Server Content */}
          {selectedServerId === "ALL" || !selectedServer ? (
            <div className="space-y-3">
              {/* Cluster Overview Metrics */}
              <div className="grid grid-cols-3 gap-2">
                <div className="p-3 rounded-2xl bg-emerald-50/50 border border-emerald-100">
                  <span className="text-[10px] font-bold text-emerald-700 uppercase block">Status Node</span>
                  <div className="text-base font-black text-emerald-950 font-mono mt-0.5">
                    {onlineClusterCount}/{totalClusterNodes}
                  </div>
                  <span className="text-[10px] text-emerald-600 font-medium">100% Siap</span>
                </div>

                <div className="p-3 rounded-2xl bg-sky-50/50 border border-sky-100">
                  <span className="text-[10px] font-bold text-sky-700 uppercase block">Rata2 Ping</span>
                  <div className="text-base font-black text-sky-950 font-mono mt-0.5">
                    {clusterAvgLatency} <span className="text-[10px]">ms</span>
                  </div>
                  <span className="text-[10px] text-sky-600 font-medium">Cepat & Stabil</span>
                </div>

                <div className="p-3 rounded-2xl bg-violet-50/50 border border-violet-100">
                  <span className="text-[10px] font-bold text-violet-700 uppercase block">Beban Shard</span>
                  <div className="text-base font-black text-violet-950 font-mono mt-0.5">
                    {totalClusterDocs.toLocaleString()}
                  </div>
                  <span className="text-[10px] text-violet-600 font-medium">Total Dokumen</span>
                </div>
              </div>

              {/* Clickable Quick Server Pills */}
              <div className="pt-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                  Daftar Node Cepat:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(stats?.activeServers || []).map((srv) => (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => setSelectedServerId(srv.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs font-bold bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 hover:border-emerald-300 text-slate-700 transition-colors cursor-pointer"
                    >
                      <span>{srv.flag || "🌐"}</span>
                      <span>{srv.id}</span>
                      <span className={`w-1.5 h-1.5 rounded-full ${srv.isOnline ? "bg-emerald-500" : "bg-rose-500"}`} />
                      <span className="text-[10px] text-slate-400 font-mono">
                        {srv.isOnline ? `${srv.pingMs || 10}ms` : "Off"}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Detailed Card for Selected Node */}
              <div className="p-4 rounded-2xl bg-emerald-50/40 border border-emerald-200/80">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="text-3xl">{selectedServer.flag || "🌐"}</div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-black text-slate-900 text-base">{selectedServer.id}</span>
                        <span className="text-[10px] font-mono font-bold text-slate-500 bg-white px-2 py-0.5 rounded-lg border border-slate-200">
                          {selectedServer.group}
                        </span>
                      </div>
                      <span className="text-xs text-slate-600 font-medium block mt-0.5">
                        {selectedServer.regionName}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`px-2.5 py-1 rounded-xl text-xs font-bold border flex items-center gap-1.5 font-mono ${
                      selectedServer.isOnline
                        ? "bg-white text-emerald-700 border-emerald-200 shadow-xs"
                        : "bg-white text-rose-700 border-rose-200 shadow-xs"
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        selectedServer.isOnline ? "bg-emerald-500 animate-pulse" : "bg-rose-500"
                      }`}
                    />
                    <span>{selectedServer.isOnline ? `${selectedServer.pingMs || 10}ms` : "Offline"}</span>
                  </div>
                </div>

                <div className="mt-3.5 pt-3 border-t border-emerald-100 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 font-medium block">Total Dokumen Shard</span>
                    <span className="font-mono font-black text-slate-900 text-sm">
                      {selectedServer.ordersCount.toLocaleString()} Order
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedServerId("ALL")}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-emerald-700 bg-white border border-emerald-200 hover:bg-emerald-50 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Lihat Semua Node</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Quick Management Shortcuts */}
          <div className="pt-3 border-t border-slate-100">
            <div className="grid grid-cols-3 gap-2">
              <Link
                href="/admin/user"
                className="p-2.5 rounded-2xl bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 text-xs font-bold border border-slate-200/80 transition-all flex flex-col items-center justify-center text-center gap-1 shadow-xs"
              >
                <Users className="w-4 h-4 text-slate-400" />
                <span>Pengguna</span>
              </Link>
              <Link
                href="/admin/cryptomus/setup"
                className="p-2.5 rounded-2xl bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 text-xs font-bold border border-slate-200/80 transition-all flex flex-col items-center justify-center text-center gap-1 shadow-xs"
              >
                <Coins className="w-4 h-4 text-emerald-600" />
                <span>Cryptomus</span>
              </Link>
              <Link
                href="/admin/page-builder"
                className="p-2.5 rounded-2xl bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 text-xs font-bold border border-slate-200/80 transition-all flex flex-col items-center justify-center text-center gap-1 shadow-xs"
              >
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>Page Builder</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* 6. Real-Time Live Order Stream */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-black text-slate-900 text-sm sm:text-base tracking-tight flex items-center gap-2">
                <Database className="w-4 h-4 text-emerald-600" />
                Pesanan Terbaru
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Status Filter Chips */}
            <div className="flex items-center bg-slate-100 p-1 rounded-2xl border border-slate-200/80 text-xs font-bold text-slate-600">
              {["ALL", "Pending", "Processing", "Completed", "Canceled"].map((s) => (
                <button
                  key={s}
                  onClick={() => setOrderFilter(s)}
                  className={`px-2.5 py-1 rounded-xl transition-all cursor-pointer text-[11px] ${
                    orderFilter === s
                      ? "bg-white text-emerald-700 shadow-xs font-extrabold"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            <Link
              href="/admin/history-order"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl text-xs font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-colors"
            >
              <span>Semua Pesanan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Live Orders Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase font-bold text-[11px] tracking-wider">
              <tr>
                <th className="py-3 px-4">Invoice / ID</th>
                <th className="py-3 px-4">Pengguna</th>
                <th className="py-3 px-4">Layanan & Target</th>
                <th className="py-3 px-4 text-center">Jumlah</th>
                <th className="py-3 px-4 text-right">Harga Jual</th>
                <th className="py-3 px-4 text-right">Profit</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Waktu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
              {filteredRecentOrders.length > 0 ? (
                filteredRecentOrders.map((ord) => {
                  const badge = getStatusBadge(ord.status);
                  const isCopied = copiedInvoice === ord.invoice;

                  return (
                    <tr key={ord.id || ord.invoice} className="hover:bg-slate-50/80 transition-colors">
                      {/* Invoice */}
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleCopy(ord.invoice)}
                            className="text-slate-400 hover:text-emerald-600 transition-colors cursor-pointer"
                            title="Salin invoice"
                          >
                            {isCopied ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <span className="text-slate-800">{ord.invoice}</span>
                        </div>
                        {ord.order_id && (
                          <span className="text-[10px] text-slate-400 block font-normal mt-0.5">
                            API ID: {ord.order_id}
                          </span>
                        )}
                      </td>

                      {/* User */}
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-900 block">{ord.user_username}</span>
                        <span className="text-[10px] text-slate-400 uppercase font-semibold">
                          {ord.user_level}
                        </span>
                      </td>

                      {/* Service & Target */}
                      <td className="py-3.5 px-4 max-w-xs">
                        <span className="font-bold text-slate-800 block truncate" title={ord.service_name}>
                          {ord.service_name}
                        </span>
                        <span
                          className="text-[11px] text-slate-400 font-mono block truncate mt-0.5"
                          title={ord.target}
                        >
                          Target: {ord.target}
                        </span>
                      </td>

                      {/* Amount */}
                      <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-800">
                        {ord.amount.toLocaleString()}
                      </td>

                      {/* Sale Price */}
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                        {formatUSD(ord.price_sale)}
                      </td>

                      {/* Profit */}
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-600">
                        +{formatUSD(ord.profit)}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${badge.bg}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                          <span>{badge.label}</span>
                        </span>
                      </td>

                      {/* Time */}
                      <td className="py-3.5 px-4 text-right text-slate-400 font-medium whitespace-nowrap">
                        {formatTimeAgo(ord.create_at)}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 font-medium">
                    {isLoading ? "Memuat aliran pesanan..." : "Tidak ada pesanan pada filter ini."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 7. Bottom Grid: Platform Breakdown + Recent Users (Independent Natural Height) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column (5 cols): Platform Category Distribution */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-6 flex flex-col">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-black text-slate-900 text-sm sm:text-base tracking-tight flex items-center gap-2">
                  <Layers className="w-4 h-4 text-violet-600" />
                  Platform
                </h3>
              </div>

              <Link
                href="/admin/platform"
                className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1"
              >
                <span>Semua Platform</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              {stats && stats.platforms.length > 0 ? (
                stats.platforms.map((p) => (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200/80 hover:bg-white hover:border-emerald-300 hover:shadow-xs transition-all flex flex-col justify-between"
                  >
                    <p className="font-bold text-slate-900 text-xs sm:text-sm">{p.name}</p>
                    <p className="text-[11px] text-emerald-600 font-bold mt-1">
                      {p._count.categories} Kategori Layanan
                    </p>
                  </div>
                ))
              ) : (
                <div className="col-span-2 p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl">
                  Belum ada platform yang terdaftar.
                </div>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Total Layanan Aktif:</span>
            <span className="font-mono font-bold text-slate-900">
              {stats ? `${stats.servicesCount} Layanan` : "..."}
            </span>
          </div>
        </div>

        {/* Right Column (7 cols): Latest Registered Users */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col">
          <div>
            <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-black text-slate-900 text-sm sm:text-base tracking-tight flex items-center gap-2">
                  <Users className="w-4 h-4 text-emerald-600" />
                  Pengguna Terdaftar Terbaru
                </h3>
              </div>

              <Link
                href="/admin/user"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-xs font-bold text-emerald-600 bg-emerald-50 border border-emerald-200/80 hover:bg-emerald-100/80 transition-colors"
              >
                <span>Kelola User</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 uppercase font-bold text-[11px] tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Pengguna</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Level</th>
                    <th className="py-3 px-4 text-right">Saldo</th>
                    <th className="py-3 px-4 text-right">Tanggal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                  {stats && stats.recentUsers.length > 0 ? (
                    stats.recentUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 font-bold text-slate-900">
                          {u.username}
                        </td>
                        <td className="py-3 px-4 text-slate-500 truncate max-w-xs">{u.email}</td>
                        <td className="py-3 px-4">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              u.level === "Admin"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-slate-100 text-slate-700 border border-slate-200"
                            }`}
                          >
                            {u.level}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-900 text-right">
                          {formatUSD(Number(u.balance || 0))}
                        </td>
                        <td className="py-3 px-4 text-right text-slate-400 whitespace-nowrap">
                          {new Date(u.create_at).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400">
                        Belum ada data pengguna.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-medium bg-slate-50/40">
            <span>Total Saldo Dompet Member:</span>
            <span className="font-mono font-bold text-slate-900">
              {stats ? formatUSD(stats.totalUserBalance) : "..."}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
