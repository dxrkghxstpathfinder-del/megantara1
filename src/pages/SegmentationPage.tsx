import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Edit3,
  Layers,
  Save,
  Trash2,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  CartesianGrid,
  Cell,
  PieChart as RePieChart,
  Pie,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../contexts/AppContext';
import { computeSegmentsAndProfiles, getAgeGroup } from '../lib/analytics';
import type { AudienceProfile } from '../types';

const CHART_COLORS = ['#1e3a8a', '#0ea5e9', '#16a34a', '#0284c7', '#334155', '#64748b'];

export function SegmentationPage() {
  const {
    selectedCampaign,
    audiences,
    segments,
    profiles,
    setCurrentPage,
    saveSegmentationAndProfiles,
    updateProfile,
    deleteSegmentAndProfile,
    addToast,
  } = useApp();

  const [generating, setGenerating] = useState(false);
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [editProfForm, setEditProfForm] = useState<
    Pick<
      AudienceProfile,
      | 'segmentName'
      | 'mainCharacteristics'
      | 'interestsAndBehavior'
      | 'needsAndPreferences'
      | 'communicationRecommendation'
    >
  >({
    segmentName: '',
    mainCharacteristics: '',
    interestsAndBehavior: '',
    needsAndPreferences: '',
    communicationRecommendation: '',
  });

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

  // Aggregation charts directly from valid/available audiences
  const ageChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    campAudiences.forEach((a) => {
      const grp = getAgeGroup(a.age);
      counts[grp] = (counts[grp] ?? 0) + 1;
    });
    return Object.entries(counts).map(([name, jumlah]) => ({ name, jumlah }));
  }, [campAudiences]);

  const genderChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    campAudiences.forEach((a) => {
      counts[a.gender] = (counts[a.gender] ?? 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [campAudiences]);

  const platformChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    campAudiences.forEach((a) => {
      counts[a.preferredPlatform] = (counts[a.preferredPlatform] ?? 0) + 1;
    });
    return Object.entries(counts).map(([name, jumlah]) => ({ name, jumlah }));
  }, [campAudiences]);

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

  const isEligible = selectedCampaign.eligibilityStatus === 'Layak';

  const handleGenerateAndSaveSegmentation = async () => {
    if (campAudiences.length === 0) {
      addToast({
        type: 'warning',
        title: 'Data Audiens Kosong',
        message: 'Tambahkan data audiens sebelum menjalankan segmentasi.',
      });
      return;
    }

    setGenerating(true);
    try {
      const { segments: computedSegs, profiles: computedProfs } = computeSegmentsAndProfiles(
        campAudiences,
        selectedCampaign
      );
      await saveSegmentationAndProfiles(selectedCampaign.id, computedSegs, computedProfs);
      addToast({
        type: 'success',
        title: 'Segmentasi & Profiling Tersimpan',
        message: `${computedSegs.length} segmen dan profil audiens telah disimpan ke database.`,
      });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Gagal Menyimpan Segmentasi',
        message: err instanceof Error ? err.message : 'Terjadi kesalahan.',
      });
    } finally {
      setGenerating(false);
    }
  };

  const startEditProfile = (prof: AudienceProfile) => {
    setEditingProfileId(prof.id);
    setEditProfForm({
      segmentName: prof.segmentName,
      mainCharacteristics: prof.mainCharacteristics,
      interestsAndBehavior: prof.interestsAndBehavior,
      needsAndPreferences: prof.needsAndPreferences,
      communicationRecommendation: prof.communicationRecommendation,
    });
  };

  const handleSaveProfileEdit = async (id: string) => {
    await updateProfile(id, editProfForm);
    setEditingProfileId(null);
    addToast({ type: 'success', title: 'Profil Audiens Diperbarui' });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Segmentasi & Profiling Audiens
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Kampanye: <span className="font-semibold text-slate-800">{selectedCampaign.name}</span>{' '}
            · Total sampel: {campAudiences.length} entri
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={generating || campAudiences.length === 0}
            onClick={handleGenerateAndSaveSegmentation}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap"
          >
            <Layers className="w-4 h-4" />
            <span>
              {generating
                ? 'Memproses...'
                : campSegments.length > 0
                  ? 'Proses Ulang & Simpan Segmentasi'
                  : 'Proses Segmentasi & Simpan ke Database'}
            </span>
          </button>

          {isEligible && campSegments.length > 0 && (
            <button
              type="button"
              onClick={() => setCurrentPage('strategy')}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg whitespace-nowrap"
            >
              <span>Lanjut ke Strategi</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Eligibility Warning Banner if not Layak */}
      {!isEligible && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-900">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                Status Kelayakan Audiens: {selectedCampaign.eligibilityStatus}
              </p>
              <p className="mt-0.5">
                Anda tetap dapat menganalisis data sementara, namun status audiens harus ditetapkan{' '}
                <strong>Layak</strong> di halaman Data Audiens sebelum menyusun strategi kampanye.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCurrentPage('audiences')}
            className="px-3.5 py-2 bg-white border border-amber-300 text-amber-900 text-xs font-semibold rounded-lg hover:bg-amber-100 whitespace-nowrap shrink-0"
          >
            Revisi Data Audiens
          </button>
        </div>
      )}

      {/* Charts: Age Group, Gender, Platform */}
      {campAudiences.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="font-display text-sm font-bold text-slate-900 mb-1">
              Distribusi Kelompok Usia
            </h3>
            <p className="text-xs text-slate-500 mb-4">Kategorisasi demografi usia audiens</p>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ageChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip />
                  <Bar dataKey="jumlah" name="Jumlah" fill="#1e3a8a" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="font-display text-sm font-bold text-slate-900 mb-1">
              Komposisi Gender
            </h3>
            <p className="text-xs text-slate-500 mb-4">Proporsi responden berdasarkan gender</p>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <RePieChart>
                  <Pie
                    data={genderChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={42}
                    outerRadius={72}
                    paddingAngle={3}
                  >
                    {genderChartData.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </RePieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="font-display text-sm font-bold text-slate-900 mb-1">
              Preferensi Platform Sosial
            </h3>
            <p className="text-xs text-slate-500 mb-4">Kanal media yang paling diminati audiens</p>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={platformChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip />
                  <Bar dataKey="jumlah" name="Audiens" fill="#0ea5e9" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Tahap G & I: Categorization Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900">
              Tabel Hasil Kategorisasi & Segmentasi Tersimpan
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Tersimpan di database sehingga data tetap tersedia setelah halaman di-refresh.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-600 tabular-nums">
            {campSegments.length} segmen
          </span>
        </div>

        {campSegments.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              Belum ada segmen tersimpan untuk kampanye ini
            </p>
            <p className="text-xs text-slate-500 mt-1 mb-4">
              Klik tombol &ldquo;Proses Segmentasi &amp; Simpan ke Database&rdquo; untuk menghasilkan tabel segmen dan profil audiens.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Nama Segmen</th>
                  <th className="py-3 px-4">Kelompok Usia</th>
                  <th className="py-3 px-4">Gender Dominan</th>
                  <th className="py-3 px-4">Lokasi Utama</th>
                  <th className="py-3 px-4">Minat & Perilaku</th>
                  <th className="py-3 px-4">Platform</th>
                  <th className="py-3 px-4 text-right">Jumlah</th>
                  <th className="py-3 px-4 text-right">Porsi</th>
                  <th className="py-3 px-4 text-right">Hapus</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {campSegments.map((seg) => (
                  <tr key={seg.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-semibold text-slate-900">{seg.segmentName}</td>
                    <td className="py-3 px-4 text-slate-700">{seg.ageGroup}</td>
                    <td className="py-3 px-4 text-slate-700">{seg.dominantGender}</td>
                    <td className="py-3 px-4 text-slate-700">{seg.topLocation}</td>
                    <td className="py-3 px-4">
                      <p className="font-medium text-slate-800">{seg.topInterests.join(', ')}</p>
                      <p className="text-slate-500 mt-0.5 line-clamp-1">{seg.dominantBehavior}</p>
                    </td>
                    <td className="py-3 px-4 font-medium text-sky-800">{seg.preferredPlatform}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {seg.audienceCount}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {seg.percentage}%
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          deleteSegmentAndProfile(seg.id);
                          addToast({ type: 'info', title: 'Segmen & Profil Dihapus' });
                        }}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-md"
                        aria-label="Hapus segmen"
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

      {/* Tahap H: Audience Profiles */}
      <div className="space-y-4">
        <div>
          <h3 className="font-display text-lg font-bold text-slate-900">
            Profil Setiap Segmen Audiens
          </h3>
          <p className="text-xs text-slate-500">
            Karakteristik utama, minat, kebutuhan, dan rekomendasi pendekatan komunikasi yang dapat disesuaikan.
          </p>
        </div>

        {campProfiles.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-xs text-slate-500">
            Profil audiens akan dibuat otomatis saat Anda memproses segmentasi.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {campProfiles.map((prof) => {
              const isEditing = editingProfileId === prof.id;
              return (
                <div
                  key={prof.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                      <p className="text-xs font-medium text-sky-700">Profil Segmen</p>
                      <h4 className="font-display text-base font-bold text-slate-900 mt-0.5">
                        {prof.segmentName}
                      </h4>
                    </div>
                    {!isEditing ? (
                      <button
                        type="button"
                        onClick={() => startEditProfile(prof)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Ubah</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSaveProfileEdit(prof.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Simpan</span>
                      </button>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="space-y-3 text-xs">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Karakteristik Utama
                        </label>
                        <textarea
                          rows={2}
                          value={editProfForm.mainCharacteristics}
                          onChange={(e) =>
                            setEditProfForm((p) => ({
                              ...p,
                              mainCharacteristics: e.target.value,
                            }))
                          }
                          className="w-full p-2 border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Minat & Perilaku
                        </label>
                        <textarea
                          rows={2}
                          value={editProfForm.interestsAndBehavior}
                          onChange={(e) =>
                            setEditProfForm((p) => ({
                              ...p,
                              interestsAndBehavior: e.target.value,
                            }))
                          }
                          className="w-full p-2 border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Kebutuhan & Preferensi
                        </label>
                        <textarea
                          rows={2}
                          value={editProfForm.needsAndPreferences}
                          onChange={(e) =>
                            setEditProfForm((p) => ({
                              ...p,
                              needsAndPreferences: e.target.value,
                            }))
                          }
                          className="w-full p-2 border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Rekomendasi Pendekatan Komunikasi
                        </label>
                        <textarea
                          rows={2}
                          value={editProfForm.communicationRecommendation}
                          onChange={(e) =>
                            setEditProfForm((p) => ({
                              ...p,
                              communicationRecommendation: e.target.value,
                            }))
                          }
                          className="w-full p-2 border border-slate-300 rounded-lg"
                        />
                      </div>
                    </div>
                  ) : (
                    <dl className="space-y-3 text-xs">
                      <div>
                        <dt className="font-semibold text-slate-800">Karakteristik Utama</dt>
                        <dd className="text-slate-600 mt-0.5 leading-relaxed">
                          {prof.mainCharacteristics}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-slate-800">Minat & Perilaku</dt>
                        <dd className="text-slate-600 mt-0.5 leading-relaxed">
                          {prof.interestsAndBehavior}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-semibold text-slate-800">Kebutuhan & Preferensi</dt>
                        <dd className="text-slate-600 mt-0.5 leading-relaxed">
                          {prof.needsAndPreferences}
                        </dd>
                      </div>
                      <div className="p-3 bg-emerald-50/70 border border-emerald-200 rounded-lg">
                        <dt className="font-semibold text-emerald-900 flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          Rekomendasi Pendekatan Komunikasi
                        </dt>
                        <dd className="text-emerald-950 mt-1 leading-relaxed">
                          {prof.communicationRecommendation}
                        </dd>
                      </div>
                    </dl>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
