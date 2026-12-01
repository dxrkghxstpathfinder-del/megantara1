import type {
  AudienceRecord,
  AudienceSegment,
  AudienceProfile,
  Campaign,
  CampaignMetric,
  CampaignStrategy,
  EligibilityStatus,
  AudienceValidationStatus,
} from '../types';

export const DIGITAL_PLATFORMS = [
  'Instagram',
  'TikTok',
  'LinkedIn',
  'YouTube',
  'Facebook',
  'X (Twitter)',
  'Google Ads',
] as const;

export function getAgeGroup(age: number): string {
  if (age < 18) return 'Remaja (< 18 th)';
  if (age <= 24) return 'Gen Z (18–24 th)';
  if (age <= 34) return 'Milenial Muda (25–34 th)';
  if (age <= 44) return 'Milenial Dewasa (35–44 th)';
  return 'Gen X & Senior (45+ th)';
}

export interface AudienceValidationSummary {
  updates: Array<{
    id: string;
    validationStatus: AudienceValidationStatus;
    validationNote: string;
  }>;
  validCount: number;
  duplicateCount: number;
  invalidCount: number;
  platformMatchRatio: number;
  suggestedEligibility: EligibilityStatus;
  eligibilityReason: string;
}

export function validateAudienceDataset(
  audiences: AudienceRecord[],
  campaign: Campaign
): AudienceValidationSummary {
  const seenSignatures = new Set<string>();
  const updates: AudienceValidationSummary['updates'] = [];
  let validCount = 0;
  let duplicateCount = 0;
  let invalidCount = 0;
  let matchedPlatformCount = 0;

  const targetPlatformsLower = campaign.targetPlatforms.map((p) => p.toLowerCase());

  for (const item of audiences) {
    const errors: string[] = [];
    if (!item.label || item.label.trim().length < 1) errors.push('Label kosong');
    if (!Number.isInteger(item.age) || item.age < 10 || item.age > 100) {
      errors.push('Usia harus bilangan bulat 10–100');
    }
    if (!item.location || item.location.trim().length < 2) errors.push('Lokasi tidak lengkap');
    if (!item.interests || item.interests.length === 0) errors.push('Minat belum diisi');
    if (!item.behavior || item.behavior.trim().length < 2) errors.push('Perilaku belum diisi');
    if (!item.preferredPlatform || item.preferredPlatform.trim().length < 2) {
      errors.push('Preferensi platform kosong');
    }

    if (errors.length > 0) {
      invalidCount++;
      updates.push({
        id: item.id,
        validationStatus: 'invalid',
        validationNote: errors.join('; '),
      });
      continue;
    }

    const signature = [
      item.label.trim().toLowerCase(),
      item.age,
      item.gender,
      item.location.trim().toLowerCase(),
      item.preferredPlatform.trim().toLowerCase(),
      item.behavior.trim().toLowerCase(),
    ].join('|');

    if (seenSignatures.has(signature)) {
      duplicateCount++;
      updates.push({
        id: item.id,
        validationStatus: 'duplicate',
        validationNote: 'Terdeteksi duplikat entri dengan atribut identik.',
      });
      continue;
    }

    seenSignatures.add(signature);
    validCount++;

    const prefLower = item.preferredPlatform.toLowerCase();
    if (
      targetPlatformsLower.some(
        (tp) => tp.includes(prefLower) || prefLower.includes(tp.split(' ')[0])
      )
    ) {
      matchedPlatformCount++;
    }

    updates.push({
      id: item.id,
      validationStatus: 'valid',
      validationNote: 'Data lengkap, unik, dan format sesuai.',
    });
  }

  const platformMatchRatio = validCount > 0 ? Math.round((matchedPlatformCount / validCount) * 100) : 0;

  let suggestedEligibility: EligibilityStatus = 'Tidak Layak';
  let eligibilityReason = '';

  if (validCount < 3) {
    suggestedEligibility = 'Tidak Layak';
    eligibilityReason = `Data audiens valid baru ${validCount} entri (minimum disarankan 3 entri unik untuk segmentasi). Tambahkan atau perbaiki data audiens terlebih dahulu.`;
  } else if (duplicateCount > validCount || invalidCount > validCount || platformMatchRatio < 40) {
    suggestedEligibility = 'Perlu Revisi';
    eligibilityReason = `Ditemukan ${duplicateCount} duplikat, ${invalidCount} tidak valid, dan kecocokan platform target ${platformMatchRatio}%. Revisi data atau selaraskan preferensi platform sebelum menyusun strategi.`;
  } else {
    suggestedEligibility = 'Layak';
    eligibilityReason = `${validCount} data audiens valid terverifikasi dengan kecocokan platform target sebesar ${platformMatchRatio}%. Memenuhi syarat untuk segmentasi dan strategi kampanye.`;
  }

  return {
    updates,
    validCount,
    duplicateCount,
    invalidCount,
    platformMatchRatio,
    suggestedEligibility,
    eligibilityReason,
  };
}

