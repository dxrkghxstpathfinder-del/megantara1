import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Database,
  AlertTriangle,
  Plus,
  Megaphone,
  Users,
  PieChart,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import { useApp } from '../contexts/AppContext';
import { aggregateMetricsSummary } from '../lib/analytics';
import { formatIdr } from '../lib/pdfExport';
import type { AppPage } from '../types';

export function DashboardPage() {
  const {
    campaigns,
    audiences,
    segments,
    strategies,
    metrics,
    reports,
    selectedCampaign,
    setCurrentPage,
    dataLoading,
    dataError,
    seedSampleCampaignForUser,
  } = useApp();

  const campAudiences = selectedCampaign
    ? audiences.filter((a) => a.campaignId === selectedCampaign.id)
    : [];
  const campSegments = selectedCampaign
    ? segments.filter((s) => s.campaignId === selectedCampaign.id)
    : [];
  const campStrategies = selectedCampaign
    ? strategies.filter((s) => s.campaignId === selectedCampaign.id)
    : [];
  const campMetrics = selectedCampaign
    ? metrics
        .filter((m) => m.campaignId === selectedCampaign.id)
        .sort((a, b) => a.recordedDate.localeCompare(b.recordedDate))
    : [];
  const campReport = selectedCampaign
    ? reports.find((r) => r.campaignId === selectedCampaign.id)
    : undefined;

  const overallSummary = aggregateMetricsSummary(
    campMetrics,
    selectedCampaign?.targetErPercent ?? 3.0
  );

  // Global ER across all campaigns
  const totalReachAll = metrics.reduce((acc, m) => acc + m.reach, 0);
  const totalEngAll = metrics.reduce((acc, m) => acc + m.totalEngagement, 0);
  const avgErAll = totalReachAll > 0 ? (totalEngAll / totalReachAll) * 100 : 0;

  // Flowchart stage checklist for selected campaign
  const hasCampaign = Boolean(selectedCampaign);
  const validAudCount = campAudiences.filter((a) => a.validationStatus === 'valid').length;
  const isEligible = selectedCampaign?.eligibilityStatus === 'Layak';
  const hasSegmentation = campSegments.length > 0;
  const hasApprovedStrategy = campStrategies.some((s) => s.approvalStatus === 'approved');
  const hasMetrics = campMetrics.length > 0;
  const isHighEr = overallSummary.isHighEr;
  const isReportFinal = campReport?.status === 'finalized' || selectedCampaign?.status === 'Selesai';

  const flowchartSteps: Array<{
    step: string;
    title: string;
    statusText: string;
    done: boolean;
    warning?: boolean;
    page: AppPage;
  }> = [
    {
      step: '01',
      title: 'Fokus & Tujuan Kampanye',
      statusText: hasCampaign ? selectedCampaign!.name : 'Belum dibuat',
      done: hasCampaign,
      page: 'campaigns',
    },
    {
      step: '02',
      title: 'Data & Kelayakan Audiens',
      statusText: !hasCampaign
        ? 'Menunggu kampanye'
        : isEligible
          ? `Layak (${validAudCount} data valid)`
          : selectedCampaign?.eligibilityStatus === 'Tidak Layak' ||
              selectedCampaign?.eligibilityStatus === 'Perlu Revisi'
            ? `${selectedCampaign.eligibilityStatus} — Perlu revisi`
            : `${campAudiences.length} data · Belum divalidasi`,
      done: isEligible,
      warning:
        selectedCampaign?.eligibilityStatus === 'Tidak Layak' ||
        selectedCampaign?.eligibilityStatus === 'Perlu Revisi',
      page: 'audiences',
    },
    {
      step: '03',
      title: 'Segmentasi & Profiling',
      statusText: hasSegmentation
        ? `${campSegments.length} segmen tersimpan`
        : 'Belum disegmentasi',
      done: hasSegmentation,
      page: 'segmentation',
    },
    {
      step: '04',
      title: 'Strategi & Persetujuan',
      statusText: hasApprovedStrategy
        ? 'Strategi disetujui'
        : campStrategies.length > 0
          ? 'Menunggu konfirmasi / revisi'
          : 'Belum disusun',
      done: hasApprovedStrategy,
      warning: campStrategies.some((s) => s.approvalStatus === 'revision_needed'),
      page: 'strategy',
    },
    {
      step: '05',
      title: 'Monitoring & Keputusan ER',
      statusText: !hasMetrics
        ? 'Belum ada metrik'
        : isHighEr
          ? `ER Tinggi (${overallSummary.overallEr.toFixed(2)}%)`
          : `Perlu Optimasi (${overallSummary.overallEr.toFixed(2)}% < ${selectedCampaign?.targetErPercent}%)`,
      done: isHighEr,
      warning: hasMetrics && !isHighEr,
      page: 'monitoring',
    },
    {
      step: '06',
      title: 'Laporan Akhir & PDF',
      statusText: isReportFinal ? 'Laporan selesai' : 'Siap disusun setelah ER tinggi',
      done: Boolean(isReportFinal),
      page: 'reports',
    },
  ];

  if (dataLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {dataError && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3 text-sm text-red-800">
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Gagal Memuat Sebagian Data</p>
            <p className="text-xs mt-0.5">{dataError}</p>
          </div>
        </div>
      )}

      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Ringkasan Perencanaan & Performa
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            {selectedCampaign
              ? `Kampanye aktif: ${selectedCampaign.name} · Target ER ${selectedCampaign.targetErPercent}%`
              : 'Belum ada kampanye aktif. Mulai dengan membuat kampanye baru atau muat data contoh.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {campaigns.length === 0 && (
            <button
              type="button"
              onClick={seedSampleCampaignForUser}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 text-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <Database className="w-4 h-4 text-sky-600" />
              Muat Contoh Kampanye
            </button>
          )}
          <button
            type="button"
            onClick={() => setCurrentPage('campaigns')}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Buat Kampanye Baru
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Kampanye</span>
            <Megaphone className="w-4 h-4 text-sky-600" />
          </div>
          <p className="font-display text-3xl font-bold text-slate-900 mt-2 tabular-nums">
            {campaigns.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {campaigns.filter((c) => c.status === 'Berjalan').length} berjalan ·{' '}
            {campaigns.filter((c) => c.status === 'Selesai').length} selesai
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Data Audiens</span>
            <Users className="w-4 h-4 text-sky-600" />
          </div>
          <p className="font-display text-3xl font-bold text-slate-900 mt-2 tabular-nums">
            {audiences.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {audiences.filter((a) => a.validationStatus === 'valid').length} entri terverifikasi valid
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Segmen Terbentuk</span>
            <PieChart className="w-4 h-4 text-sky-600" />
          </div>
          <p className="font-display text-3xl font-bold text-slate-900 mt-2 tabular-nums">
            {segments.length}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {campSegments.length} segmen pada kampanye aktif
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Rata-Rata Engagement Rate</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="font-display text-3xl font-bold text-slate-900 mt-2 tabular-nums">
            {avgErAll.toFixed(2)}%
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Total reach {totalReachAll.toLocaleString('id-ID')}
          </p>
        </div>
      </div>

      {/* Empty State if no campaigns */}
      {campaigns.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <Megaphone className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="font-display text-lg font-bold text-slate-900">
            Mulai Kampanye Digital Pertama Anda
          </h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto mt-1 mb-6">
            Sesuai alur kerja sistem, langkah pertama adalah mengisi fokus, tujuan, produk, platform target, dan anggaran kampanye.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => setCurrentPage('campaigns')}
              className="px-5 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800 transition-colors"
            >
              Buat Kampanye Baru
            </button>
            <button
              type="button"
              onClick={seedSampleCampaignForUser}
              className="px-5 py-2.5 bg-white border border-slate-300 text-slate-800 text-sm font-semibold rounded-lg hover:bg-slate-50 transition-colors"
            >
              Isi Data Contoh Lengkap
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Flowchart Progress Pipeline */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-5">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Progres Alur Flowchart — {selectedCampaign?.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Klik salah satu tahap untuk melanjutkan atau meninjau gerbang keputusan.
                </p>
              </div>
              <span className="text-xs font-medium text-slate-600 tabular-nums">
                Anggaran: {formatIdr(selectedCampaign?.budget ?? 0)} · Status: {selectedCampaign?.status}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {flowchartSteps.map((item) => (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => setCurrentPage(item.page)}
                  className="text-left p-4 rounded-xl border border-slate-200 hover:border-sky-400 hover:bg-slate-50/70 transition-colors flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                      <span>Tahap {item.step}</span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 mt-1">{item.title}</p>
                    <p
                      className={`text-xs mt-1 truncate ${
                        item.done
                          ? 'text-emerald-700 font-medium'
                          : item.warning
                            ? 'text-amber-700 font-medium'
                            : 'text-slate-500'
                      }`}
                    >
                      {item.statusText}
                    </p>
                  </div>
                  <div className="shrink-0 mt-1">
                    {item.done ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    ) : item.warning ? (
                      <AlertTriangle className="w-5 h-5 text-amber-600" />
                    ) : (
                      <Clock className="w-5 h-5 text-slate-300" />
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Tren Engagement Rate Kampanye Aktif
                  </h3>
                  <p className="text-xs text-slate-500">
                    Perbandingan ER aktual (%) per tanggal pencatatan
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentPage('monitoring')}
                  className="text-xs font-semibold text-sky-700 hover:text-sky-800 inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <span>Detail Monitoring</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {campMetrics.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center text-center border border-dashed border-slate-200 rounded-lg p-6">
                  <p className="text-sm font-medium text-slate-700">Belum ada data monitoring</p>
                  <p className="text-xs text-slate-500 mt-1 mb-3">
                    Masukkan metrik Reach dan interaksi untuk memantau perkembangan ER.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCurrentPage('monitoring')}
                    className="px-3.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg"
                  >
                    Input Metrik Sekarang
                  </button>
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={campMetrics}>
                      <defs>
                        <linearGradient id="erGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="recordedDate" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis
                        tick={{ fontSize: 11, fill: '#64748b' }}
                        tickFormatter={(v) => `${v}%`}
                      />
                      <Tooltip
                        formatter={(value) => [`${Number(value).toFixed(2)}%`, 'Engagement Rate']}
                      />
                      <Area
                        type="monotone"
                        dataKey="engagementRate"
                        stroke="#1e3a8a"
                        strokeWidth={2}
                        fill="url(#erGrad)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Distribusi Segmen Audiens
                  </h3>
                  <p className="text-xs text-slate-500">Proporsi jumlah audiens per segmen</p>
                </div>
                <button
                  type="button"
                  onClick={() => setCurrentPage('segmentation')}
                  className="text-xs font-semibold text-sky-700 hover:text-sky-800 inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <span>Kelola Segmen</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {campSegments.length === 0 ? (
                <div className="h-64 flex flex-col items-center justify-center text-center border border-dashed border-slate-200 rounded-lg p-6">
                  <p className="text-sm font-medium text-slate-700">Belum ada segmentasi</p>
                  <p className="text-xs text-slate-500 mt-1 mb-3">
                    Kumpulkan dan validasi data audiens untuk membentuk segmen.
                  </p>
                  <button
                    type="button"
                    onClick={() => setCurrentPage('audiences')}
                    className="px-3.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg"
                  >
                    Kelola Data Audiens
                  </button>
                </div>
              ) : (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={campSegments}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="preferredPlatform" tick={{ fontSize: 11, fill: '#64748b' }} />
                      <YAxis tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="audienceCount" name="Jumlah Audiens" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
