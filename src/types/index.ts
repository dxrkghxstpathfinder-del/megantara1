export type AppPage =
  | 'splash'
  | 'auth'
  | 'dashboard'
  | 'campaigns'
  | 'audiences'
  | 'segmentation'
  | 'strategy'
  | 'monitoring'
  | 'reports';

export type CampaignExecutionStatus = 'Draft' | 'Siap Dilaksanakan' | 'Berjalan' | 'Selesai';
export type EligibilityStatus = 'Belum Dinilai' | 'Layak' | 'Perlu Revisi' | 'Tidak Layak';
export type AudienceValidationStatus = 'pending' | 'valid' | 'duplicate' | 'invalid';
export type StrategyApprovalStatus = 'pending_preview' | 'approved' | 'revision_needed';
export type AudienceGender = 'Laki-laki' | 'Perempuan' | 'Lainnya';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'planner' | 'analyst' | 'manager';
  organization?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Campaign {
  id: string;
  ownerId: string;
  name: string;
  focus: string;
  objective: string;
  productOrService: string;
  targetPlatforms: string[];
  budget: number;
  startDate: string;
  endDate: string;
  targetErPercent: number;
  status: CampaignExecutionStatus;
  eligibilityStatus: EligibilityStatus;
  eligibilityNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AudienceRecord {
  id: string;
  ownerId: string;
  campaignId: string;
  label: string;
  age: number;
  gender: AudienceGender;
  location: string;
  interests: string[];
  behavior: string;
  preferredPlatform: string;
  validationStatus: AudienceValidationStatus;
  validationNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AudienceSegment {
  id: string;
  ownerId: string;
  campaignId: string;
  segmentName: string;
  ageGroup: string;
  dominantGender: string;
  topLocation: string;
  topInterests: string[];
  dominantBehavior: string;
  preferredPlatform: string;
  audienceCount: number;
  percentage: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AudienceProfile {
  id: string;
  ownerId: string;
  campaignId: string;
  segmentId: string;
  segmentName: string;
  mainCharacteristics: string;
  interestsAndBehavior: string;
  needsAndPreferences: string;
  communicationRecommendation: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CampaignStrategy {
  id: string;
  ownerId: string;
  campaignId: string;
  targetSegmentId: string;
  targetSegmentName: string;
  keyMessage: string;
  communicationStyle: string;
  contentType: string;
  recommendedPlatform: string;
  recommendedSchedule: string;
  cta: string;
  approvalStatus: StrategyApprovalStatus;
  revisionNote?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CampaignActivity {
  id: string;
  ownerId: string;
  campaignId: string;
  strategyId: string;
  contentTitle: string;
  contentBrief: string;
  platform: string;
  targetAudience: string;
  scheduledDate: string;
  status: CampaignExecutionStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CampaignMetric {
  id: string;
  ownerId: string;
  campaignId: string;
  recordedDate: string;
  platform: string;
  reach: number;
  impressions: number;
  likes: number;
  comments: number;
  shares: number;
  clicks: number;
  otherInteractions: number;
  totalEngagement: number;
  engagementRate: number;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CampaignReport {
  id: string;
  ownerId: string;
  campaignId: string;
  campaignName: string;
  executiveSummary: string;
  evaluationResult: string;
  improvementRecommendations: string;
  finalErPercent: number;
  targetErPercent: number;
  status: 'draft' | 'finalized';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
}

export interface WorkflowNotification {
  id: string;
  title: string;
  description: string;
  targetPage: AppPage;
  severity: 'info' | 'warning' | 'success';
}
