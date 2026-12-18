"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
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
  Globe,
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
  const metricMode = "volume" as const;
  const [chartRange, setChartRange] = useState<"24h" | "7d" | "30d">("7d");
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

  const sourcePoints: ChartDataPoint[] = useMemo(() => {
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

  // Match the reference chart's period switcher without manufacturing data.
  // The API currently provides a seven-day series, so 24h focuses on today
  // and 30d keeps the available series visible until the API exposes 30 days.
  const points = useMemo(() => {
    if (chartRange === "24h") return sourcePoints.slice(-1);
    return sourcePoints;
  }, [chartRange, sourcePoints]);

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
  const hasData =
    totals.ordersVolume + totals.depositsVolume + totals.ordersCount + totals.depositsCount > 0;

  // Canvas geometry (width follows the container, height follows the width)
  const width = chartWidth > 0 ? chartWidth : 720;
  const isCompact = width < 520;
  const svgH = isCompact ? 260 : 285;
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
      if (metricMode === "volume") max = Math.max(max, pt.ordersVolume, pt.depositsVolume);
      else max = Math.max(max, pt.ordersCount, pt.depositsCount);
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
  }, [points, metricMode, padT, plotH]);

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
    <section className="adm-panel adm-chart adm-reference-chart" aria-labelledby="adm-chart-title">
      <div className="adm-chart-head">
        <div>
          <h2 id="adm-chart-title" className="adm-chart-head__title">Statistik Transaksi &amp; Deposit</h2>
          <p className="adm-chart-head__sub">Arahkan kursor atau sentuh grafik untuk melihat detail per periode.</p>
        </div>
        <div className="adm-chart-range" role="group" aria-label="Pilih rentang waktu">
          {([['24h', '24 Jam'], ['7d', '7 Hari'], ['30d', '30 Hari']] as const).map(([value, label]) => (
            <button key={value} type="button" onClick={() => setChartRange(value)} aria-pressed={chartRange === value} className={chartRange === value ? "is-on" : ""}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="adm-chart-legend adm-reference-chart__legend">
        <div className="adm-chart-legend__item">
          <span className="adm-chart__dot adm-chart__dot--order" aria-hidden="true" />
          <span>Total Transaksi</span>
          <strong>{metricMode === "volume" ? formatUSD(totals.ordersVolume) : totals.ordersCount.toLocaleString()}</strong>
        </div>
        <div className="adm-chart-legend__item">
          <span className="adm-chart__dot adm-chart__dot--deposit" aria-hidden="true" />
          <span>Total Deposit</span>
          <strong>{metricMode === "volume" ? formatUSD(totals.depositsVolume) : totals.depositsCount.toLocaleString()}</strong>
        </div>
        <div className="adm-chart-legend__item adm-chart-legend__item--muted">
          <span>Hari ini</span>
          <strong>{formatUSD(todayOmset)}</strong>
          <span className="adm-chart-legend__meta">+{todayOrdersCount} order</span>
        </div>
      </div>

      {/* 3. Interactive SVG Chart Canvas */}
      <div className="adm-chart__canvas adm-reference-chart__canvas">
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
                <stop offset="0%" stopColor="var(--chart-orders)" stopOpacity="0.22" />
                <stop offset="100%" stopColor="var(--chart-orders)" stopOpacity="0.02" />
              </linearGradient>

              <linearGradient id="depositGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-deposits)" stopOpacity="0.2" />
                <stop offset="100%" stopColor="var(--chart-deposits)" stopOpacity="0.02" />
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
                  stroke="var(--color-rule)"
                  strokeWidth="1"
                  strokeDasharray={idx === ticks.length - 1 ? undefined : "4 4"}
                />
                <text
                  x={padL - 8}
                  y={tick.y + 3.5}
                  textAnchor="end"
                  fontSize={isCompact ? 9 : 10}
                  fill="var(--color-muted)"
                  className="font-mono font-medium"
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
                fill="var(--color-rule-2)"
                opacity={0.25}
              />
            )}

            {/* Area fills */}
            {depositArea && (
              <path d={depositArea} fill="url(#depositGrad)" />
            )}

            {orderArea && (
              <path d={orderArea} fill="url(#orderGrad)" />
            )}

            {/* Line strokes */}
            {depositLine && (
              <>
                <path
                  d={depositLine}
                  fill="none"
                  stroke="var(--chart-deposits)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </>
            )}

            {orderLine && (
              <path
                d={orderLine}
                fill="none"
                stroke="var(--chart-orders)"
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
                  {dPt && (
                    <circle
                      cx={dPt.x}
                      cy={dPt.y}
                      r={isHovered ? 5 : 2.5}
                      fill="var(--chart-deposits)"
                      stroke="var(--color-cotton)"
                      strokeWidth={isHovered ? 2.5 : 1.5}
                    />
                  )}

                  {oPt && (
                    <circle
                      cx={oPt.x}
                      cy={oPt.y}
                      r={isHovered ? 5 : 2.5}
                      fill="var(--chart-orders)"
                      stroke="var(--color-cotton)"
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
                  fill={isHovered ? "var(--color-ink)" : "var(--color-muted)"}
                  className="font-medium"
                >
                  {pt.label}
                </text>
              );
            })}
          </svg>

          {/* Follow-cursor tooltip */}
          {hoveredPoint && (
            <div
              className="adm-chart__tip"
              style={{ left: tooltipLeft, width: tooltipWidth, transform: "translateX(-50%)" }}
            >
              <b>
                {hoveredPoint.dayName}, {hoveredPoint.label}
              </b>
              <div>
                <span>Pesanan</span>
                <span className="fig">
                  {metricMode === "volume"
                    ? formatUSD(hoveredPoint.ordersVolume)
                    : `${hoveredPoint.ordersCount} order`}
                </span>
              </div>
              <div>
                <span>Deposit</span>
                <span className="fig">
                  {metricMode === "volume"
                    ? formatUSD(hoveredPoint.depositsVolume)
                    : `${hoveredPoint.depositsCount} deposit`}
                </span>
              </div>
              <div>
                <span>Total</span>
                <span className="fig">
                  {metricMode === "volume"
                    ? formatUSD(hoveredPoint.ordersVolume + hoveredPoint.depositsVolume)
                    : `${hoveredPoint.ordersCount + hoveredPoint.depositsCount} transaksi`}
                </span>
              </div>
            </div>
          )}

          {/* Empty state */}
          {!hasData && (
            <div className="adm-chart__empty">
              <BarChart3 aria-hidden="true" />
              <p>Belum ada transaksi pada 7 hari terakhir</p>
            </div>
          )}
        </div>
      </div>
    </section>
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

  // Load failure for the error state
  const [loadError, setLoadError] = useState<string | null>(null);

  // Filter and node selection live in the URL so the state survives a reload
  const router = useRouter();
  const searchParams = useSearchParams();
  const [orderFilter, setOrderFilter] = useState<string>(searchParams.get("order") || "ALL");
  const [selectedServerId, setSelectedServerId] = useState<string>(searchParams.get("node") || "ALL");

  const setUrlState = useCallback(
    (key: string, value: string, fallback: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (!value || value === fallback) params.delete(key);
      else params.set(key, value);
      router.replace(`/admin${params.toString() ? `?${params.toString()}` : ""}`, { scroll: false });
    },
    [router, searchParams]
  );

  useEffect(() => {
    setOrderFilter(searchParams.get("order") || "ALL");
    setSelectedServerId(searchParams.get("node") || "ALL");
  }, [searchParams]);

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
          setLoadError(null);
          if (isManual) {
            toast.success("Data Diperbarui", "Analitik dan monitoring sistem berhasil disegarkan.");
          }
        } else {
          setLoadError(json.message || "Gagal mengambil data statistik.");
          if (isManual) {
            toast.error("Gagal Memuat", json.message || "Gagal mengambil data statistik.");
          }
        }
      } catch (err: any) {
        console.error("Dashboard fetch error:", err);
        setLoadError("Tidak dapat terhubung ke server API.");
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

  const statusClass = (status: string) => {
    const s = (status || "").toLowerCase();
    if (s === "completed" || s === "success") return "adm-status adm-status--done";
    if (s === "processing" || s === "in progress" || s === "in_progress") return "adm-status adm-status--run";
    if (s === "pending") return "adm-status adm-status--wait";
    if (s === "canceled" || s === "cancelled" || s === "error" || s === "partial") return "adm-status adm-status--fail";
    return "adm-status";
  };

  return (
    <div className="adm-page">
            {/* 1. Page header */}
      <div className="adm-pagehead">
        <div>
          <div className="adm-breadcrumb">
            <span>Sociolizy</span>
            <span>/</span>
            <span className="adm-breadcrumb__current">Dashboard</span>
          </div>
          <h1 className="adm-pagehead__title">Ringkasan Panel Admin</h1>
          <p className="adm-pagehead__sub">
            Pantau pesanan, deposit, provider, dan kesehatan sistem dalam satu layar.
            {stats?.lastUpdated ? (
              <span className="adm-command__updated"> ? Diperbarui {formatTimeAgo(stats.lastUpdated)}</span>
            ) : null}
          </p>
        </div>
        <div className="adm-pagehead__actions">
          <span
            className={`adm-beacon${
              stats?.systemStatus === "warning"
                ? " adm-beacon--warn"
                : stats?.systemStatus === "critical"
                  ? " adm-beacon--bad"
                  : ""
            }`}
          >
            {stats?.systemStatus === "operational"
              ? "Sistem operasional"
              : stats?.systemStatus === "warning"
                ? "Perhatian sistem"
                : stats?.systemStatus === "critical"
                  ? "Status kritis"
                  : "Memeriksa sistem"}
          </span>
          <div className="adm-seg" role="group" aria-label="Interval pembaruan otomatis">
            <span className="adm-seg__cap">
              <Radio aria-hidden="true" />
              Live
            </span>
            {[
              { label: "Off", value: 0 },
              { label: "10s", value: 10 },
              { label: "30s", value: 30 },
              { label: "60s", value: 60 },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setRefreshInterval(opt.value);
                  if (opt.value > 0) setCountdown(opt.value);
                }}
                aria-pressed={refreshInterval === opt.value}
                className={refreshInterval === opt.value ? "is-on" : ""}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => fetchStats(true)}
            disabled={isLoading || isRefreshing}
            className="adm-btn"
            title="Segarkan data sekarang"
          >
            <RefreshCw aria-hidden="true" className={isRefreshing ? "animate-spin" : ""} />
            <span>Segarkan</span>
            {refreshInterval > 0 && <span className="fig">{countdown}s</span>}
          </button>
          <Link href="/admin/service/create" className="adm-btn adm-btn--primary">
            <PackageCheck aria-hidden="true" />
            <span>Layanan baru</span>
          </Link>
        </div>
      </div>

      {/* 2. Load error */}
      {loadError && (
        <div className="adm-alert adm-alert--danger" role="alert">
          <div className="adm-alert__body">
            <AlertTriangle aria-hidden="true" />
            <div>
              <b>Data statistik gagal dimuat</b>
              <span>{loadError}</span>
            </div>
          </div>
          <button
            type="button"
            className="adm-btn adm-btn--sm"
            onClick={() => fetchStats(true)}
          >
            <RefreshCw aria-hidden="true" />
            Coba lagi
          </button>
        </div>
      )}

      {/* 3. System diagnostic alerts */}
      {stats?.systemAlerts && stats.systemAlerts.length > 0 && (
        <div className="adm-alerts">
          {stats.systemAlerts.map((alert, idx) => {
            const isDanger = alert.type === "danger";
            const isWarning = alert.type === "warning";
            const isSuccess = alert.type === "success";

            return (
              <div
                key={idx}
                className={`adm-alert${
                  isDanger
                    ? " adm-alert--danger"
                    : isWarning
                      ? " adm-alert--warning"
                      : isSuccess
                        ? " adm-alert--success"
                        : ""
                }`}
              >
                <div className="adm-alert__body">
                  {isDanger ? (
                    <AlertTriangle aria-hidden="true" />
                  ) : isWarning ? (
                    <Clock aria-hidden="true" />
                  ) : isSuccess ? (
                    <CheckCircle2 aria-hidden="true" />
                  ) : (
                    <LifeBuoy aria-hidden="true" />
                  )}
                  <div>
                    <b>{alert.title}</b>
                    <span>{alert.message}</span>
                  </div>
                </div>

                {alert.actionLink && alert.actionText && (
                  <Link href={alert.actionLink} className="adm-btn adm-btn--sm">
                    {alert.actionText}
                    <ArrowRight aria-hidden="true" />
                  </Link>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 4. KPI cards */}
      <section className="adm-figures" aria-label="Angka utama">
        {isLoading && !stats ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="adm-figure" aria-hidden="true">
              <div className="adm-figure__head">
                <span className="adm-skeleton adm-skeleton--line" style={{ width: "6rem" }} />
                <span className="adm-skeleton" style={{ width: 40, height: 40, borderRadius: 12 }} />
              </div>
              <span className="adm-skeleton adm-skeleton--figure" />
            </div>
          ))
        ) : (
          <>
            <article className="adm-figure">
              <div className="adm-figure__head">
                <div>
                  <p className="adm-figure__label">Total Omset</p>
                </div>
                <div className="adm-figure__icon"><DollarSign aria-hidden="true" /></div>
              </div>
              <div className="adm-figure__value">{stats ? formatUSD(stats.totalOmset) : "?"}</div>
              <div className="adm-figure__meta">
                <span className="adm-figure__delta"><ArrowUpRight aria-hidden="true" style={{width:12,height:12}} />+{stats ? formatUSD(stats.todayOmset) : "?"}</span>
                <span>hari ini</span>
              </div>
            </article>

            <article className="adm-figure">
              <div className="adm-figure__head">
                <div>
                  <p className="adm-figure__label">Keuntungan Bersih</p>
                </div>
                <div className="adm-figure__icon" style={{background:'#ecfdf5', color:'#059669'}}><TrendingUp aria-hidden="true" /></div>
              </div>
              <div className="adm-figure__value">{stats ? formatUSD(stats.totalProfit) : "?"}</div>
              <div className="adm-figure__meta">
                <span className="adm-figure__delta">Margin {marginPct}%</span>
                <span>+{stats ? formatUSD(stats.todayProfit) : "?"} hari ini</span>
              </div>
            </article>

            <article className="adm-figure">
              <div className="adm-figure__head">
                <div>
                  <p className="adm-figure__label">Total Pesanan</p>
                </div>
                <div className="adm-figure__icon" style={{background:'#eff6ff', color:'#2563eb'}}><ShoppingCart aria-hidden="true" /></div>
              </div>
              <div className="adm-figure__value">{stats ? stats.totalOrders.toLocaleString() : "?"}</div>
              <div className="adm-figure__meta">
                <span className="adm-figure__delta">+{stats ? stats.todayOrdersCount : "?"}</span>
                <span>pesanan hari ini</span>
              </div>
            </article>

            <article className="adm-figure">
              <div className="adm-figure__head">
                <div>
                  <p className="adm-figure__label">Saldo Provider</p>
                </div>
                <div className="adm-figure__icon" style={{background:'#fffbeb', color:'#d97706'}}><Wallet aria-hidden="true" /></div>
              </div>
              <div className="adm-figure__value">{stats ? formatUSD(stats.totalProviderBalance) : "?"}</div>
              <div className="adm-figure__meta">
                <span>{stats ? `${stats.providers.length} supplier` : "Supplier"}</span>
                {stats && stats.lowBalanceCount > 0 ? (
                  <span className="adm-figure__delta is-down">{stats.lowBalanceCount} menipis</span>
                ) : (
                  <span className="adm-figure__delta">Aman</span>
                )}
              </div>
            </article>
          </>
        )}
      </section>

      {/* 5. Chart + ringkasan */}
      <div className="adm-grid-chart">
        <RealtimeTransactionChart
          chartData={stats?.chartData}
          todayOmset={stats?.todayOmset || 0}
          todayOrdersCount={stats?.todayOrdersCount || 0}
          formatUSD={formatUSD}
        />

        <section className="adm-panel adm-sidepanel" aria-labelledby="adm-summary-title">
          <div className="adm-panel__head">
            <div>
              <h2 id="adm-summary-title">
                <ShieldCheck aria-hidden="true" />
                Ringkasan Sistem
              </h2>
              <p className="adm-panel__sub">Status layanan, deposit, dan dukungan.</p>
            </div>
          </div>
          <div className="adm-summary-list">
            <div className="adm-summary-row">
              <span className="adm-summary-label"><Users aria-hidden="true" /> Total member</span>
              <span className="adm-summary-value">{stats ? stats.usersCount.toLocaleString() : "?"}</span>
            </div>
            <div className="adm-summary-row">
              <span className="adm-summary-label"><PackageCheck aria-hidden="true" /> Layanan aktif</span>
              <span className="adm-summary-value">{stats ? stats.servicesCount.toLocaleString() : "?"}</span>
            </div>
            <div className="adm-summary-row">
              <span className="adm-summary-label"><CreditCard aria-hidden="true" /> Deposit paid</span>
              <span className="adm-summary-value">{stats ? stats.totalDepositsCount.toLocaleString() : "?"}</span>
            </div>
            <div className="adm-summary-row">
              <span className="adm-summary-label"><Wallet aria-hidden="true" /> Total deposit</span>
              <span className="adm-summary-value">{stats ? formatUSD(stats.totalDepositsPaid) : "?"}</span>
            </div>
            <div className="adm-summary-row">
              <span className="adm-summary-label"><LifeBuoy aria-hidden="true" /> Tiket terbuka</span>
              <span className="adm-summary-value">{stats ? stats.openTicketsCount.toLocaleString() : "?"}</span>
            </div>
          </div>
          <div className="adm-summary-note">
            <span className={`adm-summary-pill ${stats?.systemStatus === 'critical' ? 'is-bad' : stats?.systemStatus === 'warning' ? 'is-warn' : 'is-ok'}`}>
              {stats?.systemStatus === "operational" ? "Operasional" : stats?.systemStatus === "warning" ? "Perlu perhatian" : stats?.systemStatus === "critical" ? "Kritis" : "Memeriksa"}
            </span>
            <span className="adm-summary-note__text">{stats ? `${stats.categoriesCount} kategori ? ${stats.platformsCount} platform` : "Memuat ringkasan..."}</span>
          </div>
        </section>
      </div>

      {/* Quick actions */}
      <section className="adm-quick" aria-label="Aksi cepat">
        <div className="adm-quick__head">
          <div>
            <h2>Aksi Cepat Panel</h2>
            <p>Pintasan operasional untuk tugas admin yang sering dipakai.</p>
          </div>
        </div>
        <div className="adm-quick__actions">
          <button type="button" onClick={() => fetchStats(true)} disabled={isLoading || isRefreshing} className="adm-btn adm-btn--primary">
            <RefreshCw aria-hidden="true" className={isRefreshing ? "animate-spin" : ""} />
            <span>{isRefreshing ? "Memuat..." : "Refresh Data"}</span>
          </button>
          <button type="button" onClick={handleSyncAllProviders} disabled={isSyncingAllProviders} className="adm-btn">
            <RotateCcw aria-hidden="true" className={isSyncingAllProviders ? "animate-spin" : ""} />
            <span>{isSyncingAllProviders ? "Sinkronisasi..." : "Sync Semua Provider"}</span>
          </button>
          <Link href="/admin/service/create" className="adm-btn">
            <PackageCheck aria-hidden="true" />
            <span>Tambah Layanan</span>
          </Link>
          <Link href="/admin/history-order" className="adm-btn">
            <ShoppingCart aria-hidden="true" />
            <span>Riwayat Order</span>
          </Link>
          <Link href="/admin/ticket" className="adm-btn">
            <LifeBuoy aria-hidden="true" />
            <span>Pusat Bantuan</span>
          </Link>
        </div>
      </section>

      {/* 6. Order pipeline */}
      <section className="adm-panel" aria-labelledby="adm-pipeline-title">
        <div className="adm-panel__head">
          <h2 id="adm-pipeline-title">
            <Activity aria-hidden="true" />
            Status pesanan
          </h2>
          <Link href="/admin/history-order" className="adm-link">
            Riwayat order lengkap
            <ChevronRight aria-hidden="true" />
          </Link>
        </div>

        {isLoading && !stats ? (
          <div className="adm-panel__body" aria-hidden="true">
            <span className="adm-skeleton adm-skeleton--line" style={{ width: "100%", height: "10px" }} />
          </div>
        ) : (
          <>
            <div
              className="adm-queue__bar"
              role="img"
              aria-label={`Selesai ${completedCount}, diproses ${processingCount}, antrian ${pendingCount}, gagal ${errorCount}`}
            >
              <span className="is-done" style={{ width: `${completedPct}%` }} />
              <span className="is-run" style={{ width: `${processingPct}%` }} />
              <span className="is-wait" style={{ width: `${pendingPct}%` }} />
              <span className="is-fail" style={{ width: `${errorPct}%` }} />
            </div>

            {stats && totalOrdersCount === 0 && (
              <p className="adm-state adm-state--inline">
                <span>Belum ada pesanan. Antrian terisi saat order pertama masuk.</span>
              </p>
            )}

            <div className="adm-stops">
              <Link href="/admin/history-order?status=Completed" className="adm-stop">
                <span className="adm-stop__label">
                  <i className="is-done" aria-hidden="true" />
                  Selesai
                </span>
                <span className="adm-stop__n">{completedCount.toLocaleString()}</span>
                <span className="adm-stop__pct">{completedPct.toFixed(1)}% dari total</span>
              </Link>

              <Link href="/admin/history-order?status=Processing" className="adm-stop">
                <span className="adm-stop__label">
                  <i className="is-run" aria-hidden="true" />
                  Diproses
                </span>
                <span className="adm-stop__n">{processingCount.toLocaleString()}</span>
                <span className="adm-stop__pct">{processingPct.toFixed(1)}% di provider</span>
              </Link>

              <Link href="/admin/history-order?status=Pending" className="adm-stop">
                <span className="adm-stop__label">
                  <i className="is-wait" aria-hidden="true" />
                  Antrian
                </span>
                <span className="adm-stop__n">{pendingCount.toLocaleString()}</span>
                <span className="adm-stop__pct">{pendingPct.toFixed(1)}% menunggu kirim</span>
              </Link>

              <Link href="/admin/history-order?status=Canceled" className="adm-stop">
                <span className="adm-stop__label">
                  <i className="is-fail" aria-hidden="true" />
                  Gagal / batal
                </span>
                <span className="adm-stop__n">{errorCount.toLocaleString()}</span>
                <span className="adm-stop__pct">{errorPct.toFixed(1)}% pengembalian</span>
              </Link>
            </div>
          </>
        )}
      </section>

      {/* 7. Providers and cluster */}
      <div className="adm-split adm-split--7-5">
        {/* Provider ledger */}
        <section className="adm-panel" aria-labelledby="adm-provider-title">
          <div className="adm-panel__head">
            <h2 id="adm-provider-title">
              <Server aria-hidden="true" />
              Saldo provider
            </h2>
            <div className="adm-panel__tools">
              <button
                type="button"
                onClick={handleSyncAllProviders}
                disabled={isSyncingAllProviders || !stats?.providers?.length}
                className="adm-btn adm-btn--sm"
              >
                <RefreshCw
                  aria-hidden="true"
                  className={isSyncingAllProviders ? "animate-spin" : ""}
                />
                {isSyncingAllProviders ? "Menyinkronkan" : "Sync semua"}
              </button>
              <Link href="/admin/provider" className="adm-link">
                Kelola
              </Link>
            </div>
          </div>

          {isLoading && !stats ? (
            <div aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className="adm-skeleton adm-skeleton--row" />
              ))}
            </div>
          ) : stats && stats.providers.length > 0 ? (
            <div className="adm-providers__list">
              {stats.providers.map((prov) => {
                const isSyncingThis = syncingProviderId === prov.id;
                const isLow = prov.status === "low";
                const isCrit = prov.status === "critical";

                return (
                  <div key={prov.id} className="adm-provider">
                    <div className="adm-provider__id">
                      <span
                        className={`adm-provider__mark${
                          isCrit ? " is-crit" : isLow ? " is-low" : ""
                        }`}
                        aria-hidden="true"
                      >
                        <Server />
                      </span>
                      <div>
                        <b>{prov.name}</b>
                        <span title={prov.url}>
                          {prov.slug} · {prov.url || "URL belum dikonfigurasi"}
                        </span>
                      </div>
                    </div>

                    <div className="adm-provider__right">
                      <span className="adm-provider__bal">
                        {formatUSD(prov.balance)}
                      </span>
                      {isCrit && <span className="adm-tag adm-tag--bad">Kritis</span>}
                      {isLow && <span className="adm-tag adm-tag--warn">Menipis</span>}
                      <button
                        type="button"
                        onClick={() => handleSyncProvider(prov.id, prov.name)}
                        disabled={isSyncingThis || isSyncingAllProviders}
                        className="adm-btn adm-btn--sm"
                        title="Tarik saldo terbaru dari API provider ini"
                      >
                        <RefreshCw
                          aria-hidden="true"
                          className={isSyncingThis ? "animate-spin" : ""}
                        />
                        Sync
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="adm-state">
              <Server aria-hidden="true" />
              <b>Belum ada provider terhubung</b>
              <span>Tambahkan API supplier untuk menarik saldo dan meneruskan order.</span>
              <Link href="/admin/provider" className="adm-btn adm-btn--sm">
                Tambah provider
              </Link>
            </div>
          )}

          <div className="adm-panel__foot">
            <span>Modal provider</span>
            <b className="fig">
              {stats ? formatUSD(stats.totalProviderBalance) : "·"}
            </b>
          </div>
        </section>

        {/* Cluster database */}
        <section className="adm-panel" aria-labelledby="adm-cluster-title">
          <div className="adm-panel__head">
            <h2 id="adm-cluster-title">
              <HardDrive aria-hidden="true" />
              Cluster database
            </h2>
            <Link href="/admin/server" className="adm-link">
              Konfigurasi
            </Link>
          </div>

          {isLoading && !stats ? (
            <div aria-hidden="true">
              <div className="adm-skeleton adm-skeleton--row" />
              <div className="adm-skeleton adm-skeleton--row" />
            </div>
          ) : (
            <>
              <div className="adm-field">
                <Server aria-hidden="true" />
                <select
                  value={selectedServerId}
                  onChange={(e) => {
                    setSelectedServerId(e.target.value);
                    setUrlState("node", e.target.value, "ALL");
                  }}
                  aria-label="Pilih node database"
                >
                  <option value="ALL">
                    Semua klaster ({totalClusterNodes} node)
                  </option>
                  {(stats?.activeServers || []).map((srv) => (
                    <option key={srv.id} value={srv.id}>
                      {srv.id} · {srv.regionName} (
                      {srv.isOnline ? `${srv.pingMs || 10}ms` : "Offline"})
                    </option>
                  ))}
                </select>
              </div>

              {stats && stats.activeServers.length === 0 ? (
                <div className="adm-state">
                  <HardDrive aria-hidden="true" />
                  <b>Belum ada node terdaftar</b>
                  <span>Hubungkan server MongoDB untuk memantau klaster.</span>
                  <Link href="/admin/server" className="adm-btn adm-btn--sm">
                    Atur server
                  </Link>
                </div>
              ) : selectedServerId === "ALL" || !selectedServer ? (
                <>
                  <div className="adm-cluster__grid">
                    <div className="adm-cluster__cell">
                      <span>Status node</span>
                      <b>
                        {onlineClusterCount}/{totalClusterNodes}
                      </b>
                      <small>Online</small>
                    </div>
                    <div className="adm-cluster__cell">
                      <span>Rata ping</span>
                      <b>
                        {clusterAvgLatency}
                        <small> ms</small>
                      </b>
                    </div>
                    <div className="adm-cluster__cell">
                      <span>Beban shard</span>
                      <b>{totalClusterDocs.toLocaleString()}</b>
                      <small>Dokumen</small>
                    </div>
                  </div>

                  <div className="adm-panel__body" style={{ paddingTop: 0 }}>
                    <span className="adm-mono">Node cepat</span>
                    <div
                      style={{
                        display: "flex",
                        flexWrap: "wrap",
                        gap: "var(--space-2xs)",
                        marginTop: "var(--space-xs)",
                      }}
                    >
                      {(stats?.activeServers || []).map((srv) => (
                        <button
                          key={srv.id}
                          type="button"
                          onClick={() => {
                            setSelectedServerId(srv.id);
                            setUrlState("node", srv.id, "ALL");
                          }}
                          className="adm-btn adm-btn--sm"
                        >
                          {srv.flag ? (
                            <span aria-hidden="true">{srv.flag}</span>
                          ) : (
                            <Globe aria-hidden="true" />
                          )}
                          {srv.id}
                          <span
                            className={`adm-dot${srv.isOnline ? " is-ok" : " is-bad"}`}
                            aria-hidden="true"
                          />
                          <span className="fig">
                            {srv.isOnline ? `${srv.pingMs || 10}ms` : "Off"}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="adm-cluster__node">
                  <div className="adm-cluster__node-head">
                    <div className="adm-cluster__meta">
                      <span className="adm-cluster__flag" aria-hidden="true">
                        {selectedServer.flag || <Globe />}
                      </span>
                      <b>{selectedServer.id}</b>
                      <span className="adm-tag">{selectedServer.group}</span>
                      <span className="adm-mono">{selectedServer.regionName}</span>
                    </div>
                    <span className="adm-tag">
                      {selectedServer.isOnline
                        ? `${selectedServer.pingMs || 10}ms`
                        : "Offline"}
                    </span>
                  </div>

                  <div className="adm-cluster__grid" style={{ padding: 0, marginTop: "var(--space-sm)" }}>
                    <div className="adm-cluster__cell">
                      <span>Dokumen shard</span>
                      <b>{selectedServer.ordersCount.toLocaleString()}</b>
                      <small>Order</small>
                    </div>
                    <div className="adm-cluster__cell">
                      <span>Status</span>
                      <b>{selectedServer.isOnline ? "Online" : "Offline"}</b>
                      <small>{selectedServer.group}</small>
                    </div>
                    <div className="adm-cluster__cell">
                      <span>Ping</span>
                      <b>{selectedServer.isOnline ? `${selectedServer.pingMs || 10}` : "·"}</b>
                      <small>ms</small>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedServerId("ALL");
                      setUrlState("node", "ALL", "ALL");
                    }}
                    className="adm-btn adm-btn--sm"
                    style={{ marginTop: "var(--space-sm)" }}
                  >
                    <RotateCcw aria-hidden="true" />
                    Lihat semua node
                  </button>
                </div>
              )}

              <div className="adm-cluster__shortcuts">
                <Link href="/admin/user" className="adm-shortcut">
                  <Users aria-hidden="true" />
                  Pengguna
                </Link>
                <Link href="/admin/cryptomus/setup" className="adm-shortcut">
                  <Coins aria-hidden="true" />
                  Cryptomus
                </Link>
                <Link href="/admin/page-builder" className="adm-shortcut">
                  <Sparkles aria-hidden="true" />
                  Page builder
                </Link>
              </div>
            </>
          )}
        </section>
      </div>

      {/* 8. The order ledger */}
      <section className="adm-panel" aria-labelledby="adm-orders-title">
        <div className="adm-panel__head">
          <h2 id="adm-orders-title">
            <Database aria-hidden="true" />
            Pesanan terbaru
          </h2>

          <div className="adm-panel__tools">
            <div className="adm-chips" role="group" aria-label="Filter status pesanan">
              {["ALL", "Pending", "Processing", "Completed", "Canceled"].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setOrderFilter(s);
                    setUrlState("order", s, "ALL");
                  }}
                  aria-pressed={orderFilter === s}
                  className={orderFilter === s ? "is-on" : ""}
                >
                  {s === "ALL" ? "Semua" : s}
                </button>
              ))}
            </div>

            <Link href="/admin/history-order" className="adm-btn adm-btn--sm">
              Semua pesanan
              <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="adm-tablewrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Pengguna</th>
                <th>Layanan dan target</th>
                <th className="r">Jumlah</th>
                <th className="r">Harga jual</th>
                <th className="r">Profit</th>
                <th className="c">Status</th>
                <th className="r">Waktu</th>
              </tr>
            </thead>
            <tbody>
              {isLoading && !stats ? (
                [0, 1, 2, 3].map((i) => (
                  <tr key={i} className="adm-skeleton-row" aria-hidden="true">
                    <td colSpan={8}>
                      <div className="adm-skeleton adm-skeleton--line" style={{ width: "100%" }} />
                    </td>
                  </tr>
                ))
              ) : loadError && !stats ? (
                <tr>
                  <td colSpan={8}>
                    <div className="adm-state adm-state--error adm-state--inline">
                      <AlertTriangle aria-hidden="true" />
                      <span>{loadError}</span>
                      <button
                        type="button"
                        className="adm-btn adm-btn--sm"
                        onClick={() => fetchStats(true)}
                      >
                        Coba lagi
                      </button>
                    </div>
                  </td>
                </tr>
              ) : filteredRecentOrders.length > 0 ? (
                filteredRecentOrders.map((ord) => {
                  const isCopied = copiedInvoice === ord.invoice;

                  return (
                    <tr key={ord.id || ord.invoice}>
                      <td>
                        <span className="adm-invoice">
                          <button
                            type="button"
                            onClick={() => handleCopy(ord.invoice)}
                            title="Salin invoice"
                            aria-label={`Salin invoice ${ord.invoice}`}
                          >
                            {isCopied ? (
                              <Check aria-hidden="true" />
                            ) : (
                              <Copy aria-hidden="true" />
                            )}
                          </button>
                          {ord.invoice}
                        </span>
                        {ord.order_id && (
                          <span className="adm-cell-sub">API {ord.order_id}</span>
                        )}
                      </td>

                      <td className="is-strong">
                        {ord.user_username}
                        <span className="adm-cell-sub">{ord.user_level}</span>
                      </td>

                      <td>
                        <span
                          className="adm-cell-trunc adm-strong"
                          title={ord.service_name}
                        >
                          {ord.service_name}
                        </span>
                        <span className="adm-cell-sub adm-cell-trunc" title={ord.target}>
                          Target {ord.target}
                        </span>
                      </td>

                      <td className="r is-num">{ord.amount.toLocaleString()}</td>
                      <td className="r is-num">{formatUSD(ord.price_sale)}</td>
                      <td className="r is-profit">+{formatUSD(ord.profit)}</td>

                      <td className="c">
                        <span className={statusClass(ord.status)}>
                          <i aria-hidden="true" />
                          {ord.status}
                        </span>
                      </td>

                      <td className="r is-faint">{formatTimeAgo(ord.create_at)}</td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8}>
                    <div className="adm-state">
                      <Database aria-hidden="true" />
                      <b>Tidak ada pesanan pada filter ini</b>
                      <span>Ubah filter status atau tunggu order baru masuk.</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 9. Platform and users */}
      <div className="adm-split adm-split--5-7">
        {/* Platform distribution */}
        <section className="adm-panel" aria-labelledby="adm-platform-title">
          <div className="adm-panel__head">
            <h2 id="adm-platform-title">
              <Layers aria-hidden="true" />
              Platform
            </h2>
            <Link href="/admin/platform" className="adm-link">
              Semua platform
            </Link>
          </div>

          {isLoading && !stats ? (
            <div aria-hidden="true">
              <div className="adm-skeleton adm-skeleton--row" />
              <div className="adm-skeleton adm-skeleton--row" />
            </div>
          ) : stats && stats.platforms.length > 0 ? (
            <div className="adm-platforms">
              {stats.platforms.map((p) => (
                <div key={p.id} className="adm-platform">
                  <b>{p.name}</b>
                  <span>{p._count.categories} kategori layanan</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="adm-state">
              <Layers aria-hidden="true" />
              <b>Belum ada platform</b>
              <span>Tambahkan platform dan kategori untuk mulai menjual layanan.</span>
              <Link href="/admin/platform" className="adm-btn adm-btn--sm">
                Tambah platform
              </Link>
            </div>
          )}

          <div className="adm-panel__foot">
            <span>Layanan aktif</span>
            <b className="fig">{stats ? stats.servicesCount : "·"}</b>
          </div>
        </section>

        {/* Latest users */}
        <section className="adm-panel" aria-labelledby="adm-users-title">
          <div className="adm-panel__head">
            <h2 id="adm-users-title">
              <Users aria-hidden="true" />
              Pengguna terbaru
            </h2>
            <Link href="/admin/user" className="adm-link">
              Kelola user
            </Link>
          </div>

          <div className="adm-tablewrap">
            <table className="adm-table">
              <thead>
                <tr>
                  <th>Pengguna</th>
                  <th>Email</th>
                  <th>Level</th>
                  <th className="r">Saldo</th>
                  <th className="r">Tanggal</th>
                </tr>
              </thead>
              <tbody>
                {isLoading && !stats ? (
                  [0, 1, 2].map((i) => (
                    <tr key={i} className="adm-skeleton-row" aria-hidden="true">
                      <td colSpan={5}>
                        <div className="adm-skeleton adm-skeleton--line" style={{ width: "100%" }} />
                      </td>
                    </tr>
                  ))
                ) : stats && stats.recentUsers.length > 0 ? (
                  stats.recentUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="is-strong">{u.username}</td>
                      <td className="is-faint">
                        <span className="adm-cell-trunc" title={u.email}>
                          {u.email}
                        </span>
                      </td>
                      <td>
                        <span className={`adm-tag${u.level === "Admin" ? " adm-tag--paid" : ""}`}>
                          {u.level}
                        </span>
                      </td>
                      <td className="r is-num">{formatUSD(Number(u.balance || 0))}</td>
                      <td className="r is-faint">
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
                    <td colSpan={5}>
                      <div className="adm-state">
                        <Users aria-hidden="true" />
                        <b>Belum ada pengguna</b>
                        <span>Member muncul di sini setelah mendaftar.</span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="adm-panel__foot">
            <span>Total saldo member</span>
            <b className="fig">{stats ? formatUSD(stats.totalUserBalance) : "·"}</b>
          </div>
        </section>
      </div>
    </div>
  );
}
