"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Wallet,
  TrendingUp,
  Users,
  Search,
  RefreshCw,
  ChevronRight,
  FileSpreadsheet,
  FileText,
  AlertCircle,
  LoaderCircle,
  CheckCircle2,
  BarChart3,
  ArrowUpRight,
  CalendarDays,
  CircleDollarSign,
  Sparkles,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import { formatRupiah, formatTanggal } from "@/lib/formatter";

const StatCard = ({
  title,
  value,
  description,
  icon: Icon,
  color,
  loading,
  index = 0,
}) => (
  <div
    className={`group relative overflow-hidden rounded-[24px] border border-slate-200/80 bg-white p-5 shadow-[0_4px_20px_rgba(15,23,42,0.025)] transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-[0_15px_35px_rgba(37,99,235,0.08)]`}
  >
    <div className="absolute right-0 top-0 h-28 w-28 rounded-full bg-blue-50/70 blur-2xl transition-all duration-300 group-hover:bg-blue-100/80" />

    <div className="relative flex items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-slate-500">{title}</p>

        <h3 className="mt-3 break-words text-[23px] font-bold tracking-tight text-slate-800 sm:text-[25px]">
          {loading ? (
            <span className="inline-block h-7 w-28 animate-pulse rounded-lg bg-slate-100" />
          ) : (
            value
          )}
        </h3>

        <div className="mt-3 flex items-center gap-2">
          <span className={`h-1.5 w-1.5 rounded-full ${color.dot}`} />
          <p className="text-xs text-slate-400">{description}</p>
        </div>
      </div>

      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${color.bg} ${color.text} transition-transform duration-300 group-hover:scale-110`}
      >
        <Icon size={21} strokeWidth={1.8} />
      </div>
    </div>

    <div
      className={`absolute bottom-0 left-5 right-5 h-[2px] origin-left scale-x-0 rounded-full ${color.line} transition-transform duration-300 group-hover:scale-x-100`}
    />
  </div>
);

const SectionHeading = ({ icon: Icon, title, description, action }) => (
  <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
    <div className="flex items-center gap-3">
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-indigo-50 text-blue-600">
        <Icon size={20} strokeWidth={1.8} />
      </div>

      <div>
        <h2 className="text-base font-bold tracking-tight text-slate-800 sm:text-lg">
          {title}
        </h2>
        <p className="mt-1 text-xs text-slate-400 sm:text-sm">{description}</p>
      </div>
    </div>

    {action}
  </div>
);

export default function AdminRevenuePage() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [revenueData, setRevenueData] = useState(null);

  const [search, setSearch] = useState("");
  const [chartPeriod, setChartPeriod] = useState("BULANAN");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const fetchRevenue = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      setError("");

      const response = await apiRequest("/admin/revenue", {
        method: "GET",
      });

      if (!response?.success) {
        throw new Error(
          response?.message || "Gagal mengambil data pendapatan"
        );
      }

      setRevenueData(response);
    } catch (err) {
      console.error("Revenue error:", err);
      setError(err.message || "Terjadi kesalahan saat memuat data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchRevenue();
  }, [fetchRevenue]);

  const chartData = useMemo(() => {
    const txs = revenueData?.transactions || [];

    if (chartPeriod === "HARIAN") {
      const last7Days = [...Array(7)].map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - (6 - i));

        return {
          dateObj: d,
          label: new Intl.DateTimeFormat("id-ID", {
            weekday: "short",
            day: "numeric",
          }).format(d),
          revenue: 0,
        };
      });

      txs.forEach((tx) => {
        if (!tx.created_at) return;

        const txDate = new Date(tx.created_at);

        const match = last7Days.find(
          (d) =>
            d.dateObj.getDate() === txDate.getDate() &&
            d.dateObj.getMonth() === txDate.getMonth() &&
            d.dateObj.getFullYear() === txDate.getFullYear()
        );

        if (match) {
          match.revenue += Number(tx.platform_fee_amount || 0);
        }
      });

      return {
        data: last7Days,
        max: Math.max(...last7Days.map((d) => d.revenue), 1),
      };
    }

    if (chartPeriod === "BULANAN") {
      const months = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "Mei",
        "Jun",
        "Jul",
        "Ags",
        "Sep",
        "Okt",
        "Nov",
        "Des",
      ];

      const year = new Date().getFullYear();

      const monthlyData = months.map((m, i) => ({
        label: m,
        monthIdx: i,
        revenue: 0,
      }));

      txs.forEach((tx) => {
        if (!tx.created_at) return;

        const txDate = new Date(tx.created_at);

        if (txDate.getFullYear() === year) {
          monthlyData[txDate.getMonth()].revenue += Number(
            tx.platform_fee_amount || 0
          );
        }
      });

      return {
        data: monthlyData,
        max: Math.max(...monthlyData.map((d) => d.revenue), 1),
      };
    }

    const years = {};

    txs.forEach((tx) => {
      if (!tx.created_at) return;

      const year = new Date(tx.created_at).getFullYear();

      years[year] =
        (years[year] || 0) + Number(tx.platform_fee_amount || 0);
    });

    const yearlyData = Object.keys(years)
      .sort()
      .map((year) => ({
        label: year,
        revenue: years[year],
      }));

    if (yearlyData.length === 0) {
      yearlyData.push({
        label: new Date().getFullYear().toString(),
        revenue: 0,
      });
    }

    return {
      data: yearlyData,
      max: Math.max(...yearlyData.map((d) => d.revenue), 1),
    };
  }, [revenueData, chartPeriod]);

  const filteredTransactions = useMemo(() => {
    const txs = revenueData?.transactions || [];
    const keyword = search.trim().toLowerCase();

    return txs.filter((t) => {
      const matchKeyword =
        !keyword ||
        (t.booking_code || "").toLowerCase().includes(keyword) ||
        (t.customer_name || "").toLowerCase().includes(keyword) ||
        (t.concert_title || "").toLowerCase().includes(keyword);

      let matchDate = true;

      if (startDate || endDate) {
        const txDate = new Date(t.created_at).getTime();
        const start = startDate
          ? new Date(`${startDate}T00:00:00`).getTime()
          : 0;
        const end = endDate
          ? new Date(`${endDate}T23:59:59.999`).getTime()
          : Infinity;

        matchDate = txDate >= start && txDate <= end;
      }

      return matchKeyword && matchDate;
    });
  }, [revenueData, search, startDate, endDate]);

  const handleExportPDF = () => window.print();

  const handleExportExcel = () => {
    if (!filteredTransactions.length) return;

    const headers = [
      "Kode Transaksi",
      "Pembeli",
      "Konser",
      "Total Bayar",
      "Komisi Admin",
      "Pendapatan EO",
      "Tanggal",
    ];

    const escapeCSV = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const rows = filteredTransactions.map((t) => [
      t.booking_code,
      t.customer_name,
      t.concert_title,
      t.gross_amount,
      t.platform_fee_amount,
      t.eo_net_amount,
      new Date(t.created_at).toLocaleDateString("id-ID"),
    ]);

    const csvContent =
      "\uFEFF" +
      [headers, ...rows]
        .map((row) => row.map(escapeCSV).join(","))
        .join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `Pendapatan_Platform_${
      new Date().toISOString().split("T")[0]
    }.csv`;

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const th =
    "whitespace-nowrap px-5 py-4 text-[11px] font-bold uppercase tracking-wider text-slate-500";

  const statColors = {
    blue: {
      bg: "bg-blue-50",
      text: "text-blue-600",
      dot: "bg-blue-500",
      line: "bg-blue-500",
    },
    emerald: {
      bg: "bg-emerald-50",
      text: "text-emerald-600",
      dot: "bg-emerald-500",
      line: "bg-emerald-500",
    },
    indigo: {
      bg: "bg-indigo-50",
      text: "text-indigo-600",
      dot: "bg-indigo-500",
      line: "bg-indigo-500",
    },
    violet: {
      bg: "bg-violet-50",
      text: "text-violet-600",
      dot: "bg-violet-500",
      line: "bg-violet-500",
    },
  };

  return (
    <div className="min-h-screen bg-[#F5F8FD] px-4 py-6 text-slate-800 sm:px-6 lg:px-8 print:bg-white print:p-0">
      <div className="mx-auto max-w-[1500px] space-y-6 pb-10 print:max-w-full">
        {/* HEADER */}
        <section className="relative overflow-hidden rounded-[30px] bg-gradient-to-br from-[#10264F] via-[#173C79] to-[#315FD0] p-6 text-white shadow-[0_20px_50px_rgba(30,64,175,0.16)] sm:p-8 lg:p-9 print:rounded-none print:bg-white print:p-0 print:text-slate-900 print:shadow-none">
          <div className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full border-[45px] border-white/[0.04]" />
          <div className="pointer-events-none absolute -bottom-36 right-1/4 h-72 w-72 rounded-full bg-blue-400/10 blur-3xl" />
          <div className="pointer-events-none absolute right-10 top-16 h-24 w-24 rounded-full bg-indigo-300/10 blur-2xl" />

          <div className="relative flex flex-col justify-between gap-5 lg:flex-row lg:items-center print:hidden">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-blue-200">Administration</span>
              <ChevronRight size={14} className="text-blue-300/70" />
              <span className="font-medium text-white">Keuangan</span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={handleExportExcel}
                className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/[0.16]"
              >
                <FileSpreadsheet size={16} className="text-emerald-300" />
                Export CSV
              </button>

              <button
                onClick={handleExportPDF}
                className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-blue-800 shadow-sm transition hover:bg-blue-50"
              >
                <FileText size={16} />
                Cetak PDF
              </button>

              <button
                onClick={() => fetchRevenue(true)}
                disabled={loading || refreshing}
                title="Refresh data"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-white transition hover:bg-white/[0.16] disabled:opacity-50"
              >
                <RefreshCw
                  size={17}
                  className={refreshing ? "animate-spin" : ""}
                />
              </button>
            </div>
          </div>

          <div className="relative mt-7 grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-200/15 bg-white/[0.08] px-3 py-1.5 text-xs font-medium text-blue-100">
                <Sparkles size={13} />
                Financial Overview
              </div>

              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-[34px]">
                Pendapatan Platform
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-blue-100/75">
                Pantau performa transaksi, pendapatan platform, serta pembagian
                hasil antara Admin dan Event Organizer dalam satu tampilan.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur-md lg:ml-auto lg:min-w-[300px] lg:text-right">
              <div className="flex items-center gap-2 text-sm text-blue-100/75 lg:justify-end">
                <CircleDollarSign size={16} />
                Total pendapatan kotor
              </div>

              <p className="mt-2 break-words text-3xl font-extrabold tracking-tight sm:text-4xl">
                {loading
                  ? "..."
                  : formatRupiah(revenueData?.summary?.grossRevenue)}
              </p>

              <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-300/10 px-2.5 py-1 text-xs font-medium text-emerald-200">
                <TrendingUp size={13} />
                Akumulasi transaksi berhasil
              </div>
            </div>
          </div>

          <div className="relative mt-8 border-t border-white/10 pt-5">
            <div className="flex items-center justify-between text-xs text-blue-100/75">
              <span className="mb-2">Distribusi pendapatan</span>
              <span>100%</span>
            </div>

            <div className="flex h-3 overflow-hidden rounded-full bg-white/10">
              <div className="w-[10%] rounded-l-full bg-sky-300" />
              <div className="w-[90%] rounded-r-full bg-gradient-to-r from-indigo-300 to-violet-300" />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="inline-flex items-center gap-2 text-blue-100/80">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-300" />
                Admin <strong className="text-white">10%</strong>
              </span>

              <span className="inline-flex items-center gap-2 text-blue-100/80">
                <span className="h-2.5 w-2.5 rounded-full bg-violet-300" />
                Event Organizer <strong className="text-white">90%</strong>
              </span>
            </div>
          </div>
        </section>

        {/* ERROR */}
        {error && (
          <div className="flex items-center gap-3 rounded-2xl border border-red-100 bg-white p-4 text-sm text-red-600 shadow-sm print:hidden">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50">
              <AlertCircle size={20} />
            </div>
            <p className="flex-1">{error}</p>
            <button
              onClick={() => fetchRevenue()}
              className="rounded-full bg-red-50 px-4 py-2 font-semibold text-red-600 transition hover:bg-red-100"
            >
              Coba lagi
            </button>
          </div>
        )}

        {/* STATISTICS */}
        <div>
          <div className="mb-4 flex items-center gap-2">
            <div className="h-5 w-1 rounded-full bg-blue-500" />
            <h2 className="text-sm font-bold text-slate-700">
              Ringkasan Keuangan
            </h2>
            <span className="text-xs text-slate-400">/ Overview</span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Transaksi Berhasil"
              value={revenueData?.summary?.totalTransactions || 0}
              description="Transaksi lunas (PAID)"
              icon={CheckCircle2}
              color={statColors.blue}
              loading={loading}
            />

            <StatCard
              title="Pendapatan Kotor"
              value={formatRupiah(revenueData?.summary?.grossRevenue)}
              description="Total penjualan tiket"
              icon={TrendingUp}
              color={statColors.emerald}
              loading={loading}
            />

            <StatCard
              title="Komisi Admin"
              value={formatRupiah(revenueData?.summary?.platformRevenue)}
              description="Pendapatan platform · 10%"
              icon={Wallet}
              color={statColors.indigo}
              loading={loading}
            />

            <StatCard
              title="Hak Event Organizer"
              value={formatRupiah(revenueData?.summary?.eoRevenue)}
              description="Pendapatan EO · 90%"
              icon={Users}
              color={statColors.violet}
              loading={loading}
            />
          </div>
        </div>

        {/* CHART */}
        <section className="rounded-[26px] border border-slate-200/80 bg-white p-5 shadow-[0_4px_24px_rgba(15,23,42,0.025)] sm:p-7 print:break-inside-avoid">
          <SectionHeading
            icon={BarChart3}
            title="Grafik Pendapatan Platform"
            description="Pergerakan komisi Admin berdasarkan transaksi tiket"
            action={
              <div className="flex w-fit rounded-full border border-slate-100 bg-slate-50 p-1 print:hidden">
                {["HARIAN", "BULANAN", "TAHUNAN"].map((period) => (
                  <button
                    key={period}
                    onClick={() => setChartPeriod(period)}
                    className={`rounded-full px-3 py-2 text-[10px] font-bold transition-all sm:px-4 sm:text-xs ${
                      chartPeriod === period
                        ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-200"
                        : "text-slate-500 hover:text-blue-600"
                    }`}
                  >
                    {period}
                  </button>
                ))}
              </div>
            }
          />

          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500" />
            <span className="text-xs font-medium text-slate-500">
              Komisi platform
            </span>
            <span className="ml-auto rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600">
              {chartPeriod === "HARIAN"
                ? "7 hari terakhir"
                : chartPeriod === "BULANAN"
                ? new Date().getFullYear()
                : "Per tahun"}
            </span>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[500px] rounded-2xl bg-gradient-to-b from-[#F8FAFF] to-white px-3 pt-5 sm:px-5">
              <div className="relative flex h-[260px] items-end gap-2 sm:gap-4">
                <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-9">
                  {[0, 1, 2, 3, 4].map((line) => (
                    <div
                      key={line}
                      className="w-full border-t border-dashed border-slate-200/80"
                    />
                  ))}
                </div>

                {chartData.data.map((item, idx) => {
                  const percentage = (item.revenue / chartData.max) * 100;
                  const height = Math.max(percentage, 2);

                  return (
                    <div
                      key={idx}
                      className="group relative z-10 flex h-full min-w-0 flex-1 flex-col items-center justify-end"
                    >
                      <div className="absolute bottom-[calc(100%-25px)] z-20 hidden -translate-y-1 rounded-xl bg-slate-900 px-3 py-2 text-[10px] font-semibold text-white shadow-lg group-hover:block">
                        {formatRupiah(item.revenue)}
                      </div>

                      <div className="flex h-[220px] w-full items-end justify-center">
                        <div
                          className={`relative w-full max-w-[42px] overflow-hidden rounded-t-xl transition-all duration-500 ${
                            item.revenue > 0
                              ? "bg-gradient-to-t from-blue-700 via-blue-500 to-indigo-400 shadow-[0_4px_12px_rgba(59,130,246,0.15)] group-hover:from-blue-800 group-hover:to-indigo-500"
                              : "bg-slate-100"
                          }`}
                          style={{
                            height: `${Math.max(height * 2.2, 5)}px`,
                            maxHeight: "220px",
                          }}
                        >
                          <div className="absolute inset-x-0 top-0 h-1/3 bg-white/15" />
                        </div>
                      </div>

                      <div className="mt-3 h-7 text-center">
                        <span className="whitespace-nowrap text-[10px] font-semibold text-slate-500 sm:text-xs">
                          {item.label}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* REVENUE BY CONCERT */}
        <section className="overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.025)] print:break-inside-avoid">
          <div className="p-5 sm:p-7">
            <SectionHeading
              icon={CalendarDays}
              title="Pendapatan per Konser"
              description="Perbandingan penjualan dan pembagian pendapatan setiap event"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-y border-slate-100 bg-[#F7F9FD]">
                <tr>
                  <th className={th}>Nama Konser</th>
                  <th className={th}>Event Organizer</th>
                  <th className={th}>Tiket Terjual</th>
                  <th className={th}>Pendapatan Kotor</th>
                  <th className={`${th} text-blue-600`}>Komisi Admin</th>
                  <th className={`${th} text-indigo-600`}>Hak EO</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center">
                      <LoaderCircle className="mx-auto animate-spin text-blue-500" />
                    </td>
                  </tr>
                ) : (revenueData?.concerts || []).length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center">
                      <div className="mx-auto flex max-w-xs flex-col items-center">
                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">
                          <BarChart3 size={22} />
                        </div>
                        <p className="font-semibold text-slate-600">
                          Belum ada data pendapatan
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Data akan tampil setelah transaksi berhasil.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  (revenueData?.concerts || []).map((concert) => (
                    <tr
                      key={concert.concert_id}
                      className="transition-colors hover:bg-blue-50/40"
                    >
                      <td className="px-5 py-4">
                        <p className="max-w-[220px] truncate font-semibold text-slate-800">
                          {concert.concert_title}
                        </p>
                      </td>

                      <td className="px-5 py-4 text-slate-500">
                        {concert.organizer_name || "-"}
                      </td>

                      <td className="px-5 py-4">
                        <span className="inline-flex rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                          {concert.total_orders} tiket
                        </span>
                      </td>

                      <td className="px-5 py-4 font-semibold tabular-nums text-slate-800">
                        {formatRupiah(concert.gross_revenue)}
                      </td>

                      <td className="px-5 py-4 font-bold tabular-nums text-blue-600">
                        {formatRupiah(concert.platform_revenue)}
                      </td>

                      <td className="px-5 py-4 font-bold tabular-nums text-indigo-600">
                        {formatRupiah(concert.eo_revenue)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="border-t border-slate-100 bg-slate-50/70 px-6 py-3 text-xs text-slate-400">
            Data berdasarkan transaksi tiket yang berhasil dibayar.
          </div>
        </section>

        {/* TRANSACTIONS */}
        <section className="overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.025)] print:break-inside-avoid">
          <div className="p-5 sm:p-7">
            <SectionHeading
              icon={Wallet}
              title="Riwayat Transaksi"
              description="Daftar transaksi berhasil dengan rincian komisi platform"
            />

            <div className="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-[#F8FAFD] p-3 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                <CalendarDays size={15} className="text-blue-500" />
                Periode
              </div>

              <div className="flex flex-wrap items-center gap-2 print:hidden">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />

                <span className="text-slate-300">—</span>

                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="relative w-full sm:ml-auto sm:w-64 print:hidden">
                <Search
                  size={16}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari transaksi, pembeli, konser..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-y border-slate-100 bg-[#F7F9FD]">
                <tr>
                  <th className={th}>Kode Transaksi</th>
                  <th className={th}>Pembeli</th>
                  <th className={th}>Konser</th>
                  <th className={th}>Total Bayar</th>
                  <th className={`${th} text-blue-600`}>Komisi Admin</th>
                  <th className={th}>Tanggal</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center">
                      <LoaderCircle className="mx-auto animate-spin text-blue-500" />
                    </td>
                  </tr>
                ) : filteredTransactions.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center">
                      <div className="mx-auto flex max-w-xs flex-col items-center">
                        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">
                          <Search size={21} />
                        </div>
                        <p className="font-semibold text-slate-600">
                          Transaksi tidak ditemukan
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Coba ubah kata kunci atau periode tanggal.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredTransactions.map((tx) => (
                    <tr
                      key={tx.id}
                      className="transition-colors hover:bg-blue-50/40"
                    >
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-2 rounded-lg bg-blue-50 px-2.5 py-1.5 font-mono text-xs font-bold text-blue-700">
                          {tx.booking_code}
                          <ArrowUpRight size={12} />
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-700">
                          {tx.customer_name}
                        </p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {tx.customer_email}
                        </p>
                      </td>

                      <td className="max-w-[180px] truncate px-5 py-4 text-slate-500">
                        {tx.concert_title}
                      </td>

                      <td className="px-5 py-4 font-semibold tabular-nums text-slate-800">
                        {formatRupiah(tx.gross_amount)}
                      </td>

                      <td className="px-5 py-4">
                        <span className="rounded-lg bg-blue-50 px-2.5 py-1.5 font-bold tabular-nums text-blue-600">
                          {formatRupiah(tx.platform_fee_amount)}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                        {formatTanggal(tx.created_at)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:px-7">
            <p className="text-xs text-slate-500">
              Menampilkan{" "}
              <span className="font-bold text-slate-700">
                {filteredTransactions.length}
              </span>{" "}
              transaksi berhasil
            </p>

            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600">
              <CheckCircle2 size={14} />
              Data transaksi PAID
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}