function topKey(counts: Record<string, number>, fallback: string): string {
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  return entries.length > 0 ? entries[0][0] : fallback;
}

export interface ComputedSegmentationResult {
  segments: Omit<AudienceSegment, 'id' | 'ownerId' | 'campaignId' | 'createdAt' | 'updatedAt'>[];
  profiles: Array<{
    segmentIndex: number;
    mainCharacteristics: string;
    interestsAndBehavior: string;
    needsAndPreferences: string;
    communicationRecommendation: string;
  }>;
}

export function computeSegmentsAndProfiles(
  audiences: AudienceRecord[],
  campaign: Campaign
): ComputedSegmentationResult {
  const validAudiences = audiences.filter((a) => a.validationStatus !== 'invalid' && a.validationStatus !== 'duplicate');
  const pool = validAudiences.length > 0 ? validAudiences : audiences;

  if (pool.length === 0) {
    return { segments: [], profiles: [] };
  }

  // Group by Age Group + Preferred Platform for clean, actionable marketing segments
  const groups = new Map<string, AudienceRecord[]>();
  for (const item of pool) {
    const ageGroup = getAgeGroup(item.age);
    const key = `${ageGroup} — ${item.preferredPlatform}`;
    const list = groups.get(key) ?? [];
    list.push(item);
    groups.set(key, list);
  }

  const totalCount = pool.length;
  const segments: ComputedSegmentationResult['segments'] = [];
  const profiles: ComputedSegmentationResult['profiles'] = [];

  const sortedGroups = Array.from(groups.entries()).sort((a, b) => b[1].length - a[1].length);

  sortedGroups.forEach(([groupKey, items], idx) => {
    const genderCounts: Record<string, number> = {};
    const locationCounts: Record<string, number> = {};
    const interestCounts: Record<string, number> = {};
    const behaviorCounts: Record<string, number> = {};

    for (const item of items) {
      genderCounts[item.gender] = (genderCounts[item.gender] ?? 0) + 1;
      locationCounts[item.location] = (locationCounts[item.location] ?? 0) + 1;
      behaviorCounts[item.behavior] = (behaviorCounts[item.behavior] ?? 0) + 1;
      for (const interest of item.interests) {
        const clean = interest.trim();
        if (clean) interestCounts[clean] = (interestCounts[clean] ?? 0) + 1;
      }
    }

    const ageGroup = getAgeGroup(items[0].age);
    const preferredPlatform = items[0].preferredPlatform;
    const dominantGender = topKey(genderCounts, 'Campuran');
    const topLocation = topKey(locationCounts, 'Nasional');
    const dominantBehavior = topKey(behaviorCounts, 'Aktif di media sosial');
    const topInterests = Object.entries(interestCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name]) => name);

    const percentage = Number(((items.length / totalCount) * 100).toFixed(1));
    const segmentName = `Segmen ${idx + 1}: ${ageGroup.split(' ')[0]} ${preferredPlatform}`;

    segments.push({
      segmentName,
      ageGroup,
      dominantGender,
      topLocation,
      topInterests,
      dominantBehavior,
      preferredPlatform,
      audienceCount: items.length,
      percentage,
    });

    const interestListText = topInterests.length > 0 ? topInterests.join(', ') : 'Topik umum';
    profiles.push({
      segmentIndex: idx,
      mainCharacteristics: `Kelompok usia ${ageGroup} dengan dominasi gender ${dominantGender} (${percentage}% dari total sampel), terkonsentrasi di wilayah ${topLocation} dan aktif menggunakan ${preferredPlatform}.`,
      interestsAndBehavior: `Minat utama meliputi ${interestListText}. Pola perilaku dominan: ${dominantBehavior}.`,
      needsAndPreferences: `Membutuhkan informasi produk "${campaign.productOrService}" yang relevan dengan fokus "${campaign.focus}", disajikan secara ringkas dan mudah diakses melalui ${preferredPlatform}.`,
      communicationRecommendation: `Gunakan pendekatan ${preferredPlatform === 'LinkedIn' ? 'profesional berbasis studi kasus dan nilai bisnis' : preferredPlatform === 'TikTok' ? 'visual dinamis, alur singkat 15–30 detik, dan storytelling autentik' : 'komunikatif, terstruktur, dan berorientasi solusi'} yang menonjolkan manfaat utama "${campaign.productOrService}" untuk minat ${interestListText}.`,
    });
  });

  return { segments, profiles };
}

