import React, { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import {
  GoogleAuthProvider,
  User as FirebaseUser,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as fbUpdateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { createDemoDataset } from '../lib/demoSeed';
import { aggregateMetricsSummary } from '../lib/analytics';
import type {
  AppPage,
  AudienceProfile,
  AudienceRecord,
  AudienceSegment,
  Campaign,
  CampaignActivity,
  CampaignExecutionStatus,
  CampaignMetric,
  CampaignReport,
  CampaignStrategy,
  EligibilityStatus,
  StrategyApprovalStatus,
  ToastItem,
  UserProfile,
  WorkflowNotification,
} from '../types';

interface AppContextValue {
  currentPage: AppPage;
  setCurrentPage: (page: AppPage) => void;
  user: UserProfile | null;
  authReady: boolean;
  isDemoMode: boolean;
  dataLoading: boolean;
  dataError: string | null;
  aiConfigured: boolean;
  aiModel: string | null;

  campaigns: Campaign[];
  audiences: AudienceRecord[];
  segments: AudienceSegment[];
  profiles: AudienceProfile[];
  strategies: CampaignStrategy[];
  activities: CampaignActivity[];
  metrics: CampaignMetric[];
  reports: CampaignReport[];

  selectedCampaignId: string | null;
  setSelectedCampaignId: (id: string | null) => void;
  selectedCampaign: Campaign | null;

  toasts: ToastItem[];
  addToast: (toast: Omit<ToastItem, 'id'>) => void;
  removeToast: (id: string) => void;
  notifications: WorkflowNotification[];

  // Auth actions
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (params: {
    displayName: string;
    email: string;
    password: string;
    organization?: string;
  }) => Promise<void>;
  enterDemoMode: () => void;
  logout: () => Promise<void>;
  seedSampleCampaignForUser: () => Promise<void>;

  // Campaign CRUD
  createCampaign: (
    data: Omit<
      Campaign,
      'id' | 'ownerId' | 'status' | 'eligibilityStatus' | 'eligibilityNote' | 'createdAt' | 'updatedAt'
    >
  ) => Promise<string>;
  updateCampaignDetails: (
    id: string,
    data: Partial<
      Pick<
        Campaign,
        | 'name'
        | 'focus'
        | 'objective'
        | 'productOrService'
        | 'targetPlatforms'
        | 'budget'
        | 'startDate'
        | 'endDate'
        | 'targetErPercent'
      >
    >
  ) => Promise<void>;
  updateCampaignEligibility: (
    id: string,
    eligibilityStatus: EligibilityStatus,
    eligibilityNote: string
  ) => Promise<void>;
  updateCampaignStatus: (id: string, status: CampaignExecutionStatus) => Promise<void>;
  deleteCampaign: (id: string) => Promise<void>;

  // Audience CRUD & Batch validation
  addAudience: (
    data: Omit<
      AudienceRecord,
      'id' | 'ownerId' | 'validationStatus' | 'validationNote' | 'createdAt' | 'updatedAt'
    >
  ) => Promise<void>;
  addAudiencesBulk: (
    campaignId: string,
    items: Array<
      Omit<
        AudienceRecord,
        'id' | 'ownerId' | 'campaignId' | 'validationStatus' | 'validationNote' | 'createdAt' | 'updatedAt'
      >
    >
  ) => Promise<void>;
  updateAudience: (
    id: string,
    data: Partial<
      Pick<
        AudienceRecord,
        | 'label'
        | 'age'
        | 'gender'
        | 'location'
        | 'interests'
        | 'behavior'
        | 'preferredPlatform'
        | 'validationStatus'
        | 'validationNote'
      >
    >
  ) => Promise<void>;
  applyAudienceValidationUpdates: (
    updates: Array<{
      id: string;
      validationStatus: AudienceRecord['validationStatus'];
      validationNote: string;
    }>
  ) => Promise<void>;
  deleteAudience: (id: string) => Promise<void>;

  // Segmentation & Profiling CRUD
  saveSegmentationAndProfiles: (
    campaignId: string,
    newSegments: Array<Omit<AudienceSegment, 'id' | 'ownerId' | 'campaignId' | 'createdAt' | 'updatedAt'>>,
    newProfiles: Array<{
      segmentIndex: number;
      mainCharacteristics: string;
      interestsAndBehavior: string;
      needsAndPreferences: string;
      communicationRecommendation: string;
    }>
  ) => Promise<void>;
  updateSegment: (id: string, data: Partial<Pick<AudienceSegment, 'segmentName'>>) => Promise<void>;
  updateProfile: (
    id: string,
    data: Partial<
      Pick<
        AudienceProfile,
        | 'segmentName'
        | 'mainCharacteristics'
        | 'interestsAndBehavior'
        | 'needsAndPreferences'
        | 'communicationRecommendation'
      >
    >
  ) => Promise<void>;
  deleteSegmentAndProfile: (segmentId: string) => Promise<void>;

  // Strategy CRUD
  addStrategy: (
    data: Omit<CampaignStrategy, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<string>;
  updateStrategy: (
    id: string,
    data: Partial<
      Pick<
        CampaignStrategy,
        | 'targetSegmentId'
        | 'targetSegmentName'
        | 'keyMessage'
        | 'communicationStyle'
        | 'contentType'
        | 'recommendedPlatform'
        | 'recommendedSchedule'
        | 'cta'
        | 'approvalStatus'
        | 'revisionNote'
      >
    >
  ) => Promise<void>;
  setStrategyApproval: (
    id: string,
    approvalStatus: StrategyApprovalStatus,
    revisionNote?: string
  ) => Promise<void>;
  deleteStrategy: (id: string) => Promise<void>;

  // Execution Activities CRUD
  addActivity: (
    data: Omit<CampaignActivity, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<void>;
  updateActivity: (
    id: string,
    data: Partial<
      Pick<
        CampaignActivity,
        'strategyId' | 'contentTitle' | 'contentBrief' | 'platform' | 'targetAudience' | 'scheduledDate' | 'status'
      >
    >
  ) => Promise<void>;
  deleteActivity: (id: string) => Promise<void>;

  // Monitoring Metrics CRUD
  addMetric: (data: Omit<CampaignMetric, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateMetric: (
    id: string,
    data: Partial<
      Pick<
        CampaignMetric,
        | 'recordedDate'
        | 'platform'
        | 'reach'
        | 'impressions'
        | 'likes'
        | 'comments'
        | 'shares'
        | 'clicks'
        | 'otherInteractions'
        | 'totalEngagement'
        | 'engagementRate'
        | 'notes'
      >
    >
  ) => Promise<void>;
  deleteMetric: (id: string) => Promise<void>;

  // Reports CRUD
  saveReport: (
    data: Omit<CampaignReport, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => Promise<string>;
  finalizeReport: (reportId: string, campaignId: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [currentPage, setCurrentPage] = useState<AppPage>('splash');
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [aiConfigured, setAiConfigured] = useState(false);
  const [aiModel, setAiModel] = useState<string | null>(null);

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [audiences, setAudiences] = useState<AudienceRecord[]>([]);
  const [segments, setSegments] = useState<AudienceSegment[]>([]);
  const [profiles, setProfiles] = useState<AudienceProfile[]>([]);
  const [strategies, setStrategies] = useState<CampaignStrategy[]>([]);
  const [activities, setActivities] = useState<CampaignActivity[]>([]);
  const [metrics, setMetrics] = useState<CampaignMetric[]>([]);
  const [reports, setReports] = useState<CampaignReport[]>([]);

  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const syncInFlightRef = useRef<Map<string, Promise<void>>>(new Map());

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = makeId('toast');
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => removeToast(id), 4500);
    },
    [removeToast]
  );

  // Check honest server AI status
  useEffect(() => {
    fetch('/api/ai/status')
      .then((res) => (res.ok ? res.json() : { configured: false, model: null }))
      .then((data: { configured?: boolean; model?: string | null }) => {
        setAiConfigured(Boolean(data.configured));
        setAiModel(data.model ?? null);
      })
      .catch(() => {
        setAiConfigured(false);
        setAiModel(null);
      });
  }, []);

  // Ensure user document in Firestore (deduplicated per uid to avoid concurrent create/update race)
  const syncUserDocument = useCallback(async (fbUser: FirebaseUser, explicitName?: string, org?: string) => {
    const existingPromise = syncInFlightRef.current.get(fbUser.uid);
    if (existingPromise && !explicitName && !org) {
      return existingPromise;
    }

    const task = (async () => {
      const userRef = doc(db, 'users', fbUser.uid);
      try {
        const snap = await getDoc(userRef);
        const displayName = (explicitName || fbUser.displayName || fbUser.email?.split('@')[0] || 'Pengguna').slice(0, 120);
        const email = (fbUser.email || 'user@lensaaudiens.id').slice(0, 254);
        if (!snap.exists()) {
          const newUser: Record<string, unknown> = {
            uid: fbUser.uid,
            email,
            displayName,
            role: 'planner',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (org && org.trim()) {
            newUser.organization = org.trim().slice(0, 120);
          }
          await setDoc(userRef, newUser);
        }
        setUser({
          uid: fbUser.uid,
          email,
          displayName,
          role: 'planner',
          organization: snap.exists() ? (snap.data().organization as string | undefined) : org,
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${fbUser.uid}`);
      } finally {
        syncInFlightRef.current.delete(fbUser.uid);
      }
    })();

    syncInFlightRef.current.set(fbUser.uid, task);
    return task;
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        setIsDemoMode(false);
        try {
          await syncUserDocument(fbUser);
          setCurrentPage((prev) => (prev === 'splash' || prev === 'auth' ? 'dashboard' : prev));
        } catch (err) {
          console.error('Gagal sinkronisasi profil pengguna:', err);
          setDataError(err instanceof Error ? err.message : 'Gagal menyinkronkan profil pengguna.');
        }
      } else if (!isDemoMode) {
        setUser(null);
        setCampaigns([]);
        setAudiences([]);
        setSegments([]);
        setProfiles([]);
        setStrategies([]);
        setActivities([]);
        setMetrics([]);
        setReports([]);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [isDemoMode, syncUserDocument]);

  // Firestore real-time listeners when authenticated (non-demo)
  useEffect(() => {
    if (!authReady || !firebaseUser || isDemoMode) return;

    const uid = firebaseUser.uid;
    setDataLoading(true);
    setDataError(null);

    const unsubs: Array<() => void> = [];

    const listenCollection = <T extends { id: string }>(
      colName: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>,
      onReady?: () => void
    ) => {
      const q = query(collection(db, colName), where('ownerId', '==', uid));
      const unsub = onSnapshot(
        q,
        (snapshot) => {
          const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
          setter(items);
          if (onReady) onReady();
        },
        (error) => {
          setDataLoading(false);
          setDataError(`Gagal memuat koleksi ${colName}: ${error.message}`);
          handleFirestoreError(error, OperationType.LIST, colName);
        }
      );
      unsubs.push(unsub);
    };

    listenCollection<Campaign>('campaigns', setCampaigns, () => setDataLoading(false));
    listenCollection<AudienceRecord>('audiences', setAudiences);
    listenCollection<AudienceSegment>('audience_segments', setSegments);
    listenCollection<AudienceProfile>('audience_profiles', setProfiles);
    listenCollection<CampaignStrategy>('campaign_strategies', setStrategies);
    listenCollection<CampaignActivity>('campaign_activities', setActivities);
    listenCollection<CampaignMetric>('campaign_metrics', setMetrics);
    listenCollection<CampaignReport>('campaign_reports', setReports);

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [authReady, firebaseUser, isDemoMode]);

  // Keep selectedCampaignId valid
  useEffect(() => {
    if (campaigns.length === 0) {
      setSelectedCampaignId(null);
      return;
    }
    if (!selectedCampaignId || !campaigns.some((c) => c.id === selectedCampaignId)) {
      setSelectedCampaignId(campaigns[0].id);
    }
  }, [campaigns, selectedCampaignId]);

  const selectedCampaign = useMemo(
    () => campaigns.find((c) => c.id === selectedCampaignId) ?? null,
    [campaigns, selectedCampaignId]
  );

  // Auth handlers
  const loginWithGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    provider.addScope('email');
    provider.addScope('profile');
    provider.setCustomParameters({ prompt: 'select_account' });
    const res = await signInWithPopup(auth, provider);
    setIsDemoMode(false);
    await syncUserDocument(res.user);
    setCurrentPage('dashboard');
    addToast({ type: 'success', title: 'Berhasil Masuk', message: `Selamat datang, ${res.user.displayName ?? res.user.email}.` });
  }, [addToast, syncUserDocument]);

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      setIsDemoMode(false);
      await syncUserDocument(cred.user);
      setCurrentPage('dashboard');
      addToast({ type: 'success', title: 'Berhasil Masuk', message: 'Sesi pengguna terverifikasi.' });
    },
    [addToast, syncUserDocument]
  );

  const registerWithEmail = useCallback(
    async (params: { displayName: string; email: string; password: string; organization?: string }) => {
      const cred = await createUserWithEmailAndPassword(auth, params.email.trim(), params.password);
      await fbUpdateProfile(cred.user, { displayName: params.displayName.trim() });
      setIsDemoMode(false);
      await syncUserDocument(cred.user, params.displayName.trim(), params.organization);
      setCurrentPage('dashboard');
      addToast({ type: 'success', title: 'Akun Berhasil Dibuat', message: 'Selamat datang di LensaAudiens.' });
    },
    [addToast, syncUserDocument]
  );

  const enterDemoMode = useCallback(() => {
    const demoUid = 'demo_user_01';
    const seed = createDemoDataset(demoUid);
    setIsDemoMode(true);
    setUser({
      uid: demoUid,
      email: 'analis.demo@lensaaudiens.id',
      displayName: 'Analis Kampanye (Mode Demo)',
      role: 'planner',
      organization: 'Tim Pemasaran Digital',
    });
    setCampaigns(seed.campaigns);
    setAudiences(seed.audiences);
    setSegments(seed.segments);
    setProfiles(seed.profiles);
    setStrategies(seed.strategies);
    setActivities(seed.activities);
    setMetrics(seed.metrics);
    setReports(seed.reports);
    setSelectedCampaignId(seed.campaigns[0].id);
    setCurrentPage('dashboard');
    addToast({
      type: 'info',
      title: 'Mode Demo Aktif',
      message: 'Anda menggunakan data demonstrasi lokal. Masuk dengan Google untuk sinkronisasi Cloud Firestore.',
    });
  }, [addToast]);

  const logout = useCallback(async () => {
    if (firebaseUser) {
      await signOut(auth);
    }
    setIsDemoMode(false);
    setUser(null);
    setSelectedCampaignId(null);
    setCurrentPage('auth');
    addToast({ type: 'info', title: 'Keluar Berhasil', message: 'Sesi Anda telah diakhiri.' });
  }, [addToast, firebaseUser]);

  // Seed sample campaign directly into Firestore for signed-in users
  const seedSampleCampaignForUser = useCallback(async () => {
    if (!user) return;
    if (isDemoMode) {
      enterDemoMode();
      return;
    }

    const seed = createDemoDataset(user.uid);
    const camp = seed.campaigns[0];
    const campId = makeId('camp');
    const segMap = new Map<string, string>();
    const stratMap = new Map<string, string>();

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'campaigns', campId), {
        ownerId: user.uid,
        name: camp.name,
        focus: camp.focus,
        objective: camp.objective,
        productOrService: camp.productOrService,
        targetPlatforms: camp.targetPlatforms,
        budget: Math.round(camp.budget),
        startDate: camp.startDate,
        endDate: camp.endDate,
        targetErPercent: camp.targetErPercent,
        status: camp.status,
        eligibilityStatus: camp.eligibilityStatus,
        eligibilityNote: camp.eligibilityNote ?? '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      for (const aud of seed.audiences) {
        const audId = makeId('aud');
        batch.set(doc(db, 'audiences', audId), {
          ownerId: user.uid,
          campaignId: campId,
          label: aud.label,
          age: Math.round(aud.age),
          gender: aud.gender,
          location: aud.location,
          interests: aud.interests,
          behavior: aud.behavior,
          preferredPlatform: aud.preferredPlatform,
          validationStatus: aud.validationStatus,
          validationNote: aud.validationNote ?? '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const seg of seed.segments) {
        const newSegId = makeId('seg');
        segMap.set(seg.id, newSegId);
        batch.set(doc(db, 'audience_segments', newSegId), {
          ownerId: user.uid,
          campaignId: campId,
          segmentName: seg.segmentName,
          ageGroup: seg.ageGroup,
          dominantGender: seg.dominantGender,
          topLocation: seg.topLocation,
          topInterests: seg.topInterests,
          dominantBehavior: seg.dominantBehavior,
          preferredPlatform: seg.preferredPlatform,
          audienceCount: Math.round(seg.audienceCount),
          percentage: seg.percentage,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const prof of seed.profiles) {
        const newProfId = makeId('prof');
        batch.set(doc(db, 'audience_profiles', newProfId), {
          ownerId: user.uid,
          campaignId: campId,
          segmentId: segMap.get(prof.segmentId) ?? makeId('seg'),
          segmentName: prof.segmentName,
          mainCharacteristics: prof.mainCharacteristics,
          interestsAndBehavior: prof.interestsAndBehavior,
          needsAndPreferences: prof.needsAndPreferences,
          communicationRecommendation: prof.communicationRecommendation,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const st of seed.strategies) {
        const newStratId = makeId('strat');
        stratMap.set(st.id, newStratId);
        batch.set(doc(db, 'campaign_strategies', newStratId), {
          ownerId: user.uid,
          campaignId: campId,
          targetSegmentId: segMap.get(st.targetSegmentId) ?? makeId('seg'),
          targetSegmentName: st.targetSegmentName,
          keyMessage: st.keyMessage,
          communicationStyle: st.communicationStyle,
          contentType: st.contentType,
          recommendedPlatform: st.recommendedPlatform,
          recommendedSchedule: st.recommendedSchedule,
          cta: st.cta,
          approvalStatus: st.approvalStatus,
          revisionNote: st.revisionNote ?? '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const act of seed.activities) {
        const newActId = makeId('act');
        batch.set(doc(db, 'campaign_activities', newActId), {
          ownerId: user.uid,
          campaignId: campId,
          strategyId: stratMap.get(act.strategyId) ?? makeId('strat'),
          contentTitle: act.contentTitle,
          contentBrief: act.contentBrief,
          platform: act.platform,
          targetAudience: act.targetAudience,
          scheduledDate: act.scheduledDate,
          status: act.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const met of seed.metrics) {
        const newMetId = makeId('met');
        batch.set(doc(db, 'campaign_metrics', newMetId), {
          ownerId: user.uid,
          campaignId: campId,
          recordedDate: met.recordedDate,
          platform: met.platform,
          reach: Math.round(met.reach),
          impressions: Math.round(met.impressions),
          likes: Math.round(met.likes),
          comments: Math.round(met.comments),
          shares: Math.round(met.shares),
          clicks: Math.round(met.clicks),
          otherInteractions: Math.round(met.otherInteractions),
          totalEngagement: Math.round(met.totalEngagement),
          engagementRate: met.engagementRate,
          notes: met.notes ?? '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      setSelectedCampaignId(campId);
      addToast({
        type: 'success',
        title: 'Contoh Kampanye Ditambahkan',
        message: 'Data kampanye, audiens, segmentasi, strategi, dan monitoring berhasil disimpan ke Firestore.',
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'batch_seed');
    }
  }, [addToast, enterDemoMode, isDemoMode, user]);

  // =====================================
  // CRUD: Campaigns
  // =====================================
  const createCampaign: AppContextValue['createCampaign'] = async (data) => {
    if (!user) throw new Error('Pengguna belum masuk.');
    const id = makeId('camp');
    const newCamp: Campaign = {
      id,
      ownerId: user.uid,
      name: data.name.trim(),
      focus: data.focus.trim(),
      objective: data.objective.trim(),
      productOrService: data.productOrService.trim(),
      targetPlatforms: data.targetPlatforms.slice(0, 10),
      budget: Math.round(data.budget),
      startDate: data.startDate,
      endDate: data.endDate,
      targetErPercent: Number(data.targetErPercent),
      status: 'Draft',
      eligibilityStatus: 'Belum Dinilai',
      eligibilityNote: '',
    };

    if (isDemoMode) {
      setCampaigns((prev) => [newCamp, ...prev]);
      setSelectedCampaignId(id);
      return id;
    }

    try {
      await setDoc(doc(db, 'campaigns', id), {
        ownerId: newCamp.ownerId,
        name: newCamp.name,
        focus: newCamp.focus,
        objective: newCamp.objective,
        productOrService: newCamp.productOrService,
        targetPlatforms: newCamp.targetPlatforms,
        budget: newCamp.budget,
        startDate: newCamp.startDate,
        endDate: newCamp.endDate,
        targetErPercent: newCamp.targetErPercent,
        status: newCamp.status,
        eligibilityStatus: newCamp.eligibilityStatus,
        eligibilityNote: newCamp.eligibilityNote,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSelectedCampaignId(id);
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `campaigns/${id}`);
    }
  };

  const updateCampaignDetails: AppContextValue['updateCampaignDetails'] = async (id, data) => {
    const cleanData: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (data.name !== undefined) cleanData.name = data.name.trim();
    if (data.focus !== undefined) cleanData.focus = data.focus.trim();
    if (data.objective !== undefined) cleanData.objective = data.objective.trim();
    if (data.productOrService !== undefined) cleanData.productOrService = data.productOrService.trim();
    if (data.targetPlatforms !== undefined) cleanData.targetPlatforms = data.targetPlatforms.slice(0, 10);
    if (data.budget !== undefined) cleanData.budget = Math.round(data.budget);
    if (data.startDate !== undefined) cleanData.startDate = data.startDate;
    if (data.endDate !== undefined) cleanData.endDate = data.endDate;
    if (data.targetErPercent !== undefined) cleanData.targetErPercent = Number(data.targetErPercent);

    if (isDemoMode) {
      setCampaigns((prev) => prev.map((c) => (c.id === id ? { ...c, ...data } : c)));
      return;
    }

    try {
      await updateDoc(doc(db, 'campaigns', id), cleanData);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `campaigns/${id}`);
    }
  };

  const updateCampaignEligibility: AppContextValue['updateCampaignEligibility'] = async (
    id,
    eligibilityStatus,
    eligibilityNote
  ) => {
    if (isDemoMode) {
      setCampaigns((prev) =>
        prev.map((c) => (c.id === id ? { ...c, eligibilityStatus, eligibilityNote } : c))
      );
      return;
    }
    try {
      await updateDoc(doc(db, 'campaigns', id), {
        eligibilityStatus,
        eligibilityNote: eligibilityNote.slice(0, 500),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `campaigns/${id}`);
    }
  };

  const updateCampaignStatus: AppContextValue['updateCampaignStatus'] = async (id, status) => {
    if (isDemoMode) {
      setCampaigns((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));
      return;
    }
    try {
      await updateDoc(doc(db, 'campaigns', id), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `campaigns/${id}`);
    }
  };

  const deleteCampaign: AppContextValue['deleteCampaign'] = async (id) => {
    if (isDemoMode) {
      setCampaigns((prev) => prev.filter((c) => c.id !== id));
      setAudiences((prev) => prev.filter((a) => a.campaignId !== id));
      setSegments((prev) => prev.filter((s) => s.campaignId !== id));
      setProfiles((prev) => prev.filter((p) => p.campaignId !== id));
      setStrategies((prev) => prev.filter((st) => st.campaignId !== id));
      setActivities((prev) => prev.filter((ac) => ac.campaignId !== id));
      setMetrics((prev) => prev.filter((m) => m.campaignId !== id));
      setReports((prev) => prev.filter((r) => r.campaignId !== id));
      return;
    }

    try {
      const batch = writeBatch(db);
      audiences.filter((a) => a.campaignId === id).forEach((a) => batch.delete(doc(db, 'audiences', a.id)));
      segments
        .filter((s) => s.campaignId === id)
        .forEach((s) => batch.delete(doc(db, 'audience_segments', s.id)));
      profiles
        .filter((p) => p.campaignId === id)
        .forEach((p) => batch.delete(doc(db, 'audience_profiles', p.id)));
      strategies
        .filter((st) => st.campaignId === id)
        .forEach((st) => batch.delete(doc(db, 'campaign_strategies', st.id)));
      activities
        .filter((ac) => ac.campaignId === id)
        .forEach((ac) => batch.delete(doc(db, 'campaign_activities', ac.id)));
      metrics
        .filter((m) => m.campaignId === id)
        .forEach((m) => batch.delete(doc(db, 'campaign_metrics', m.id)));
      reports
        .filter((r) => r.campaignId === id)
        .forEach((r) => batch.delete(doc(db, 'campaign_reports', r.id)));
      batch.delete(doc(db, 'campaigns', id));
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `campaigns/${id}`);
    }
  };

  // =====================================
  // CRUD: Audiences
  // =====================================
  const addAudience: AppContextValue['addAudience'] = async (data) => {
    if (!user) return;
    const id = makeId('aud');
    const record: AudienceRecord = {
      id,
      ownerId: user.uid,
      campaignId: data.campaignId,
      label: data.label.trim(),
      age: Math.round(data.age),
      gender: data.gender,
      location: data.location.trim(),
      interests: data.interests.slice(0, 10),
      behavior: data.behavior.trim(),
      preferredPlatform: data.preferredPlatform.trim(),
      validationStatus: 'pending',
      validationNote: 'Menunggu proses validasi sistem.',
    };

    if (isDemoMode) {
      setAudiences((prev) => [record, ...prev]);
      return;
    }

    try {
      await setDoc(doc(db, 'audiences', id), {
        ownerId: record.ownerId,
        campaignId: record.campaignId,
        label: record.label,
        age: record.age,
        gender: record.gender,
        location: record.location,
        interests: record.interests,
        behavior: record.behavior,
        preferredPlatform: record.preferredPlatform,
        validationStatus: record.validationStatus,
        validationNote: record.validationNote,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `audiences/${id}`);
    }
  };

  const addAudiencesBulk: AppContextValue['addAudiencesBulk'] = async (campaignId, items) => {
    if (!user || items.length === 0) return;

    if (isDemoMode) {
      const created: AudienceRecord[] = items.map((item) => ({
        id: makeId('aud'),
        ownerId: user.uid,
        campaignId,
        label: item.label.trim(),
        age: Math.round(item.age),
        gender: item.gender,
        location: item.location.trim(),
        interests: item.interests.slice(0, 10),
        behavior: item.behavior.trim(),
        preferredPlatform: item.preferredPlatform.trim(),
        validationStatus: 'pending',
        validationNote: 'Menunggu proses validasi sistem.',
      }));
      setAudiences((prev) => [...created, ...prev]);
      return;
    }

    try {
      const batch = writeBatch(db);
      items.forEach((item) => {
        const id = makeId('aud');
        batch.set(doc(db, 'audiences', id), {
          ownerId: user.uid,
          campaignId,
          label: item.label.trim(),
          age: Math.round(item.age),
          gender: item.gender,
          location: item.location.trim(),
          interests: item.interests.slice(0, 10),
          behavior: item.behavior.trim(),
          preferredPlatform: item.preferredPlatform.trim(),
          validationStatus: 'pending',
          validationNote: 'Menunggu proses validasi sistem.',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'audiences/bulk');
    }
  };

  const updateAudience: AppContextValue['updateAudience'] = async (id, data) => {
    const cleanData: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (data.label !== undefined) cleanData.label = data.label.trim();
    if (data.age !== undefined) cleanData.age = Math.round(data.age);
    if (data.gender !== undefined) cleanData.gender = data.gender;
    if (data.location !== undefined) cleanData.location = data.location.trim();
    if (data.interests !== undefined) cleanData.interests = data.interests.slice(0, 10);
    if (data.behavior !== undefined) cleanData.behavior = data.behavior.trim();
    if (data.preferredPlatform !== undefined) cleanData.preferredPlatform = data.preferredPlatform.trim();
    if (data.validationStatus !== undefined) cleanData.validationStatus = data.validationStatus;
    if (data.validationNote !== undefined) cleanData.validationNote = data.validationNote.slice(0, 300);

    if (isDemoMode) {
      setAudiences((prev) => prev.map((a) => (a.id === id ? { ...a, ...data } : a)));
      return;
    }

    try {
      await updateDoc(doc(db, 'audiences', id), cleanData);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `audiences/${id}`);
    }
  };

  const applyAudienceValidationUpdates: AppContextValue['applyAudienceValidationUpdates'] = async (updates) => {
    if (updates.length === 0) return;

    if (isDemoMode) {
      const map = new Map(updates.map((u) => [u.id, u]));
      setAudiences((prev) =>
        prev.map((a) => {
          const u = map.get(a.id);
          return u ? { ...a, validationStatus: u.validationStatus, validationNote: u.validationNote } : a;
        })
      );
      return;
    }

    try {
      const batch = writeBatch(db);
      updates.forEach((u) => {
        batch.update(doc(db, 'audiences', u.id), {
          validationStatus: u.validationStatus,
          validationNote: u.validationNote.slice(0, 300),
          updatedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'audiences/validation');
    }
  };

  const deleteAudience: AppContextValue['deleteAudience'] = async (id) => {
    if (isDemoMode) {
      setAudiences((prev) => prev.filter((a) => a.id !== id));
      return;
    }
    try {
      await deleteDoc(doc(db, 'audiences', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `audiences/${id}`);
    }
  };

  // =====================================
  // CRUD: Segments & Profiles
  // =====================================
  const saveSegmentationAndProfiles: AppContextValue['saveSegmentationAndProfiles'] = async (
    campaignId,
    newSegments,
    newProfiles
  ) => {
    if (!user) return;

    const existingSegs = segments.filter((s) => s.campaignId === campaignId);
    const existingProfs = profiles.filter((p) => p.campaignId === campaignId);

    const createdSegments: AudienceSegment[] = [];
    const createdProfiles: AudienceProfile[] = [];

    newSegments.forEach((seg, idx) => {
      const segId = makeId('seg');
      createdSegments.push({
        ...seg,
        id: segId,
        ownerId: user.uid,
        campaignId,
        audienceCount: Math.round(seg.audienceCount),
      });

      const matchedProf = newProfiles.find((p) => p.segmentIndex === idx);
      if (matchedProf) {
        createdProfiles.push({
          id: makeId('prof'),
          ownerId: user.uid,
          campaignId,
          segmentId: segId,
          segmentName: seg.segmentName,
          mainCharacteristics: matchedProf.mainCharacteristics,
          interestsAndBehavior: matchedProf.interestsAndBehavior,
          needsAndPreferences: matchedProf.needsAndPreferences,
          communicationRecommendation: matchedProf.communicationRecommendation,
        });
      }
    });

    if (isDemoMode) {
      setSegments((prev) => [...prev.filter((s) => s.campaignId !== campaignId), ...createdSegments]);
      setProfiles((prev) => [...prev.filter((p) => p.campaignId !== campaignId), ...createdProfiles]);
      return;
    }

    try {
      const batch = writeBatch(db);
      existingSegs.forEach((s) => batch.delete(doc(db, 'audience_segments', s.id)));
      existingProfs.forEach((p) => batch.delete(doc(db, 'audience_profiles', p.id)));

      createdSegments.forEach((s) => {
        batch.set(doc(db, 'audience_segments', s.id), {
          ownerId: s.ownerId,
          campaignId: s.campaignId,
          segmentName: s.segmentName,
          ageGroup: s.ageGroup,
          dominantGender: s.dominantGender,
          topLocation: s.topLocation,
          topInterests: s.topInterests.slice(0, 10),
          dominantBehavior: s.dominantBehavior,
          preferredPlatform: s.preferredPlatform,
          audienceCount: Math.round(s.audienceCount),
          percentage: s.percentage,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      createdProfiles.forEach((p) => {
        batch.set(doc(db, 'audience_profiles', p.id), {
          ownerId: p.ownerId,
          campaignId: p.campaignId,
          segmentId: p.segmentId,
          segmentName: p.segmentName,
          mainCharacteristics: p.mainCharacteristics.slice(0, 500),
          interestsAndBehavior: p.interestsAndBehavior.slice(0, 500),
          needsAndPreferences: p.needsAndPreferences.slice(0, 500),
          communicationRecommendation: p.communicationRecommendation.slice(0, 600),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'audience_segments/batch');
    }
  };

  const updateSegment: AppContextValue['updateSegment'] = async (id, data) => {
    if (isDemoMode) {
      setSegments((prev) => prev.map((s) => (s.id === id ? { ...s, ...data } : s)));
      return;
    }
    try {
      await updateDoc(doc(db, 'audience_segments', id), {
        segmentName: data.segmentName?.trim(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `audience_segments/${id}`);
    }
  };

  const updateProfile: AppContextValue['updateProfile'] = async (id, data) => {
    const cleanData: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (data.segmentName !== undefined) cleanData.segmentName = data.segmentName.trim().slice(0, 120);
    if (data.mainCharacteristics !== undefined)
      cleanData.mainCharacteristics = data.mainCharacteristics.trim().slice(0, 500);
    if (data.interestsAndBehavior !== undefined)
      cleanData.interestsAndBehavior = data.interestsAndBehavior.trim().slice(0, 500);
    if (data.needsAndPreferences !== undefined)
      cleanData.needsAndPreferences = data.needsAndPreferences.trim().slice(0, 500);
    if (data.communicationRecommendation !== undefined)
      cleanData.communicationRecommendation = data.communicationRecommendation.trim().slice(0, 600);

    if (isDemoMode) {
      setProfiles((prev) => prev.map((p) => (p.id === id ? { ...p, ...data } : p)));
      return;
    }
    try {
      await updateDoc(doc(db, 'audience_profiles', id), cleanData);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `audience_profiles/${id}`);
    }
  };

  const deleteSegmentAndProfile: AppContextValue['deleteSegmentAndProfile'] = async (segmentId) => {
    const linkedProfiles = profiles.filter((p) => p.segmentId === segmentId);
    if (isDemoMode) {
      setSegments((prev) => prev.filter((s) => s.id !== segmentId));
      setProfiles((prev) => prev.filter((p) => p.segmentId !== segmentId));
      return;
    }
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'audience_segments', segmentId));
      linkedProfiles.forEach((p) => batch.delete(doc(db, 'audience_profiles', p.id)));
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `audience_segments/${segmentId}`);
    }
  };

  // =====================================
  // CRUD: Strategies
  // =====================================
  const addStrategy: AppContextValue['addStrategy'] = async (data) => {
    if (!user) throw new Error('Pengguna belum masuk.');
    const id = makeId('strat');
    const item: CampaignStrategy = { ...data, id, ownerId: user.uid };

    if (isDemoMode) {
      setStrategies((prev) => [item, ...prev]);
      return id;
    }
    try {
      await setDoc(doc(db, 'campaign_strategies', id), {
        ownerId: user.uid,
        campaignId: data.campaignId,
        targetSegmentId: data.targetSegmentId,
        targetSegmentName: data.targetSegmentName.slice(0, 120),
        keyMessage: data.keyMessage.slice(0, 600),
        communicationStyle: data.communicationStyle.slice(0, 200),
        contentType: data.contentType.slice(0, 200),
        recommendedPlatform: data.recommendedPlatform.slice(0, 100),
        recommendedSchedule: data.recommendedSchedule.slice(0, 150),
        cta: data.cta.slice(0, 150),
        approvalStatus: data.approvalStatus,
        revisionNote: (data.revisionNote ?? '').slice(0, 500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `campaign_strategies/${id}`);
    }
  };

  const updateStrategy: AppContextValue['updateStrategy'] = async (id, data) => {
    const cleanData: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (data.targetSegmentId !== undefined) cleanData.targetSegmentId = data.targetSegmentId;
    if (data.targetSegmentName !== undefined) cleanData.targetSegmentName = data.targetSegmentName.slice(0, 120);
    if (data.keyMessage !== undefined) cleanData.keyMessage = data.keyMessage.slice(0, 600);
    if (data.communicationStyle !== undefined) cleanData.communicationStyle = data.communicationStyle.slice(0, 200);
    if (data.contentType !== undefined) cleanData.contentType = data.contentType.slice(0, 200);
    if (data.recommendedPlatform !== undefined) cleanData.recommendedPlatform = data.recommendedPlatform.slice(0, 100);
    if (data.recommendedSchedule !== undefined) cleanData.recommendedSchedule = data.recommendedSchedule.slice(0, 150);
    if (data.cta !== undefined) cleanData.cta = data.cta.slice(0, 150);
    if (data.approvalStatus !== undefined) cleanData.approvalStatus = data.approvalStatus;
    if (data.revisionNote !== undefined) cleanData.revisionNote = data.revisionNote.slice(0, 500);

    if (isDemoMode) {
      setStrategies((prev) => prev.map((s) => (s.id === id ? { ...s, ...data } : s)));
      return;
    }
    try {
      await updateDoc(doc(db, 'campaign_strategies', id), cleanData);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `campaign_strategies/${id}`);
    }
  };

  const setStrategyApproval: AppContextValue['setStrategyApproval'] = async (
    id,
    approvalStatus,
    revisionNote = ''
  ) => {
    if (isDemoMode) {
      setStrategies((prev) =>
        prev.map((s) => (s.id === id ? { ...s, approvalStatus, revisionNote } : s))
      );
      return;
    }
    try {
      await updateDoc(doc(db, 'campaign_strategies', id), {
        approvalStatus,
        revisionNote: revisionNote.slice(0, 500),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `campaign_strategies/${id}`);
    }
  };

  const deleteStrategy: AppContextValue['deleteStrategy'] = async (id) => {
    if (isDemoMode) {
      setStrategies((prev) => prev.filter((s) => s.id !== id));
      return;
    }
    try {
      await deleteDoc(doc(db, 'campaign_strategies', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `campaign_strategies/${id}`);
    }
  };

  // =====================================
  // CRUD: Execution Activities
  // =====================================
  const addActivity: AppContextValue['addActivity'] = async (data) => {
    if (!user) return;
    const id = makeId('act');
    const item: CampaignActivity = { ...data, id, ownerId: user.uid };
    if (isDemoMode) {
      setActivities((prev) => [item, ...prev]);
      return;
    }
    try {
      await setDoc(doc(db, 'campaign_activities', id), {
        ownerId: user.uid,
        campaignId: data.campaignId,
        strategyId: data.strategyId,
        contentTitle: data.contentTitle.slice(0, 150),
        contentBrief: data.contentBrief.slice(0, 500),
        platform: data.platform.slice(0, 60),
        targetAudience: data.targetAudience.slice(0, 120),
        scheduledDate: data.scheduledDate.slice(0, 30),
        status: data.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `campaign_activities/${id}`);
    }
  };

  const updateActivity: AppContextValue['updateActivity'] = async (id, data) => {
    const cleanData: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (data.strategyId !== undefined) cleanData.strategyId = data.strategyId;
    if (data.contentTitle !== undefined) cleanData.contentTitle = data.contentTitle.slice(0, 150);
    if (data.contentBrief !== undefined) cleanData.contentBrief = data.contentBrief.slice(0, 500);
    if (data.platform !== undefined) cleanData.platform = data.platform.slice(0, 60);
    if (data.targetAudience !== undefined) cleanData.targetAudience = data.targetAudience.slice(0, 120);
    if (data.scheduledDate !== undefined) cleanData.scheduledDate = data.scheduledDate.slice(0, 30);
    if (data.status !== undefined) cleanData.status = data.status;

    if (isDemoMode) {
      setActivities((prev) => prev.map((a) => (a.id === id ? { ...a, ...data } : a)));
      return;
    }
    try {
      await updateDoc(doc(db, 'campaign_activities', id), cleanData);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `campaign_activities/${id}`);
    }
  };

  const deleteActivity: AppContextValue['deleteActivity'] = async (id) => {
    if (isDemoMode) {
      setActivities((prev) => prev.filter((a) => a.id !== id));
      return;
    }
    try {
      await deleteDoc(doc(db, 'campaign_activities', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `campaign_activities/${id}`);
    }
  };

  // =====================================
  // CRUD: Metrics
  // =====================================
  const addMetric: AppContextValue['addMetric'] = async (data) => {
    if (!user) return;
    const id = makeId('met');
    const item: CampaignMetric = {
      ...data,
      id,
      ownerId: user.uid,
      reach: Math.round(data.reach),
      impressions: Math.round(data.impressions),
      likes: Math.round(data.likes),
      comments: Math.round(data.comments),
      shares: Math.round(data.shares),
      clicks: Math.round(data.clicks),
      otherInteractions: Math.round(data.otherInteractions),
      totalEngagement: Math.round(data.totalEngagement),
      engagementRate: Number(data.engagementRate),
    };
    if (isDemoMode) {
      setMetrics((prev) => [...prev, item]);
      return;
    }
    try {
      await setDoc(doc(db, 'campaign_metrics', id), {
        ownerId: user.uid,
        campaignId: item.campaignId,
        recordedDate: item.recordedDate.slice(0, 30),
        platform: item.platform.slice(0, 60),
        reach: item.reach,
        impressions: item.impressions,
        likes: item.likes,
        comments: item.comments,
        shares: item.shares,
        clicks: item.clicks,
        otherInteractions: item.otherInteractions,
        totalEngagement: item.totalEngagement,
        engagementRate: item.engagementRate,
        notes: (item.notes ?? '').slice(0, 300),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `campaign_metrics/${id}`);
    }
  };

  const updateMetric: AppContextValue['updateMetric'] = async (id, data) => {
    const cleanData: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (data.recordedDate !== undefined) cleanData.recordedDate = data.recordedDate.slice(0, 30);
    if (data.platform !== undefined) cleanData.platform = data.platform.slice(0, 60);
    if (data.reach !== undefined) cleanData.reach = Math.round(data.reach);
    if (data.impressions !== undefined) cleanData.impressions = Math.round(data.impressions);
    if (data.likes !== undefined) cleanData.likes = Math.round(data.likes);
    if (data.comments !== undefined) cleanData.comments = Math.round(data.comments);
    if (data.shares !== undefined) cleanData.shares = Math.round(data.shares);
    if (data.clicks !== undefined) cleanData.clicks = Math.round(data.clicks);
    if (data.otherInteractions !== undefined) cleanData.otherInteractions = Math.round(data.otherInteractions);
    if (data.totalEngagement !== undefined) cleanData.totalEngagement = Math.round(data.totalEngagement);
    if (data.engagementRate !== undefined) cleanData.engagementRate = Number(data.engagementRate);
    if (data.notes !== undefined) cleanData.notes = data.notes.slice(0, 300);

    if (isDemoMode) {
      setMetrics((prev) => prev.map((m) => (m.id === id ? { ...m, ...data } : m)));
      return;
    }
    try {
      await updateDoc(doc(db, 'campaign_metrics', id), cleanData);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `campaign_metrics/${id}`);
    }
  };

  const deleteMetric: AppContextValue['deleteMetric'] = async (id) => {
    if (isDemoMode) {
      setMetrics((prev) => prev.filter((m) => m.id !== id));
      return;
    }
    try {
      await deleteDoc(doc(db, 'campaign_metrics', id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `campaign_metrics/${id}`);
    }
  };

  // =====================================
  // CRUD: Reports
  // =====================================
  const saveReport: AppContextValue['saveReport'] = async (data) => {
    if (!user) throw new Error('Pengguna belum masuk.');
    const existing = reports.find((r) => r.campaignId === data.campaignId && r.status !== 'finalized');
    const id = existing ? existing.id : makeId('rep');

    if (isDemoMode) {
      const rep: CampaignReport = { ...data, id, ownerId: user.uid };
      setReports((prev) =>
        existing ? prev.map((r) => (r.id === id ? rep : r)) : [rep, ...prev]
      );
      return id;
    }

    try {
      if (existing) {
        await updateDoc(doc(db, 'campaign_reports', id), {
          campaignName: data.campaignName.slice(0, 150),
          executiveSummary: data.executiveSummary.slice(0, 1500),
          evaluationResult: data.evaluationResult.slice(0, 500),
          improvementRecommendations: data.improvementRecommendations.slice(0, 1500),
          finalErPercent: Number(data.finalErPercent),
          targetErPercent: Number(data.targetErPercent),
          status: data.status,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'campaign_reports', id), {
          ownerId: user.uid,
          campaignId: data.campaignId,
          campaignName: data.campaignName.slice(0, 150),
          executiveSummary: data.executiveSummary.slice(0, 1500),
          evaluationResult: data.evaluationResult.slice(0, 500),
          improvementRecommendations: data.improvementRecommendations.slice(0, 1500),
          finalErPercent: Number(data.finalErPercent),
          targetErPercent: Number(data.targetErPercent),
          status: data.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      return id;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `campaign_reports/${id}`);
    }
  };

  const finalizeReport: AppContextValue['finalizeReport'] = async (reportId, campaignId) => {
    if (isDemoMode) {
      setReports((prev) => prev.map((r) => (r.id === reportId ? { ...r, status: 'finalized' } : r)));
      setCampaigns((prev) => prev.map((c) => (c.id === campaignId ? { ...c, status: 'Selesai' } : c)));
      return;
    }
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'campaign_reports', reportId), {
        status: 'finalized',
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'campaigns', campaignId), {
        status: 'Selesai',
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `campaign_reports/${reportId}`);
    }
  };

  // Real actionable notifications derived from current workflow state
  const notifications = useMemo<WorkflowNotification[]>(() => {
    const items: WorkflowNotification[] = [];
    if (!selectedCampaign) {
      if (campaigns.length === 0) {
        items.push({
          id: 'notif_no_camp',
          title: 'Belum Ada Kampanye Aktif',
          description: 'Mulai alur perencanaan dengan membuat kampanye digital pertama Anda.',
          targetPage: 'campaigns',
          severity: 'info',
        });
      }
      return items;
    }

    const campAud = audiences.filter((a) => a.campaignId === selectedCampaign.id);
    const campStrat = strategies.filter((s) => s.campaignId === selectedCampaign.id);
    const campMet = metrics.filter((m) => m.campaignId === selectedCampaign.id);
    const erSummary = aggregateMetricsSummary(campMet, selectedCampaign.targetErPercent);

    if (campAud.length === 0) {
      items.push({
        id: 'notif_aud_empty',
        title: 'Data Audiens Masih Kosong',
        description: `Tambahkan data audiens untuk "${selectedCampaign.name}".`,
        targetPage: 'audiences',
        severity: 'warning',
      });
    } else if (selectedCampaign.eligibilityStatus !== 'Layak') {
      items.push({
        id: 'notif_elig',
        title: `Kelayakan Audiens: ${selectedCampaign.eligibilityStatus}`,
        description: 'Validasi data dan tetapkan kelayakan audiens sebelum menyusun strategi.',
        targetPage: 'audiences',
        severity: 'warning',
      });
    }

    if (selectedCampaign.eligibilityStatus === 'Layak' && campStrat.some((s) => s.approvalStatus !== 'approved')) {
      items.push({
        id: 'notif_strat',
        title: 'Strategi Menunggu Konfirmasi',
        description: 'Tinjau preview strategi pesan & media untuk menyetujui pelaksanaan.',
        targetPage: 'strategy',
        severity: 'info',
      });
    }

    if (campMet.length > 0 && !erSummary.isHighEr) {
      items.push({
        id: 'notif_er_low',
        title: `ER (${erSummary.overallEr.toFixed(2)}%) di Bawah Target (${selectedCampaign.targetErPercent}%)`,
        description: 'Gunakan panel Optimasi Kampanye di halaman Monitoring untuk evaluasi ulang.',
        targetPage: 'monitoring',
        severity: 'warning',
      });
    } else if (erSummary.isHighEr && selectedCampaign.status !== 'Selesai') {
      items.push({
        id: 'notif_er_high',
        title: `Target ER Tercapai (${erSummary.overallEr.toFixed(2)}%)`,
        description: 'Kampanye memenuhi target ER. Anda dapat membuat dan mengekspor laporan akhir.',
        targetPage: 'reports',
        severity: 'success',
      });
    }

    return items;
  }, [audiences, campaigns.length, metrics, selectedCampaign, strategies]);

  return (
    <AppContext.Provider
      value={{
        currentPage,
        setCurrentPage,
        user,
        authReady,
        isDemoMode,
        dataLoading,
        dataError,
        aiConfigured,
        aiModel,
        campaigns,
        audiences,
        segments,
        profiles,
        strategies,
        activities,
        metrics,
        reports,
        selectedCampaignId,
        setSelectedCampaignId,
        selectedCampaign,
        toasts,
        addToast,
        removeToast,
        notifications,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        enterDemoMode,
        logout,
        seedSampleCampaignForUser,
        createCampaign,
        updateCampaignDetails,
        updateCampaignEligibility,
        updateCampaignStatus,
        deleteCampaign,
        addAudience,
        addAudiencesBulk,
        updateAudience,
        applyAudienceValidationUpdates,
        deleteAudience,
        saveSegmentationAndProfiles,
        updateSegment,
        updateProfile,
        deleteSegmentAndProfile,
        addStrategy,
        updateStrategy,
        setStrategyApproval,
        deleteStrategy,
        addActivity,
        updateActivity,
        deleteActivity,
        addMetric,
        updateMetric,
        deleteMetric,
        saveReport,
        finalizeReport,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp harus digunakan di dalam AppProvider.');
  return ctx;
}
