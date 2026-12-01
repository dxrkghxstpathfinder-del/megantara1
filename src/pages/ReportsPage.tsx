import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, FileCheck2, Printer, Save } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { aggregateMetricsSummary } from '../lib/analytics';
import { exportCampaignReportPdf, formatIdr } from '../lib/pdfExport';

export function ReportsPage() {
  const {
    selectedCampaign,
    audiences,
    segments,
    profiles,
    strategies,
    activities,
    metrics,
    reports,
    setCurrentPage,
    saveReport,
    finalizeReport,
    addToast,
  } = useApp();

  const campAudiences = useMemo(
    () =>
      selectedCampaign
        ? audiences.filter((a) => a.campaignId === selectedCampaign.id)
        : [],
    [audiences, selectedCampaign]
  );
  const campSegments = useMemo(
    () =>
      selectedCampaign
        ? segments.filter((s) => s.campaignId === selectedCampaign.id)
        : [],
    [segments, selectedCampaign]
  );
  const campProfiles = useMemo(
    () =>
      selectedCampaign
        ? profiles.filter((p) => p.campaignId === selectedCampaign.id)
        : [],
    [profiles, selectedCampaign]
  );
  const campStrategies = useMemo(
    () =>
      selectedCampaign
        ? strategies.filter((s) => s.campaignId === selectedCampaign.id)
        : [],
    [strategies, selectedCampaign]
  );
  const campActivities = useMemo(
    () =>
      selectedCampaign
        ? activities.filter((a) => a.campaignId === selectedCampaign.id)
        : [],
    [activities, selectedCampaign]
  );
  const campMetrics = useMemo(
    () =>
      selectedCampaign
        ? metrics.filter((m) => m.campaignId === selectedCampaign.id)
        : [],
    [metrics, selectedCampaign]
  );
  const existingReport = useMemo(
    () =>
      selectedCampaign
        ? reports.find((r) => r.campaignId === selectedCampaign.id) ?? null
        : null,
    [reports, selectedCampaign]
  );

  const summary = aggregateMetricsSummary(
    campMetrics,
    selectedCampaign?.targetErPercent ?? 3.0
  );

  const [executiveSummary, setExecutiveSummary] = useState('');
  const [evaluationResult, setEvaluationResult] = useState('');
  const [improvementRecommendations, setImprovementRecommendations] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!selectedCampaign) return;
    if (existingReport) {
      setExecutiveSummary(existingReport.executiveSummary);
      setEvaluationResult(existingReport.evaluationResult);
      setImprovementRecommendations(existingReport.improvementRecommendations);
    } else {
      setExecutiveSummary(
        `Kampanye "${selectedCampaign.name}" untuk ${selectedCampaign.productOrService} menargetkan ${selectedCampaign.targetPlatforms.join(', ')} dengan total ${campAudiences.length} data audiens (${campSegments.length} segmen). Total Reach tercatat ${summary.reach.toLocaleString('id-ID')} dan Total Engagement ${summary.totalEngagement.toLocaleString('id-ID')}.`
      );
      setEvaluationResult(
        summary.isHighEr
          ? `ER Tinggi (${summary.overallEr.toFixed(2)}%) — Memenuhi target kampanye sebesar ${selectedCampaign.targetErPercent}%.`
          : `ER Aktual (${summary.overallEr.toFixed(2)}%) belum melampaui target (${selectedCampaign.targetErPercent}%) dan memerlukan optimasi berkelanjutan.`
      );
      setImprovementRecommendations(
        'Pertahankan konsistensi publikasi pada segmen dengan tingkat interaksi tertinggi, evaluasi konten dengan rasio share dan click terbaik, serta perbarui data audiens secara berkala untuk kampanye berikutnya.'
      );
    }
  }, [
    campAudiences.length,
    campSegments.length,
    existingReport,
    selectedCampaign,
    summary.isHighEr,
    summary.overallEr,
    summary.reach,
    summary.totalEngagement,
  ]);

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

  const isFinalized = existingReport?.status === 'finalized';

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      await saveReport({
        campaignId: selectedCampaign.id,
        campaignName: selectedCampaign.name,
        executiveSummary: executiveSummary.trim(),
        evaluationResult: evaluationResult.trim(),
        improvementRecommendations: improvementRecommendations.trim(),
        finalErPercent: summary.overallEr,
        targetErPercent: selectedCampaign.targetErPercent,
        status: 'draft',
      });
      addToast({ type: 'success', title: 'Draft Laporan Disimpan' });
    } finally {
      setSaving(false);
    }
  };

  const handleFinalize = async () => {
    setSaving(true);
    try {
      const reportId = await saveReport({
        campaignId: selectedCampaign.id,
        campaignName: selectedCampaign.name,
        executiveSummary: executiveSummary.trim(),
        evaluationResult: evaluationResult.trim(),
        improvementRecommendations: improvementRecommendations.trim(),
        finalErPercent: summary.overallEr,
        targetErPercent: selectedCampaign.targetErPercent,
        status: 'draft',
      });
      await finalizeReport(reportId, selectedCampaign.id);
      addToast({
        type: 'success',
        title: 'Laporan Difinalisasi — Proses Kampanye Selesai',
        message: 'Status kampanye telah diperbarui menjadi Selesai.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleExportPdf = () => {
    exportCampaignReportPdf({
      campaign: selectedCampaign,
      audiences: campAudiences,
      segments: campSegments,
      profiles: campProfiles,
      strategies: campStrategies,
      activities: campActivities,
      metrics: campMetrics,
      report: {
        id: existingReport?.id ?? 'preview',
        ownerId: selectedCampaign.ownerId,
        campaignId: selectedCampaign.id,
        campaignName: selectedCampaign.name,
        executiveSummary,
        evaluationResult,
        improvementRecommendations,
        finalErPercent: summary.overallEr,
        targetErPercent: selectedCampaign.targetErPercent,
        status: existingReport?.status ?? 'draft',
      },
    });
    addToast({ type: 'success', title: 'Laporan PDF Diunduh' });
  };

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 no-print">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Laporan Akhir Evaluasi Kampanye Digital
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            {isFinalized
              ? 'Laporan telah difinalisasi dan proses kampanye dinyatakan Selesai.'
              : 'Lengkapi catatan evaluasi, ekspor PDF, atau finalisasi laporan untuk menyelesaikan kampanye.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 text-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak</span>
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Ekspor PDF</span>
          </button>
          {!isFinalized && (
            <>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 text-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-50 whitespace-nowrap"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Draft</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleFinalize}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg whitespace-nowrap"
              >
                <FileCheck2 className="w-4 h-4" />
                <span>Finalisasi & Selesaikan Kampanye</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Printable Report Document */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 space-y-8 print-container">
        {/* Document Header */}
        <div className="border-b border-slate-200 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-sky-700">LensaAudiens · Laporan Evaluasi</p>
            <h1 className="font-display text-2xl font-bold text-slate-900 mt-1">
              {selectedCampaign.name}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Periode: {selectedCampaign.startDate} s.d. {selectedCampaign.endDate} · Status:{' '}
              <strong className="text-slate-900">{selectedCampaign.status}</strong>
            </p>
          </div>
          {isFinalized && (
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Laporan Final Terkunci</span>
            </div>
          )}
        </div>

        {/* 1 & 2. Identitas & Tujuan Kampanye */}
        <section className="space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900">
            01. Identitas & Tujuan Kampanye
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div>
              <p className="text-slate-500 font-medium">Produk / Layanan</p>
              <p className="text-slate-900 font-semibold mt-0.5">
                {selectedCampaign.productOrService}
              </p>
            </div>
            <div>
              <p className="text-slate-500 font-medium">Fokus Kampanye</p>
              <p className="text-slate-900 font-semibold mt-0.5">{selectedCampaign.focus}</p>
            </div>
            <div>
              <p className="text-slate-500 font-medium">Target Platform</p>
              <p className="text-slate-900 font-semibold mt-0.5">
                {selectedCampaign.targetPlatforms.join(', ')}
              </p>
            </div>
            <div>
              <p className="text-slate-500 font-medium">Anggaran & Target ER</p>
              <p className="text-slate-900 font-mono font-semibold mt-0.5 tabular-nums">
                {formatIdr(selectedCampaign.budget)} · Target ER {selectedCampaign.targetErPercent}%
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-slate-500 font-medium">Tujuan Kampanye</p>
              <p className="text-slate-800 mt-0.5 leading-relaxed">{selectedCampaign.objective}</p>
            </div>
          </div>
        </section>

        {/* 3 & 4. Data, Segmentasi & Profil Audiens */}
        <section className="space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900">
            02. Data Audiens, Hasil Segmentasi & Profil
          </h3>
          <p className="text-xs text-slate-600">
            Terkumpul <strong className="tabular-nums">{campAudiences.length}</strong> data audiens
            ({campAudiences.filter((a) => a.validationStatus === 'valid').length} valid) · Status
            kelayakan: <strong>{selectedCampaign.eligibilityStatus}</strong>.
          </p>

          {campSegments.length > 0 && (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-2.5 px-3">Segmen</th>
                    <th className="py-2.5 px-3">Kelompok Usia</th>
                    <th className="py-2.5 px-3">Platform</th>
                    <th className="py-2.5 px-3">Lokasi Utama</th>
                    <th className="py-2.5 px-3 text-right">Jumlah</th>
                    <th className="py-2.5 px-3 text-right">Porsi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {campSegments.map((s) => (
                    <tr key={s.id}>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">{s.segmentName}</td>
                      <td className="py-2.5 px-3 text-slate-700">{s.ageGroup}</td>
                      <td className="py-2.5 px-3 text-slate-700">{s.preferredPlatform}</td>
                      <td className="py-2.5 px-3 text-slate-700">{s.topLocation}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {s.audienceCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold">
                        {s.percentage}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {campProfiles.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {campProfiles.map((p) => (
                <div key={p.id} className="p-4 border border-slate-200 rounded-lg text-xs space-y-1.5">
                  <p className="font-bold text-slate-900">{p.segmentName}</p>
                  <p className="text-slate-600">{p.mainCharacteristics}</p>
                  <p className="text-slate-700">
                    <strong>Rekomendasi:</strong> {p.communicationRecommendation}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 5 & 6. Strategi Pesan & Hasil Pelaksanaan */}
        <section className="space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900">
            03. Strategi Pesan, Media & Pelaksanaan Kampanye
          </h3>
          {campStrategies.length > 0 ? (
            <div className="space-y-2">
              {campStrategies.map((st) => (
                <div key={st.id} className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">
                      {st.targetSegmentName} · {st.recommendedPlatform}
                    </span>
                    <span className="font-semibold text-emerald-700">
                      {st.approvalStatus === 'approved' ? 'Disetujui' : st.approvalStatus}
                    </span>
                  </div>
                  <p className="text-slate-800">{st.keyMessage}</p>
                  <p className="text-slate-500">
                    Konten: {st.contentType} · Jadwal: {st.recommendedSchedule} · CTA: {st.cta}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">Belum ada strategi tercatat.</p>
          )}

          {campActivities.length > 0 && (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-2.5 px-3">Aktivitas Konten</th>
                    <th className="py-2.5 px-3">Platform</th>
                    <th className="py-2.5 px-3">Jadwal</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {campActivities.map((act) => (
                    <tr key={act.id}>
                      <td className="py-2.5 px-3 font-medium text-slate-900">{act.contentTitle}</td>
                      <td className="py-2.5 px-3 text-slate-700">{act.platform}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-700">{act.scheduledDate}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-800">{act.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* 7 & 8. Monitoring & Perhitungan ER */}
        <section className="space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900">
            04. Data Monitoring & Perhitungan Engagement Rate
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 border border-slate-200 rounded-lg">
              <p className="text-slate-500">Total Reach</p>
              <p className="font-mono text-lg font-bold tabular-nums mt-0.5">
                {summary.reach.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="p-3 border border-slate-200 rounded-lg">
              <p className="text-slate-500">Total Impression</p>
              <p className="font-mono text-lg font-bold tabular-nums mt-0.5">
                {summary.impressions.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="p-3 border border-slate-200 rounded-lg">
              <p className="text-slate-500">Total Engagement</p>
              <p className="font-mono text-lg font-bold tabular-nums mt-0.5">
                {summary.totalEngagement.toLocaleString('id-ID')}
              </p>
            </div>
            <div className="p-3 border border-emerald-200 bg-emerald-50 rounded-lg">
              <p className="text-emerald-800">Engagement Rate Akhir</p>
              <p className="font-mono text-lg font-bold text-emerald-700 tabular-nums mt-0.5">
                {summary.overallEr.toFixed(2)}%
              </p>
            </div>
          </div>
          <p className="text-xs font-mono text-slate-600 tabular-nums">
            ER = ({summary.totalEngagement.toLocaleString('id-ID')} /{' '}
            {summary.reach.toLocaleString('id-ID')}) × 100% = {summary.overallEr.toFixed(2)}% (Target:{' '}
            {selectedCampaign.targetErPercent}%)
          </p>
        </section>

        {/* 9 & 10. Hasil Evaluasi & Rekomendasi Perbaikan */}
        <section className="space-y-4">
          <h3 className="font-display text-base font-bold text-slate-900">
            05. Hasil Evaluasi & Rekomendasi Perbaikan
          </h3>
          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Ringkasan Eksekutif
              </label>
              <textarea
                rows={3}
                disabled={isFinalized}
                value={executiveSummary}
                onChange={(e) => setExecutiveSummary(e.target.value)}
                className="w-full p-3 border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Keputusan Evaluasi
              </label>
              <input
                type="text"
                disabled={isFinalized}
                value={evaluationResult}
                onChange={(e) => setEvaluationResult(e.target.value)}
                className="w-full p-3 border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Rekomendasi Perbaikan Kampanye Mendatang
              </label>
              <textarea
                rows={3}
                disabled={isFinalized}
                value={improvementRecommendations}
                onChange={(e) => setImprovementRecommendations(e.target.value)}
                className="w-full p-3 border border-slate-300 rounded-lg disabled:bg-slate-50"
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