export function generateStrategyDraftFromProfile(
  campaign: Campaign,
  segment: AudienceSegment,
  profile?: AudienceProfile
): Omit<CampaignStrategy, 'id' | 'ownerId' | 'campaignId' | 'createdAt' | 'updatedAt'> {
  const platform = segment.preferredPlatform;
  const isShortVideo = platform === 'TikTok' || platform === 'YouTube' || platform === 'Instagram';
  const isProfessional = platform === 'LinkedIn';

  const communicationStyle = isProfessional
    ? 'Profesional, analitis, berbasis bukti dan studi kasus'
    : platform === 'TikTok'
      ? 'Kasual, ringkas, interaktif, dan berbasis tren visual'
      : 'Informatif, ramah, persuasif, dan visual-first';

  const contentType = isProfessional
    ? 'Artikel Carousel & Studi Kasus Ringkas'
    : platform === 'TikTok'
      ? 'Video Pendek Vertikal (15–30 detik) & Tanya Jawab'
      : isShortVideo
        ? 'Carousel Edukatif + Reels Demonstrasi Produk'
        : 'Utas Ringkas + Infografis Perbandingan';

  const recommendedSchedule = isProfessional
    ? 'Selasa & Kamis, pukul 08.30–10.00 WIB'
    : platform === 'TikTok'
      ? 'Setiap hari (fokus Rabu–Minggu), pukul 19.00–21.00 WIB'
      : 'Senin, Rabu, Jumat, pukul 12.00–13.30 & 19.00–20.30 WIB';

  const keyInterest = segment.topInterests[0] ?? campaign.focus;

  return {
    targetSegmentId: segment.id,
    targetSegmentName: segment.segmentName,
    keyMessage: `${campaign.productOrService} hadir menjawab kebutuhan ${keyInterest} bagi audiens ${segment.ageGroup} di ${segment.topLocation} untuk mendukung tujuan ${campaign.focus}.`,
    communicationStyle: profile ? `${communicationStyle}` : communicationStyle,
    contentType,
    recommendedPlatform: platform,
    recommendedSchedule,
    cta:
      campaign.objective.toLowerCase().includes('penjualan') ||
      campaign.objective.toLowerCase().includes('konversi')
        ? `Coba ${campaign.productOrService} Sekarang — Klik Tautan di Bio`
        : `Pelajari Solusi ${campaign.productOrService} & Bagikan Pendapat Anda`,
    approvalStatus: 'pending_preview',
    revisionNote: '',
  };
}

