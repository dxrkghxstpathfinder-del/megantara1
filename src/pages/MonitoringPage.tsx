import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  BarChart,
  Bar,
} from 'recharts';
import { useApp } from '../contexts/AppContext';
import { aggregateMetricsSummary, calculateEngagement, DIGITAL_PLATFORMS } from '../lib/analytics';

export function MonitoringPage() {
  const {
    selectedCampaign,
    metrics,
    strategies,
    setCurrentPage,
    addMetric,
    deleteMetric,
    updateCampaignDetails,
    updateStrategy,
    addToast,
  } = useApp();

  // Manual metric entry state
  const [recordedDate, setRecordedDate] = useState('2026-05-12');
  const [platform, setPlatform] = useState('Instagram');
  const [reach, setReach] = useState('15000');
  const [impressions, setImpressions] = useState('19800');
  const [likes, setLikes] = useState('420');
  const [comments, setComments] = useState('56');
  const [shares, setShares] = useState('72');
  const [clicks, setClicks] = useState('110');
  const [otherInteractions, setOtherInteractions] = useState('24');
  const [notes, setNotes] = useState('');

  // Target ER editing state
  const [customTargetEr, setCustomTargetEr] = useState('');

  // Optimization form state (when ER < target)
  const [optStrategyId, setOptStrategyId] = useState('');
  const [optMessage, setOptMessage] = useState('');
  const [optContentType, setOptContentType] = useState('');
  const [optPlatform, setOptPlatform] = useState('');
  const [optSchedule, setOptSchedule] = useState('');
  const [optCta, setOptCta] = useState('');

  const campMetrics = useMemo(
    () =>
      selectedCampaign
        ? metrics
            .filter((m) => m.campaignId === selectedCampaign.id)
            .sort((a, b) => a.recordedDate.localeCompare(b.recordedDate))
        : [],
    [metrics, selectedCampaign]
  );

  const campStrategies = useMemo(
    () =>
      selectedCampaign
        ? strategies.filter((s) => s.campaignId === selectedCampaign.id)
        : [],
    [strategies, selectedCampaign]
  );

  if (!selectedCampaign) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Pilih Kampanye Terlebih Dahulu
        </h2>
        <button
          type="button"
          onClick={() => setCurrentPage('campaigns')}
          className="mt-4 px-5 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-lg"
        >
          Ke Halaman Kampanye
        </button>
      </div>
    );
  }

  const summary = aggregateMetricsSummary(campMetrics, selectedCampaign.targetErPercent);

  const livePreviewCalc = calculateEngagement({
    reach: Number(reach) || 0,
    likes: Number(likes) || 0,
    comments: Number(comments) || 0,
    shares: Number(shares) || 0,
    clicks: Number(clicks) || 0,
    otherInteractions: Number(otherInteractions) || 0,
  });

  const handleSaveMetric = async (e: React.FormEvent) => {
    e.preventDefault();
    const reachNum = Math.max(0, Math.round(Number(reach) || 0));
    const impNum = Math.max(0, Math.round(Number(impressions) || 0));
    const likeNum = Math.max(0, Math.round(Number(likes) || 0));
    const comNum = Math.max(0, Math.round(Number(comments) || 0));
    const shareNum = Math.max(0, Math.round(Number(shares) || 0));
    const clickNum = Math.max(0, Math.round(Number(clicks) || 0));
    const otherNum = Math.max(0, Math.round(Number(otherInteractions) || 0));

    const calc = calculateEngagement({
      reach: reachNum,
      likes: likeNum,
      comments: comNum,
      shares: shareNum,
      clicks: clickNum,
      otherInteractions: otherNum,
    });

    await addMetric({
      campaignId: selectedCampaign.id,
      recordedDate,
      platform,
      reach: reachNum,
      impressions: impNum,
      likes: likeNum,
      comments: comNum,
      shares: shareNum,
      clicks: clickNum,
      otherInteractions: otherNum,
      totalEngagement: calc.totalEngagement,
      engagementRate: calc.engagementRate,
      notes: notes.trim(),
    });

    setNotes('');
    addToast({
      type: 'success',
      title: 'Metrik Monitoring Disimpan',
      message: calc.zeroReach
        ? 'Reach bernilai 0 sehingga Engagement Rate dicatat 0.00%.'
        : `Engagement Rate terhitung otomatis: ${calc.engagementRate.toFixed(2)}%.`,
    });
  };

  const handleUpdateTargetEr = async () => {
    const val = Number(customTargetEr);
    if (Number.isNaN(val) || val <= 0 || val > 100) {
      addToast({
        type: 'error',
        title: 'Target ER Tidak Valid',
        message: 'Masukkan nilai persentase antara 0.1 dan 100.',
      });
      return;
    }
    await updateCampaignDetails(selectedCampaign.id, { targetErPercent: val });
    setCustomTargetEr('');
    addToast({
      type: 'success',
      title: `Target ER Diperbarui menjadi ${val}%`,
    });
  };

  const selectedOptStrat =
    campStrategies.find((s) => s.id === optStrategyId) ?? campStrategies[0] ?? null;

  const loadStrategyForOptimization = (stratId: string) => {
    const found = campStrategies.find((s) => s.id === stratId);
    if (!found) return;
    setOptStrategyId(found.id);
    setOptMessage(found.keyMessage);
    setOptContentType(found.contentType);
    setOptPlatform(found.recommendedPlatform);
    setOptSchedule(found.recommendedSchedule);
    setOptCta(found.cta);
  };

  const handleApplyOptimization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOptStrat) return;
    await updateStrategy(selectedOptStrat.id, {
      keyMessage: optMessage || selectedOptStrat.keyMessage,
      contentType: optContentType || selectedOptStrat.contentType,
      recommendedPlatform: optPlatform || selectedOptStrat.recommendedPlatform,
      recommendedSchedule: optSchedule || selectedOptStrat.recommendedSchedule,
      cta: optCta || selectedOptStrat.cta,
      revisionNote: `Dioptimalkan karena ER (${summary.overallEr.toFixed(2)}%) belum mencapai target (${selectedCampaign.targetErPercent}%).`,
    });
    addToast({
      type: 'success',
      title: 'Optimasi Kampanye Disimpan',
      message: 'Silakan catat metrik performa terbaru setelah optimasi untuk evaluasi ulang ER.',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Monitoring, Perhitungan ER & Optimasi
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Kampanye: <span className="font-semibold text-slate-800">{selectedCampaign.name}</span>{' '}
            · Target ER diatur pengguna: <span className="font-mono font-semibold">{selectedCampaign.targetErPercent}%</span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            type="number"
            step="0.1"
            min="0.1"
            max="100"
            value={customTargetEr}
            onChange={(e) => setCustomTargetEr(e.target.value)}
            placeholder={`Ubah target (${selectedCampaign.targetErPercent}%)`}
            className="w-44 px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white font-mono tabular-nums"
          />
          <button
            type="button"
            onClick={handleUpdateTargetEr}
            className="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-800 rounded-lg whitespace-nowrap"
          >
            Atur Target ER
          </button>
        </div>
      </div>

      {/* KPI Monitoring Grid (Alur N) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {[
          { label: 'Reach', val: summary.reach.toLocaleString('id-ID') },
          { label: 'Impression', val: summary.impressions.toLocaleString('id-ID') },
          { label: 'Like', val: summary.likes.toLocaleString('id-ID') },
          { label: 'Comment', val: summary.comments.toLocaleString('id-ID') },
          { label: 'Share', val: summary.shares.toLocaleString('id-ID') },
          { label: 'Click', val: summary.clicks.toLocaleString('id-ID') },
          { label: 'Engagement', val: summary.totalEngagement.toLocaleString('id-ID') },
          {
            label: 'Engagement Rate',
            val: `${summary.overallEr.toFixed(2)}%`,
            highlight: true,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className={`p-3.5 rounded-xl border ${
              kpi.highlight
                ? summary.isHighEr
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-slate-900 border-slate-900 text-white'
                : 'bg-white border-slate-200'
            }`}
          >
            <p
              className={`text-[11px] font-medium ${
                kpi.highlight && !summary.isHighEr ? 'text-slate-300' : 'text-slate-500'
              }`}
            >
              {kpi.label}
            </p>
            <p
              className={`font-mono text-lg font-bold tabular-nums mt-1 ${
                kpi.highlight && summary.isHighEr ? 'text-emerald-700' : ''
              }`}
            >
              {kpi.val}
            </p>
          </div>
        ))}
      </div>

      {/* Alur O & P: Rumus ER + Keputusan ER Tinggi */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Perhitungan Otomatis Engagement Rate
              </h3>
              <p className="text-xs text-slate-500">
                Rumus: (Total Engagement / Total Reach) × 100%
              </p>
            </div>
            <Calculator className="w-5 h-5 text-sky-600" />
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg font-mono text-xs text-slate-800 space-y-1.5 tabular-nums">
            <p>
              Total Engagement = {summary.likes} (Like) + {summary.comments} (Comment) +{' '}
              {summary.shares} (Share) + {summary.clicks} (Click) + {summary.otherInteractions}{' '}
              (Lainnya) = <strong>{summary.totalEngagement.toLocaleString('id-ID')}</strong>
            </p>
            <p>
              Engagement Rate ={' '}
              {summary.reach > 0
                ? `(${summary.totalEngagement.toLocaleString('id-ID')} / ${summary.reach.toLocaleString('id-ID')}) × 100% = `
                : 'Total Reach = 0 (penanganan pembagian nol) → '}
              <strong className="text-sky-700">{summary.overallEr.toFixed(2)}%</strong>
            </p>
          </div>

          {campMetrics.length > 0 && (
            <div className="h-56 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={campMetrics}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="recordedDate" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => `${v}%`} />
                  <Tooltip formatter={(val) => [`${Number(val).toFixed(2)}%`, 'ER Aktual']} />
                  <ReferenceLine
                    y={selectedCampaign.targetErPercent}
                    stroke="#16a34a"
                    strokeDasharray="4 4"
                    label={{
                      value: `Target ${selectedCampaign.targetErPercent}%`,
                      position: 'right',
                      fontSize: 11,
                      fill: '#16a34a',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="engagementRate"
                    stroke="#1e3a8a"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Gerbang Keputusan ER Tinggi (Alur P) */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Keputusan Evaluasi Engagement Rate
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Membandingkan ER aktual dengan target yang Anda tentukan ({selectedCampaign.targetErPercent}%).
            </p>

            {!summary.hasData ? (
              <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600">
                Masukkan minimal satu log metrik performa di bawah untuk mengevaluasi status ER.
              </div>
            ) : summary.isHighEr ? (
              <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-lg space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>Status: ER Tinggi (Memenuhi Target)</span>
                </div>
                <p className="text-xs text-emerald-900 leading-relaxed">
                  Engagement Rate aktual sebesar{' '}
                  <strong className="font-mono">{summary.overallEr.toFixed(2)}%</strong> telah mencapai atau melampaui target kampanye (
                  <strong className="font-mono">{selectedCampaign.targetErPercent}%</strong>). Kampanye siap masuk ke tahap pembuatan laporan akhir.
                </p>
              </div>
            ) : (
              <div className="mt-4 p-4 bg-amber-50 border border-amber-200 rounded-lg space-y-2">
                <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                  <span>Status: Belum Memenuhi Target — Perlu Optimasi</span>
                </div>
                <p className="text-xs text-amber-900 leading-relaxed">
                  Engagement Rate aktual (<strong className="font-mono">{summary.overallEr.toFixed(2)}%</strong>) masih di bawah target (<strong className="font-mono">{selectedCampaign.targetErPercent}%</strong>). Gunakan panel Optimasi Kampanye di bawah untuk memperbaiki pesan, konten, atau media, lalu lakukan evaluasi ulang.
                </p>
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100">
            {summary.isHighEr ? (
              <button
                type="button"
                onClick={() => setCurrentPage('reports')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg"
              >
                <span>Lanjut ke Pembuatan Laporan Akhir</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <p className="text-xs text-slate-500">
                Pembuatan laporan final akan direkomendasikan setelah hasil evaluasi memenuhi target ER.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Panel Optimasi Kampanye (muncul aktif ketika ER < Target) */}
      {summary.hasData && !summary.isHighEr && campStrategies.length > 0 && (
        <form
          onSubmit={handleApplyOptimization}
          className="bg-white border border-amber-300 rounded-xl p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-amber-600" />
                Optimasi Kampanye (Perbaikan Strategi, Konten & Media)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Perbaiki strategi yang sedang berjalan lalu masukkan data monitoring terbaru untuk evaluasi ulang.
              </p>
            </div>
            <select
              value={selectedOptStrat?.id ?? ''}
              onChange={(e) => loadStrategyForOptimization(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
            >
              {campStrategies.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.targetSegmentName}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="md:col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">
                Perbaikan Pesan Utama
              </label>
              <input
                type="text"
                value={optMessage || selectedOptStrat?.keyMessage || ''}
                onChange={(e) => setOptMessage(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Optimasi Jenis Konten
              </label>
              <input
                type="text"
                value={optContentType || selectedOptStrat?.contentType || ''}
                onChange={(e) => setOptContentType(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Platform Media
              </label>
              <select
                value={optPlatform || selectedOptStrat?.recommendedPlatform || 'Instagram'}
                onChange={(e) => setOptPlatform(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                {DIGITAL_PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Jadwal Publikasi Baru
              </label>
              <input
                type="text"
                value={optSchedule || selectedOptStrat?.recommendedSchedule || ''}
                onChange={(e) => setOptSchedule(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Call to Action (CTA)
              </label>
              <input
                type="text"
                value={optCta || selectedOptStrat?.cta || ''}
                onChange={(e) => setOptCta(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800"
            >
              Simpan Optimasi & Siap Evaluasi Ulang
            </button>
          </div>
        </form>
      )}

      {/* Form Input Metrik Manual + Tabel Log Metrik */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSaveMetric}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 self-start"
        >
          <div className="pb-3 border-b border-slate-100">
            <h3 className="font-display text-base font-bold text-slate-900">
              Input Metrik Monitoring Manual
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Preview ER langsung:{' '}
              <span className="font-mono font-semibold text-sky-700">
                {livePreviewCalc.engagementRate.toFixed(2)}%
              </span>{' '}
              ({livePreviewCalc.totalEngagement.toLocaleString('id-ID')} engagement)
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tanggal</label>
              <input
                type="date"
                value={recordedDate}
                onChange={(e) => setRecordedDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Platform</label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                {DIGITAL_PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Reach</label>
              <input
                type="number"
                min="0"
                value={reach}
                onChange={(e) => setReach(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Impression</label>
              <input
                type="number"
                min="0"
                value={impressions}
                onChange={(e) => setImpressions(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Like</label>
              <input
                type="number"
                min="0"
                value={likes}
                onChange={(e) => setLikes(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Comment</label>
              <input
                type="number"
                min="0"
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Share</label>
              <input
                type="number"
                min="0"
                value={shares}
                onChange={(e) => setShares(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Click</label>
              <input
                type="number"
                min="0"
                value={clicks}
                onChange={(e) => setClicks(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                required
              />
            </div>
            <div className="col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">
                Interaksi Lainnya (Save / Poll / Reply)
              </label>
              <input
                type="number"
                min="0"
                value={otherInteractions}
                onChange={(e) => setOtherInteractions(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
              />
            </div>
            <div className="col-span-2">
              <label className="block font-semibold text-slate-700 mb-1">
                Catatan Periode (Opsional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Setelah optimasi konten video pendek"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800"
          >
            <Plus className="w-4 h-4" />
            <span>Simpan Metrik & Hitung ER</span>
          </button>
        </form>

        <div className="lg:col-span-7 space-y-6">
          {/* Reach vs Engagement Chart */}
          {campMetrics.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="font-display text-sm font-bold text-slate-900 mb-3">
                Perbandingan Reach & Total Engagement
              </h3>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={campMetrics}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="recordedDate" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip />
                    <Bar dataKey="reach" name="Reach" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                    <Bar
                      dataKey="totalEngagement"
                      name="Total Engagement"
                      fill="#1e3a8a"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Metric History Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="p-4 border-b border-slate-200">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Riwayat Pencatatan Metrik ({campMetrics.length})
              </h3>
            </div>
            {campMetrics.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Belum ada metrik tercatat. Isi formulir di sebelah kiri untuk mencatat performa kampanye.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-3">Tanggal & Platform</th>
                      <th className="py-2.5 px-3 text-right">Reach</th>
                      <th className="py-2.5 px-3 text-right">Engagement</th>
                      <th className="py-2.5 px-3 text-right">ER (%)</th>
                      <th className="py-2.5 px-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {campMetrics.map((m) => (
                      <tr key={m.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3">
                          <p className="font-semibold text-slate-900 font-mono">
                            {m.recordedDate} · {m.platform}
                          </p>
                          {m.notes && <p className="text-[11px] text-slate-500">{m.notes}</p>}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {m.reach.toLocaleString('id-ID')}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {m.totalEngagement.toLocaleString('id-ID')}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono tabular-nums font-bold ${
                            m.engagementRate >= selectedCampaign.targetErPercent
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }`}
                        >
                          {m.engagementRate.toFixed(2)}%
                        </td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              deleteMetric(m.id);
                              addToast({ type: 'info', title: 'Baris Metrik Dihapus' });
                            }}
                            className="p-1 text-slate-400 hover:text-red-600"
                            aria-label="Hapus metrik"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
