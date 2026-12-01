import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  AudienceProfile,
  AudienceRecord,
  AudienceSegment,
  Campaign,
  CampaignActivity,
  CampaignMetric,
  CampaignReport,
  CampaignStrategy,
} from '../types';
import { aggregateMetricsSummary } from './analytics';

export function formatIdr(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function exportCampaignReportPdf(params: {
  campaign: Campaign;
  audiences: AudienceRecord[];
  segments: AudienceSegment[];
  profiles: AudienceProfile[];
  strategies: CampaignStrategy[];
  activities: CampaignActivity[];
  metrics: CampaignMetric[];
  report?: CampaignReport | null;
}) {
  const { campaign, audiences, segments, profiles, strategies, activities, metrics, report } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const summary = aggregateMetricsSummary(metrics, campaign.targetErPercent);

  // Header Banner
  doc.setFillColor(15, 23, 42); // Slate 900 / Deep Navy
  doc.rect(0, 0, 210, 34, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('LAPORAN EVALUASI KAMPANYE DIGITAL', 14, 15);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`LensaAudiens · ${campaign.name}`, 14, 22);
  doc.text(`Dicetak pada: ${new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}`, 14, 28);

  let y = 42;
  const ensureSpace = (needed = 24) => {
    if (y + needed > 275) {
      doc.addPage();
      y = 18;
    }
  };

  const addSectionTitle = (title: string) => {
    ensureSpace(18);
    doc.setTextColor(30, 58, 138);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(title, 14, y);
    y += 2;
    doc.setDrawColor(203, 213, 225);
    doc.line(14, y, 196, y);
    y += 5;
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
  };

  const addParagraph = (text: string) => {
    const lines = doc.splitTextToSize(text || '-', 182);
    ensureSpace(lines.length * 4.5 + 4);
    doc.text(lines, 14, y);
    y += lines.length * 4.5 + 3;
  };

  // 1 & 2. Identitas & Tujuan Kampanye
  addSectionTitle('1. Identitas & Tujuan Kampanye');
  autoTable(doc, {
    startY: y,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 2.5 },
    headStyles: { fillColor: [30, 58, 138] },
    body: [
      ['Nama Kampanye', campaign.name],
      ['Produk / Layanan', campaign.productOrService],
      ['Fokus Kampanye', campaign.focus],
      ['Tujuan Kampanye', campaign.objective],
      ['Platform Target', campaign.targetPlatforms.join(', ')],
      ['Anggaran & Periode', `${formatIdr(campaign.budget)} (${campaign.startDate} s.d. ${campaign.endDate})`],
      ['Target Engagement Rate', `${campaign.targetErPercent}% (Status: ${campaign.status})`],
    ],
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;

  // 3 & 4. Data, Segmentasi & Profil Audiens
  addSectionTitle('2. Hasil Segmentasi & Profil Audiens');
  addParagraph(
    `Total data audiens terkumpul: ${audiences.length} entri (${audiences.filter((a) => a.validationStatus === 'valid').length} valid). Status kelayakan: ${campaign.eligibilityStatus}.`
  );

  if (segments.length > 0) {
    autoTable(doc, {
      startY: y,
      theme: 'striped',
      styles: { fontSize: 8.5, cellPadding: 2 },
      headStyles: { fillColor: [15, 23, 42] },
      head: [['Segmen', 'Kelompok Usia', 'Platform', 'Lokasi Utama', 'Jumlah', 'Porsi']],
      body: segments.map((s) => [
        s.segmentName,
        s.ageGroup,
        s.preferredPlatform,
        s.topLocation,
        String(s.audienceCount),
        `${s.percentage}%`,
      ]),
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  }

  profiles.forEach((p) => {
    addParagraph(`Profil ${p.segmentName}: ${p.mainCharacteristics} Rekomendasi: ${p.communicationRecommendation}`);
  });

  // 5. Strategi Pesan & Media
  addSectionTitle('3. Strategi Pesan & Media');
  if (strategies.length > 0) {
    autoTable(doc, {
      startY: y,
      theme: 'grid',
      styles: { fontSize: 8.5, cellPadding: 2 },
      headStyles: { fillColor: [30, 58, 138] },
      head: [['Segmen Target', 'Pesan Utama', 'Konten & Gaya', 'Platform & Jadwal', 'CTA', 'Status']],
      body: strategies.map((st) => [
        st.targetSegmentName,
        st.keyMessage,
        `${st.contentType} (${st.communicationStyle})`,
        `${st.recommendedPlatform} · ${st.recommendedSchedule}`,
        st.cta,
        st.approvalStatus === 'approved' ? 'Disetujui' : st.approvalStatus === 'revision_needed' ? 'Revisi' : 'Preview',
      ]),
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  } else {
    addParagraph('Belum ada strategi pesan yang dicatat.');
  }

  // 6. Hasil Pelaksanaan Kampanye
  addSectionTitle('4. Catatan Pelaksanaan Kampanye');
  if (activities.length > 0) {
    autoTable(doc, {
      startY: y,
      theme: 'striped',
      styles: { fontSize: 8.5, cellPadding: 2 },
      headStyles: { fillColor: [15, 23, 42] },
      head: [['Judul Konten', 'Platform', 'Target Audiens', 'Jadwal', 'Status']],
      body: activities.map((act) => [
        act.contentTitle,
        act.platform,
        act.targetAudience,
        act.scheduledDate,
        act.status,
      ]),
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8;
  } else {
    addParagraph('Belum ada catatan aktivitas pelaksanaan.');
  }

  // 7 & 8. Monitoring & Perhitungan Engagement Rate
  addSectionTitle('5. Data Monitoring & Perhitungan Engagement Rate');
  autoTable(doc, {
    startY: y,
    theme: 'grid',
    styles: { fontSize: 9, cellPadding: 2.5 },
    headStyles: { fillColor: [22, 163, 74] },
    head: [['Reach', 'Impression', 'Like', 'Comment', 'Share', 'Click', 'Total Engagement', 'ER (%)']],
    body: [
      [
        summary.reach.toLocaleString('id-ID'),
        summary.impressions.toLocaleString('id-ID'),
        summary.likes.toLocaleString('id-ID'),
        summary.comments.toLocaleString('id-ID'),
        summary.shares.toLocaleString('id-ID'),
        summary.clicks.toLocaleString('id-ID'),
        summary.totalEngagement.toLocaleString('id-ID'),
        `${summary.overallEr.toFixed(2)}%`,
      ],
    ],
  });
  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  addParagraph(
    `Rumus: ER = (Total Engagement / Total Reach) × 100% = (${summary.totalEngagement.toLocaleString('id-ID')} / ${summary.reach.toLocaleString('id-ID')}) × 100% = ${summary.overallEr.toFixed(2)}% (Target: ${campaign.targetErPercent}%).`
  );

  // 9 & 10. Hasil Evaluasi & Rekomendasi Perbaikan
  addSectionTitle('6. Hasil Evaluasi & Rekomendasi Perbaikan');
  addParagraph(
    `Ringkasan Eksekutif: ${
      report?.executiveSummary ||
      `Kampanye "${campaign.name}" mencapai Engagement Rate sebesar ${summary.overallEr.toFixed(2)}% terhadap target ${campaign.targetErPercent}%.`
    }`
  );
  addParagraph(
    `Keputusan Evaluasi: ${
      report?.evaluationResult ||
      (summary.isHighEr
        ? 'ER Tinggi — Memenuhi target kampanye.'
        : 'Perlu Optimasi — Belum mencapai target Engagement Rate yang ditetapkan.')
    }`
  );
  addParagraph(
    `Rekomendasi Perbaikan: ${
      report?.improvementRecommendations ||
      'Pertahankan jadwal publikasi di jam puncak audiens dan optimalkan format visual pendek pada segmen dengan interaksi tertinggi.'
    }`
  );

  const safeFile = campaign.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`laporan-kampanye-${safeFile}.pdf`);
}
