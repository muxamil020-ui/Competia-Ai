import React, { useState, useEffect, useCallback, useRef, useMemo, lazy, Suspense } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { Loader2, ShieldAlert, LogOut } from 'lucide-react';
import { auth } from './firebase';
import {
  ScreenId,
  CandidateProfile,
  CompanyProfile,
  SkillItem,
  JobListing,
  ApplicationRecord,
  ApplicationStatus,
  ApplicantCandidate,
  ConfidenceBreakdown,
  DraftJobVacancy,
  AssessmentEvaluationResult,
  AssessmentRuleRecord,
  EscalatedCaseRecord,
  NotificationItem,
  BillingRecordItem,
  PlatformUserRecord,
  GeneratedAssessment,
} from './types';
import { INITIAL_JOBS } from './data/mockData';
import {
  signInWithGoogleAccount,
  completeGoogleRedirectSignIn,
  signInWithEmailPasswordAccount,
  registerWithEmailPasswordAccount,
  signOutAccount,
  resolveUserAccessFromFirestore,
  subscribeUserAccountAccess,
  markUserOtpVerifiedInFirestore,
  saveCandidateWorkspaceToFirestore,
  loadCandidateWorkspaceFromFirestore,
  upsertPassportToFirestore,
  saveCompanyProfileToFirestore,
  loadCompanyProfileFromFirestore,
  saveJobToFirestore,
  saveApplicationToFirestore,
  updateApplicationHiringDecisionToFirestore,
  createNotificationToFirestore,
  markNotificationReadToFirestore,
  recordBillingTransactionToFirestore,
  resetAllBillingRevenueByAdmin,
  updateUserStatusByAdmin,
  updateUserRoleAndStatusByAdmin,
  provisionUserAccountByAdmin,
  saveAssessmentRuleToFirestore,
  saveEscalatedCaseResolutionToFirestore,
  subscribeJobs,
  subscribeAdminAllJobs,
  subscribeAdminAllApplications,
  subscribeUserApplications,
  subscribeEmployerApplications,
  subscribeNotifications,
  subscribeAssessmentRules,
  subscribeEscalatedCases,
  subscribeAdminUsersDirectory,
  subscribeBillingRecords,
  subscribeAdminAllBillingRecords,
  subscribeAdminAllCompanies,
} from './services/competiaService';
import { Header } from './components/common/Header';
import { CandidateDesktopLayout } from './components/layouts/CandidateDesktopLayout';
import { EmployerDesktopLayout } from './components/layouts/EmployerDesktopLayout';
import { AdminDesktopLayout } from './components/layouts/AdminDesktopLayout';
import { CandidateBottomNav } from './components/common/CandidateBottomNav';
import { CompanyAccessGate } from './components/common/CompanyAccessGate';

// Eager public entry screens for instant first paint; lazy-load the rest
import { Screen01SplashScreen } from './screens/Screen01SplashScreen';
import { Screen02Login } from './screens/Screen02Login';

const Screen03Register = lazy(() =>
  import('./screens/Screen03Register').then((m) => ({ default: m.Screen03Register }))
);
const Screen04ForgotPassword = lazy(() =>
  import('./screens/Screen04ForgotPassword').then((m) => ({ default: m.Screen04ForgotPassword }))
);
const Screen05CandidateProfileSetup = lazy(() =>
  import('./screens/Screen05CandidateProfileSetup').then((m) => ({
    default: m.Screen05CandidateProfileSetup,
  }))
);
const Screen06CvUpload = lazy(() =>
  import('./screens/Screen06CvUpload').then((m) => ({ default: m.Screen06CvUpload }))
);
const Screen07ExtractedInfoReview = lazy(() =>
  import('./screens/Screen07ExtractedInfoReview').then((m) => ({
    default: m.Screen07ExtractedInfoReview,
  }))
);
const Screen08CandidateDashboard = lazy(() =>
  import('./screens/Screen08CandidateDashboard').then((m) => ({
    default: m.Screen08CandidateDashboard,
  }))
);
const Screen09JobListings = lazy(() =>
  import('./screens/Screen09JobListings').then((m) => ({ default: m.Screen09JobListings }))
);
const Screen10JobDetails = lazy(() =>
  import('./screens/Screen10JobDetails').then((m) => ({ default: m.Screen10JobDetails }))
);
const Screen11ApplicationSubmitted = lazy(() =>
  import('./screens/Screen11ApplicationSubmitted').then((m) => ({
    default: m.Screen11ApplicationSubmitted,
  }))
);
const Screen12AssessmentInstructions = lazy(() =>
  import('./screens/Screen12AssessmentInstructions').then((m) => ({
    default: m.Screen12AssessmentInstructions,
  }))
);
const Screen13AssessmentScreen = lazy(() =>
  import('./screens/Screen13AssessmentScreen').then((m) => ({
    default: m.Screen13AssessmentScreen,
  }))
);
const Screen14AssessmentResult = lazy(() =>
  import('./screens/Screen14AssessmentResult').then((m) => ({
    default: m.Screen14AssessmentResult,
  }))
);
const Screen15SkillVerificationSummary = lazy(() =>
  import('./screens/Screen15SkillVerificationSummary').then((m) => ({
    default: m.Screen15SkillVerificationSummary,
  }))
);
const Screen16CandidateConfidenceScore = lazy(() =>
  import('./screens/Screen16CandidateConfidenceScore').then((m) => ({
    default: m.Screen16CandidateConfidenceScore,
  }))
);
const Screen17CompetiaPassport = lazy(() =>
  import('./screens/Screen17CompetiaPassport').then((m) => ({
    default: m.Screen17CompetiaPassport,
  }))
);
const Screen18SkillHistory = lazy(() =>
  import('./screens/Screen18SkillHistory').then((m) => ({ default: m.Screen18SkillHistory }))
);
const Screen19MyApplications = lazy(() =>
  import('./screens/Screen19MyApplications').then((m) => ({ default: m.Screen19MyApplications }))
);
const Screen20CompanyProfileSetup = lazy(() =>
  import('./screens/Screen20CompanyProfileSetup').then((m) => ({
    default: m.Screen20CompanyProfileSetup,
  }))
);
const Screen21EmployerDashboard = lazy(() =>
  import('./screens/Screen21EmployerDashboard').then((m) => ({
    default: m.Screen21EmployerDashboard,
  }))
);
const Screen22CreateJobVacancy = lazy(() =>
  import('./screens/Screen22CreateJobVacancy').then((m) => ({
    default: m.Screen22CreateJobVacancy,
  }))
);
const Screen23JobRequirementsReview = lazy(() =>
  import('./screens/Screen23JobRequirementsReview').then((m) => ({
    default: m.Screen23JobRequirementsReview,
  }))
);
const Screen24ApplicantsList = lazy(() =>
  import('./screens/Screen24ApplicantsList').then((m) => ({ default: m.Screen24ApplicantsList }))
);
const Screen25CandidateComparisonTable = lazy(() =>
  import('./screens/Screen25CandidateComparisonTable').then((m) => ({
    default: m.Screen25CandidateComparisonTable,
  }))
);
const Screen26CandidateEvidenceDetail = lazy(() =>
  import('./screens/Screen26CandidateEvidenceDetail').then((m) => ({
    default: m.Screen26CandidateEvidenceDetail,
  }))
);
const Screen27VerifyViaLinkQr = lazy(() =>
  import('./screens/Screen27VerifyViaLinkQr').then((m) => ({
    default: m.Screen27VerifyViaLinkQr,
  }))
);
const Screen28SubscriptionBilling = lazy(() =>
  import('./screens/Screen28SubscriptionBilling').then((m) => ({
    default: m.Screen28SubscriptionBilling,
  }))
);
const Screen29AdminDashboard = lazy(() =>
  import('./screens/Screen29AdminDashboard').then((m) => ({ default: m.Screen29AdminDashboard }))
);
const Screen30UserManagement = lazy(() =>
  import('./screens/Screen30UserManagement').then((m) => ({ default: m.Screen30UserManagement }))
);
const Screen31AssessmentRulesCategories = lazy(() =>
  import('./screens/Screen31AssessmentRulesCategories').then((m) => ({
    default: m.Screen31AssessmentRulesCategories,
  }))
);
const Screen32AiPerformanceMonitoring = lazy(() =>
  import('./screens/Screen32AiPerformanceMonitoring').then((m) => ({
    default: m.Screen32AiPerformanceMonitoring,
  }))
);
const Screen33AccessControl = lazy(() =>
  import('./screens/Screen33AccessControl').then((m) => ({ default: m.Screen33AccessControl }))
);
const Screen34AdminRevenue = lazy(() =>
  import('./screens/Screen34AdminRevenue').then((m) => ({ default: m.Screen34AdminRevenue }))
);

const PUBLIC_SCREENS: ScreenId[] = [1, 2, 3, 4, 27];

const createEmptyBreakdown = (): ConfidenceBreakdown => ({
  skillAssessment: 0,
  problemSolving: 0,
  practicalApplication: 0,
  cvEvidence: 0,
  skillConsistency: 0,
});

const createEmptyCandidateProfile = (user?: FirebaseUser | null): CandidateProfile => ({
  fullName: user?.displayName || '',
  email: user?.email || '',
  phone: '',
  city: '',
  education: {
    university: '',
    degree: '',
    graduationYear: '',
    gpa: '',
  },
  experience: '',
  preferredRole: '',
  technicalSkills: [],
  softSkills: [],
  languages: [],
  extractedProjects: [],
  confidenceScore: 0,
  verifiedCount: 0,
  passportId: user ? `CP-PK-2026-${user.uid.slice(0, 6).toUpperCase()}` : undefined,
});

