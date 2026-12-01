import React, { useState } from 'react';
import { ArrowRight, BarChart3, CheckCircle2, Layers, ShieldCheck, Target } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { BrandLogo } from '../components/BrandLogo';

export function SplashPage() {
  const { setCurrentPage, enterDemoMode } = useApp();
  const [imgFailed, setImgFailed] = useState(false);

  const stages = [
    {
      num: '01.',
      title: 'Perencanaan & Validasi Audiens',
      desc: 'Tetapkan tujuan kampanye, kumpulkan data audiens, dan verifikasi kelayakan target.',
      icon: Target,
    },
    {
      num: '02.',
      title: 'Segmentasi & Profiling',
      desc: 'Kelompokkan audiens berdasarkan demografi, minat, perilaku, dan platform.',
      icon: Layers,
    },
    {
      num: '03.',
      title: 'Strategi, Monitoring & Laporan',
      desc: 'Konfirmasi strategi pesan, pantau Engagement Rate, dan ekspor laporan PDF.',
      icon: BarChart3,
    },
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Top Bar (3-zone contract) */}
      <header className="border-b border-slate-200 px-6 lg:px-12 h-16 flex items-center justify-between gap-8 max-w-7xl w-full mx-auto">
        <div className="flex items-center gap-3 whitespace-nowrap shrink-0">
          <BrandLogo size={30} />
          <span className="font-display font-bold text-lg tracking-tight text-slate-900">
            LensaAudiens
          </span>
        </div>
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <a href="#alur" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            Alur Sistem
          </a>
          <a href="#keunggulan" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            Metodologi
          </a>
        </nav>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setCurrentPage('auth')}
            className="px-4 py-2 text-sm font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            Masuk ke Sistem
          </button>
        </div>
      </header>

      {/* Hero Split */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 lg:px-12 py-12 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-sky-700 mb-3">
              Sistem Perencanaan & Evaluasi Kampanye Digital
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
              Rancang Kampanye Digital Tepat Sasaran Berbasis Segmentasi Audiens
            </h1>
            <p className="text-base text-slate-600 mt-5 leading-relaxed max-w-xl">
              LensaAudiens menghubungkan perencanaan kampanye, validasi data audiens, segmentasi dan profiling, konfirmasi strategi pesan, hingga evaluasi Engagement Rate dan pelaporan PDF dalam satu alur kerja terstruktur.
            </p>

            <div className="flex flex-wrap items-center gap-3 mt-8">
              <button
                type="button"
                onClick={() => setCurrentPage('auth')}
                className="inline-flex items-center gap-2 px-5 py-3 bg-slate-900 text-white text-sm font-semibold rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <span>Mulai Sekarang</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={enterDemoMode}
                className="inline-flex items-center gap-2 px-5 py-3 bg-white border border-slate-300 text-slate-800 text-sm font-semibold rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <span>Jelajahi Mode Demo</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 mt-8 pt-6 border-t border-slate-200 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Validasi Kelayakan Audiens
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-sky-600" />
                Sinkronisasi Cloud Firestore
              </span>
              <span aria-hidden="true">·</span>
              <span>Ekspor Laporan PDF</span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] lg:min-h-[420px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
              {!imgFailed ? (
                <img
                  src="/src/assets/images/splash_analytics_visual_1796134904089.jpg"
                  alt="Ilustrasi prisma analitik LensaAudiens bernuansa biru tua dan putih"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-slate-900 via-blue-900 to-sky-700 flex flex-col items-center justify-center p-8 text-white text-center">
                  <BrandLogo size={56} />
                  <p className="font-display text-lg font-semibold mt-4">LensaAudiens</p>
                  <p className="text-sm text-sky-100 mt-1 max-w-xs">
                    Perencanaan, Segmentasi, dan Evaluasi Kampanye Digital
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Workflow Summary Strip */}
        <section id="alur" className="mt-16 pt-12 border-t border-slate-200">
          <div className="mb-8">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Alur Kerja Terintegrasi Sesuai Keputusan Sistem
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Setiap tahap memiliki validasi dan gerbang keputusan agar kampanye berjalan terukur.
            </p>
          </div>
          <div id="keunggulan" className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {stages.map((st) => {
              const Icon = st.icon;
              return (
                <div
                  key={st.num}
                  className="p-6 bg-slate-50 border border-slate-200 rounded-xl flex flex-col"
                >
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-mono text-xs font-semibold text-sky-700">{st.num}</span>
                    <Icon className="w-5 h-5 text-slate-700" />
                  </div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    {st.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{st.desc}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
