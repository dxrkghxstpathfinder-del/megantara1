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

export interface DemoDataset {
  campaigns: Campaign[];
  audiences: AudienceRecord[];
  segments: AudienceSegment[];
  profiles: AudienceProfile[];
  strategies: CampaignStrategy[];
  activities: CampaignActivity[];
  metrics: CampaignMetric[];
  reports: CampaignReport[];
}

export function createDemoDataset(ownerId: string): DemoDataset {
  const camp1Id = 'demo_camp_01';
  const camp2Id = 'demo_camp_02';
  const seg1Id = 'demo_seg_01';
  const seg2Id = 'demo_seg_02';
  const strat1Id = 'demo_strat_01';
  const strat2Id = 'demo_strat_02';

  const campaigns: Campaign[] = [
    {
      id: camp1Id,
      ownerId,
      name: 'Peluncuran Aplikasi KopiKita Loyalty Q2',
      focus: 'Akuisisi Pengguna Baru & Aktivasi Member',
      objective: 'Meningkatkan unduhan aplikasi dan transaksi perdana pelanggan muda perkotaan sebesar 25%.',
      productOrService: 'Aplikasi KopiKita Membership',
      targetPlatforms: ['Instagram', 'TikTok', 'YouTube'],
      budget: 45000000,
      startDate: '2026-04-01',
      endDate: '2026-05-15',
      targetErPercent: 4.5,
      status: 'Berjalan',
      eligibilityStatus: 'Layak',
      eligibilityNote: '6 data audiens valid terverifikasi dengan kecocokan platform target sebesar 100%.',
    },
    {
      id: camp2Id,
      ownerId,
      name: 'Edukasi Cloud ERP untuk UMKM Manufaktur',
      focus: 'Lead Generation B2B',
      objective: 'Menghasilkan prospek demo produk dari pemilik bisnis skala menengah di Jawa.',
      productOrService: 'NusaERP Cloud',
      targetPlatforms: ['LinkedIn', 'YouTube'],
      budget: 60000000,
      startDate: '2026-05-01',
      endDate: '2026-06-30',
      targetErPercent: 3.0,
      status: 'Draft',
      eligibilityStatus: 'Belum Dinilai',
      eligibilityNote: '',
    },
  ];

  const audiences: AudienceRecord[] = [
    {
      id: 'demo_aud_01',
      ownerId,
      campaignId: camp1Id,
      label: 'Nadia P. (Karyawan Kreatif)',
      age: 23,
      gender: 'Perempuan',
      location: 'Jakarta Selatan',
      interests: ['Kopi Spesialti', 'Kafe Estetik', 'Gaya Hidup'],
      behavior: 'Sering membagikan ulasan visual dan mencari promo harian',
      preferredPlatform: 'Instagram',
      validationStatus: 'valid',
      validationNote: 'Data lengkap, unik, dan format sesuai.',
    },
    {
      id: 'demo_aud_02',
      ownerId,
      campaignId: camp1Id,
      label: 'Raka W. (Mahasiswa Akhir)',
      age: 21,
      gender: 'Laki-laki',
      location: 'Bandung',
      interests: ['Kopi Spesialti', 'Video Pendek', 'Musik Indie'],
      behavior: 'Aktif menonton konten video 15–30 detik dan komentar',
      preferredPlatform: 'TikTok',
      validationStatus: 'valid',
      validationNote: 'Data lengkap, unik, dan format sesuai.',
    },
    {
      id: 'demo_aud_03',
      ownerId,
      campaignId: camp1Id,
      label: 'Sinta M. (Desainer UI)',
      age: 27,
      gender: 'Perempuan',
      location: 'Jakarta Pusat',
      interests: ['Kafe Estetik', 'Desain', 'Produktivitas'],
      behavior: 'Menyimpan konten carousel tips dan promo membership',
      preferredPlatform: 'Instagram',
      validationStatus: 'valid',
      validationNote: 'Data lengkap, unik, dan format sesuai.',
    },
    {
      id: 'demo_aud_04',
      ownerId,
      campaignId: camp1Id,
      label: 'Dimas A. (Content Creator)',
      age: 24,
      gender: 'Laki-laki',
      location: 'Surabaya',
      interests: ['Video Pendek', 'Kuliner', 'Tren Digital'],
      behavior: 'Aktif menonton konten video 15–30 detik dan komentar',
      preferredPlatform: 'TikTok',
      validationStatus: 'valid',
      validationNote: 'Data lengkap, unik, dan format sesuai.',
    },
    {
      id: 'demo_aud_05',
      ownerId,
      campaignId: camp1Id,
      label: 'Tania K. (Product Specialist)',
      age: 29,
      gender: 'Perempuan',
      location: 'Jakarta Selatan',
      interests: ['Kopi Spesialti', 'Cashless Reward', 'Produktivitas'],
      behavior: 'Membandingkan manfaat aplikasi loyalitas sebelum mengunduh',
      preferredPlatform: 'Instagram',
      validationStatus: 'valid',
      validationNote: 'Data lengkap, unik, dan format sesuai.',
    },
    {
      id: 'demo_aud_06',
      ownerId,
      campaignId: camp1Id,
      label: 'Bagas H. (Barista Rumahan)',
      age: 22,
      gender: 'Laki-laki',
      location: 'Yogyakarta',
      interests: ['Kopi Spesialti', 'Manual Brew', 'Kuliner'],
      behavior: 'Aktif menonton konten video 15–30 detik dan komentar',
      preferredPlatform: 'TikTok',
      validationStatus: 'valid',
      validationNote: 'Data lengkap, unik, dan format sesuai.',
    },
  ];

  const segments: AudienceSegment[] = [
    {
      id: seg1Id,
      ownerId,
      campaignId: camp1Id,
      segmentName: 'Segmen 1: Milenial & Gen Z Instagram',
      ageGroup: 'Milenial Muda (25–34 th)',
      dominantGender: 'Perempuan',
      topLocation: 'Jakarta Selatan',
      topInterests: ['Kopi Spesialti', 'Kafe Estetik', 'Cashless Reward'],
      dominantBehavior: 'Menyimpan konten carousel tips dan promo membership',
      preferredPlatform: 'Instagram',
      audienceCount: 3,
      percentage: 50,
    },
    {
      id: seg2Id,
      ownerId,
      campaignId: camp1Id,
      segmentName: 'Segmen 2: Gen Z TikTok',
      ageGroup: 'Gen Z (18–24 th)',
      dominantGender: 'Laki-laki',
      topLocation: 'Bandung',
      topInterests: ['Video Pendek', 'Kopi Spesialti', 'Kuliner'],
      dominantBehavior: 'Aktif menonton konten video 15–30 detik dan komentar',
      preferredPlatform: 'TikTok',
      audienceCount: 3,
      percentage: 50,
    },
  ];

  const profiles: AudienceProfile[] = [
    {
      id: 'demo_prof_01',
      ownerId,
      campaignId: camp1Id,
      segmentId: seg1Id,
      segmentName: 'Segmen 1: Milenial & Gen Z Instagram',
      mainCharacteristics:
        'Profesional muda perkotaan usia 23–29 tahun di Jakarta yang terbiasa bertransaksi non-tunai dan menyukai kenyamanan pesan-ambil.',
      interestsAndBehavior:
        'Minat kuat pada kopi spesialti, kafe estetik, dan efisiensi waktu kerja. Cenderung menyimpan postingan carousel berisi rincian keuntungan.',
      needsAndPreferences:
        'Membutuhkan transparansi nilai tukar poin, tampilan aplikasi yang bersih, serta promo khusus jam istirahat kantor.',
      communicationRecommendation:
        'Gunakan visual bersih beresolusi tinggi dengan pendekatan informatif dan rincian manfaat poin pada slide Carousel Instagram.',
    },
    {
      id: 'demo_prof_02',
      ownerId,
      campaignId: camp1Id,
      segmentId: seg2Id,
      segmentName: 'Segmen 2: Gen Z TikTok',
      mainCharacteristics:
        'Mahasiswa dan kreator muda usia 21–24 tahun di Bandung, Surabaya, dan Yogyakarta yang responsif terhadap tren visual cepat.',
      interestsAndBehavior:
        'Menyukai video berdurasi 15–30 detik, tantangan kreatif, serta interaksi langsung di kolom komentar.',
      needsAndPreferences:
        'Mencari penawaran harga terjangkau, paket bundling nongkrong, dan pengalaman berbagi kode referral dengan teman.',
      communicationRecommendation:
        'Terapkan gaya storytelling kasual dan ritme cepat di 3 detik pertama Reels/TikTok disertai ajakan komentar berhadiah voucher.',
    },
  ];

  const strategies: CampaignStrategy[] = [
    {
      id: strat1Id,
      ownerId,
      campaignId: camp1Id,
      targetSegmentId: seg1Id,
      targetSegmentName: 'Segmen 1: Milenial & Gen Z Instagram',
      keyMessage: 'Pesan kopi favorit tanpa antre dan kumpulkan poin cashback otomatis di setiap transaksi KopiKita.',
      communicationStyle: 'Informatif, elegan, berorientasi efisiensi harian',
      contentType: 'Carousel 5 Slide + Reels Demonstrasi Aplikasi',
      recommendedPlatform: 'Instagram',
      recommendedSchedule: 'Senin, Rabu, Jumat · 11.45–13.00 WIB',
      cta: 'Unduh KopiKita & Klaim Kopi Pertama 50%',
      approvalStatus: 'approved',
      revisionNote: '',
    },
    {
      id: strat2Id,
      ownerId,
      campaignId: camp1Id,
      targetSegmentId: seg2Id,
      targetSegmentName: 'Segmen 2: Gen Z TikTok',
      keyMessage: 'Nongkrong hemat bareng teman: bagikan kode referral KopiKita dan nikmati traktiran otomatis.',
      communicationStyle: 'Kasual, cepat, interaktif',
      contentType: 'Video Vertikal 20 Detik + Challenge Komentar',
      recommendedPlatform: 'TikTok',
      recommendedSchedule: 'Rabu–Minggu · 19.00–20.30 WIB',
      cta: 'Cek Tautan Bio & Tag Teman Nongkrongmu',
      approvalStatus: 'approved',
      revisionNote: '',
    },
  ];

  const activities: CampaignActivity[] = [
    {
      id: 'demo_act_01',
      ownerId,
      campaignId: camp1Id,
      strategyId: strat1Id,
      contentTitle: 'Carousel: 3 Cara Hemat Kopi Pagi Tanpa Antre',
      contentBrief: 'Menampilkan alur order-ahead dan kalkulasi hemat bulanan member KopiKita.',
      platform: 'Instagram',
      targetAudience: 'Segmen 1: Milenial & Gen Z Instagram',
      scheduledDate: '2026-04-06',
      status: 'Selesai',
    },
    {
      id: 'demo_act_02',
      ownerId,
      campaignId: camp1Id,
      strategyId: strat2Id,
      contentTitle: 'POV Video: Traktir Teman Pakai Poin Referral',
      contentBrief: 'Video pendek suasana kafe mahasiswa dengan penekanan CTA kode referral.',
      platform: 'TikTok',
      targetAudience: 'Segmen 2: Gen Z TikTok',
      scheduledDate: '2026-04-12',
      status: 'Berjalan',
    },
  ];

  const metrics: CampaignMetric[] = [
    {
      id: 'demo_met_01',
      ownerId,
      campaignId: camp1Id,
      recordedDate: '2026-04-07',
      platform: 'Instagram',
      reach: 18500,
      impressions: 24200,
      likes: 610,
      comments: 74,
      shares: 92,
      clicks: 184,
      otherInteractions: 45,
      totalEngagement: 1005,
      engagementRate: 5.43,
      notes: 'Minggu 1 peluncuran carousel edukasi',
    },
    {
      id: 'demo_met_02',
      ownerId,
      campaignId: camp1Id,
      recordedDate: '2026-04-14',
      platform: 'TikTok',
      reach: 26400,
      impressions: 33900,
      likes: 890,
      comments: 128,
      shares: 144,
      clicks: 215,
      otherInteractions: 38,
      totalEngagement: 1415,
      engagementRate: 5.36,
      notes: 'Minggu 2 video pendek referral',
    },
    {
      id: 'demo_met_03',
      ownerId,
      campaignId: camp1Id,
      recordedDate: '2026-04-21',
      platform: 'Instagram',
      reach: 21000,
      impressions: 28100,
      likes: 695,
      comments: 82,
      shares: 108,
      clicks: 210,
      otherInteractions: 52,
      totalEngagement: 1147,
      engagementRate: 5.46,
      notes: 'Minggu 3 konten demo fitur order-ahead',
    },
  ];

  const reports: CampaignReport[] = [];

  return {
    campaigns,
    audiences,
    segments,
    profiles,
    strategies,
    activities,
    metrics,
    reports,
  };
}