const createEmptyCompanyProfile = (user?: FirebaseUser | null): CompanyProfile => ({
  ownerId: user?.uid,
  companyName: '',
  industry: '',
  companySize: '10–50 Employees',
  location: '',
  website: '',
  description: '',
  hrContact: user?.displayName || '',
  hrEmail: user?.email || '',
  hrPhone: '',
  planTier: 'pro',
  creditsRemaining: 50,
  monthlyCreditsLimit: 50,
});

const createInitialDraftJob = (companyName = ''): DraftJobVacancy => ({
  title: 'Python Developer',
  company: companyName,
  department: 'Engineering & Cloud Architecture',
  location: 'Islamabad / Hybrid',
  type: 'Full-time',
  salaryRange: 'PKR 140,000 – PKR 210,000 / month',
  description:
    'Seeking a backend Python Developer to build real-time data pipelines and RESTful microservices with clean algorithmic data transformations and PostgreSQL queries.',
  education: "Bachelor's in Computer Science, Software Engineering or related",
  minExperience: '1+ Years in Backend / Systems Development',
  analyzedSkills: [
    {
      id: '1',
      name: 'Python',
      importance: 'Critical',
      rationale: 'Core programming language specified for microservice data pipelines.',
    },
    {
      id: '2',
      name: 'Problem Solving',
      importance: 'Critical',
      rationale: 'Required to design linear-time indexing and avoid quadratic bottlenecks.',
    },
    {
      id: '3',
      name: 'SQL & Database Optimization',
      importance: 'High',
      rationale: 'Direct interaction with PostgreSQL schemas and window analytics.',
    },
  ],
  responsibilities: [
    'Design and maintain scalable Python microservices using FastAPI/Django.',
    'Optimize PostgreSQL analytical queries with proper indexing and window functions.',
  ],
  qualifications: [
    "Bachelor's in Computer Science or Software Engineering",
    '1+ Years of hands-on backend engineering',
  ],
  assessmentDurationMinutes: 35,
});

const INITIAL_RULES: AssessmentRuleRecord[] = [
  {
    id: 'rule-1',
    category: 'Software Development',
    title: 'Python Customer Deduplication (CNIC & Phone Normalization)',
    summary:
      'Evaluates O(N) indexing, space-time complexity, and edge case phone conversions (+923xx vs 03xx).',
    weightLabel: 'Weight: 30% · 15m',
    status: 'Verified In Production',
  },
  {
    id: 'rule-2',
    category: 'Software Development',
    title: 'Idempotent Token-Bucket Rate Limiter (REST Microservices)',
    summary:
      'Tests thread safety, memory encapsulation, and fractional token replenishment curves.',
    weightLabel: 'Weight: 20% · 10m',
    status: 'Verified In Production',
  },
  {
    id: 'rule-3',
    category: 'Software Development',
    title: 'PostgreSQL Window Function Revenue Churn Cohort',
    summary: 'Tests LAG() window logic, DATE_TRUNC, and index partition alignment.',
    weightLabel: 'Weight: 25% · 10m',
    status: 'Active',
  },
];

function mapApplicationToApplicantRow(app: ApplicationRecord): ApplicantCandidate {
  const name = app.candidateName || 'Candidate';
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'CA';

  const normalizedStatus: ApplicantCandidate['status'] =
    app.status === 'Shortlisted'
      ? 'Shortlisted'
      : app.status === 'Interview Scheduled'
      ? 'Interview Scheduled'
      : app.status === 'Hired'
      ? 'Hired'
      : app.status === 'Rejected'
      ? 'Rejected'
      : app.status === 'Assessment Pending' || app.status === 'Applied'
      ? 'Pending Assessment'
      : 'Under Review';

  const breakdown = app.breakdown || {
    skillAssessment:
      typeof app.assessmentScore === 'number'
        ? Math.min(30, Math.round((app.assessmentScore / 100) * 30))
        : 0,
    problemSolving: 0,
    practicalApplication: 0,
    cvEvidence: 0,
    skillConsistency: 0,
  };

  return {
    id: app.id,
    applicationId: app.id,
    ownerId: app.ownerId,
    assessmentId: app.assessmentId,
    submissionId: app.submissionId,
    evaluationId: app.evaluationId,
    evaluationSource: app.evaluationSource,
    name,
    avatar: initials,
    email: 'verified-candidate@competia.ai',
    phone: 'Protected via Competia',
    location: app.company,
    experience: `Applied to ${app.jobTitle}`,
    keySkills:
      app.verifiedSkillsSnapshot && app.verifiedSkillsSnapshot.length > 0
        ? app.verifiedSkillsSnapshot.map((s) => s.name).slice(0, 4)
        : [],
    assessmentScore: app.assessmentScore ?? 0,
    confidenceScore: app.confidenceScore ?? 0,
    verifiedSkillsCount: app.verifiedSkillsSnapshot?.length ?? 0,
    status: normalizedStatus,
    breakdown,
    cvProject: `Real-time application for ${app.jobTitle} (${app.appliedDate})`,
    assessmentEvidence:
      app.evaluationSummary ||
      (typeof app.assessmentScore === 'number'
        ? `Assessed with practical score ${app.assessmentScore}%`
        : 'Awaiting candidate completion of practical assessment.'),
    integritySignals: app.evaluationId
      ? 'Linked to authenticated Firebase submission and signed rubric evaluation.'
      : 'Pending candidate assessment completion.',
    submittedCode: app.submittedCode,
  };
}

