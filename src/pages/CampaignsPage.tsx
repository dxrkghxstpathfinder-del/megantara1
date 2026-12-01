import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { DIGITAL_PLATFORMS } from '../lib/analytics';
import { formatIdr } from '../lib/pdfExport';
import type { Campaign } from '../types';

export function CampaignsPage() {
  const {
    campaigns,
    selectedCampaignId,
    setSelectedCampaignId,
    setCurrentPage,
    createCampaign,
    updateCampaignDetails,
    deleteCampaign,
    addToast,
  } = useApp();

  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(campaigns.length === 0);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [focus, setFocus] = useState('');
  const [objective, setObjective] = useState('');
  const [productOrService, setProductOrService] = useState('');
  const [targetPlatforms, setTargetPlatforms] = useState<string[]>(['Instagram']);
  const [budget, setBudget] = useState('25000000');
  const [startDate, setStartDate] = useState('2026-05-01');
  const [endDate, setEndDate] = useState('2026-06-15');
  const [targetErPercent, setTargetErPercent] = useState('3.5');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setFocus('');
    setObjective('');
    setProductOrService('');
    setTargetPlatforms(['Instagram']);
    setBudget('25000000');
    setStartDate('2026-05-01');
    setEndDate('2026-06-15');
    setTargetErPercent('3.5');
    setFieldErrors({});
  };

  const openEdit = (camp: Campaign) => {
    setEditingId(camp.id);
    setName(camp.name);
    setFocus(camp.focus);
    setObjective(camp.objective);
    setProductOrService(camp.productOrService);
    setTargetPlatforms(camp.targetPlatforms);
    setBudget(String(camp.budget));
    setStartDate(camp.startDate);
    setEndDate(camp.endDate);
    setTargetErPercent(String(camp.targetErPercent));
    setFieldErrors({});
    setShowForm(true);
  };

  const togglePlatform = (platform: string) => {
    setTargetPlatforms((prev) =>
      prev.includes(platform) ? prev.filter((p) => p !== platform) : [...prev, platform]
    );
  };

  // Decision Gate: Input kampanye valid?
  const validateCampaignInputs = (): boolean => {
    const errors: Record<string, string> = {};
    if (name.trim().length < 3) errors.name = 'Nama kampanye wajib diisi minimal 3 karakter.';
    if (focus.trim().length < 3) errors.focus = 'Fokus kampanye wajib diisi minimal 3 karakter.';
    if (objective.trim().length < 5)
      errors.objective = 'Tujuan kampanye wajib diisi minimal 5 karakter.';
    if (productOrService.trim().length < 2)
      errors.productOrService = 'Produk atau layanan wajib diisi minimal 2 karakter.';
    if (targetPlatforms.length === 0)
      errors.targetPlatforms = 'Pilih minimal 1 platform digital target.';

    const parsedBudget = Number(budget);
    if (Number.isNaN(parsedBudget) || parsedBudget <= 0)
      errors.budget = 'Anggaran kampanye harus lebih besar dari Rp 0.';

    if (!startDate) errors.startDate = 'Tanggal mulai wajib diisi.';
    if (!endDate) errors.endDate = 'Tanggal selesai wajib diisi.';
    if (startDate && endDate && endDate < startDate)
      errors.endDate = 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.';

    const parsedEr = Number(targetErPercent);
    if (Number.isNaN(parsedEr) || parsedEr <= 0 || parsedEr > 100)
      errors.targetErPercent = 'Target Engagement Rate harus di antara 0.1% hingga 100%.';

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCampaignInputs()) {
      addToast({
        type: 'error',
        title: 'Input Kampanye Belum Valid',
        message: 'Perbaiki kolom yang ditandai merah sebelum melanjutkan.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        focus: focus.trim(),
        objective: objective.trim(),
        productOrService: productOrService.trim(),
        targetPlatforms,
        budget: Math.round(Number(budget)),
        startDate,
        endDate,
        targetErPercent: Number(targetErPercent),
      };

      if (editingId) {
        await updateCampaignDetails(editingId, payload);
        addToast({
          type: 'success',
          title: 'Kampanye Diperbarui',
          message: `Perubahan pada "${payload.name}" telah disimpan.`,
        });
        setShowForm(false);
        resetForm();
      } else {
        await createCampaign(payload);
        addToast({
          type: 'success',
          title: 'Kampanye Berhasil Dibuat',
          message: 'Input valid. Melanjutkan ke tahap pengumpulan data audiens.',
        });
        setShowForm(false);
        resetForm();
        setCurrentPage('audiences');
      }
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Gagal Menyimpan Kampanye',
        message: err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredCampaigns = campaigns.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.productOrService.toLowerCase().includes(search.toLowerCase()) ||
      c.focus.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Perencanaan Fokus & Tujuan Kampanye
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Tahap 1: Tentukan parameter kampanye yang valid sebelum mengumpulkan data audiens.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (showForm) {
              setShowForm(false);
              resetForm();
            } else {
              resetForm();
              setShowForm(true);
            }
          }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showForm ? 'Tutup Formulir' : 'Buat Kampanye Baru'}</span>
        </button>
      </div>

      {/* Form Input Fokus & Tujuan Kampanye */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                {editingId ? 'Edit Detail Kampanye' : 'Formulir Kampanye Digital Baru'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Sistem akan memvalidasi seluruh isian sebelum mengizinkan tahap pengumpulan audiens.
              </p>
            </div>
          </div>

          {Object.keys(fieldErrors).length > 0 && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2.5 text-xs text-red-800">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Input Kampanye Tidak Valid ({Object.keys(fieldErrors).length} kesalahan)
                </p>
                <p className="mt-0.5">
                  Harap perbaiki isian yang ditandai di bawah agar dapat melanjutkan alur sistem.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama Kampanye
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Peluncuran Produk KopiKita Q3"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              {fieldErrors.name && <p className="text-xs text-red-600 mt-1">{fieldErrors.name}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Produk atau Layanan
              </label>
              <input
                type="text"
                value={productOrService}
                onChange={(e) => setProductOrService(e.target.value)}
                placeholder="Contoh: Aplikasi KopiKita Membership"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              {fieldErrors.productOrService && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.productOrService}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Fokus Kampanye
              </label>
              <input
                type="text"
                value={focus}
                onChange={(e) => setFocus(e.target.value)}
                placeholder="Contoh: Akuisisi Pengguna Baru / Brand Awareness"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              {fieldErrors.focus && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.focus}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Target Engagement Rate (%) — Dapat Diatur Pengguna
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                max="100"
                value={targetErPercent}
                onChange={(e) => setTargetErPercent(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Tetapkan ambang batas keberhasilan ER sesuai tolok ukur internal kampanye Anda.
              </p>
              {fieldErrors.targetErPercent && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.targetErPercent}</p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tujuan Kampanye
              </label>
              <textarea
                rows={3}
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                placeholder="Jelaskan target terukur yang ingin dicapai dari kampanye ini..."
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              {fieldErrors.objective && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.objective}</p>
              )}
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Target Platform Digital
              </label>
              <div className="flex flex-wrap gap-2">
                {DIGITAL_PLATFORMS.map((plat) => {
                  const selected = targetPlatforms.includes(plat);
                  return (
                    <button
                      key={plat}
                      type="button"
                      onClick={() => togglePlatform(plat)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                        selected
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {plat}
                    </button>
                  );
                })}
              </div>
              {fieldErrors.targetPlatforms && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.targetPlatforms}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Anggaran Kampanye (IDR)
              </label>
              <input
                type="number"
                min="1"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              {fieldErrors.budget && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.budget}</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tanggal Mulai
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                {fieldErrors.startDate && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.startDate}</p>
                )}
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tanggal Selesai
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                {fieldErrors.endDate && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.endDate}</p>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                resetForm();
              }}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {submitting
                  ? 'Menyimpan...'
                  : editingId
                    ? 'Simpan Perubahan'
                    : 'Validasi & Lanjut ke Data Audiens'}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* Search Bar & Campaign List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="relative max-w-sm w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama kampanye, produk, atau fokus..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
          <p className="text-xs text-slate-500 tabular-nums">
            Menampilkan {filteredCampaigns.length} dari {campaigns.length} kampanye
          </p>
        </div>

        {filteredCampaigns.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700">Tidak ada kampanye ditemukan</p>
            <p className="text-xs text-slate-500 mt-1">
              Buat kampanye baru menggunakan tombol di kanan atas untuk memulai perencanaan.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Kampanye & Produk</th>
                  <th className="py-3 px-4">Platform</th>
                  <th className="py-3 px-4 text-right">Anggaran</th>
                  <th className="py-3 px-4 text-right">Target ER</th>
                  <th className="py-3 px-4">Kelayakan</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredCampaigns.map((camp) => {
                  const isActive = camp.id === selectedCampaignId;
                  return (
                    <tr
                      key={camp.id}
                      className={isActive ? 'bg-sky-50/50' : 'hover:bg-slate-50/80'}
                    >
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">{camp.name}</p>
                        <p className="text-slate-500 mt-0.5">
                          {camp.productOrService} · {camp.startDate} s.d. {camp.endDate}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {camp.targetPlatforms.join(', ')}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-800">
                        {formatIdr(camp.budget)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-800">
                        {camp.targetErPercent}%
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`font-medium ${
                            camp.eligibilityStatus === 'Layak'
                              ? 'text-emerald-700'
                              : camp.eligibilityStatus === 'Tidak Layak'
                                ? 'text-red-700'
                                : camp.eligibilityStatus === 'Perlu Revisi'
                                  ? 'text-amber-700'
                                  : 'text-slate-500'
                          }`}
                        >
                          {camp.eligibilityStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-800">{camp.status}</td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCampaignId(camp.id);
                              setCurrentPage('audiences');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-900 text-white rounded-md hover:bg-slate-800 font-medium whitespace-nowrap"
                          >
                            <span>Audiens</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(camp)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md"
                            aria-label="Edit kampanye"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteCampaign(camp.id);
                              addToast({
                                type: 'info',
                                title: 'Kampanye Dihapus',
                                message: `"${camp.name}" telah dihapus.`,
                              });
                            }}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md"
                            aria-label="Hapus kampanye"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
