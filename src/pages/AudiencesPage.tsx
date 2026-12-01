import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Edit3,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  DIGITAL_PLATFORMS,
  parseAudienceCsv,
  validateAudienceDataset,
} from '../lib/analytics';
import type { AudienceGender, AudienceRecord, EligibilityStatus } from '../types';

export function AudiencesPage() {
  const {
    selectedCampaign,
    audiences,
    aiConfigured,
    aiModel,
    setCurrentPage,
    addAudience,
    addAudiencesBulk,
    updateAudience,
    applyAudienceValidationUpdates,
    deleteAudience,
    updateCampaignEligibility,
    addToast,
  } = useApp();

  const [search, setSearch] = useState('');
  const [filterGender, setFilterGender] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const [showForm, setShowForm] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Audience form fields
  const [label, setLabel] = useState('');
  const [age, setAge] = useState('25');
  const [gender, setGender] = useState<AudienceGender>('Perempuan');
  const [location, setLocation] = useState('');
  const [interestsText, setInterestsText] = useState('');
  const [behavior, setBehavior] = useState('');
  const [preferredPlatform, setPreferredPlatform] = useState('Instagram');
  const [csvText, setCsvText] = useState(
    'Nama/Label,Usia,Gender,Lokasi,Minat,Perilaku,Platform\nRina S.,24,Perempuan,Jakarta,Kopi;Gaya Hidup,Aktif menyimpan reels,Instagram\nBudi K.,22,Laki-laki,Bandung,Kuliner;Video Pendek,Aktif komentar video pendek,TikTok'
  );

  const [processing, setProcessing] = useState(false);
  const [aiInsight, setAiInsight] = useState<{
    readinessSummary: string;
    keyPatterns: string[];
    communicationAdvice: string;
  } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [manualEligibilityNote, setManualEligibilityNote] = useState('');

  const campAudiences = useMemo(
    () =>
      selectedCampaign
        ? audiences.filter((a) => a.campaignId === selectedCampaign.id)
        : [],
    [audiences, selectedCampaign]
  );

  const filteredAudiences = useMemo(() => {
    return campAudiences.filter((a) => {
      const matchesSearch =
        a.label.toLowerCase().includes(search.toLowerCase()) ||
        a.location.toLowerCase().includes(search.toLowerCase()) ||
        a.behavior.toLowerCase().includes(search.toLowerCase()) ||
        a.interests.join(' ').toLowerCase().includes(search.toLowerCase());
      const matchesGender = filterGender === 'all' || a.gender === filterGender;
      const matchesStatus = filterStatus === 'all' || a.validationStatus === filterStatus;
      return matchesSearch && matchesGender && matchesStatus;
    });
  }, [campAudiences, filterGender, filterStatus, search]);

  if (!selectedCampaign) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Pilih atau Buat Kampanye Terlebih Dahulu
        </h2>
        <p className="text-sm text-slate-600 mt-1 mb-5">
          Data audiens selalu terhubung dengan kampanye digital yang sedang direncanakan.
        </p>
        <button
          type="button"
          onClick={() => setCurrentPage('campaigns')}
          className="px-5 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-lg"
        >
          Ke Halaman Kampanye
        </button>
      </div>
    );
  }

  const resetForm = () => {
    setEditingId(null);
    setLabel('');
    setAge('25');
    setGender('Perempuan');
    setLocation('');
    setInterestsText('');
    setBehavior('');
    setPreferredPlatform(selectedCampaign.targetPlatforms[0] ?? 'Instagram');
  };

  const openEdit = (item: AudienceRecord) => {
    setEditingId(item.id);
    setLabel(item.label);
    setAge(String(item.age));
    setGender(item.gender);
    setLocation(item.location);
    setInterestsText(item.interests.join(', '));
    setBehavior(item.behavior);
    setPreferredPlatform(item.preferredPlatform);
    setShowForm(true);
    setShowImport(false);
  };

  const handleSaveAudience = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAge = Number.parseInt(age, 10);
    const interests = interestsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    if (
      label.trim().length < 1 ||
      Number.isNaN(parsedAge) ||
      parsedAge < 10 ||
      parsedAge > 100 ||
      location.trim().length < 2 ||
      interests.length === 0 ||
      behavior.trim().length < 2
    ) {
      addToast({
        type: 'error',
        title: 'Data Audiens Tidak Valid',
        message: 'Pastikan label, usia (10–100), lokasi, minimal 1 minat, dan perilaku terisi benar.',
      });
      return;
    }

    try {
      if (editingId) {
        await updateAudience(editingId, {
          label: label.trim(),
          age: parsedAge,
          gender,
          location: location.trim(),
          interests,
          behavior: behavior.trim(),
          preferredPlatform,
          validationStatus: 'pending',
          validationNote: 'Diperbarui — jalankan validasi ulang.',
        });
        addToast({ type: 'success', title: 'Data Audiens Diperbarui' });
      } else {
        await addAudience({
          campaignId: selectedCampaign.id,
          label: label.trim(),
          age: parsedAge,
          gender,
          location: location.trim(),
          interests,
          behavior: behavior.trim(),
          preferredPlatform,
        });
        addToast({ type: 'success', title: 'Data Audiens Ditambahkan' });
      }
      resetForm();
      setShowForm(false);
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Gagal Menyimpan Audiens',
        message: err instanceof Error ? err.message : 'Terjadi kesalahan.',
      });
    }
  };

  const handleImportCsv = async () => {
    const parsed = parseAudienceCsv(csvText);
    if (parsed.length === 0) {
      addToast({
        type: 'error',
        title: 'Format CSV Kosong atau Tidak Valid',
        message: 'Pastikan setiap baris memiliki minimal 6 kolom dipisahkan koma.',
      });
      return;
    }
    await addAudiencesBulk(selectedCampaign.id, parsed);
    addToast({
      type: 'success',
      title: `${parsed.length} Data Audiens Diimpor`,
      message: 'Jalankan "Validasi & Proses Data" untuk memeriksa duplikat dan kelayakan.',
    });
    setShowImport(false);
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCsvText(reader.result);
    };
    reader.readAsText(file);
  };

  // Tahap F & J: Validasi Data + Kelayakan Audiens
  const handleRunValidationAndEligibility = async () => {
    if (campAudiences.length === 0) {
      addToast({
        type: 'warning',
        title: 'Data Audiens Kosong',
        message: 'Tambahkan data audiens terlebih dahulu sebelum menjalankan validasi.',
      });
      return;
    }

    setProcessing(true);
    try {
      const result = validateAudienceDataset(campAudiences, selectedCampaign);
      await applyAudienceValidationUpdates(result.updates);
      await updateCampaignEligibility(
        selectedCampaign.id,
        result.suggestedEligibility,
        result.eligibilityReason
      );
      setManualEligibilityNote(result.eligibilityReason);
      addToast({
        type: result.suggestedEligibility === 'Layak' ? 'success' : 'warning',
        title: `Validasi Selesai · Status: ${result.suggestedEligibility}`,
        message: `${result.validCount} valid, ${result.duplicateCount} duplikat, ${result.invalidCount} tidak valid.`,
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleSetManualEligibility = async (status: EligibilityStatus) => {
    const note =
      manualEligibilityNote.trim() ||
      selectedCampaign.eligibilityNote ||
      `Ditetapkan manual sebagai ${status} oleh perencana.`;
    await updateCampaignEligibility(selectedCampaign.id, status, note);
    addToast({
      type: status === 'Layak' ? 'success' : 'warning',
      title: `Status Kelayakan: ${status}`,
      message: note,
    });
  };

  const handleRunAiAnalysis = async () => {
    if (!aiConfigured) return;
    setAiLoading(true);
    try {
      const validOnly = campAudiences.filter((a) => a.validationStatus !== 'invalid');
      const summaryStats = {
        totalRecords: campAudiences.length,
        validRecords: validOnly.length,
        platforms: validOnly.reduce<Record<string, number>>((acc, a) => {
          acc[a.preferredPlatform] = (acc[a.preferredPlatform] ?? 0) + 1;
          return acc;
        }, {}),
        locations: validOnly.reduce<Record<string, number>>((acc, a) => {
          acc[a.location] = (acc[a.location] ?? 0) + 1;
          return acc;
        }, {}),
        avgAge:
          validOnly.length > 0
            ? Math.round(validOnly.reduce((s, a) => s + a.age, 0) / validOnly.length)
            : 0,
        sampleBehaviors: validOnly.slice(0, 8).map((a) => a.behavior),
      };

      const res = await fetch('/api/ai/analyze-audience', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campaignName: selectedCampaign.name,
          focus: selectedCampaign.focus,
          objective: selectedCampaign.objective,
          targetPlatforms: selectedCampaign.targetPlatforms,
          summaryStats,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Gagal memanggil AI');
      setAiInsight(json.analysis);
      addToast({ type: 'success', title: 'Analisis AI Selesai' });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Analisis AI Gagal',
        message: err instanceof Error ? err.message : 'Terjadi kesalahan.',
      });
    } finally {
      setAiLoading(false);
    }
  };

  const validCount = campAudiences.filter((a) => a.validationStatus === 'valid').length;
  const dupCount = campAudiences.filter((a) => a.validationStatus === 'duplicate').length;
  const invCount = campAudiences.filter((a) => a.validationStatus === 'invalid').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Pengumpulan, Validasi & Kelayakan Audiens
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Kampanye: <span className="font-semibold text-slate-800">{selectedCampaign.name}</span>{' '}
            · Platform target: {selectedCampaign.targetPlatforms.join(', ')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setShowImport((p) => !p);
              setShowForm(false);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-300 text-slate-800 text-xs font-semibold rounded-lg hover:bg-slate-50 whitespace-nowrap"
          >
            <Upload className="w-4 h-4" />
            <span>Impor CSV</span>
          </button>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setShowForm((p) => !p);
              setShowImport(false);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Audiens</span>
          </button>
        </div>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSaveAudience}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="font-display text-base font-bold text-slate-900">
              {editingId ? 'Edit Data Audiens' : 'Tambah Entri Audiens Baru'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nama / Label Responden
              </label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Contoh: Dita K. (Karyawan)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Usia</label>
              <input
                type="number"
                min="10"
                max="100"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as AudienceGender)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                <option value="Perempuan">Perempuan</option>
                <option value="Laki-laki">Laki-laki</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Lokasi</label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Contoh: Jakarta Selatan"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Preferensi Media Sosial
              </label>
              <select
                value={preferredPlatform}
                onChange={(e) => setPreferredPlatform(e.target.value)}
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
                Minat (pisahkan dengan koma)
              </label>
              <input
                type="text"
                value={interestsText}
                onChange={(e) => setInterestsText(e.target.value)}
                placeholder="Contoh: Teknologi, Produktivitas, Kopi"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Perilaku</label>
              <input
                type="text"
                value={behavior}
                onChange={(e) => setBehavior(e.target.value)}
                placeholder="Contoh: Aktif menonton video ulasan produk dan membandingkan harga"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 text-xs font-semibold border border-slate-300 rounded-lg text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
            >
              {editingId ? 'Simpan Perubahan' : 'Simpan Data Audiens'}
            </button>
          </div>
        </form>
      )}

      {/* CSV Importer */}
      {showImport && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                Impor Massal Data Audiens (CSV)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Format kolom: Label, Usia, Gender, Lokasi, Minat (pisahkan dengan `;`), Perilaku, Platform.
              </p>
            </div>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleCsvFileUpload}
              className="text-xs text-slate-600"
            />
          </div>
          <textarea
            rows={5}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full p-3 font-mono text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowImport(false)}
              className="px-4 py-2 text-xs font-semibold border border-slate-300 rounded-lg"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={handleImportCsv}
              className="px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg"
            >
              Impor ke Database
            </button>
          </div>
        </div>
      )}

      {/* Tahap F & J: System Processing, AI Status, & Eligibility Gate */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="font-display text-base font-bold text-slate-900">
                Validasi & Pemrosesan Sistem
              </h3>
              <span className="text-xs font-medium text-slate-500 inline-flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-sky-600" />
                {aiConfigured ? `AI Aktif (${aiModel})` : 'Mesin Aturan Deterministik'}
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Sistem memeriksa data kosong, duplikat, dan kesesuaian format serta mencocokkan preferensi platform audiens dengan target platform kampanye.
            </p>

            <div className="grid grid-cols-3 gap-3 mt-4">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <p className="text-[11px] text-slate-500">Valid</p>
                <p className="font-mono text-xl font-bold text-emerald-700 tabular-nums mt-0.5">
                  {validCount}
                </p>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <p className="text-[11px] text-slate-500">Duplikat</p>
                <p className="font-mono text-xl font-bold text-amber-700 tabular-nums mt-0.5">
                  {dupCount}
                </p>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <p className="text-[11px] text-slate-500">Tidak Valid</p>
                <p className="font-mono text-xl font-bold text-red-700 tabular-nums mt-0.5">
                  {invCount}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 mt-5 pt-4 border-t border-slate-100">
            <button
              type="button"
              disabled={processing}
              onClick={handleRunValidationAndEligibility}
              className="inline-flex items-center gap-2 px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg transition-colors disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{processing ? 'Memvalidasi...' : 'Validasi & Proses Data Audiens'}</span>
            </button>

            {aiConfigured ? (
              <button
                type="button"
                disabled={aiLoading || campAudiences.length === 0}
                onClick={handleRunAiAnalysis}
                className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-lg transition-colors disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4 text-sky-600" />
                <span>{aiLoading ? 'Menganalisis...' : 'Analisis Pola dengan Gemini AI'}</span>
              </button>
            ) : (
              <span className="text-[11px] text-slate-500">
                Modul AI siap dihubungkan jika variabel GEMINI_API_KEY dikonfigurasi di server.
              </span>
            )}
          </div>

          {aiInsight && (
            <div className="mt-4 p-4 bg-sky-50/70 border border-sky-200 rounded-lg text-xs text-slate-800 space-y-2">
              <p className="font-semibold text-sky-900">Ringkasan Analisis Gemini AI</p>
              <p>{aiInsight.readinessSummary}</p>
              <ul className="list-disc pl-4 space-y-1 text-slate-700">
                {aiInsight.keyPatterns.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
              <p className="font-medium text-slate-900 pt-1">
                Saran Komunikasi: {aiInsight.communicationAdvice}
              </p>
            </div>
          )}
        </div>

        {/* Gerbang Keputusan Kelayakan Audiens (Alur J) */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-display text-base font-bold text-slate-900">
                Keputusan Kelayakan Audiens
              </h3>
              <span
                className={`text-xs font-bold ${
                  selectedCampaign.eligibilityStatus === 'Layak'
                    ? 'text-emerald-700'
                    : selectedCampaign.eligibilityStatus === 'Tidak Layak'
                      ? 'text-red-700'
                      : selectedCampaign.eligibilityStatus === 'Perlu Revisi'
                        ? 'text-amber-700'
                        : 'text-slate-500'
                }`}
              >
                {selectedCampaign.eligibilityStatus}
              </span>
            </div>

            <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 mt-3 flex items-start gap-2.5">
              {selectedCampaign.eligibilityStatus === 'Layak' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : selectedCampaign.eligibilityStatus === 'Tidak Layak' ? (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              )}
              <p className="leading-relaxed">
                {selectedCampaign.eligibilityNote ||
                  'Jalankan validasi data audiens untuk menentukan status kelayakan secara objektif.'}
              </p>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Catatan Keputusan / Revisi Kriteria
              </label>
              <input
                type="text"
                value={manualEligibilityNote}
                onChange={(e) => setManualEligibilityNote(e.target.value)}
                placeholder="Catatan peninjauan kelayakan audiens..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <div className="flex flex-wrap gap-2 mt-2.5">
                {(['Layak', 'Perlu Revisi', 'Tidak Layak'] as EligibilityStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleSetManualEligibility(st)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                      selectedCampaign.eligibilityStatus === st
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Tetapkan {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
            {selectedCampaign.eligibilityStatus === 'Layak' ? (
              <button
                type="button"
                onClick={() => setCurrentPage('segmentation')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors"
              >
                <span>Audiens Layak — Lanjut ke Segmentasi</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <p className="text-xs text-amber-800 font-medium">
                Status belum Layak. Revisi atau lengkapi data audiens lalu lakukan validasi ulang.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Audience Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative max-w-xs w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari label, lokasi, minat..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <select
              value={filterGender}
              onChange={(e) => setFilterGender(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="all">Semua Gender</option>
              <option value="Perempuan">Perempuan</option>
              <option value="Laki-laki">Laki-laki</option>
              <option value="Lainnya">Lainnya</option>
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="all">Semua Status Validasi</option>
              <option value="valid">Valid</option>
              <option value="pending">Pending</option>
              <option value="duplicate">Duplikat</option>
              <option value="invalid">Tidak Valid</option>
            </select>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            {filteredAudiences.length} dari {campAudiences.length} entri
          </span>
        </div>

        {filteredAudiences.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700">Belum ada data audiens</p>
            <p className="text-xs text-slate-500 mt-1">
              Tambahkan entri audiens secara manual atau impor file CSV untuk memulai analisis.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Responden / Label</th>
                  <th className="py-3 px-4 text-right">Usia</th>
                  <th className="py-3 px-4">Gender</th>
                  <th className="py-3 px-4">Lokasi</th>
                  <th className="py-3 px-4">Minat & Perilaku</th>
                  <th className="py-3 px-4">Platform</th>
                  <th className="py-3 px-4">Validasi</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredAudiences.map((aud) => (
                  <tr key={aud.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-semibold text-slate-900">{aud.label}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-800">
                      {aud.age}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{aud.gender}</td>
                    <td className="py-3 px-4 text-slate-700">{aud.location}</td>
                    <td className="py-3 px-4">
                      <p className="text-slate-900 font-medium">{aud.interests.join(', ')}</p>
                      <p className="text-slate-500 mt-0.5 line-clamp-1">{aud.behavior}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-800 font-medium">
                      {aud.preferredPlatform}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`font-semibold ${
                          aud.validationStatus === 'valid'
                            ? 'text-emerald-700'
                            : aud.validationStatus === 'duplicate'
                              ? 'text-amber-700'
                              : aud.validationStatus === 'invalid'
                                ? 'text-red-700'
                                : 'text-slate-500'
                        }`}
                      >
                        {aud.validationStatus === 'valid'
                          ? 'Valid'
                          : aud.validationStatus === 'duplicate'
                            ? 'Duplikat'
                            : aud.validationStatus === 'invalid'
                              ? 'Tidak Valid'
                              : 'Menunggu'}
                      </span>
                      {aud.validationNote && (
                        <p className="text-[11px] text-slate-500 mt-0.5 max-w-[180px] truncate">
                          {aud.validationNote}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(aud)}
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md"
                          aria-label="Edit audiens"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteAudience(aud.id);
                            addToast({ type: 'info', title: 'Entri Audiens Dihapus' });
                          }}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md"
                          aria-label="Hapus audiens"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