export default function App() {
  const [currentScreenId, setCurrentScreenId] = useState<ScreenId>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('verify')) return 27;
    }
    return 1;
  });
  const [activeRole, setActiveRole] = useState<'candidate' | 'employer' | 'admin'>('candidate');

  // Real Firebase Auth, DB-Checked Role & Account Access Status
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [resolvedRoleUid, setResolvedRoleUid] = useState<string | null>(null);
  const [authInitialized, setAuthInitialized] = useState(false);
  const [isAdminUser, setIsAdminUser] = useState<boolean>(false);
  const [accountStatus, setAccountStatus] = useState<'Active' | 'Pending Review' | 'Suspended'>(
    'Active'
  );

  // Strictly isolated Domain State per authenticated account (zero cross-user leakage)
  const [candidateProfile, setCandidateProfile] = useState<CandidateProfile>(() =>
    createEmptyCandidateProfile()
  );
  const [companyProfile, setCompanyProfile] = useState<CompanyProfile>(() =>
    createEmptyCompanyProfile()
  );
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [confidenceBreakdown, setConfidenceBreakdown] = useState<ConfidenceBreakdown>(() =>
    createEmptyBreakdown()
  );
  const [passportRevoked, setPassportRevoked] = useState(false);
  const [jobs, setJobs] = useState<JobListing[]>(INITIAL_JOBS);
  const [selectedJob, setSelectedJob] = useState<JobListing>(INITIAL_JOBS[0]);
  const [draftJob, setDraftJob] = useState<DraftJobVacancy>(() => createInitialDraftJob(''));
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [latestApplication, setLatestApplication] = useState<ApplicationRecord | null>(null);
  const [activeAssessment, setActiveAssessment] = useState<GeneratedAssessment | null>(null);
  const [latestEvaluation, setLatestEvaluation] = useState<AssessmentEvaluationResult | null>(null);
  const [applicants, setApplicants] = useState<ApplicantCandidate[]>([]);
  const [selectedCandidate, setSelectedCandidate] = useState<ApplicantCandidate | null>(null);
  const [assessmentRules, setAssessmentRules] = useState<AssessmentRuleRecord[]>(INITIAL_RULES);
  const [escalatedCases, setEscalatedCases] = useState<EscalatedCaseRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [billingRecords, setBillingRecords] = useState<BillingRecordItem[]>([]);
  const [platformUsers, setPlatformUsers] = useState<PlatformUserRecord[]>([]);
  const [adminJobs, setAdminJobs] = useState<JobListing[]>([]);
  const [adminApplications, setAdminApplications] = useState<ApplicationRecord[]>([]);
  const [adminBillingRecords, setAdminBillingRecords] = useState<BillingRecordItem[]>([]);
  const [adminCompanies, setAdminCompanies] = useState<CompanyProfile[]>([]);

  const isAuthenticated = Boolean(firebaseUser);
  const firebaseUserUid = firebaseUser?.uid || null;
  const firebaseUserRef = useRef<FirebaseUser | null>(firebaseUser);
  useEffect(() => {
    firebaseUserRef.current = firebaseUser;
  }, [firebaseUser]);
  const prevUidRef = useRef<string | null>(null);
  const authMutationInFlightRef = useRef(false);
  const authEventSeqRef = useRef(0);
  const resolvedAccessRef = useRef<{
    uid: string;
    role: 'candidate' | 'employer' | 'admin';
    status: 'Active' | 'Pending Review' | 'Suspended';
  } | null>(null);
  const currentScreenIdRef = useRef<ScreenId>(currentScreenId);
  useEffect(() => {
    currentScreenIdRef.current = currentScreenId;
  }, [currentScreenId]);
  const authReadyRef = useRef({
    hasUser: false,
    isAdmin: false,
    role: 'candidate' as 'candidate' | 'employer' | 'admin',
  });

  const resetDomainState = useCallback((nextUser?: FirebaseUser | null) => {
    setCandidateProfile(createEmptyCandidateProfile(nextUser));
    setCompanyProfile(createEmptyCompanyProfile(nextUser));
    setSkills([]);
    setConfidenceBreakdown(createEmptyBreakdown());
    setPassportRevoked(false);
    setApplications([]);
    setLatestApplication(null);
    setActiveAssessment(null);
    setLatestEvaluation(null);
    setApplicants([]);
    setSelectedCandidate(null);
    setBillingRecords([]);
    setNotifications([]);
    setAdminJobs([]);
    setAdminApplications([]);
    setAdminBillingRecords([]);
    setAdminCompanies([]);
    setPlatformUsers([]);
    setEscalatedCases([]);
    setDraftJob(createInitialDraftJob(''));
  }, []);

  useEffect(() => {
    authReadyRef.current = {
      hasUser: Boolean(firebaseUser),
      isAdmin: isAdminUser,
      role: activeRole,
    };
  }, [firebaseUser, isAdminUser, activeRole]);

  // Firebase Auth listener & strict DB role/access hydration
  useEffect(() => {
    void (async () => {
      try {
        const redirectRes = await completeGoogleRedirectSignIn();
        if (redirectRes) {
          const adminCapable = redirectRes.resolvedRole === 'admin';
          if (prevUidRef.current !== redirectRes.user.uid) {
            prevUidRef.current = redirectRes.user.uid;
            resetDomainState(redirectRes.user);
          }
          resolvedAccessRef.current = {
            uid: redirectRes.user.uid,
            role: redirectRes.resolvedRole,
            status: redirectRes.accountStatus,
          };
          authReadyRef.current = {
            hasUser: true,
            isAdmin: adminCapable,
            role: redirectRes.resolvedRole,
          };
          const targetScreen: ScreenId = adminCapable
            ? 29
            : redirectRes.resolvedRole === 'employer'
            ? 21
            : 8;
          setAccountStatus(redirectRes.accountStatus);
          setIsAdminUser(adminCapable);
          setActiveRole(redirectRes.resolvedRole);
          setResolvedRoleUid(redirectRes.user.uid);
          setFirebaseUser(redirectRes.user);
          setCurrentScreenId(targetScreen);
          setAuthInitialized(true);
        }
      } catch {
        // Redirect result errors are non-fatal; auth state listener continues
      }
    })();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const seq = ++authEventSeqRef.current;

      if (!user) {
        prevUidRef.current = null;
        resolvedAccessRef.current = null;
        authReadyRef.current = {
          hasUser: false,
          isAdmin: false,
          role: 'candidate',
        };
        setIsAdminUser(false);
        setActiveRole('candidate');
        setAccountStatus('Active');
        setResolvedRoleUid(null);
        setFirebaseUser(null);
        resetDomainState(null);
        setAuthInitialized(true);
        return;
      }

      // When a sign-in / registration handler is actively running, let it resolve
      // the authoritative role and commit user + role + destination screen atomically
      // so the UI never flashes the default candidate portal first.
      if (authMutationInFlightRef.current) {
        return;
      }

      try {
        const access = await resolveUserAccessFromFirestore(user);
        if (seq !== authEventSeqRef.current || authMutationInFlightRef.current) {
          return;
        }
        const effectiveRole: 'candidate' | 'employer' | 'admin' = access.role;
        const adminCapable = effectiveRole === 'admin';

        if (prevUidRef.current !== user.uid) {
          prevUidRef.current = user.uid;
          resetDomainState(user);
        }

        resolvedAccessRef.current = {
          uid: user.uid,
          role: effectiveRole,
          status: access.status,
        };
        authReadyRef.current = {
          hasUser: true,
          isAdmin: adminCapable,
          role: effectiveRole,
        };
        setIsAdminUser(adminCapable);
        setAccountStatus(access.status);
        setActiveRole(effectiveRole);
        setResolvedRoleUid(user.uid);
        setFirebaseUser(user);
        setAuthInitialized(true);

        if (effectiveRole === 'candidate') {
          const remoteWorkspace = await loadCandidateWorkspaceFromFirestore(user);
          if (seq !== authEventSeqRef.current) return;
          if (remoteWorkspace?.profile) {
            const base = createEmptyCandidateProfile(user);
            setCandidateProfile({
              ...base,
              ...remoteWorkspace.profile,
              education: {
                ...base.education,
                ...(remoteWorkspace.profile.education || {}),
              },
            });
          } else {
            setCandidateProfile(createEmptyCandidateProfile(user));
          }
          setSkills(remoteWorkspace?.skills || []);
          setConfidenceBreakdown(remoteWorkspace?.breakdown || createEmptyBreakdown());
        } else if (effectiveRole === 'employer') {
          const remoteCompany = await loadCompanyProfileFromFirestore(user);
          if (seq !== authEventSeqRef.current) return;
          if (remoteCompany) {
            setCompanyProfile(remoteCompany);
            setDraftJob((prev) => ({ ...prev, company: remoteCompany.companyName }));
          } else {
            setCompanyProfile(createEmptyCompanyProfile(user));
          }
        }
      } catch {
        if (seq !== authEventSeqRef.current || authMutationInFlightRef.current) {
          return;
        }
        setResolvedRoleUid(user.uid);
        setFirebaseUser(user);
        setAuthInitialized(true);
      }
    });

    return () => unsubscribe();
  }, [resetDomainState]);

  // Route Guard: protect authenticated & strictly role-isolated portals
  useEffect(() => {
    if (!authInitialized) return;
    if (firebaseUser && resolvedRoleUid !== firebaseUser.uid) return;
    if (!isAuthenticated && !PUBLIC_SCREENS.includes(currentScreenId)) {
      setCurrentScreenId(2);
      return;
    }
    if (isAuthenticated && (currentScreenId === 2 || currentScreenId === 3)) {
      setCurrentScreenId(
        activeRole === 'admin' ? 29 : activeRole === 'employer' ? 21 : 8
      );
      return;
    }
    if (isAuthenticated) {
      if (
        activeRole === 'candidate' &&
        ((currentScreenId >= 20 && currentScreenId <= 26) ||
          currentScreenId === 28 ||
          currentScreenId >= 29)
      ) {
        setCurrentScreenId(8);
        return;
      }
      if (
        activeRole === 'employer' &&
        ((currentScreenId >= 5 && currentScreenId <= 19) || currentScreenId >= 29)
      ) {
        setCurrentScreenId(21);
        return;
      }
      if (
        activeRole === 'admin' &&
        currentScreenId >= 5 &&
        currentScreenId <= 28 &&
        currentScreenId !== 27
      ) {
        setCurrentScreenId(29);
        return;
      }
    }
  }, [authInitialized, isAuthenticated, firebaseUser, resolvedRoleUid, currentScreenId, activeRole]);

  // Account access + notifications listeners keyed strictly on stable UID
  useEffect(() => {
    const userObj = firebaseUserRef.current;
    if (!firebaseUserUid || !userObj) return;

    const unsubAccess = subscribeUserAccountAccess(userObj, (access) => {
      setAccountStatus(access.status);
      const adminCapable = access.role === 'admin';
      setIsAdminUser(adminCapable);
      resolvedAccessRef.current = {
        uid: firebaseUserUid,
        role: access.role,
        status: access.status,
      };
      authReadyRef.current.isAdmin = adminCapable;
      authReadyRef.current.role = access.role;
      setActiveRole(access.role);
    });

    const unsubNotifs = subscribeNotifications(firebaseUserUid, (items) => {
      setNotifications(items);
    });

    return () => {
      unsubAccess();
      unsubNotifs();
    };
  }, [firebaseUserUid]);

  // Role-scoped real-time Firestore onSnapshot listeners
  useEffect(() => {
    if (!firebaseUserUid) return;

    const unsubscribers: Array<() => void> = [];

    // 1. Live Jobs Marketplace (for Candidate discovery & Employer own-job sync)
    if (activeRole === 'candidate' || activeRole === 'employer') {
      unsubscribers.push(
        subscribeJobs((remoteJobs) => {
          if (remoteJobs.length > 0) {
            setJobs((prev) => {
              const seen = new Set(remoteJobs.map((j) => j.id));
              return [...remoteJobs, ...prev.filter((j) => !seen.has(j.id))];
            });
          }
        })
      );
    }

    // 2. Live Candidate Applications (strictly own applications where ownerId == uid)
    if (activeRole === 'candidate') {
      unsubscribers.push(
        subscribeUserApplications(firebaseUserUid, (remoteApps) => {
          setApplications(remoteApps);
          setLatestApplication(remoteApps[0] || null);
        })
      );
    }

    // 3. Approved Employer real-time applicant pipeline & billing ledger (strictly own records)
    if (activeRole === 'employer' && accountStatus === 'Active') {
      unsubscribers.push(
        subscribeEmployerApplications(firebaseUserUid, (empApps) => {
          const liveApplicants = empApps.map(mapApplicationToApplicantRow);
          setApplicants(liveApplicants);
          setSelectedCandidate((curr) => {
            if (liveApplicants.length === 0) return null;
            const updated = curr ? liveApplicants.find((a) => a.id === curr.id) : undefined;
            return updated || liveApplicants[0];
          });
        })
      );

      unsubscribers.push(
        subscribeBillingRecords(firebaseUserUid, (records) => {
          setBillingRecords(records);
        })
      );
    }

    // 4. Admin real-time Platform Overview, Access Control Directory, Jobs, Applications & Rules
    if (activeRole === 'admin') {
      unsubscribers.push(
        subscribeAssessmentRules((remoteRules) => {
          if (remoteRules.length > 0) {
            setAssessmentRules(remoteRules);
          }
        })
      );

      unsubscribers.push(
        subscribeEscalatedCases((remoteCases) => {
          setEscalatedCases(remoteCases);
        })
      );

      unsubscribers.push(
        subscribeAdminUsersDirectory((remoteUsers) => {
          setPlatformUsers(remoteUsers);
        })
      );

      unsubscribers.push(
        subscribeAdminAllJobs((allJobs) => {
          setAdminJobs(allJobs);
        })
      );

      unsubscribers.push(
        subscribeAdminAllApplications((allApps) => {
          setAdminApplications(allApps);
        })
      );

      unsubscribers.push(
        subscribeAdminAllBillingRecords((allRecords) => {
          setAdminBillingRecords(allRecords);
        })
      );

      unsubscribers.push(
        subscribeAdminAllCompanies((allCompanies) => {
          setAdminCompanies(allCompanies);
        })
      );
    }

    return () => {
      unsubscribers.forEach((fn) => fn());
    };
  }, [firebaseUserUid, activeRole, accountStatus]);

  // Navigation handler with strict single-role enforcement
  const handleNavigate = useCallback((id: ScreenId) => {
    const authedNow = authReadyRef.current.hasUser;
    const dbRoleNow = authReadyRef.current.role;

    if (!authedNow && !PUBLIC_SCREENS.includes(id)) {
      setCurrentScreenId(2);
      return;
    }

    if (authedNow) {
      if (
        dbRoleNow === 'candidate' &&
        currentScreenIdRef.current === 13 &&
        id !== 14
      ) {
        return;
      }
      if (
        dbRoleNow === 'candidate' &&
        ((id >= 20 && id <= 26) || id === 28 || id >= 29)
      ) {
        return;
      }
      if (dbRoleNow === 'employer' && ((id >= 5 && id <= 19) || id >= 29)) {
        return;
      }
      if (dbRoleNow === 'admin' && id >= 5 && id <= 28 && id !== 27) {
        return;
      }
    } else if (id >= 29) {
      return;
    }

    setCurrentScreenId(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Real Auth Handlers
  const handleSignInGoogle = async (role: 'candidate' | 'employer') => {
    authMutationInFlightRef.current = true;
    try {
      const res = await signInWithGoogleAccount(role);
      const adminCapable = res.resolvedRole === 'admin';
      if (prevUidRef.current !== res.user.uid) {
        prevUidRef.current = res.user.uid;
        resetDomainState(res.user);
      }
      resolvedAccessRef.current = {
        uid: res.user.uid,
        role: res.resolvedRole,
        status: res.accountStatus,
      };
      authReadyRef.current = {
        hasUser: true,
        isAdmin: adminCapable,
        role: res.resolvedRole,
      };
      const targetScreen: ScreenId = adminCapable
        ? 29
        : res.resolvedRole === 'employer'
        ? 21
        : 8;
      setAccountStatus(res.accountStatus);
      setIsAdminUser(adminCapable);
      setActiveRole(res.resolvedRole);
      setResolvedRoleUid(res.user.uid);
      setFirebaseUser(res.user);
      setCurrentScreenId(targetScreen);
      setAuthInitialized(true);
      return res;
    } finally {
      authMutationInFlightRef.current = false;
    }
  };

  const handleSignInEmailPassword = async (email: string, password: string) => {
    authMutationInFlightRef.current = true;
    try {
      const res = await signInWithEmailPasswordAccount(email, password);
      const adminCapable = res.resolvedRole === 'admin';
      if (prevUidRef.current !== res.user.uid) {
        prevUidRef.current = res.user.uid;
        resetDomainState(res.user);
      }
      resolvedAccessRef.current = {
        uid: res.user.uid,
        role: res.resolvedRole,
        status: res.accountStatus,
      };
      authReadyRef.current = {
        hasUser: true,
        isAdmin: adminCapable,
        role: res.resolvedRole,
      };
      const targetScreen: ScreenId = adminCapable
        ? 29
        : res.resolvedRole === 'employer'
        ? 21
        : 8;
      setAccountStatus(res.accountStatus);
      setIsAdminUser(adminCapable);
      setActiveRole(res.resolvedRole);
      setResolvedRoleUid(res.user.uid);
      setFirebaseUser(res.user);
      setCurrentScreenId(targetScreen);
      setAuthInitialized(true);
      return res;
    } finally {
      authMutationInFlightRef.current = false;
    }
  };

  const handleRegisterEmailPassword = async (payload: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    role: 'candidate' | 'employer';
  }) => {
    authMutationInFlightRef.current = true;
    try {
      const user = await registerWithEmailPasswordAccount(payload);
      if (prevUidRef.current !== user.uid) {
        prevUidRef.current = user.uid;
        resetDomainState(user);
      }
      const nextStatus: 'Active' | 'Pending Review' =
        payload.role === 'employer' ? 'Pending Review' : 'Active';
      resolvedAccessRef.current = {
        uid: user.uid,
        role: payload.role,
        status: nextStatus,
      };
      authReadyRef.current = {
        hasUser: true,
        isAdmin: false,
        role: payload.role,
      };
      setAccountStatus(nextStatus);
      setIsAdminUser(false);
      setActiveRole(payload.role);
      setResolvedRoleUid(user.uid);
      setFirebaseUser(user);
      setAuthInitialized(true);
      return user;
    } finally {
      authMutationInFlightRef.current = false;
    }
  };

  const handleCompleteSignIn = async (
    user: FirebaseUser,
    role: 'candidate' | 'employer' | 'admin',
    targetScreen?: ScreenId
  ) => {
    let resolvedAccess =
      resolvedAccessRef.current && resolvedAccessRef.current.uid === user.uid
        ? {
            role: resolvedAccessRef.current.role,
            status: resolvedAccessRef.current.status,
          }
        : null;

    if (!resolvedAccess) {
      resolvedAccess = { role, status: accountStatus };
      try {
        resolvedAccess = await resolveUserAccessFromFirestore(user);
      } catch {
        // Fallback to provided role if doc isn't readable yet
      }
    }

    const effectiveRole: 'candidate' | 'employer' | 'admin' = resolvedAccess.role;
    const adminCapable = effectiveRole === 'admin';

    resolvedAccessRef.current = {
      uid: user.uid,
      role: effectiveRole,
      status: resolvedAccess.status,
    };
    authReadyRef.current = {
      hasUser: true,
      isAdmin: adminCapable,
      role: effectiveRole,
    };
    setAccountStatus(resolvedAccess.status);
    setActiveRole(effectiveRole);
    setIsAdminUser(adminCapable);
    setResolvedRoleUid(user.uid);
    setFirebaseUser(user);
    setAuthInitialized(true);

    let nextScreen: ScreenId = adminCapable ? 29 : effectiveRole === 'employer' ? 21 : 8;
    if (targetScreen) {
      if (adminCapable && targetScreen >= 29 && targetScreen <= 34) {
        nextScreen = targetScreen;
      } else if (effectiveRole === 'employer' && targetScreen >= 20 && targetScreen <= 28) {
        nextScreen = targetScreen;
      } else if (effectiveRole === 'candidate' && targetScreen >= 5 && targetScreen <= 19) {
        nextScreen = targetScreen;
      }
    }

    setCurrentScreenId(nextScreen);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Non-blocking background sync so navigation feels instant
    void markUserOtpVerifiedInFirestore(user).catch(() => {});

    if (effectiveRole === 'candidate') {
      void loadCandidateWorkspaceFromFirestore(user)
        .then((remoteWorkspace) => {
          if (remoteWorkspace?.profile) {
            const base = createEmptyCandidateProfile(user);
            setCandidateProfile({
              ...base,
              ...remoteWorkspace.profile,
              education: {
                ...base.education,
                ...(remoteWorkspace.profile.education || {}),
              },
            });
            setSkills(remoteWorkspace.skills || []);
            setConfidenceBreakdown(remoteWorkspace.breakdown || createEmptyBreakdown());
          } else {
            const nextProfile: CandidateProfile = {
              ...createEmptyCandidateProfile(user),
              passportId: `CP-PK-2026-${user.uid.slice(0, 6).toUpperCase()}`,
            };
            setCandidateProfile(nextProfile);
            void saveCandidateWorkspaceToFirestore(user, nextProfile, [], createEmptyBreakdown()).catch(
              () => {}
            );
          }
        })
        .catch(() => {});
    } else if (effectiveRole === 'employer') {
      void loadCompanyProfileFromFirestore(user)
        .then((remoteCompany) => {
          if (remoteCompany) {
            setCompanyProfile(remoteCompany);
            setDraftJob((prev) => ({ ...prev, company: remoteCompany.companyName }));
          } else {
            setCompanyProfile(createEmptyCompanyProfile(user));
          }
        })
        .catch(() => {});
    }
  };

  const handleSignOut = async () => {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
    }
    prevUidRef.current = null;
    resolvedAccessRef.current = null;
    authReadyRef.current = {
      hasUser: false,
      isAdmin: false,
      role: 'candidate',
    };
    setIsAdminUser(false);
    setActiveRole('candidate');
    setAccountStatus('Active');
    setResolvedRoleUid(null);
    resetDomainState(null);
    await signOutAccount();
    setFirebaseUser(null);
    setCurrentScreenId(1);
  };

  // Workspace Persistence Handler
  const handleSaveWorkspace = async (
    profileOverride?: CandidateProfile,
    skillsOverride?: SkillItem[],
    breakdownOverride?: ConfidenceBreakdown
  ) => {
    const prof = profileOverride || candidateProfile;
    const skList = skillsOverride || skills;
    const bd = breakdownOverride || confidenceBreakdown;
    if (firebaseUser) {
      await saveCandidateWorkspaceToFirestore(firebaseUser, prof, skList, bd);
    }
  };

  // Toggle Passport Revocation
  const handleTogglePassportRevoked = async (revoked: boolean) => {
    setPassportRevoked(revoked);
    if (firebaseUser) {
      const passportId =
        candidateProfile.passportId || `CP-PK-2026-${firebaseUser.uid.slice(0, 6).toUpperCase()}`;
      await upsertPassportToFirestore(firebaseUser, passportId, candidateProfile, skills, revoked);
    }
  };

  // Company Profile Persistence
  const handleSaveCompanyProfile = async (nextCompany: CompanyProfile) => {
    setCompanyProfile(nextCompany);
    setDraftJob((prev) => ({ ...prev, company: nextCompany.companyName }));
    if (firebaseUser) {
      await saveCompanyProfileToFirestore(firebaseUser, nextCompany);
    }
  };

  // Job Application Handler + Real-time Employer Notification
  const handleApplyJob = async (job: JobListing) => {
    const existing = applications.find(
      (a) => a.jobId === job.id && (!firebaseUser || a.ownerId === firebaseUser.uid)
    );
    if (existing) {
      setLatestApplication(existing);
      return;
    }

    const newApp: ApplicationRecord = {
      id: `APP-${Date.now().toString().slice(-6)}`,
      ownerId: firebaseUser?.uid,
      employerOwnerId: job.ownerId,
      jobId: job.id,
      jobTitle: job.title,
      company: job.company,
      candidateName: candidateProfile.fullName,
      appliedDate: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
      status: 'Assessment Pending',
      confidenceScore: candidateProfile.confidenceScore,
    };

    setApplications((prev) => [newApp, ...prev]);
    setLatestApplication(newApp);
    if (activeAssessment && activeAssessment.jobId !== job.id) {
      setActiveAssessment(null);
    }
    setJobs((prev) =>
      prev.map((j) => (j.id === job.id ? { ...j, applicantsCount: j.applicantsCount + 1 } : j))
    );

    if (firebaseUser) {
      await saveApplicationToFirestore(firebaseUser, newApp, false);
      if (job.ownerId) {
        await createNotificationToFirestore(firebaseUser.uid, {
          recipientId: job.ownerId,
          title: 'New Application Received',
          description: `${candidateProfile.fullName} applied for ${job.title}.`,
          category: 'application',
          targetScreen: 24,
        }).catch(() => {});
      }
    }
  };

  // Assessment AI Evaluation Handler -> Persist Profile, Passport, Application & Employer Notification
  const handleAssessmentEvaluated = async (result: AssessmentEvaluationResult) => {
    setLatestEvaluation(result);

    const competencyTargets =
      result.competencyScores && result.competencyScores.length > 0
        ? result.competencyScores.map((cs) => ({
            name: cs.competency,
            score: Math.max(0, Math.min(100, Math.round(cs.score))),
            notes: cs.reason || result.evaluationSummary,
          }))
        : [
            {
              name: result.skillTested,
              score: Math.max(0, Math.min(100, Math.round(result.overallScore))),
              notes: result.evaluationSummary,
            },
          ];

    const toConfidenceLabel = (score: number): SkillItem['confidence'] =>
      score >= 75 ? 'High' : score >= 50 ? 'Medium' : 'Low';

    let updatedSkills: SkillItem[] = skills.map((s) => {
      const sLower = s.name.toLowerCase();
      const hit = competencyTargets.find(
        (t) =>
          sLower.includes(t.name.toLowerCase()) ||
          t.name.toLowerCase().includes(sLower)
      );
      if (!hit) return s;
      return {
        ...s,
        status: hit.score >= 70 ? 'VERIFIED' : 'TESTED',
        score: hit.score,
        confidence: toConfidenceLabel(hit.score),
        evidenceSource: `AI Practical Assessment #${result.taskId}`,
        verifiedAt: result.evaluatedAt,
        verifiedNotes: hit.notes,
      };
    });

    const newSkillsToAdd: SkillItem[] = [];
    for (const target of competencyTargets) {
      const tLower = target.name.toLowerCase();
      const alreadyPresent = updatedSkills.some(
        (s) => s.name.toLowerCase().includes(tLower) || tLower.includes(s.name.toLowerCase())
      );
      if (!alreadyPresent && target.name.trim()) {
        newSkillsToAdd.push({
          id: `sk-${Date.now()}-${newSkillsToAdd.length}`,
          name: target.name,
          category: 'general',
          status: target.score >= 70 ? 'VERIFIED' : 'TESTED',
          confidence: toConfidenceLabel(target.score),
          score: target.score,
          evidenceSource: `AI Practical Assessment #${result.taskId}`,
          verifiedAt: result.evaluatedAt,
          verifiedNotes: target.notes,
        });
      }
    }
    if (newSkillsToAdd.length > 0) {
      updatedSkills = [...newSkillsToAdd, ...updatedSkills];
    }

    setSkills(updatedSkills);

    const nextBreakdown: ConfidenceBreakdown = {
      skillAssessment: Math.max(
        0,
        Math.min(30, Math.round((result.dimensions.technicalSkill / 100) * 30))
      ),
      problemSolving: Math.max(
        0,
        Math.min(25, Math.round((result.dimensions.problemSolving / 100) * 25))
      ),
      practicalApplication: Math.max(
        0,
        Math.min(20, Math.round((result.dimensions.practicalApplication / 100) * 20))
      ),
      cvEvidence: Math.max(
        0,
        Math.min(
          15,
          Math.round(
            updatedSkills.length * 1.5 +
              (candidateProfile.extractedProjects?.length || 0) * 2
          )
        )
      ),
      skillConsistency: Math.max(
        0,
        Math.min(10, Math.round((result.dimensions.consistencyEdgeCases / 100) * 10))
      ),
    };

    const nextConfidenceScore = Math.min(
      100,
      nextBreakdown.skillAssessment +
        nextBreakdown.problemSolving +
        nextBreakdown.practicalApplication +
        nextBreakdown.cvEvidence +
        nextBreakdown.skillConsistency
    );
    const verifiedCount = updatedSkills.filter((s) => s.status === 'VERIFIED').length;

    const updatedProfile: CandidateProfile = {
      ...candidateProfile,
      confidenceScore: nextConfidenceScore,
      verifiedCount,
      passportId:
        candidateProfile.passportId ||
        (firebaseUser ? `CP-PK-2026-${firebaseUser.uid.slice(0, 6).toUpperCase()}` : undefined),
    };

    setConfidenceBreakdown(nextBreakdown);
    setCandidateProfile(updatedProfile);

    const existingForJob = applications.find(
      (a) => a.jobId === selectedJob.id && (!firebaseUser || a.ownerId === firebaseUser.uid)
    );

    const appToSave: ApplicationRecord = {
      id:
        existingForJob?.id ||
        `APP-${selectedJob.id.toUpperCase()}-${Date.now().toString().slice(-4)}`,
      ownerId: firebaseUser?.uid,
      employerOwnerId: selectedJob.ownerId || existingForJob?.employerOwnerId,
      jobId: selectedJob.id,
      jobTitle: selectedJob.title,
      company: selectedJob.company,
      candidateName: updatedProfile.fullName,
      appliedDate:
        existingForJob?.appliedDate ||
        new Date().toLocaleDateString('en-GB', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }),
      status: 'Assessment Completed',
      ...(result.assessmentId ? { assessmentId: result.assessmentId } : {}),
      ...(result.submissionId ? { submissionId: result.submissionId } : {}),
      ...(result.evaluationId ? { evaluationId: result.evaluationId } : {}),
      ...(result.evaluationSource ? { evaluationSource: result.evaluationSource } : {}),
      assessmentScore: result.overallScore,
      confidenceScore: nextConfidenceScore,
      submittedCode: result.submittedCode,
      evaluationSummary: result.evaluationSummary,
      breakdown: nextBreakdown,
      verifiedSkillsSnapshot: updatedSkills
        .filter((s) => s.status === 'VERIFIED' || s.status === 'TESTED')
        .map((s) => ({ name: s.name, score: s.score }))
        .slice(0, 10),
    };

    setLatestApplication(appToSave);
    setApplications((prev) => {
      const idx = prev.findIndex(
        (a) => a.jobId === selectedJob.id || a.id === appToSave.id
      );
      if (idx >= 0) {
        const clone = [...prev];
        clone[idx] = { ...clone[idx], ...appToSave };
        return clone;
      }
      return [appToSave, ...prev];
    });

    if (firebaseUser) {
      await saveCandidateWorkspaceToFirestore(
        firebaseUser,
        updatedProfile,
        updatedSkills,
        nextBreakdown
      );
      await saveApplicationToFirestore(firebaseUser, appToSave, Boolean(existingForJob));
      const employerOwnerId = selectedJob.ownerId || existingForJob?.employerOwnerId;
      if (!result.employerNotified) {
        await createNotificationToFirestore(firebaseUser.uid, {
          recipientId: employerOwnerId || firebaseUser.uid,
          title: employerOwnerId ? 'Assessment Graded — New Result' : 'Assessment Completed',
          description: `${updatedProfile.fullName} scored ${result.overallScore}% on ${selectedJob.title} (Confidence ${nextConfidenceScore}/100). Graded on the spot.`,
          category: 'assessment',
          targetScreen: employerOwnerId ? 26 : 14,
        }).catch(() => {});
      }
    }
  };

  // Employer Hiring Decision Handler + Real-time Candidate Notification
  const handleEmployerDecision = async (
    candidate: ApplicantCandidate,
    decision: 'Shortlisted' | 'Interview Scheduled' | 'Hired' | 'Rejected' | 'Under HR Review',
    interviewDetails?: string
  ) => {
    const mappedUiStatus: ApplicantCandidate['status'] =
      decision === 'Under HR Review' ? 'Under Review' : decision;

    setApplicants((prev) =>
      prev.map((a) =>
        a.id === candidate.id ? { ...a, status: mappedUiStatus } : a
      )
    );
    setSelectedCandidate((prev) =>
      prev && prev.id === candidate.id ? { ...prev, status: mappedUiStatus } : prev
    );

    setApplications((prev) =>
      prev.map((app) =>
        app.id === (candidate.applicationId || candidate.id)
          ? {
              ...app,
              status: decision as ApplicationStatus,
              ...(interviewDetails ? { interviewDetails } : {}),
            }
          : app
      )
    );

    if (firebaseUser && candidate.applicationId) {
      await updateApplicationHiringDecisionToFirestore(
        candidate.applicationId,
        decision as ApplicationStatus,
        interviewDetails
      );
      if (candidate.ownerId) {
        await createNotificationToFirestore(firebaseUser.uid, {
          recipientId: candidate.ownerId,
          title: `Application Status: ${decision}`,
          description: interviewDetails
            ? `${companyProfile.companyName} updated your application: ${decision} (${interviewDetails})`
            : `${companyProfile.companyName} updated your application status to ${decision}.`,
          category: 'hiring',
          targetScreen: 19,
        }).catch(() => {});
      }
    }
  };

  // Publish New Job Vacancy
  const handlePublishJob = async (draft: DraftJobVacancy) => {
    const newJob: JobListing = {
      id: `job-${Date.now()}`,
      ownerId: firebaseUser?.uid,
      title: draft.title,
      company: draft.company || companyProfile.companyName,
      location: draft.location,
      type: draft.type || 'Full-time',
      salaryRange: draft.salaryRange,
      department: draft.department,
      ...(draft.industry ? { industry: draft.industry } : {}),
      description: draft.description,
      requiredSkills: draft.analyzedSkills.map((s) => ({
        name: s.name,
        priority: s.importance === 'Low' ? 'Medium' : s.importance,
        rationale: s.rationale,
      })),
      responsibilities: draft.responsibilities,
      qualifications: [draft.education, draft.minExperience, ...draft.qualifications].slice(0, 4),
      assessmentDurationMinutes: draft.assessmentDurationMinutes || 35,
      applicantsCount: 0,
      postedDate: 'Just now',
      status: 'Open',
    };

    setJobs((prev) => [newJob, ...prev]);
    setSelectedJob(newJob);

    if (firebaseUser) {
      await saveJobToFirestore(firebaseUser, newJob);
    }
  };

  // Billing & Credits Recording Handler
  const handleRecordBilling = async (payload: {
    planTier: 'basic' | 'pro' | 'enterprise';
    paymentMethod: 'jazzcash' | 'easypaisa' | 'card';
    amountPkr: number;
    creditsAdded: number;
    referenceCode: string;
  }): Promise<BillingRecordItem> => {
    const nextCredits = companyProfile.creditsRemaining + payload.creditsAdded;
    const nextMonthlyLimit =
      payload.planTier === 'enterprise' ? 1000 : payload.planTier === 'pro' ? 250 : 50;
    const safeCompanyNameRaw = (
      companyProfile.companyName ||
      firebaseUser?.displayName ||
      'Subscribed Company'
    ).trim();
    const safeCompanyName =
      safeCompanyNameRaw.length >= 2 ? safeCompanyNameRaw : 'Subscribed Company';

    const cleanRef = payload.referenceCode.trim();
    const safeRef =
      cleanRef.length >= 4
        ? cleanRef.slice(0, 80)
        : `${payload.paymentMethod.toUpperCase()}-${Date.now().toString().slice(-6)}`;

    const updatedCompany: CompanyProfile = {
      ...companyProfile,
      companyName: safeCompanyName,
      planTier: payload.planTier,
      creditsRemaining: nextCredits,
      monthlyCreditsLimit: Math.max(nextMonthlyLimit, nextCredits),
    };
    setCompanyProfile(updatedCompany);

    let recordId = `bill-${Date.now()}`;
    if (firebaseUser) {
      await saveCompanyProfileToFirestore(firebaseUser, updatedCompany);
      recordId = await recordBillingTransactionToFirestore(firebaseUser, {
        companyName: safeCompanyName,
        planTier: payload.planTier,
        amountPkr: payload.amountPkr,
        creditsAdded: payload.creditsAdded,
        paymentMethod: payload.paymentMethod,
        referenceCode: safeRef,
        status: 'Recorded (Manual/Simulated)',
      });
    }

    return {
      id: recordId,
      ownerId: firebaseUser?.uid,
      companyName: safeCompanyName,
      planTier: payload.planTier,
      amountPkr: payload.amountPkr,
      creditsAdded: payload.creditsAdded,
      paymentMethod: payload.paymentMethod,
      referenceCode: safeRef,
      status: 'Recorded (Manual/Simulated)',
      createdAtLabel: new Date().toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      createdAtMs: Date.now(),
    };
  };

  // Admin Rule Add
  const handleAddRule = async (rule: AssessmentRuleRecord) => {
    setAssessmentRules((prev) => [rule, ...prev]);
    if (firebaseUser && isAdminUser) {
      await saveAssessmentRuleToFirestore(firebaseUser, rule);
    }
  };

  // Admin Escalated Case Resolve
  const handleResolveCase = async (
    id: string,
    action: 'Approved' | 'Interview Requested'
  ) => {
    let resolvedItem: EscalatedCaseRecord | undefined;
    setEscalatedCases((prev) =>
      prev.map((c) => {
        if (c.id === id) {
          resolvedItem = { ...c, status: action, resolvedBy: firebaseUser?.email || 'Admin' };
          return resolvedItem;
        }
        return c;
      })
    );

    if (resolvedItem && firebaseUser && isAdminUser) {
      await saveEscalatedCaseResolutionToFirestore(firebaseUser, resolvedItem);
    }
  };

  // Admin User Status Update
  const handleToggleUserStatusByAdmin = async (
    uid: string,
    nextStatus: 'Active' | 'Suspended' | 'Pending Review'
  ) => {
    setPlatformUsers((prev) =>
      prev.map((u) => (u.uid === uid ? { ...u, status: nextStatus } : u))
    );
    if (firebaseUser && isAdminUser) {
      await updateUserStatusByAdmin(uid, nextStatus);
    }
  };

  // Admin Role & Company Login Access Update (Screen 33)
  const handleUpdateUserRoleAndStatusByAdmin = async (
    uid: string,
    nextRole: 'candidate' | 'employer' | 'admin',
    nextStatus: 'Active' | 'Suspended' | 'Pending Review'
  ) => {
    if (!firebaseUser || !isAdminUser) return;
    setPlatformUsers((prev) =>
      prev.map((u) => (u.uid === uid ? { ...u, role: nextRole, status: nextStatus } : u))
    );
    await updateUserRoleAndStatusByAdmin(firebaseUser, uid, nextRole, nextStatus);
    await createNotificationToFirestore(firebaseUser.uid, {
      recipientId: uid,
      title:
        nextRole === 'employer' && nextStatus === 'Active'
          ? 'Company Login Access Approved'
          : 'Account Role & Access Updated',
      description:
        nextRole === 'employer' && nextStatus === 'Active'
          ? 'An administrator has approved your Enterprise company login access. Your HR workspace is now unlocked.'
          : `Your database role is set to ${nextRole} (${nextStatus}).`,
      category: 'verification',
      targetScreen: nextRole === 'admin' ? 29 : nextRole === 'employer' ? 21 : 8,
    }).catch(() => {});
  };

  const handleProvisionUserByAdmin = async (payload: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
    role: 'candidate' | 'employer' | 'admin';
    status?: 'Active' | 'Pending Review';
  }) => {
    if (!firebaseUser || !isAdminUser) {
      throw new Error('Only signed-in administrators can provision accounts.');
    }
    return provisionUserAccountByAdmin(firebaseUser, payload);
  };

  // Notification Actions
  const handleMarkNotificationRead = async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, unread: false } : n)));
    if (firebaseUser) {
      await markNotificationReadToFirestore(id).catch(() => {});
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    const unreadIds = notifications.filter((n) => n.unread).map((n) => n.id);
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    if (firebaseUser) {
      await Promise.all(
        unreadIds.map((id) => markNotificationReadToFirestore(id).catch(() => {}))
      );
    }
  };

  // Merge adminCompanies into platformUsers in-memory (eliminates N+1 Firestore reads)
  const enrichedPlatformUsers = useMemo(() => {
    if (adminCompanies.length === 0) return platformUsers;
    const companyByOwner = new Map<string, CompanyProfile>();
    adminCompanies.forEach((c) => {
      if (c.ownerId) companyByOwner.set(c.ownerId, c);
    });
    return platformUsers.map((u) => {
      const comp = companyByOwner.get(u.uid);
      if (!comp) return u;
      return {
        ...u,
        companyName: comp.companyName || u.companyName,
        industry: comp.industry || u.industry,
        planTier: comp.planTier || u.planTier,
      };
    });
  }, [platformUsers, adminCompanies]);

  const pendingReviewsCount = useMemo(
    () => escalatedCases.filter((c) => c.status === 'Review Required').length,
    [escalatedCases]
  );
  const pendingCompanyCount = useMemo(
    () =>
      platformUsers.filter((u) => u.role === 'employer' && u.status === 'Pending Review').length,
    [platformUsers]
  );
  const totalPlatformRevenuePkr = useMemo(
    () => adminBillingRecords.reduce((sum, r) => sum + (Number(r.amountPkr) || 0), 0),
    [adminBillingRecords]
  );
  const subscribedCompaniesCount = useMemo(
    () =>
      Math.max(
        adminCompanies.length,
        new Set(adminBillingRecords.map((r) => r.ownerId || r.companyName).filter(Boolean)).size
      ),
    [adminCompanies.length, adminBillingRecords]
  );
  const employerOwnJobs = useMemo(
    () => jobs.filter((j) => firebaseUserUid && j.ownerId === firebaseUserUid),
    [jobs, firebaseUserUid]
  );

  const renderScreenById = () => {
    switch (currentScreenId) {
      case 1:
        return (
          <Screen01SplashScreen
            onNavigate={handleNavigate}
            firebaseUser={firebaseUser}
            activeRole={activeRole}
          />
        );
      case 2:
        return (
          <Screen02Login
            onNavigate={handleNavigate}
            onRoleChange={setActiveRole}
            onSignInGoogle={handleSignInGoogle}
            onSignInEmailPassword={handleSignInEmailPassword}
            onCompleteSignIn={handleCompleteSignIn}
          />
        );
      case 3:
        return (
          <Screen03Register
            onNavigate={handleNavigate}
            onRoleChange={setActiveRole}
            candidateProfile={candidateProfile}
            setCandidateProfile={setCandidateProfile}
            onSignInGoogle={handleSignInGoogle}
            onRegisterEmailPassword={handleRegisterEmailPassword}
            onCompleteSignIn={handleCompleteSignIn}
          />
        );
      case 4:
        return <Screen04ForgotPassword onNavigate={handleNavigate} />;
      case 5:
        return (
          <Screen05CandidateProfileSetup
            onNavigate={handleNavigate}
            candidateProfile={candidateProfile}
            setCandidateProfile={setCandidateProfile}
            skills={skills}
            setSkills={setSkills}
            onSaveProfile={(p, s) => handleSaveWorkspace(p, s)}
          />
        );
      case 6:
        return (
          <Screen06CvUpload
            onNavigate={handleNavigate}
            candidateProfile={candidateProfile}
            setCandidateProfile={setCandidateProfile}
            skills={skills}
            setSkills={setSkills}
            onSaveWorkspace={(p, s) => handleSaveWorkspace(p, s)}
          />
        );
      case 7:
        return (
          <Screen07ExtractedInfoReview
            onNavigate={handleNavigate}
            candidateProfile={candidateProfile}
            skills={skills}
            setSkills={setSkills}
            onConfirmReview={() => handleSaveWorkspace()}
          />
        );
      case 8:
        return (
          <Screen08CandidateDashboard
            onNavigate={handleNavigate}
            candidateProfile={candidateProfile}
            skills={skills}
            applications={applications}
            confidenceBreakdown={confidenceBreakdown}
          />
        );
      case 9:
        return (
          <Screen09JobListings
            onNavigate={handleNavigate}
            jobs={jobs}
            onSelectJob={setSelectedJob}
            applicationsCount={applications.length}
          />
        );
      case 10:
        return (
          <Screen10JobDetails
            onNavigate={handleNavigate}
            selectedJob={selectedJob}
            onApplyJob={handleApplyJob}
            alreadyApplied={applications.some(
              (a) =>
                a.jobId === selectedJob.id &&
                (!firebaseUser || a.ownerId === firebaseUser.uid)
            )}
          />
        );
      case 11:
        return (
          <Screen11ApplicationSubmitted
            onNavigate={handleNavigate}
            selectedJob={selectedJob}
            latestApplication={latestApplication}
          />
        );
      case 12:
        return (
          <Screen12AssessmentInstructions
            onNavigate={handleNavigate}
            selectedJob={selectedJob}
            activeAssessment={activeAssessment}
            onAssessmentReady={setActiveAssessment}
          />
        );
      case 13:
        return (
          <Screen13AssessmentScreen
            onNavigate={handleNavigate}
            candidateProfile={candidateProfile}
            selectedJob={selectedJob}
            candidateUid={firebaseUser?.uid}
            activeAssessment={activeAssessment}
            onAssessmentReady={setActiveAssessment}
            onAssessmentEvaluated={handleAssessmentEvaluated}
            onSignOut={handleSignOut}
          />
        );
      case 14:
        return (
          <Screen14AssessmentResult
            onNavigate={handleNavigate}
            latestEvaluation={latestEvaluation}
            candidateProfile={candidateProfile}
            confidenceBreakdown={confidenceBreakdown}
          />
        );
      case 15:
        return (
          <Screen15SkillVerificationSummary
            onNavigate={handleNavigate}
            skills={skills}
          />
        );
      case 16:
        return (
          <Screen16CandidateConfidenceScore
            onNavigate={handleNavigate}
            candidateProfile={candidateProfile}
            confidenceBreakdown={confidenceBreakdown}
            latestEvaluation={latestEvaluation}
          />
        );
      case 17:
        return (
          <Screen17CompetiaPassport
            onNavigate={handleNavigate}
            candidateProfile={candidateProfile}
            skills={skills}
            latestEvaluation={latestEvaluation}
            passportRevoked={passportRevoked}
            onToggleRevoke={handleTogglePassportRevoked}
          />
        );
      case 18:
        return (
          <Screen18SkillHistory
            onNavigate={handleNavigate}
            skills={skills}
            candidateProfile={candidateProfile}
          />
        );
      case 19:
        return (
          <Screen19MyApplications
            onNavigate={handleNavigate}
            applications={applications}
            onStartAssessment={(app) => {
              const matchedJob = jobs.find((j) => j.id === app.jobId);
              if (matchedJob) {
                setSelectedJob(matchedJob);
                if (activeAssessment && activeAssessment.jobId !== matchedJob.id) {
                  setActiveAssessment(null);
                }
              }
              setLatestApplication(app);
              handleNavigate(12);
            }}
          />
        );
      case 20:
        return (
          <Screen20CompanyProfileSetup
            onNavigate={handleNavigate}
            onRoleChange={setActiveRole}
            companyProfile={companyProfile}
            onSaveCompanyProfile={handleSaveCompanyProfile}
          />
        );
      case 21:
        return (
          <Screen21EmployerDashboard
            onNavigate={handleNavigate}
            jobs={employerOwnJobs}
            applicants={applicants}
            companyProfile={companyProfile}
            onSelectCandidate={setSelectedCandidate}
            notifications={notifications}
          />
        );
      case 22:
        return (
          <Screen22CreateJobVacancy
            onNavigate={handleNavigate}
            draftJob={draftJob}
            setDraftJob={setDraftJob}
          />
        );
      case 23:
        return (
          <Screen23JobRequirementsReview
            onNavigate={handleNavigate}
            draftJob={draftJob}
            setDraftJob={setDraftJob}
            onPublishJob={handlePublishJob}
          />
        );
      case 24:
        return (
          <Screen24ApplicantsList
            onNavigate={handleNavigate}
            applicants={applicants}
            onSelectCandidate={setSelectedCandidate}
            onEmployerDecision={handleEmployerDecision}
          />
        );
      case 25:
        return (
          <Screen25CandidateComparisonTable
            onNavigate={handleNavigate}
            applicants={applicants}
            onSelectCandidate={setSelectedCandidate}
          />
        );
      case 26:
        return (
          <Screen26CandidateEvidenceDetail
            onNavigate={handleNavigate}
            candidate={selectedCandidate}
            onEmployerDecision={handleEmployerDecision}
          />
        );
      case 27:
        return (
          <Screen27VerifyViaLinkQr
            onNavigate={handleNavigate}
            candidateProfile={candidateProfile}
            skills={skills}
            isAuthenticated={isAuthenticated}
            activeRole={activeRole}
          />
        );
      case 28:
        return (
          <Screen28SubscriptionBilling
            onNavigate={handleNavigate}
            companyProfile={companyProfile}
            billingRecords={billingRecords}
            onRecordBilling={handleRecordBilling}
          />
        );
      case 29:
        return (
          <Screen29AdminDashboard
            onNavigate={handleNavigate}
            usersCount={platformUsers.length}
            jobsCount={adminJobs.length}
            applicationsCount={adminApplications.length}
            pendingReviewsCount={pendingReviewsCount}
            pendingCompanyCount={pendingCompanyCount}
            rulesCount={assessmentRules.length}
            totalRevenuePkr={totalPlatformRevenuePkr}
            subscribedCompaniesCount={subscribedCompaniesCount}
            adminApplications={adminApplications}
            escalatedCases={escalatedCases}
            platformUsers={enrichedPlatformUsers}
          />
        );
      case 30:
        return (
          <Screen30UserManagement
            onNavigate={handleNavigate}
            platformUsers={enrichedPlatformUsers}
            onToggleUserStatus={handleToggleUserStatusByAdmin}
          />
        );
      case 31:
        return (
          <Screen31AssessmentRulesCategories
            onNavigate={handleNavigate}
            assessmentRules={assessmentRules}
            onAddRule={handleAddRule}
          />
        );
      case 32:
        return (
          <Screen32AiPerformanceMonitoring
            onNavigate={handleNavigate}
            escalatedCases={escalatedCases}
            onResolveCase={handleResolveCase}
          />
        );
      case 33:
        return (
          <Screen33AccessControl
            onNavigate={handleNavigate}
            platformUsers={enrichedPlatformUsers}
            currentAdminUid={firebaseUser?.uid}
            onUpdateUserRoleAndStatus={handleUpdateUserRoleAndStatusByAdmin}
            onProvisionUserAccount={handleProvisionUserByAdmin}
          />
        );
      case 34:
        return (
          <Screen34AdminRevenue
            onNavigate={handleNavigate}
            billingRecords={adminBillingRecords}
            companies={adminCompanies}
            platformUsers={enrichedPlatformUsers}
            onResetRevenue={async () => {
              const deleted = await resetAllBillingRevenueByAdmin();
              setAdminBillingRecords([]);
              return deleted;
            }}
          />
        );
      default:
        return (
          <Screen01SplashScreen
            onNavigate={handleNavigate}
            firebaseUser={firebaseUser}
            activeRole={activeRole}
          />
        );
    }
  };

  const renderActiveScreen = () => (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center py-20 text-slate-600">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
            <span>Loading screen...</span>
          </div>
        </div>
      }
    >
      {renderScreenById()}
    </Suspense>
  );

  if (!authInitialized || (firebaseUser && resolvedRoleUid !== firebaseUser.uid)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] text-slate-700">
        <div className="flex items-center gap-2.5 text-sm font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
          <span>Initializing Competia AI...</span>
        </div>
      </div>
    );
  }

  const isAccountSuspended =
    isAuthenticated && !isAdminUser && accountStatus === 'Suspended';
  const isUnapprovedEmployer =
    isAuthenticated &&
    activeRole === 'employer' &&
    accountStatus !== 'Active' &&
    !PUBLIC_SCREENS.includes(currentScreenId);

  const isAssessmentFrozen =
    isAuthenticated &&
    activeRole === 'candidate' &&
    !isAccountSuspended &&
    currentScreenId === 13;
  const isCandidateFlow =
    isAuthenticated &&
    activeRole === 'candidate' &&
    !isAccountSuspended &&
    !isAssessmentFrozen &&
    ((currentScreenId >= 5 && currentScreenId <= 19) || currentScreenId === 27);
  const isEmployerFlow =
    isAuthenticated &&
    activeRole === 'employer' &&
    !isUnapprovedEmployer &&
    !isAccountSuspended &&
    currentScreenId >= 20 &&
    currentScreenId <= 28;
  const isAdminFlow =
    isAuthenticated &&
    activeRole === 'admin' &&
    !isAccountSuspended &&
    currentScreenId >= 29 &&
    currentScreenId <= 34;
  const showMobileBottomNav =
    isAuthenticated &&
    !isUnapprovedEmployer &&
    !isAccountSuspended &&
    !isAssessmentFrozen &&
    currentScreenId >= 5;

  const renderContentWithLayout = () => {
    if (isAssessmentFrozen) {
      return (
        <main className="@container fixed inset-0 z-40 bg-[#F8FAFC] overflow-y-auto w-screen h-screen">
          {renderActiveScreen()}
        </main>
      );
    }

    if (isAccountSuspended && !PUBLIC_SCREENS.includes(currentScreenId)) {
      return (
        <div className="flex flex-col flex-1 min-h-0">
          <Header
            currentScreenId={currentScreenId}
            onNavigate={handleNavigate}
            activeRole={activeRole}
            onRoleChange={setActiveRole}
            firebaseUser={firebaseUser}
            isAuthenticated={isAuthenticated}
            isAdminUser={isAdminUser}
            onSignOut={handleSignOut}
            notifications={notifications}
            onMarkNotificationRead={handleMarkNotificationRead}
            onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
          />
          <main className="@container flex-1 flex items-center justify-center px-4 py-8">
            <div className="w-full max-w-md bg-white rounded-2xl border border-rose-200 shadow-lg p-6 sm:p-8 text-center space-y-4">
              <div className="inline-flex w-12 h-12 rounded-xl bg-rose-50 border border-rose-200 items-center justify-center text-rose-600 mx-auto">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h1 className="text-xl font-extrabold text-slate-900">Account Access Suspended</h1>
              <p className="text-xs sm:text-sm text-slate-500">
                Your account ({firebaseUser?.email || 'user'}) is currently suspended by a Competia AI administrator.
              </p>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-lg transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </main>
        </div>
      );
    }

    if (isUnapprovedEmployer) {
      return (
        <div className="flex flex-col flex-1 min-h-0">
          <Header
            currentScreenId={currentScreenId}
            onNavigate={handleNavigate}
            activeRole={activeRole}
            onRoleChange={setActiveRole}
            firebaseUser={firebaseUser}
            isAuthenticated={isAuthenticated}
            isAdminUser={isAdminUser}
            onSignOut={handleSignOut}
            notifications={notifications}
            onMarkNotificationRead={handleMarkNotificationRead}
            onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
          />
          <main className="@container flex-1 flex flex-col w-full min-w-0">
            <CompanyAccessGate
              status={accountStatus === 'Suspended' ? 'Suspended' : 'Pending Review'}
              userEmail={firebaseUser?.email}
              companyProfile={companyProfile}
              onSaveCompanyDetails={handleSaveCompanyProfile}
              onSignOut={() => void handleSignOut()}
            />
          </main>
        </div>
      );
    }

    if (isCandidateFlow) {
      return (
        <CandidateDesktopLayout
          currentScreenId={currentScreenId}
          onNavigate={handleNavigate}
          firebaseUser={firebaseUser}
          onSignOut={handleSignOut}
          candidateProfile={candidateProfile}
          skills={skills}
          applicationsCount={applications.length}
          notifications={notifications}
          onMarkNotificationRead={handleMarkNotificationRead}
          onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        >
          {renderActiveScreen()}
        </CandidateDesktopLayout>
      );
    }

    if (isEmployerFlow) {
      return (
        <EmployerDesktopLayout
          currentScreenId={currentScreenId}
          onNavigate={handleNavigate}
          onRoleChange={setActiveRole}
          firebaseUser={firebaseUser}
          isAdminUser={isAdminUser}
          onSignOut={handleSignOut}
          applicantsCount={applicants.length}
          companyProfile={companyProfile}
          notifications={notifications}
          onMarkNotificationRead={handleMarkNotificationRead}
          onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        >
          {renderActiveScreen()}
        </EmployerDesktopLayout>
      );
    }

    if (isAdminFlow) {
      return (
        <AdminDesktopLayout
          currentScreenId={currentScreenId}
          onNavigate={handleNavigate}
          onRoleChange={setActiveRole}
          firebaseUser={firebaseUser}
          onSignOut={handleSignOut}
          pendingReviewsCount={pendingReviewsCount}
          pendingCompanyCount={pendingCompanyCount}
          usersCount={platformUsers.length}
          rulesCount={assessmentRules.length}
          totalRevenuePkr={totalPlatformRevenuePkr}
          notifications={notifications}
          onMarkNotificationRead={handleMarkNotificationRead}
          onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        >
          {renderActiveScreen()}
        </AdminDesktopLayout>
      );
    }

    return (
      <div className="flex flex-col flex-1 min-h-0">
        <Header
          currentScreenId={currentScreenId}
          onNavigate={handleNavigate}
          activeRole={activeRole}
          onRoleChange={setActiveRole}
          firebaseUser={firebaseUser}
          isAuthenticated={isAuthenticated}
          isAdminUser={isAdminUser}
          onSignOut={handleSignOut}
          notifications={notifications}
          onMarkNotificationRead={handleMarkNotificationRead}
          onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        />
        <main className="@container flex-1 flex flex-col w-full min-w-0">
          {renderActiveScreen()}
        </main>
      </div>
    );
  };

  return (
    <div
      className={`min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900 font-sans ${
        showMobileBottomNav ? 'pb-16 md:pb-0' : ''
      }`}
    >
      {renderContentWithLayout()}

      {showMobileBottomNav && (
        <div className="fixed bottom-0 left-0 right-0 z-40">
          <CandidateBottomNav
            currentScreenId={currentScreenId}
            onNavigate={handleNavigate}
            activeRole={activeRole}
          />
        </div>
      )}
    </div>
  );
}
