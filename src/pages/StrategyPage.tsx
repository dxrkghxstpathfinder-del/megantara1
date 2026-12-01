import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Compass,
  Edit3,
  Eye,
  Info,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { DIGITAL_PLATFORMS, generateStrategyDraftFromProfile } from '../lib/analytics';
import type { CampaignExecutionStatus, CampaignStrategy } from '../types';

export function StrategyPage() {
  const {
    selectedCampaign,
    segments,
    profiles,
    strategies,
    activities,
    aiConfigured,
    setCurrentPage,
    addStrategy,
    updateStrategy,
    setStrategyApproval,
    deleteStrategy,
    addActivity,
    updateActivity,
    deleteActivity,
    updateCampaignStatus,
    addToast,
  } = useApp();

  const [tab, setTab] = useState<'strategy' | 'execution'>('strategy');
  const [previewStrategyId, setPreviewStrategyId] = useState<string | null>(null);
  const [revisionReason, setRevisionReason] = useState('');

  // Strategy editor state
  const [editingStratId, setEditingStratId] = useState<string | null>(null);
  const [targetSegmentId, setTargetSegmentId] = useState('');
  const [keyMessage, setKeyMessage] = useState('');
  const [communicationStyle, setCommunicationStyle] = useState('');
  const [contentType, setContentType] = useState('');
  const [recommendedPlatform, setRecommendedPlatform] = useState('Instagram');
  const [recommendedSchedule, setRecommendedSchedule] = useState('');
  const [cta, setCta] = useState('');
  const [aiBusy, setAiBusy] = useState(false);

  // Execution activity form state
  const [actStrategyId, setActStrategyId] = useState('');
  const [actTitle, setActTitle] = useState('');
  const [actBrief, setActBrief] = useState('');
  const [actPlatform, setActPlatform] = useState('Instagram');
  const [actDate, setActDate] = useState('2026-05-10');
  const [actStatus, setActStatus] = useState<CampaignExecutionStatus>('Draft');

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

  const approvedStrategies = campStrategies.filter((s) => s.approvalStatus === 'approved');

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

  // Gate Check: Audiens Layak?
  if (selectedCampaign.eligibilityStatus !== 'Layak') {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-2xl mx-auto text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h2 className="font-display text-xl font-bold text-slate-900">
          Audiens Belum Memenuhi Kelayakan ({selectedCampaign.eligibilityStatus})
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Sesuai alur flowchart keputusan, penyusunan strategi pesan dan media hanya dapat dilanjutkan setelah data audiens divalidasi dan berstatus <strong>Layak</strong>.
        </p>
        <button
          type="button"
          onClick={() => setCurrentPage('audiences')}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800"
        >
          <span>Kembali ke Validasi Audiens</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  const effectiveSegId = targetSegmentId || campSegments[0]?.id || '';

  const handleAutoRecommend = async (useAi: boolean) => {
    const seg = campSegments.find((s) => s.id === effectiveSegId);
    if (!seg) {
      addToast({
        type: 'warning',
        title: 'Segmen Belum Tersedia',
        message: 'Proses segmentasi audiens terlebih dahulu di halaman Segmentasi.',
      });
      return;
    }
    const prof = campProfiles.find((p) => p.segmentId === seg.id);

    if (useAi && aiConfigured) {
      setAiBusy(true);
      try {
        const res = await fetch('/api/ai/recommend-strategy', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            campaignName: selectedCampaign.name,
            focus: selectedCampaign.focus,
            objective: selectedCampaign.objective,
            productOrService: selectedCampaign.productOrService,
            segmentName: seg.segmentName,
            characteristics: prof?.mainCharacteristics ?? seg.ageGroup,
            interestsAndBehavior: prof?.interestsAndBehavior ?? seg.dominantBehavior,
            preferredPlatform: seg.preferredPlatform,
          }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? 'Gagal memuat rekomendasi AI');
        const rec = json.recommendation;
        setTargetSegmentId(seg.id);
        setKeyMessage(rec.keyMessage ?? '');
        setCommunicationStyle(rec.communicationStyle ?? '');
        setContentType(rec.contentType ?? '');
        setRecommendedPlatform(rec.recommendedPlatform ?? seg.preferredPlatform);
        setRecommendedSchedule(rec.recommendedSchedule ?? '');
        setCta(rec.cta ?? '');
        addToast({ type: 'success', title: 'Rekomendasi Strategi AI Siap Ditinjau' });
      } catch (err) {
        addToast({
          type: 'error',
          title: 'Gagal Memuat AI',
          message: err instanceof Error ? err.message : 'Menggunakan rekomendasi berbasis aturan.',
        });
      } finally {
        setAiBusy(false);
      }
      return;
    }

    const draft = generateStrategyDraftFromProfile(selectedCampaign, seg, prof);
    setTargetSegmentId(seg.id);
    setKeyMessage(draft.keyMessage);
    setCommunicationStyle(draft.communicationStyle);
    setContentType(draft.contentType);
    setRecommendedPlatform(draft.recommendedPlatform);
    setRecommendedSchedule(draft.recommendedSchedule);
    setCta(draft.cta);
    addToast({
      type: 'info',
      title: 'Draf Rekomendasi Terisi',
      message: 'Sesuaikan poin strategi lalu simpan untuk masuk ke Preview & Konfirmasi.',
    });
  };

  const handleSaveStrategy = async (e: React.FormEvent) => {
    e.preventDefault();
    const seg = campSegments.find((s) => s.id === effectiveSegId);
    if (!seg) {
      addToast({
        type: 'warning',
        title: 'Segmen Wajib Dipilih',
        message: 'Buat segmen audiens terlebih dahulu di halaman Segmentasi.',
      });
      return;
    }

    if (
      keyMessage.trim().length < 5 ||
      communicationStyle.trim().length < 3 ||
      contentType.trim().length < 3 ||
      recommendedSchedule.trim().length < 2 ||
      cta.trim().length < 2
    ) {
      addToast({
        type: 'error',
        title: 'Isian Strategi Belum Lengkap',
        message: 'Lengkapi pesan utama, gaya komunikasi, jenis konten, jadwal, dan CTA.',
      });
      return;
    }

    if (editingStratId) {
      await updateStrategy(editingStratId, {
        targetSegmentId: seg.id,
        targetSegmentName: seg.segmentName,
        keyMessage: keyMessage.trim(),
        communicationStyle: communicationStyle.trim(),
        contentType: contentType.trim(),
        recommendedPlatform,
        recommendedSchedule: recommendedSchedule.trim(),
        cta: cta.trim(),
        approvalStatus: 'pending_preview',
      });
      setPreviewStrategyId(editingStratId);
      setEditingStratId(null);
      addToast({
        type: 'success',
        title: 'Strategi Diperbarui',
        message: 'Silakan tinjau Preview dan Konfirmasi Persetujuan.',
      });
    } else {
      const id = await addStrategy({
        campaignId: selectedCampaign.id,
        targetSegmentId: seg.id,
        targetSegmentName: seg.segmentName,
        keyMessage: keyMessage.trim(),
        communicationStyle: communicationStyle.trim(),
        contentType: contentType.trim(),
        recommendedPlatform,
        recommendedSchedule: recommendedSchedule.trim(),
        cta: cta.trim(),
        approvalStatus: 'pending_preview',
        revisionNote: '',
      });
      setPreviewStrategyId(id);
      addToast({
        type: 'success',
        title: 'Strategi Disimpan ke Preview',
        message: 'Konfirmasikan persetujuan strategi sebelum tahap pelaksanaan.',
      });
    }
  };

  const loadStrategyToEdit = (st: CampaignStrategy) => {
    setEditingStratId(st.id);
    setTargetSegmentId(st.targetSegmentId);
    setKeyMessage(st.keyMessage);
    setCommunicationStyle(st.communicationStyle);
    setContentType(st.contentType);
    setRecommendedPlatform(st.recommendedPlatform);
    setRecommendedSchedule(st.recommendedSchedule);
    setCta(st.cta);
  };

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    const strat = approvedStrategies.find((s) => s.id === (actStrategyId || approvedStrategies[0]?.id));
    if (!strat) {
      addToast({
        type: 'warning',
        title: 'Strategi Belum Disetujui',
        message: 'Setujui minimal satu strategi di tab Strategi & Preview terlebih dahulu.',
      });
      return;
    }
    if (actTitle.trim().length < 3 || actBrief.trim().length < 3) {
      addToast({
        type: 'error',
        title: 'Judul & Ringkasan Konten Wajib Diisi',
      });
      return;
    }

    await addActivity({
      campaignId: selectedCampaign.id,
      strategyId: strat.id,
      contentTitle: actTitle.trim(),
      contentBrief: actBrief.trim(),
      platform: actPlatform,
      targetAudience: strat.targetSegmentName,
      scheduledDate: actDate,
      status: actStatus,
    });
    if (selectedCampaign.status === 'Draft' && actStatus !== 'Draft') {
      await updateCampaignStatus(selectedCampaign.id, actStatus);
    }
    setActTitle('');
    setActBrief('');
    addToast({ type: 'success', title: 'Aktivitas Pelaksanaan Dicatat' });
  };

  const previewTarget =
    campStrategies.find((s) => s.id === previewStrategyId) ?? campStrategies[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Strategi Pesan, Konfirmasi & Pelaksanaan
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Kampanye: <span className="font-semibold text-slate-800">{selectedCampaign.name}</span>{' '}
            · {approvedStrategies.length} strategi disetujui
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setTab('strategy')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              tab === 'strategy'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Strategi & Preview
          </button>
          <button
            type="button"
            onClick={() => setTab('execution')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              tab === 'execution'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pelaksanaan ({campActivities.length})
          </button>
        </div>
      </div>

      {tab === 'strategy' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Strategi Builder (Alur K) */}
          <form
            onSubmit={handleSaveStrategy}
            className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  {editingStratId ? 'Revisi Strategi Kampanye' : 'Susun Strategi Pesan & Media'}
                </h3>
                <p className="text-xs text-slate-500">
                  Berdasarkan profil segmen audiens yang telah tersimpan
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleAutoRecommend(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 border border-sky-200 text-sky-800 text-xs font-semibold rounded-lg hover:bg-sky-100"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Rekomendasi Otomatis</span>
                </button>
                {aiConfigured && (
                  <button
                    type="button"
                    disabled={aiBusy}
                    onClick={() => handleAutoRecommend(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-60"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{aiBusy ? 'Membuat...' : 'AI'}</span>
                  </button>
                )}
              </div>
            </div>

            {campSegments.length === 0 ? (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-center justify-between gap-3">
                <span>Belum ada segmen audiens tersimpan untuk kampanye ini.</span>
                <button
                  type="button"
                  onClick={() => setCurrentPage('segmentation')}
                  className="px-3 py-1.5 bg-white border border-amber-300 rounded-md font-semibold whitespace-nowrap"
                >
                  Buat Segmen
                </button>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Segmen Audiens yang Ditargetkan
                </label>
                <select
                  value={effectiveSegId}
                  onChange={(e) => setTargetSegmentId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  {campSegments.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.segmentName} ({s.percentage}% · {s.preferredPlatform})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pesan Utama Kampanye
              </label>
              <textarea
                rows={3}
                value={keyMessage}
                onChange={(e) => setKeyMessage(e.target.value)}
                placeholder="Pesan inti yang paling relevan bagi segmen sasaran..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Gaya Komunikasi
                </label>
                <input
                  type="text"
                  value={communicationStyle}
                  onChange={(e) => setCommunicationStyle(e.target.value)}
                  placeholder="Contoh: Informatif, elegan, persuasif"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Jenis Konten
                </label>
                <input
                  type="text"
                  value={contentType}
                  onChange={(e) => setContentType(e.target.value)}
                  placeholder="Contoh: Carousel Edukatif + Reels"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Platform Media Direkomendasikan
                </label>
                <select
                  value={recommendedPlatform}
                  onChange={(e) => setRecommendedPlatform(e.target.value)}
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Waktu Publikasi Disarankan
                </label>
                <input
                  type="text"
                  value={recommendedSchedule}
                  onChange={(e) => setRecommendedSchedule(e.target.value)}
                  placeholder="Contoh: Senin & Rabu, 19.00 WIB"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Call to Action (CTA)
              </label>
              <input
                type="text"
                value={cta}
                onChange={(e) => setCta(e.target.value)}
                placeholder="Contoh: Daftar Demo Gratis via Tautan di Bio"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              {editingStratId && (
                <button
                  type="button"
                  onClick={() => setEditingStratId(null)}
                  className="px-4 py-2 text-xs font-semibold border border-slate-300 rounded-lg"
                >
                  Batal Revisi
                </button>
              )}
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800"
              >
                <Eye className="w-4 h-4" />
                <span>{editingStratId ? 'Simpan Revisi & Preview' : 'Simpan ke Preview'}</span>
              </button>
            </div>
          </form>

          {/* Right: Preview & Konfirmasi Strategi (Alur L) */}
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Preview & Konfirmasi Strategi
                  </h3>
                  <p className="text-xs text-slate-500">
                    Setujui strategi untuk masuk ke tahap pelaksanaan, atau minta revisi.
                  </p>
                </div>
                {campStrategies.length > 1 && (
                  <select
                    value={previewTarget?.id ?? ''}
                    onChange={(e) => setPreviewStrategyId(e.target.value)}
                    className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5"
                  >
                    {campStrategies.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.targetSegmentName}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {!previewTarget ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  Belum ada draf strategi. Susun strategi di panel sebelah kiri lalu klik &ldquo;Simpan ke Preview&rdquo;.
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">
                      {previewTarget.targetSegmentName}
                    </span>
                    <span
                      className={`text-xs font-bold ${
                        previewTarget.approvalStatus === 'approved'
                          ? 'text-emerald-700'
                          : previewTarget.approvalStatus === 'revision_needed'
                            ? 'text-amber-700'
                            : 'text-sky-700'
                      }`}
                    >
                      {previewTarget.approvalStatus === 'approved'
                        ? 'Disetujui — Siap Dilaksanakan'
                        : previewTarget.approvalStatus === 'revision_needed'
                          ? 'Perlu Revisi'
                          : 'Menunggu Konfirmasi'}
                    </span>
                  </div>

                  <dl className="grid grid-cols-1 gap-3 text-xs bg-slate-50 border border-slate-200 rounded-lg p-4">
                    <div>
                      <dt className="font-semibold text-slate-500">Pesan Utama</dt>
                      <dd className="text-slate-900 mt-0.5 font-medium leading-relaxed">
                        {previewTarget.keyMessage}
                      </dd>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <dt className="font-semibold text-slate-500">Gaya Komunikasi</dt>
                        <dd className="text-slate-800 mt-0.5">{previewTarget.communicationStyle}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-slate-500">Jenis Konten</dt>
                        <dd className="text-slate-800 mt-0.5">{previewTarget.contentType}</dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-slate-500">Platform Media</dt>
                        <dd className="text-slate-800 mt-0.5 font-semibold">
                          {previewTarget.recommendedPlatform}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-slate-500">Waktu Publikasi</dt>
                        <dd className="text-slate-800 mt-0.5">{previewTarget.recommendedSchedule}</dd>
                      </div>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-500">Call to Action (CTA)</dt>
                      <dd className="text-sky-800 font-semibold mt-0.5">{previewTarget.cta}</dd>
                    </div>
                    {previewTarget.revisionNote && (
                      <div className="pt-2 border-t border-slate-200">
                        <dt className="font-semibold text-amber-800">Catatan Revisi</dt>
                        <dd className="text-amber-900 mt-0.5">{previewTarget.revisionNote}</dd>
                      </div>
                    )}
                  </dl>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Catatan Revisi (jika menolak / meminta perbaikan)
                    </label>
                    <input
                      type="text"
                      value={revisionReason}
                      onChange={(e) => setRevisionReason(e.target.value)}
                      placeholder="Tuliskan bagian pesan atau media yang perlu direvisi..."
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await setStrategyApproval(
                            previewTarget.id,
                            'revision_needed',
                            revisionReason.trim() || 'Perlu penyesuaian pesan dan jadwal.'
                          );
                          loadStrategyToEdit(previewTarget);
                          addToast({
                            type: 'warning',
                            title: 'Strategi Dikembalikan untuk Revisi',
                            message: 'Perbarui poin strategi di formulir sebelah kiri.',
                          });
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-amber-300 text-amber-800 text-xs font-semibold rounded-lg hover:bg-amber-50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Tolak & Revisi</span>
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          await setStrategyApproval(previewTarget.id, 'approved', '');
                          if (selectedCampaign.status === 'Draft') {
                            await updateCampaignStatus(selectedCampaign.id, 'Siap Dilaksanakan');
                          }
                          addToast({
                            type: 'success',
                            title: 'Strategi Disetujui',
                            message: 'Strategi siap masuk ke tahap Pelaksanaan Kampanye.',
                          });
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Setujui Strategi</span>
                      </button>
                    </div>

                    {previewTarget.approvalStatus === 'approved' && (
                      <button
                        type="button"
                        onClick={() => setTab('execution')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg"
                      >
                        <span>Kelola Pelaksanaan</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Saved Strategies List */}
            {campStrategies.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <h4 className="font-display text-sm font-bold text-slate-900 mb-3">
                  Daftar Strategi Tersimpan ({campStrategies.length})
                </h4>
                <div className="divide-y divide-slate-100">
                  {campStrategies.map((st) => (
                    <div key={st.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">
                          {st.targetSegmentName} · {st.recommendedPlatform}
                        </p>
                        <p className="text-slate-500 truncate">{st.keyMessage}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setPreviewStrategyId(st.id)}
                          className="px-2 py-1 text-sky-700 hover:bg-sky-50 rounded font-medium"
                        >
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => loadStrategyToEdit(st)}
                          className="p-1 text-slate-500 hover:text-slate-900"
                          aria-label="Edit strategi"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteStrategy(st.id)}
                          className="p-1 text-slate-400 hover:text-red-600"
                          aria-label="Hapus strategi"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Alur M: Pelaksanaan Kampanye */
        <div className="space-y-6">
          <div className="p-4 bg-sky-50 border border-sky-200 rounded-xl flex items-start gap-3 text-xs text-sky-900">
            <Info className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Catatan Sistem:</strong> Modul Pelaksanaan Kampanye berfungsi sebagai sistem perencanaan dan pencatatan jadwal eksekusi konten. Publikasi ke masing-masing platform media sosial tetap dilakukan oleh tim Anda pada kanal resmi terkait.
            </p>
          </div>

          {approvedStrategies.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
              <p className="font-display text-base font-bold text-slate-900">
                Belum Ada Strategi yang Disetujui
              </p>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                Sesuai alur keputusan flowchart, setujui minimal satu strategi pada halaman Preview & Konfirmasi sebelum mencatat jadwal pelaksanaan kampanye.
              </p>
              <button
                type="button"
                onClick={() => setTab('strategy')}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg"
              >
                Kembali ke Konfirmasi Strategi
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Add Activity Form */}
              <form
                onSubmit={handleAddActivity}
                className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 self-start"
              >
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Catat Jadwal Pelaksanaan Konten
                  </h3>
                  <Calendar className="w-4 h-4 text-slate-400" />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Strategi Disetujui
                  </label>
                  <select
                    value={actStrategyId || approvedStrategies[0]?.id}
                    onChange={(e) => setActStrategyId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    {approvedStrategies.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.targetSegmentName} ({st.recommendedPlatform})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Judul Konten / Aktivitas
                  </label>
                  <input
                    type="text"
                    value={actTitle}
                    onChange={(e) => setActTitle(e.target.value)}
                    placeholder="Contoh: Reels Demo Fitur Order Cepat"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Ringkasan Konten & Materi
                  </label>
                  <textarea
                    rows={3}
                    value={actBrief}
                    onChange={(e) => setActBrief(e.target.value)}
                    placeholder="Deskripsi singkat materi visual, copywriting, dan CTA..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Platform
                    </label>
                    <select
                      value={actPlatform}
                      onChange={(e) => setActPlatform(e.target.value)}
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
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Jadwal Publikasi
                    </label>
                    <input
                      type="date"
                      value={actDate}
                      onChange={(e) => setActDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Status Pelaksanaan
                  </label>
                  <select
                    value={actStatus}
                    onChange={(e) => setActStatus(e.target.value as CampaignExecutionStatus)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Siap Dilaksanakan">Siap Dilaksanakan</option>
                    <option value="Berjalan">Berjalan</option>
                    <option value="Selesai">Selesai</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambahkan ke Jadwal Pelaksanaan</span>
                </button>
              </form>

              {/* Activities Table + Campaign Status */}
              <div className="lg:col-span-7 space-y-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-slate-500">Status Kampanye Keseluruhan</p>
                    <p className="font-display text-base font-bold text-slate-900 mt-0.5">
                      {selectedCampaign.status}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      ['Draft', 'Siap Dilaksanakan', 'Berjalan', 'Selesai'] as CampaignExecutionStatus[]
                    ).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={async () => {
                          await updateCampaignStatus(selectedCampaign.id, st);
                          addToast({
                            type: 'success',
                            title: `Status Kampanye: ${st}`,
                          });
                        }}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                          selectedCampaign.status === st
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="p-4 border-b border-slate-200 flex items-center justify-between">
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      Daftar Aktivitas Pelaksanaan ({campActivities.length})
                    </h3>
                    <button
                      type="button"
                      onClick={() => setCurrentPage('monitoring')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-800"
                    >
                      <span>Lanjut ke Monitoring</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {campActivities.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-500">
                      Belum ada aktivitas tercatat. Tambahkan jadwal konten pertama di sebelah kiri.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {campActivities.map((act) => (
                        <div key={act.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900">
                              {act.contentTitle}
                            </p>
                            <p className="text-xs text-slate-600 mt-0.5">{act.contentBrief}</p>
                            <p className="text-[11px] text-slate-500 mt-1">
                              {act.platform} · Target: {act.targetAudience} · Jadwal:{' '}
                              <span className="font-mono">{act.scheduledDate}</span>
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <select
                              value={act.status}
                              onChange={(e) =>
                                updateActivity(act.id, {
                                  status: e.target.value as CampaignExecutionStatus,
                                })
                              }
                              className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white"
                            >
                              <option value="Draft">Draft</option>
                              <option value="Siap Dilaksanakan">Siap Dilaksanakan</option>
                              <option value="Berjalan">Berjalan</option>
                              <option value="Selesai">Selesai</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => deleteActivity(act.id)}
                              className="p-1.5 text-slate-400 hover:text-red-600 rounded-md"
                              aria-label="Hapus aktivitas"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