export function calculateEngagement(params: {
  reach: number;
  likes: number;
  comments: number;
  shares: number;
  clicks: number;
  otherInteractions: number;
}): { totalEngagement: number; engagementRate: number; zeroReach: boolean } {
  const reach = Math.max(0, Math.round(params.reach || 0));
  const totalEngagement =
    Math.max(0, Math.round(params.likes || 0)) +
    Math.max(0, Math.round(params.comments || 0)) +
    Math.max(0, Math.round(params.shares || 0)) +
    Math.max(0, Math.round(params.clicks || 0)) +
    Math.max(0, Math.round(params.otherInteractions || 0));

  if (reach === 0) {
    return { totalEngagement, engagementRate: 0, zeroReach: true };
  }

  const engagementRate = Number(((totalEngagement / reach) * 100).toFixed(2));
  return { totalEngagement, engagementRate, zeroReach: false };
}

export function aggregateMetricsSummary(metrics: CampaignMetric[], targetErPercent: number) {
  const totals = metrics.reduce(
    (acc, m) => {
      acc.reach += m.reach;
      acc.impressions += m.impressions;
      acc.likes += m.likes;
      acc.comments += m.comments;
      acc.shares += m.shares;
      acc.clicks += m.clicks;
      acc.otherInteractions += m.otherInteractions;
      acc.totalEngagement += m.totalEngagement;
      return acc;
    },
    {
      reach: 0,
      impressions: 0,
      likes: 0,
      comments: 0,
      shares: 0,
      clicks: 0,
      otherInteractions: 0,
      totalEngagement: 0,
    }
  );

  const overallEr =
    totals.reach > 0 ? Number(((totals.totalEngagement / totals.reach) * 100).toFixed(2)) : 0;
  const isHighEr = metrics.length > 0 && totals.reach > 0 && overallEr >= targetErPercent;

  return {
    ...totals,
    overallEr,
    isHighEr,
    hasData: metrics.length > 0,
  };
}

export function parseAudienceCsv(csvText: string): Array<{
  label: string;
  age: number;
  gender: 'Laki-laki' | 'Perempuan' | 'Lainnya';
  location: string;
  interests: string[];
  behavior: string;
  preferredPlatform: string;
}> {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const rows: ReturnType<typeof parseAudienceCsv> = [];
  const startIndex = lines[0].toLowerCase().includes('usia') || lines[0].toLowerCase().includes('age') ? 1 : 0;

  for (let i = startIndex; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    if (cols.length < 6) continue;

    // Expected order: label, age, gender, location, interests(;), behavior, preferredPlatform
    // Or 6 cols without label: age, gender, location, interests(;), behavior, preferredPlatform
    const hasLabel = cols.length >= 7;
    const label = hasLabel ? cols[0] : `Responden #${i + 1}`;
    const ageRaw = Number.parseInt(hasLabel ? cols[1] : cols[0], 10);
    const genderRaw = (hasLabel ? cols[2] : cols[1]).toLowerCase();
    const location = (hasLabel ? cols[3] : cols[2]) || 'Jakarta';
    const interestsRaw = hasLabel ? cols[4] : cols[3];
    const behavior = (hasLabel ? cols[5] : cols[4]) || 'Aktif mengikuti konten edukasi';
    const preferredPlatform = (hasLabel ? cols[6] : cols[5]) || 'Instagram';

    const gender: 'Laki-laki' | 'Perempuan' | 'Lainnya' =
      genderRaw.includes('perempuan') || genderRaw === 'p' || genderRaw === 'female'
        ? 'Perempuan'
        : genderRaw.includes('laki') || genderRaw === 'l' || genderRaw === 'male'
          ? 'Laki-laki'
          : 'Lainnya';

    const interests = interestsRaw
      .split(/[;|/]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 10);

    rows.push({
      label: label || `Responden #${i + 1}`,
      age: Number.isNaN(ageRaw) ? 25 : ageRaw,
      gender,
      location,
      interests: interests.length > 0 ? interests : ['Digital Lifestyle'],
      behavior,
      preferredPlatform,
    });
  }

  return rows;
}
