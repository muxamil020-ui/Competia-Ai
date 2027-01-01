import { initializeApp, deleteApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  sendEmailVerification,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  collection,
  getDocs,
  onSnapshot,
  query,
  where,
  limit,
  enableNetwork,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import {
  auth,
  db,
  firebaseConfig,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../firebase';
import {
  CandidateProfile,
  CompanyProfile,
  SkillItem,
  ConfidenceBreakdown,
  JobListing,
  ApplicationRecord,
  ApplicationStatus,
  PassportRecord,
  AssessmentRuleRecord,
  EscalatedCaseRecord,
  ExtractedProject,
  NotificationItem,
  BillingRecordItem,
  PlatformUserRecord,
  ScreenId,
  GeneratedAssessment,
  AssessmentSubmissionRecord,
  AssessmentEvaluationRecord,
  AssessmentViolationState,
} from '../types';

export const ADMIN_BOOTSTRAP_EMAIL = 'muxamil020@gmail.com';

// ---- Server-Side Gemini AI API Wrappers ----

export interface ParsedCvResponse {
  fullName: string;
  city?: string;
  university: string;
  degree: string;
  graduationYear?: string;
  gpa?: string;
  experienceSummary: string;
  preferredRole: string;
  skills: {
    name: string;
    category: 'technical' | 'framework' | 'problem_solving' | 'database';
    extractionConfidence: number;
    sourceFromCv: string;
  }[];
  projects: ExtractedProject[];
}

export async function parseCvWithAi(payload: {
  cvText?: string;
  fileName?: string;
  fileBase64?: string;
  mimeType?: string;
}): Promise<ParsedCvResponse> {
  const res = await fetch('/api/ai/parse-cv', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const rawText = await res.text();
  let data: Record<string, unknown> = {};
  try {
    data = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
  } catch {
    data = {};
  }
  if (!res.ok) {
    throw new Error(
      typeof data.error === 'string' && data.error
        ? data.error
        : res.status === 413
        ? 'CV file is too large to upload. Please use a smaller PDF/TXT file or paste CV text.'
        : 'CV extraction failed. Please try again or paste your CV text.'
    );
  }
  return data as unknown as ParsedCvResponse;
}

export interface CodeEvalResponse {
  overallScore: number;
  passed: boolean;
  tests: { name: string; passed: boolean; message: string }[];
  dimensions: {
    problemSolving: number;
    technicalSkill: number;
    practicalApplication: number;
    consistencyEdgeCases: number;
  };
  strengths: string[];
  improvements: string[];
  evaluationSummary: string;
}

export async function evaluateCodeWithAi(payload: {
  taskTitle: string;
  problemStatement: string;
  expectedOutput: string;
  rubrics: string[];
  submittedCode: string;
  language?: string;
}): Promise<CodeEvalResponse> {
  const res = await fetch('/api/ai/evaluate-code', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Assessment code evaluation failed.');
  }
  return data;
}

export interface JobAnalysisResponse {
  skills: {
    name: string;
    importance: 'Critical' | 'High' | 'Medium' | 'Low';
    rationale: string;
  }[];
  responsibilities: string[];
  qualifications: string[];
  assessmentDurationMinutes: number;
}

export async function analyzeJobWithAi(payload: {
  jobTitle: string;
  department: string;
  description: string;
}): Promise<JobAnalysisResponse> {
  const res = await fetch('/api/ai/analyze-job', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Job requirement analysis failed.');
  }
  return data;
}

export async function generateChallengeWithAi(category: string): Promise<{
  title: string;
  summary: string;
  weightLabel: string;
}> {
  const res = await fetch('/api/ai/generate-challenge', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ category }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Failed to generate assessment challenge.');
  }
  return data;
}

// ---- Cryptographic Hash Helper ----

export async function computeShortSha256(input: string): Promise<string> {
  try {
    if (typeof window !== 'undefined' && window.crypto?.subtle) {
      const encoded = new TextEncoder().encode(input);
      const digest = await window.crypto.subtle.digest('SHA-256', encoded);
      const hex = Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      return `${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
    }
  } catch {
    // ignore subtle crypto errors
  }
  return '9a7b-88e2-f401';
}

// ---- SRS Confidence Formula Helper (Section 6.4: 0.30*S + 0.25*P + 0.20*A + 0.15*E + 0.10*K) ----

export function computeWeightedConfidenceScore(breakdown: ConfidenceBreakdown): {
  internalScore: number;
  displayScore: number;
} {
  const total =
    breakdown.skillAssessment +
    breakdown.problemSolving +
    breakdown.practicalApplication +
    breakdown.cvEvidence +
    breakdown.skillConsistency;
  const clamped = Math.max(0, Math.min(100, Number(total.toFixed(1))));
  return {
    internalScore: clamped,
    displayScore: Math.round(clamped),
  };
}

// ---- Server-Side Cryptographic OTP Helpers ----

export interface OtpDispatchResponse {
  challengeId: string;
  maskedTarget: string;
  deliveryChannel: 'resend' | 'smtp';
  emailSent: boolean;
  expiresInSeconds: number;
  cooldownSeconds: number;
}

export async function sendOtpChallenge(payload: {
  email: string;
  purpose: 'login' | 'register' | 'reset';
  fullName?: string;
  isResend?: boolean;
}): Promise<OtpDispatchResponse> {
  const res = await fetch('/api/auth/otp/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Unable to send OTP verification code.');
  }
  return data;
}

export async function verifyOtpChallenge(payload: {
  challengeId: string;
  email: string;
  code: string;
}): Promise<{ verified: boolean; verificationToken: string; verifiedAt: string }> {
  const res = await fetch('/api/auth/otp/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'OTP verification failed.');
  }
  return data;
}

// ---- Server-Authoritative Assessment Session Timing & Autosave ----

export async function startAssessmentSession(
  jobId: string,
  candidateUid: string,
  durationMinutes: number
): Promise<{
  attemptId: string;
  startedAt: number;
  expiresAt: number;
  remainingSeconds: number;
  revision: number;
}> {
  const res = await fetch('/api/assessments/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jobId, candidateUid, durationMinutes }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Unable to start timed assessment session.');
  }
  return data;
}

export async function autosaveAssessmentDraft(
  attemptId: string,
  code: string,
  clientRevision: number,
  responses?: Record<string, string>
): Promise<{
  saved: boolean;
  revision: number;
  remainingSeconds: number;
  savedAt: string;
}> {
  const res = await fetch(`/api/assessments/${encodeURIComponent(attemptId)}/autosave`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, responses, clientRevision }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Autosave failed.');
  }
  return data;
}

// ---- Authenticated Dynamic Multi-Industry AI Assessment API Helpers ----

async function getBearerAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('You must be signed in to access personalized assessments.');
  }
  const token = await user.getIdToken();
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export async function generateDynamicAssessment(jobId: string): Promise<{
  assessment: GeneratedAssessment;
  reused: boolean;
  signatureVerified?: boolean;
}> {
  const headers = await getBearerAuthHeaders();
  const res = await fetch('/api/assessments/generate', {
    method: 'POST',
    headers,
    body: JSON.stringify({ jobId }),
  });
  const data = await res.json().catch(() => ({} as { error?: string }));
  if (!res.ok) {
    throw new Error(
      data.error ||
        'Our AI assessment service is temporarily busy right now. Please wait a moment and try again.'
    );
  }
  return data;
}

export async function fetchAssessmentByJob(jobId: string): Promise<GeneratedAssessment | null> {
  const headers = await getBearerAuthHeaders();
  const res = await fetch(`/api/assessments/by-job/${encodeURIComponent(jobId)}`, {
    method: 'GET',
    headers,
  });
  if (res.status === 404) return null;
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Unable to load existing assessment.');
  }
  return data.assessment as GeneratedAssessment;
}

export async function evaluateDynamicAssessment(
  assessmentId: string,
  payload: {
    submissionId?: string;
    responses: { taskId: string; responseText: string }[];
  }
): Promise<{
  evaluation: AssessmentEvaluationRecord;
  submissionId: string;
  reused: boolean;
  signatureVerified?: boolean;
  employerNotified?: boolean;
}> {
  const headers = await getBearerAuthHeaders();
  const res = await fetch(`/api/assessments/${encodeURIComponent(assessmentId)}/evaluate`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({} as { error?: string }));
  if (!res.ok) {
    throw new Error(
      data.error ||
        'Our AI evaluator is temporarily busy right now. Your answers are safely saved—please wait a moment and try again.'
    );
  }
  return data;
}

export async function fetchAssessmentResult(assessmentId: string): Promise<{
  assessment: GeneratedAssessment;
  submission: AssessmentSubmissionRecord | null;
  evaluation: AssessmentEvaluationRecord | null;
  violations?: AssessmentViolationState | null;
  signatureVerified: boolean;
}> {
  const headers = await getBearerAuthHeaders();
  const res = await fetch(`/api/assessments/${encodeURIComponent(assessmentId)}/result`, {
    method: 'GET',
    headers,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Unable to fetch assessment evidence.');
  }
  return data;
}

export async function fetchAssessmentViolation(
  assessmentId: string
): Promise<AssessmentViolationState | null> {
  const headers = await getBearerAuthHeaders();
  const res = await fetch(`/api/assessments/${encodeURIComponent(assessmentId)}/violation`, {
    method: 'GET',
    headers,
  });
  if (!res.ok) return null;
  const data = (await res.json().catch(() => ({}))) as { violation?: AssessmentViolationState | null };
  return data.violation || null;
}

export async function reportAssessmentViolation(
  assessmentId: string,
  reason: string
): Promise<{ violation: AssessmentViolationState; employerNotified: boolean } | null> {
  const headers = await getBearerAuthHeaders();
  const res = await fetch(`/api/assessments/${encodeURIComponent(assessmentId)}/violation`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ reason }),
  });
  if (!res.ok) return null;
  return (await res.json().catch(() => null)) as {
    violation: AssessmentViolationState;
    employerNotified: boolean;
  } | null;
}

// ---- Firebase Authentication Helpers (Real Email/Password + Google OAuth) ----

export const GOOGLE_REDIRECT_INITIATED = 'GOOGLE_REDIRECT_INITIATED';
const GOOGLE_REDIRECT_FLAG_KEY = 'competia_google_redirect_pending';
const GOOGLE_REDIRECT_ROLE_KEY = 'competia_google_redirect_role';

export function formatFirebaseAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes(GOOGLE_REDIRECT_INITIATED)) {
    return '';
  }
  if (raw.includes('auth/operation-not-allowed')) {
    return 'This sign-in method is not enabled in Firebase Console. Enable Google and/or Email/Password under Authentication > Sign-in method.';
  }
  if (raw.includes('auth/email-already-in-use')) {
    return 'An account with this email already exists. Please sign in instead.';
  }
  if (raw.includes('auth/invalid-credential') || raw.includes('auth/wrong-password') || raw.includes('auth/user-not-found')) {
    return 'Invalid email or password. Please verify your credentials or reset your password.';
  }
  if (raw.includes('auth/weak-password')) {
    return 'Password must be at least 6 characters long.';
  }
  if (raw.includes('auth/too-many-requests')) {
    return 'Too many authentication attempts. Please wait a few minutes before retrying.';
  }
  if (raw.includes('auth/popup-closed-by-user')) {
    return 'Sign-in popup was closed before completing authentication. Please try again.';
  }
  if (raw.includes('auth/cancelled-popup-request')) {
    return 'Another sign-in popup is already open. Please finish or close it and try again.';
  }
  if (raw.includes('auth/popup-blocked')) {
    return 'Your browser blocked the Google Sign-In popup. Please allow popups for this site and try again.';
  }
  if (raw.includes('auth/operation-not-supported-in-this-environment')) {
    return 'Google Sign-In popup is not supported in this embedded/in-app browser. Please open the app directly in Chrome or Safari.';
  }
  if (raw.includes('auth/web-storage-unsupported')) {
    return 'Browser storage or cookies are blocked, which prevents Google Sign-In. Enable cookies/site data and try again.';
  }
  if (raw.includes('auth/account-exists-with-different-credential')) {
    return 'An account already exists with this email using a different sign-in method. Please sign in with Email & Password instead.';
  }
  if (raw.includes('auth/user-disabled')) {
    return 'This account has been disabled. Please contact your administrator.';
  }
  if (raw.includes('auth/network-request-failed')) {
    return 'Network error while connecting to Google Sign-In. Check your connection, VPN, or ad-blocker and try again.';
  }
  if (raw.includes('auth/internal-error')) {
    return 'Firebase returned an internal sign-in error. Check that this site is authorized in Firebase Console and that third-party cookies/popups are allowed.';
  }
  if (raw.includes('auth/invalid-api-key') || raw.includes('auth/api-key-not-valid')) {
    return 'Invalid Firebase API key or HTTP referrer restriction is blocking this domain in Google Cloud Console.';
  }
  if (raw.includes('auth/unauthorized-continue-uri')) {
    return 'This redirect URL is not allowlisted in Firebase Console > Authentication > Settings > Authorized domains.';
  }
  if (raw.includes('auth/unauthorized-domain')) {
    const currentHost =
      typeof window !== 'undefined' && window.location?.hostname
        ? window.location.hostname
        : 'this domain';
    return `This domain (${currentHost}) is not authorized for Firebase Authentication. Add "${currentHost}" in Firebase Console > Authentication > Settings > Authorized domains (note: each Vercel preview URL must be added separately).`;
  }
  if (raw.includes('client is offline') || raw.includes('unavailable')) {
    return 'Unable to reach Cloud Firestore from your browser (client offline). Please check your internet connection or disable any VPN/ad-blocker blocking firestore.googleapis.com, then try again.';
  }
  return raw;
}

async function retryIfOffline<T>(operation: () => Promise<T>, attempts = 3): Promise<T> {
  let lastError: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await operation();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
      const isTransientOffline =
        msg.includes('client is offline') ||
        msg.includes('unavailable') ||
        msg.includes('network');
      if (!isTransientOffline || i === attempts - 1) {
        throw err;
      }
      await enableNetwork(db).catch(() => {});
      await new Promise((resolve) => setTimeout(resolve, 450 * (i + 1)));
    }
  }
  throw lastError;
}

export interface AccountAccessState {
  role: 'candidate' | 'employer' | 'admin';
  status: 'Active' | 'Pending Review' | 'Suspended';
}

function isTopLevelWindow(): boolean {
  try {
    return typeof window !== 'undefined' && window.self === window.top;
  } catch {
    return false;
  }
}

export async function signInWithGoogleAccount(
  preferredRole: 'candidate' | 'employer' = 'candidate'
): Promise<{
  user: FirebaseUser;
  resolvedRole: 'candidate' | 'employer' | 'admin';
  accountStatus: 'Active' | 'Pending Review' | 'Suspended';
}> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    const access = await ensureUserDocuments(user, preferredRole);
    return { user, resolvedRole: access.role, accountStatus: access.status };
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    const msg = err instanceof Error ? err.message : String(err);
    const shouldTryRedirect =
      (code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment' ||
        msg.includes('auth/popup-blocked') ||
        msg.includes('auth/operation-not-supported-in-this-environment')) &&
      isTopLevelWindow();

    if (shouldTryRedirect) {
      try {
        window.sessionStorage.setItem(GOOGLE_REDIRECT_FLAG_KEY, '1');
        window.sessionStorage.setItem(GOOGLE_REDIRECT_ROLE_KEY, preferredRole);
      } catch {
        // Ignore storage restrictions
      }
      await signInWithRedirect(auth, googleProvider);
      throw new Error(GOOGLE_REDIRECT_INITIATED);
    }
    throw err;
  }
}

export async function completeGoogleRedirectSignIn(): Promise<{
  user: FirebaseUser;
  resolvedRole: 'candidate' | 'employer' | 'admin';
  accountStatus: 'Active' | 'Pending Review' | 'Suspended';
} | null> {
  let pending = false;
  let preferredRole: 'candidate' | 'employer' = 'candidate';
  try {
    pending = window.sessionStorage.getItem(GOOGLE_REDIRECT_FLAG_KEY) === '1';
    const storedRole = window.sessionStorage.getItem(GOOGLE_REDIRECT_ROLE_KEY);
    if (storedRole === 'employer') preferredRole = 'employer';
  } catch {
    return null;
  }
  if (!pending) return null;

  try {
    window.sessionStorage.removeItem(GOOGLE_REDIRECT_FLAG_KEY);
    window.sessionStorage.removeItem(GOOGLE_REDIRECT_ROLE_KEY);
  } catch {
    // Ignore storage cleanup errors
  }

  const result = await getRedirectResult(auth);
  if (!result || !result.user) return null;
  const user = result.user;
  const access = await ensureUserDocuments(user, preferredRole);
  return { user, resolvedRole: access.role, accountStatus: access.status };
}

export async function signInWithEmailPasswordAccount(
  email: string,
  password: string
): Promise<{
  user: FirebaseUser;
  resolvedRole: 'candidate' | 'employer' | 'admin';
  accountStatus: 'Active' | 'Pending Review' | 'Suspended';
}> {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  const user = result.user;
  const access = await resolveUserAccessFromFirestore(user);
  return { user, resolvedRole: access.role, accountStatus: access.status };
}

export async function registerWithEmailPasswordAccount(payload: {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  role: 'candidate' | 'employer';
}): Promise<FirebaseUser> {
  const result = await createUserWithEmailAndPassword(
    auth,
    payload.email.trim(),
    payload.password
  );
  const user = result.user;
  await updateProfile(user, { displayName: payload.fullName.trim() });
  try {
    await sendEmailVerification(user);
  } catch {
    // Non-blocking: our cryptographic OTP still verifies account ownership
  }
  await ensureUserDocuments(user, payload.role, payload.phone, false);
  return user;
}

export async function sendPasswordResetViaFirebase(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function signOutAccount(): Promise<void> {
  await signOut(auth);
}

export async function resolveUserAccessFromFirestore(
  user: FirebaseUser
): Promise<AccountAccessState> {
  const isBootstrapAdmin =
    user.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL && user.emailVerified;

  try {
    const [userSnap, adminSnap] = await Promise.all([
      retryIfOffline(() => getDoc(doc(db, 'users', user.uid))),
      isBootstrapAdmin
        ? Promise.resolve(null)
        : getDoc(doc(db, 'admins', user.uid)).catch(() => null),
    ]);

    const hasAdminMarker = Boolean(adminSnap && adminSnap.exists());

    if (userSnap.exists()) {
      const data = userSnap.data();
      let dbRole: 'candidate' | 'employer' | 'admin' =
        data.role === 'admin'
          ? 'admin'
          : data.role === 'employer'
          ? 'employer'
          : 'candidate';
      let dbStatus: 'Active' | 'Pending Review' | 'Suspended' =
        data.status === 'Pending Review'
          ? 'Pending Review'
          : data.status === 'Suspended'
          ? 'Suspended'
          : 'Active';

      if (isBootstrapAdmin) {
        dbRole = 'admin';
        dbStatus = 'Active';
        // Run bootstrap admin promotion non-blocking so login never stalls
        if (data.role !== 'admin' || data.status !== 'Active') {
          void updateDoc(doc(db, 'users', user.uid), {
            role: 'admin',
            status: 'Active',
            updatedAt: serverTimestamp(),
          }).catch(() => {});
        }
        const adminMarkerRef = doc(db, 'admins', user.uid);
        void getDoc(adminMarkerRef)
          .then((marker) => {
            if (!marker.exists()) {
              return setDoc(adminMarkerRef, {
                uid: user.uid,
                grantedBy: user.uid,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            return undefined;
          })
          .catch(() => {});
      } else if (dbRole !== 'admin' && hasAdminMarker) {
        dbRole = 'admin';
      }

      return { role: dbRole, status: dbStatus };
    }

    if (isBootstrapAdmin) {
      void ensureUserDocuments(user, 'candidate', '', false).catch(() => {});
      return { role: 'admin', status: 'Active' };
    }

    if (hasAdminMarker) {
      return { role: 'admin', status: 'Active' };
    }
  } catch {
    // ignore read error
  }

  if (isBootstrapAdmin) {
    void ensureUserDocuments(user, 'candidate', '', false).catch(() => {});
    return { role: 'admin', status: 'Active' };
  }

  return { role: 'candidate', status: 'Active' };
}

export async function resolveUserRoleFromFirestore(
  user: FirebaseUser
): Promise<'candidate' | 'employer' | 'admin'> {
  const access = await resolveUserAccessFromFirestore(user);
  return access.role;
}

export async function ensureUserDocuments(
  user: FirebaseUser,
  preferredRole: 'candidate' | 'employer' = 'candidate',
  phone = '',
  otpVerified = false
): Promise<AccountAccessState> {
  const userRef = doc(db, 'users', user.uid);
  const privateRef = doc(db, 'users', user.uid, 'private', 'contact');
  const isBootstrapAdmin =
    user.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL && user.emailVerified;

  try {
    const adminMarkerRef = doc(db, 'admins', user.uid);
    const [existingSnap, privSnap, adminSnap] = await Promise.all([
      retryIfOffline(() => getDoc(userRef)),
      getDoc(privateRef).catch(() => null),
      getDoc(adminMarkerRef).catch(() => null),
    ]);

    let finalRole: 'candidate' | 'employer' | 'admin' = isBootstrapAdmin
      ? 'admin'
      : preferredRole;
    let finalStatus: 'Active' | 'Pending Review' | 'Suspended' = isBootstrapAdmin
      ? 'Active'
      : preferredRole === 'employer'
      ? 'Pending Review'
      : 'Active';

    const writes: Promise<unknown>[] = [];

    if (!existingSnap.exists()) {
      writes.push(
        setDoc(userRef, {
          uid: user.uid,
          displayName: (user.displayName || 'Competia User').slice(0, 120),
          role: finalRole,
          status: finalStatus,
          otpVerified,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      const curr = existingSnap.data();
      finalRole =
        curr.role === 'admin'
          ? 'admin'
          : curr.role === 'employer'
          ? 'employer'
          : 'candidate';
      finalStatus =
        curr.status === 'Pending Review'
          ? 'Pending Review'
          : curr.status === 'Suspended'
          ? 'Suspended'
          : 'Active';

      const nextDisplay = (user.displayName || curr.displayName || 'Competia User').slice(0, 120);
      const patch: Record<string, unknown> = {};
      if (nextDisplay !== curr.displayName) {
        patch.displayName = nextDisplay;
      }
      if (otpVerified && !curr.otpVerified) {
        patch.otpVerified = true;
      }
      if (isBootstrapAdmin && (curr.role !== 'admin' || curr.status !== 'Active')) {
        patch.role = 'admin';
        patch.status = 'Active';
        finalRole = 'admin';
        finalStatus = 'Active';
      }
      if (Object.keys(patch).length > 0) {
        patch.updatedAt = serverTimestamp();
        writes.push(updateDoc(userRef, patch));
      }
    }

    if (user.email && (privSnap ? !privSnap.exists() : !existingSnap.exists())) {
      writes.push(
        setDoc(privateRef, {
          ownerId: user.uid,
          email: user.email.slice(0, 160),
          phone: phone.slice(0, 40),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch(() => {})
      );
    }

    if (isBootstrapAdmin && adminSnap && !adminSnap.exists()) {
      writes.push(
        setDoc(adminMarkerRef, {
          uid: user.uid,
          grantedBy: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch(() => {})
      );
    }

    if (writes.length > 0) {
      await Promise.all(writes);
    }

    if (finalRole !== 'admin' && adminSnap && adminSnap.exists()) {
      return {
        role: 'admin',
        status: finalStatus === 'Suspended' ? 'Suspended' : 'Active',
      };
    }
    return { role: finalRole, status: finalStatus };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function markUserOtpVerifiedInFirestore(user: FirebaseUser): Promise<void> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists() && !snap.data().otpVerified) {
      await updateDoc(ref, {
        otpVerified: true,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---- Real-Time Firestore Subscriptions (onSnapshot) ----

function formatFirestoreTime(ts: unknown): string {
  if (!ts) return 'Just now';
  try {
    const date =
      ts instanceof Timestamp
        ? ts.toDate()
        : typeof (ts as { toDate?: () => Date }).toDate === 'function'
        ? (ts as { toDate: () => Date }).toDate()
        : new Date();
    const diffMs = Date.now() - date.getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
  } catch {
    return 'Recent';
  }
}

export function subscribeJobs(onData: (jobs: JobListing[]) => void): Unsubscribe {
  const path = 'jobs';
  const q = query(collection(db, 'jobs'), where('status', '==', 'Open'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list: JobListing[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: d.ownerId,
          title: d.title,
          company: d.company,
          location: d.location,
          type: d.type || 'Full-time',
          salaryRange: d.salaryRange || 'Market Competitive',
          department: d.department || 'Engineering',
          description: d.description,
          requiredSkills: d.requiredSkills || [],
          responsibilities: d.responsibilities || [],
          qualifications: d.qualifications || [],
          assessmentDurationMinutes: d.assessmentDurationMinutes || 35,
          applicantsCount: d.applicantsCount || 0,
          postedDate: d.postedDate || formatFirestoreTime(d.createdAt),
          status: d.status || 'Open',
        };
      });
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeUserApplications(
  uid: string,
  onData: (apps: ApplicationRecord[]) => void
): Unsubscribe {
  const path = 'applications';
  const q = query(collection(db, 'applications'), where('ownerId', '==', uid), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list: ApplicationRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: d.ownerId,
          employerOwnerId: d.employerOwnerId,
          jobId: d.jobId,
          jobTitle: d.jobTitle,
          company: d.company,
          candidateName: d.candidateName,
          appliedDate: d.appliedDate || formatFirestoreTime(d.createdAt),
          status: d.status as ApplicationStatus,
          assessmentScore: d.assessmentScore,
          confidenceScore: d.confidenceScore,
          submittedCode: d.submittedCode,
          evaluationSummary: d.evaluationSummary,
          breakdown: d.breakdown,
          verifiedSkillsSnapshot: d.verifiedSkillsSnapshot,
          interviewDetails: d.interviewDetails,
        };
      });
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeEmployerApplications(
  employerUid: string,
  onData: (apps: ApplicationRecord[]) => void
): Unsubscribe {
  const path = 'applications';
  const q = query(
    collection(db, 'applications'),
    where('employerOwnerId', '==', employerUid),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: ApplicationRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: d.ownerId,
          employerOwnerId: d.employerOwnerId,
          jobId: d.jobId,
          jobTitle: d.jobTitle,
          company: d.company,
          candidateName: d.candidateName,
          appliedDate: d.appliedDate || formatFirestoreTime(d.createdAt),
          status: d.status as ApplicationStatus,
          assessmentScore: d.assessmentScore,
          confidenceScore: d.confidenceScore,
          submittedCode: d.submittedCode,
          evaluationSummary: d.evaluationSummary,
          breakdown: d.breakdown,
          verifiedSkillsSnapshot: d.verifiedSkillsSnapshot,
          interviewDetails: d.interviewDetails,
        };
      });
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeNotifications(
  uid: string,
  onData: (items: NotificationItem[]) => void
): Unsubscribe {
  const path = 'notifications';
  const q = query(collection(db, 'notifications'), where('recipientId', '==', uid), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const items: NotificationItem[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          recipientId: d.recipientId,
          senderId: d.senderId,
          title: d.title,
          description: d.description,
          timestamp: formatFirestoreTime(d.createdAt),
          category: d.category,
          targetScreen: d.targetScreen as ScreenId,
          unread: Boolean(d.unread),
        };
      });
      onData(items);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeAssessmentRules(
  onData: (rules: AssessmentRuleRecord[]) => void
): Unsubscribe {
  const path = 'assessmentRules';
  const q = query(collection(db, 'assessmentRules'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list: AssessmentRuleRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          category: d.category,
          title: d.title,
          summary: d.summary || '',
          weightLabel: d.weightLabel || 'Weight: 25% · 15m',
          status: d.status,
        };
      });
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeEscalatedCases(
  onData: (cases: EscalatedCaseRecord[]) => void
): Unsubscribe {
  const path = 'escalatedCases';
  const q = query(collection(db, 'escalatedCases'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list: EscalatedCaseRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          candidateName: d.candidateName,
          assessmentTitle: d.assessmentTitle,
          flagReason: d.flagReason,
          aiConfidence: d.aiConfidence,
          status: d.status,
          resolvedBy: d.resolvedBy,
        };
      });
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeUserAccountAccess(
  user: FirebaseUser,
  onData: (access: AccountAccessState) => void
): Unsubscribe {
  const path = `users/${user.uid}`;
  const isBootstrapAdmin =
    user.email?.toLowerCase() === ADMIN_BOOTSTRAP_EMAIL && user.emailVerified;

  return onSnapshot(
    doc(db, 'users', user.uid),
    async (snap) => {
      if (!snap.exists()) {
        if (isBootstrapAdmin) {
          onData({ role: 'admin', status: 'Active' });
        }
        return;
      }
      const d = snap.data();
      let role: 'candidate' | 'employer' | 'admin' =
        d.role === 'admin' ? 'admin' : d.role === 'employer' ? 'employer' : 'candidate';
      let status: 'Active' | 'Pending Review' | 'Suspended' =
        d.status === 'Pending Review'
          ? 'Pending Review'
          : d.status === 'Suspended'
          ? 'Suspended'
          : 'Active';

      if (isBootstrapAdmin) {
        role = 'admin';
        status = 'Active';
      } else if (role !== 'admin') {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', user.uid));
          if (adminSnap.exists()) {
            role = 'admin';
          }
        } catch {
          // ignore
        }
      }

      onData({ role, status });
    },
    (err) => {
      handleFirestoreError(err, OperationType.GET, path);
    }
  );
}

export function subscribeAdminAllJobs(onData: (jobs: JobListing[]) => void): Unsubscribe {
  const path = 'jobs';
  const q = query(collection(db, 'jobs'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list: JobListing[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: d.ownerId,
          title: d.title,
          company: d.company,
          location: d.location,
          type: d.type || 'Full-time',
          salaryRange: d.salaryRange || 'Market Competitive',
          department: d.department || 'Engineering',
          description: d.description,
          requiredSkills: d.requiredSkills || [],
          responsibilities: d.responsibilities || [],
          qualifications: d.qualifications || [],
          assessmentDurationMinutes: d.assessmentDurationMinutes || 35,
          applicantsCount: d.applicantsCount || 0,
          postedDate: d.postedDate || formatFirestoreTime(d.createdAt),
          status: d.status || 'Open',
        };
      });
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeAdminAllApplications(
  onData: (apps: ApplicationRecord[]) => void
): Unsubscribe {
  const path = 'applications';
  const q = query(collection(db, 'applications'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list: ApplicationRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ownerId: d.ownerId,
          employerOwnerId: d.employerOwnerId,
          jobId: d.jobId,
          jobTitle: d.jobTitle,
          company: d.company,
          candidateName: d.candidateName,
          appliedDate: d.appliedDate || formatFirestoreTime(d.createdAt),
          status: d.status as ApplicationStatus,
          assessmentScore: d.assessmentScore,
          confidenceScore: d.confidenceScore,
          submittedCode: d.submittedCode,
          evaluationSummary: d.evaluationSummary,
          breakdown: d.breakdown,
          verifiedSkillsSnapshot: d.verifiedSkillsSnapshot,
          interviewDetails: d.interviewDetails,
        };
      });
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

const adminContactCache = new Map<string, { email?: string; phone?: string }>();

export function subscribeAdminUsersDirectory(
  onData: (users: PlatformUserRecord[]) => void
): Unsubscribe {
  const path = 'users';
  const q = query(collection(db, 'users'), limit(100));
  let latestSnapshotSeq = 0;

  return onSnapshot(
    q,
    (snap) => {
      const seq = ++latestSnapshotSeq;
      const baseUsers: PlatformUserRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        const uid = (d.uid as string) || docSnap.id;
        const cached = adminContactCache.get(uid);
        const role: 'candidate' | 'employer' | 'admin' =
          d.role === 'admin' ? 'admin' : d.role === 'employer' ? 'employer' : 'candidate';
        const status: 'Active' | 'Suspended' | 'Pending Review' =
          d.status === 'Pending Review'
            ? 'Pending Review'
            : d.status === 'Suspended'
            ? 'Suspended'
            : 'Active';

        return {
          uid,
          displayName: d.displayName || 'Competia User',
          email: cached?.email,
          phone: cached?.phone,
          role,
          status,
          otpVerified: Boolean(d.otpVerified),
          joinedLabel: formatFirestoreTime(d.createdAt),
        } satisfies PlatformUserRecord;
      });

      // Emit immediately so Admin screens render without waiting on per-user reads
      onData(baseUsers);

      // Fetch private contact info only for UIDs not yet cached
      const missingUids = baseUsers
        .map((u) => u.uid)
        .filter((uid) => !adminContactCache.has(uid));

      if (missingUids.length === 0) return;

      void Promise.all(
        missingUids.map(async (uid) => {
          try {
            const privSnap = await getDoc(doc(db, 'users', uid, 'private', 'contact'));
            if (privSnap.exists()) {
              const p = privSnap.data();
              adminContactCache.set(uid, {
                email: p.email || undefined,
                phone: p.phone || undefined,
              });
            } else {
              adminContactCache.set(uid, {});
            }
          } catch {
            adminContactCache.set(uid, {});
          }
        })
      ).then(() => {
        if (seq !== latestSnapshotSeq) return;
        onData(
          baseUsers.map((u) => {
            const cached = adminContactCache.get(u.uid);
            return cached ? { ...u, email: cached.email, phone: cached.phone } : u;
          })
        );
      });
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

function extractTimestampMs(ts: unknown): number {
  if (!ts) return 0;
  try {
    if (ts instanceof Timestamp) return ts.toMillis();
    if (typeof (ts as { toMillis?: () => number }).toMillis === 'function') {
      return (ts as { toMillis: () => number }).toMillis();
    }
    if (typeof (ts as { toDate?: () => Date }).toDate === 'function') {
      return (ts as { toDate: () => Date }).toDate().getTime();
    }
  } catch {
    // ignore
  }
  return 0;
}

export function subscribeBillingRecords(
  ownerUid: string,
  onData: (records: BillingRecordItem[]) => void
): Unsubscribe {
  const path = 'billingRecords';
  const q = query(collection(db, 'billingRecords'), where('ownerId', '==', ownerUid), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list: BillingRecordItem[] = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: d.ownerId,
            companyName: d.companyName,
            planTier: d.planTier,
            amountPkr: d.amountPkr,
            creditsAdded: d.creditsAdded,
            paymentMethod: d.paymentMethod,
            referenceCode: d.referenceCode,
            status: d.status,
            createdAtLabel: formatFirestoreTime(d.createdAt),
            createdAtMs: extractTimestampMs(d.createdAt),
          };
        })
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeAdminAllBillingRecords(
  onData: (records: BillingRecordItem[]) => void
): Unsubscribe {
  const path = 'billingRecords';
  const q = query(collection(db, 'billingRecords'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list: BillingRecordItem[] = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: d.ownerId,
            companyName: d.companyName,
            planTier: d.planTier,
            amountPkr: Number(d.amountPkr) || 0,
            creditsAdded: Number(d.creditsAdded) || 0,
            paymentMethod: d.paymentMethod || 'card',
            referenceCode: d.referenceCode || docSnap.id,
            status: d.status || 'Recorded (Manual/Simulated)',
            createdAtLabel: formatFirestoreTime(d.createdAt),
            createdAtMs: extractTimestampMs(d.createdAt),
          };
        })
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeAdminAllCompanies(
  onData: (companies: CompanyProfile[]) => void
): Unsubscribe {
  const path = 'companies';
  const q = query(collection(db, 'companies'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const list: CompanyProfile[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          ownerId: d.ownerId || docSnap.id,
          companyName: d.companyName || 'Company',
          industry: d.industry || '',
          companySize: d.companySize || '',
          location: d.location || '',
          website: d.website || '',
          description: d.description || '',
          hrContact: d.hrContact || '',
          hrEmail: d.hrEmail || '',
          hrPhone: d.hrPhone || '',
          planTier: d.planTier === 'basic' || d.planTier === 'enterprise' ? d.planTier : 'pro',
          creditsRemaining: typeof d.creditsRemaining === 'number' ? d.creditsRemaining : 0,
          monthlyCreditsLimit:
            typeof d.monthlyCreditsLimit === 'number' ? d.monthlyCreditsLimit : 250,
        };
      });
      onData(list);
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

// ---- Firestore Persistence Write Helpers (Strictly matching firestore.rules) ----

export async function saveCompanyProfileToFirestore(
  user: FirebaseUser,
  company: CompanyProfile
): Promise<void> {
  const path = `companies/${user.uid}`;
  const ref = doc(db, 'companies', user.uid);
  try {
    const snap = await getDoc(ref);
    const createdAtValue = snap.exists()
      ? (snap.data().createdAt as Timestamp) || serverTimestamp()
      : serverTimestamp();
    await setDoc(ref, {
      ownerId: user.uid,
      companyName: company.companyName.slice(0, 160),
      industry: company.industry.slice(0, 160),
      companySize: company.companySize.slice(0, 120),
      location: company.location.slice(0, 200),
      website: company.website.slice(0, 200),
      description: company.description.slice(0, 2000),
      hrContact: company.hrContact.slice(0, 120),
      hrEmail: company.hrEmail.slice(0, 160),
      hrPhone: company.hrPhone.slice(0, 40),
      planTier: company.planTier,
      creditsRemaining: Math.max(0, company.creditsRemaining),
      monthlyCreditsLimit: Math.max(0, company.monthlyCreditsLimit),
      createdAt: createdAtValue,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadCompanyProfileFromFirestore(
  user: FirebaseUser
): Promise<CompanyProfile | null> {
  const path = `companies/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'companies', user.uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      ownerId: d.ownerId,
      companyName: d.companyName,
      industry: d.industry || '',
      companySize: d.companySize || '',
      location: d.location || '',
      website: d.website || '',
      description: d.description || '',
      hrContact: d.hrContact || '',
      hrEmail: d.hrEmail || '',
      hrPhone: d.hrPhone || '',
      planTier: d.planTier || 'pro',
      creditsRemaining: typeof d.creditsRemaining === 'number' ? d.creditsRemaining : 250,
      monthlyCreditsLimit: typeof d.monthlyCreditsLimit === 'number' ? d.monthlyCreditsLimit : 250,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveCandidateWorkspaceToFirestore(
  user: FirebaseUser,
  profile: CandidateProfile,
  skills: SkillItem[],
  breakdown: ConfidenceBreakdown
): Promise<void> {
  const path = `candidates/${user.uid}`;
  const candRef = doc(db, 'candidates', user.uid);
  try {
    const snap = await getDoc(candRef);
    const createdAtValue = snap.exists()
      ? (snap.data().createdAt as Timestamp) || serverTimestamp()
      : serverTimestamp();

    const rawScore = Number(profile.confidenceScore);
    const safeConfidenceScore = Number.isFinite(rawScore)
      ? Math.max(0, Math.min(100, Math.round(rawScore)))
      : 0;

    const payload = {
      ownerId: user.uid,
      fullName: (profile.fullName || 'Candidate').trim().slice(0, 120) || 'Candidate',
      city: (profile.city || 'Islamabad, Pakistan').slice(0, 120),
      university: (profile.education.university || '').slice(0, 160),
      degree: (profile.education.degree || '').slice(0, 160),
      graduationYear: (profile.education.graduationYear || '').slice(0, 16),
      gpa: (profile.education.gpa || '').slice(0, 32),
      experience: (profile.experience || '').slice(0, 200),
      preferredRole: (profile.preferredRole || 'Software Developer').slice(0, 160),
      cvFileName: (profile.cvFileName || '').slice(0, 160),
      cvFileSize: (profile.cvFileSize || '').slice(0, 40),
      confidenceScore: safeConfidenceScore,
      verifiedCount: Math.max(0, Math.min(40, skills.filter((s) => s.status === 'VERIFIED').length)),
      technicalSkills: profile.technicalSkills.slice(0, 40),
      skills: skills.slice(0, 40).map((s) => ({
        id: s.id,
        name: s.name,
        category: s.category,
        status: s.status,
        confidence: s.confidence,
        ...(s.proficiency ? { proficiency: s.proficiency } : {}),
        ...(s.experienceDuration ? { experienceDuration: s.experienceDuration.slice(0, 60) } : {}),
        ...(s.description ? { description: s.description.slice(0, 240) } : {}),
        score: s.score ?? null,
        evidenceSource: s.evidenceSource ?? '',
        extractionConfidence: s.extractionConfidence ?? 85,
        sourceFromCv: s.sourceFromCv ?? '',
        verifiedAt: s.verifiedAt ?? '',
        verifiedNotes: s.verifiedNotes ?? '',
      })),
      breakdown: {
        skillAssessment: breakdown.skillAssessment,
        problemSolving: breakdown.problemSolving,
        practicalApplication: breakdown.practicalApplication,
        cvEvidence: breakdown.cvEvidence,
        skillConsistency: breakdown.skillConsistency,
      },
      passportId: (profile.passportId || `CP-PK-2026-${user.uid.slice(0, 6).toUpperCase()}`).slice(0, 64),
      createdAt: createdAtValue,
      updatedAt: serverTimestamp(),
    };

    await setDoc(candRef, payload);

    if (profile.email || profile.phone) {
      const privRef = doc(db, 'users', user.uid, 'private', 'contact');
      const privSnap = await getDoc(privRef);
      const privCreatedAt = privSnap.exists()
        ? (privSnap.data().createdAt as Timestamp) || serverTimestamp()
        : serverTimestamp();
      await setDoc(privRef, {
        ownerId: user.uid,
        email: (profile.email || user.email || 'user@competia.ai').slice(0, 160),
        phone: (profile.phone || '').slice(0, 40),
        createdAt: privCreatedAt,
        updatedAt: serverTimestamp(),
      });
    }

    await upsertPassportToFirestore(user, payload.passportId, profile, skills);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function upsertPassportToFirestore(
  user: FirebaseUser,
  passportId: string,
  profile: CandidateProfile,
  skills: SkillItem[],
  revoked = false
): Promise<PassportRecord> {
  const cleanId = passportId.replace(/[^a-zA-Z0-9_-]/g, '-');
  const path = `passports/${cleanId}`;
  const passRef = doc(db, 'passports', cleanId);
  const verifiedSkills = skills
    .filter((s) => s.status === 'VERIFIED' || s.status === 'TESTED')
    .slice(0, 20)
    .map((s) => ({ name: s.name, score: s.score ?? 80 }));
  const sha = await computeShortSha256(
    `${cleanId}:${profile.fullName}:${profile.confidenceScore}:${verifiedSkills.map((s) => s.name).join(',')}`
  );

  try {
    const snap = await getDoc(passRef);
    const createdAtValue = snap.exists()
      ? (snap.data().createdAt as Timestamp) || serverTimestamp()
      : serverTimestamp();

    const record = {
      passportId: cleanId,
      ownerId: user.uid,
      candidateName: profile.fullName.slice(0, 120),
      preferredRole: profile.preferredRole.slice(0, 160),
      university: profile.education.university.slice(0, 160),
      confidenceScore: Math.max(0, Math.min(100, Math.round(profile.confidenceScore))),
      verifiedSkills,
      sha256Hash: sha,
      issuedLabel: new Date().toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }),
      revoked,
      createdAt: createdAtValue,
      updatedAt: serverTimestamp(),
    };
    await setDoc(passRef, record);
    return {
      passportId: record.passportId,
      ownerId: record.ownerId,
      candidateName: record.candidateName,
      preferredRole: record.preferredRole,
      university: record.university,
      confidenceScore: record.confidenceScore,
      verifiedSkills: record.verifiedSkills,
      sha256Hash: record.sha256Hash,
      issuedLabel: record.issuedLabel,
      revoked: record.revoked,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchPassportById(passportId: string): Promise<PassportRecord | null> {
  const cleanId = passportId
    .trim()
    .replace(/^https?:\/\/[^/]+\/(?:verify\/|\?verify=)/i, '')
    .replace(/^\?verify=/i, '')
    .replace(/[^a-zA-Z0-9_-]/g, '-');
  if (!cleanId) return null;
  const path = `passports/${cleanId}`;
  try {
    const snap = await getDoc(doc(db, 'passports', cleanId));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      passportId: d.passportId,
      ownerId: d.ownerId,
      candidateName: d.candidateName,
      preferredRole: d.preferredRole || 'Software Developer',
      university: d.university || 'Competia Verified',
      confidenceScore: d.confidenceScore,
      verifiedSkills: Array.isArray(d.verifiedSkills) ? d.verifiedSkills : [],
      sha256Hash: d.sha256Hash,
      issuedLabel: d.issuedLabel || 'Verified',
      revoked: Boolean(d.revoked),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function loadCandidateWorkspaceFromFirestore(user: FirebaseUser): Promise<{
  profile?: Partial<CandidateProfile>;
  skills?: SkillItem[];
  breakdown?: ConfidenceBreakdown;
} | null> {
  const path = `candidates/${user.uid}`;
  try {
    const [snap, privSnap] = await Promise.all([
      getDoc(doc(db, 'candidates', user.uid)),
      getDoc(doc(db, 'users', user.uid, 'private', 'contact')).catch(() => null),
    ]);
    if (!snap.exists()) return null;
    const d = snap.data();
    let privateEmail = user.email || '';
    let privatePhone = '';
    if (privSnap && privSnap.exists()) {
      privateEmail = privSnap.data().email || privateEmail;
      privatePhone = privSnap.data().phone || '';
    }
    return {
      profile: {
        fullName: d.fullName,
        email: privateEmail,
        phone: privatePhone,
        city: d.city,
        education: {
          university: d.university || '',
          degree: d.degree || '',
          graduationYear: d.graduationYear || '',
          gpa: d.gpa || '',
        },
        experience: d.experience,
        preferredRole: d.preferredRole,
        technicalSkills: Array.isArray(d.technicalSkills) ? d.technicalSkills : [],
        cvFileName: d.cvFileName,
        cvFileSize: d.cvFileSize,
        confidenceScore: d.confidenceScore,
        verifiedCount: d.verifiedCount,
        passportId: d.passportId,
      },
      skills: Array.isArray(d.skills) ? (d.skills as SkillItem[]) : undefined,
      breakdown: d.breakdown as ConfidenceBreakdown | undefined,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function saveJobToFirestore(user: FirebaseUser, job: JobListing): Promise<void> {
  const path = `jobs/${job.id}`;
  try {
    const jobRef = doc(db, 'jobs', job.id);
    const snap = await getDoc(jobRef);
    const createdAtValue = snap.exists()
      ? (snap.data().createdAt as Timestamp) || serverTimestamp()
      : serverTimestamp();
    await setDoc(jobRef, {
      ownerId: user.uid,
      title: job.title.slice(0, 160),
      company: job.company.slice(0, 160),
      location: job.location.slice(0, 160),
      type: job.type.slice(0, 64),
      salaryRange: job.salaryRange.slice(0, 120),
      department: job.department.slice(0, 120),
      ...(job.industry ? { industry: job.industry.slice(0, 120) } : {}),
      description: job.description.slice(0, 4000),
      requiredSkills: job.requiredSkills.slice(0, 20).map((s) => ({
        name: s.name,
        priority: s.priority,
      })),
      responsibilities: job.responsibilities.slice(0, 20),
      qualifications: job.qualifications.slice(0, 20),
      assessmentDurationMinutes: Math.max(5, Math.min(180, job.assessmentDurationMinutes || 35)),
      applicantsCount: job.applicantsCount || 0,
      postedDate: job.postedDate || 'Just now',
      status: job.status || 'Open',
      createdAt: createdAtValue,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function fetchJobsFromFirestore(): Promise<JobListing[]> {
  const path = 'jobs';
  try {
    const q = query(collection(db, 'jobs'), where('status', '==', 'Open'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        ownerId: d.ownerId,
        title: d.title,
        company: d.company,
        location: d.location,
        type: d.type || 'Full-time',
        salaryRange: d.salaryRange || 'Market Competitive',
        department: d.department || 'Engineering',
        ...(d.industry ? { industry: d.industry } : {}),
        description: d.description,
        requiredSkills: d.requiredSkills || [],
        responsibilities: d.responsibilities || [],
        qualifications: d.qualifications || [],
        assessmentDurationMinutes: d.assessmentDurationMinutes || 35,
        applicantsCount: d.applicantsCount || 0,
        postedDate: d.postedDate || 'Recent',
        status: d.status || 'Open',
      };
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveApplicationToFirestore(
  user: FirebaseUser,
  appRecord: ApplicationRecord,
  isExistingUpdate = false
): Promise<void> {
  const cleanAppId = appRecord.id.replace(/[^a-zA-Z0-9_-]/g, '-');
  const path = `applications/${cleanAppId}`;
  try {
    const appRef = doc(db, 'applications', cleanAppId);
    if (isExistingUpdate) {
      await updateDoc(appRef, {
        status: appRecord.status,
        ...(appRecord.assessmentId ? { assessmentId: appRecord.assessmentId.slice(0, 128) } : {}),
        ...(appRecord.submissionId ? { submissionId: appRecord.submissionId.slice(0, 128) } : {}),
        ...(appRecord.evaluationId ? { evaluationId: appRecord.evaluationId.slice(0, 128) } : {}),
        ...(appRecord.evaluationSource
          ? { evaluationSource: appRecord.evaluationSource.slice(0, 64) }
          : {}),
        ...(typeof appRecord.assessmentScore === 'number'
          ? { assessmentScore: appRecord.assessmentScore }
          : {}),
        ...(typeof appRecord.confidenceScore === 'number'
          ? { confidenceScore: appRecord.confidenceScore }
          : {}),
        ...(appRecord.submittedCode
          ? { submittedCode: appRecord.submittedCode.slice(0, 12000) }
          : {}),
        ...(appRecord.evaluationSummary
          ? { evaluationSummary: appRecord.evaluationSummary.slice(0, 2000) }
          : {}),
        ...(appRecord.breakdown ? { breakdown: appRecord.breakdown } : {}),
        ...(appRecord.verifiedSkillsSnapshot
          ? { verifiedSkillsSnapshot: appRecord.verifiedSkillsSnapshot.slice(0, 20) }
          : {}),
        updatedAt: serverTimestamp(),
      });
      return;
    }

    await setDoc(appRef, {
      ownerId: user.uid,
      ...(appRecord.employerOwnerId ? { employerOwnerId: appRecord.employerOwnerId } : {}),
      jobId: appRecord.jobId.replace(/[^a-zA-Z0-9_-]/g, '-'),
      jobTitle: appRecord.jobTitle.slice(0, 160),
      company: appRecord.company.slice(0, 160),
      candidateName: (appRecord.candidateName || user.displayName || 'Candidate').slice(0, 120),
      appliedDate: appRecord.appliedDate.slice(0, 64),
      status: appRecord.status,
      ...(appRecord.assessmentId ? { assessmentId: appRecord.assessmentId.slice(0, 128) } : {}),
      ...(appRecord.submissionId ? { submissionId: appRecord.submissionId.slice(0, 128) } : {}),
      ...(appRecord.evaluationId ? { evaluationId: appRecord.evaluationId.slice(0, 128) } : {}),
      ...(appRecord.evaluationSource
        ? { evaluationSource: appRecord.evaluationSource.slice(0, 64) }
        : {}),
      ...(typeof appRecord.assessmentScore === 'number'
        ? { assessmentScore: appRecord.assessmentScore }
        : {}),
      ...(typeof appRecord.confidenceScore === 'number'
        ? { confidenceScore: appRecord.confidenceScore }
        : {}),
      ...(appRecord.submittedCode
        ? { submittedCode: appRecord.submittedCode.slice(0, 12000) }
        : {}),
      ...(appRecord.evaluationSummary
        ? { evaluationSummary: appRecord.evaluationSummary.slice(0, 2000) }
        : {}),
      ...(appRecord.breakdown ? { breakdown: appRecord.breakdown } : {}),
      ...(appRecord.verifiedSkillsSnapshot
        ? { verifiedSkillsSnapshot: appRecord.verifiedSkillsSnapshot.slice(0, 20) }
        : {}),
      ...(appRecord.interviewDetails
        ? { interviewDetails: appRecord.interviewDetails.slice(0, 500) }
        : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, isExistingUpdate ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function updateApplicationHiringDecisionToFirestore(
  applicationId: string,
  status: ApplicationStatus,
  interviewDetails?: string
): Promise<void> {
  const cleanAppId = applicationId.replace(/[^a-zA-Z0-9_-]/g, '-');
  const path = `applications/${cleanAppId}`;
  try {
    const ref = doc(db, 'applications', cleanAppId);
    await updateDoc(ref, {
      status,
      ...(interviewDetails ? { interviewDetails: interviewDetails.slice(0, 500) } : {}),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function createNotificationToFirestore(
  senderUid: string,
  payload: {
    recipientId: string;
    title: string;
    description: string;
    category: NotificationItem['category'];
    targetScreen: ScreenId;
  }
): Promise<void> {
  const id = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const path = `notifications/${id}`;
  try {
    await setDoc(doc(db, 'notifications', id), {
      recipientId: payload.recipientId,
      senderId: senderUid,
      title: payload.title.slice(0, 160),
      description: payload.description.slice(0, 500),
      category: payload.category,
      targetScreen: payload.targetScreen,
      unread: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function markNotificationReadToFirestore(id: string): Promise<void> {
  const path = `notifications/${id}`;
  try {
    await updateDoc(doc(db, 'notifications', id), {
      unread: false,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function recordBillingTransactionToFirestore(
  user: FirebaseUser,
  record: Omit<BillingRecordItem, 'id' | 'ownerId' | 'createdAtLabel'>
): Promise<string> {
  const id = `bill-${Date.now()}`;
  const path = `billingRecords/${id}`;
  try {
    await setDoc(doc(db, 'billingRecords', id), {
      ownerId: user.uid,
      companyName: record.companyName.slice(0, 160),
      planTier: record.planTier,
      amountPkr: record.amountPkr,
      creditsAdded: record.creditsAdded,
      paymentMethod: record.paymentMethod,
      referenceCode: record.referenceCode.slice(0, 80),
      status: record.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function resetAllBillingRevenueByAdmin(): Promise<number> {
  const path = 'billingRecords';
  let totalDeleted = 0;
  try {
    for (let pass = 0; pass < 25; pass++) {
      const snap = await getDocs(query(collection(db, 'billingRecords'), limit(400)));
      if (snap.empty) break;
      const batch = writeBatch(db);
      snap.docs.forEach((docSnap) => {
        batch.delete(docSnap.ref);
      });
      await batch.commit();
      totalDeleted += snap.size;
      if (snap.size < 400) break;
    }
    return totalDeleted;
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function updateUserStatusByAdmin(
  uid: string,
  status: 'Active' | 'Suspended' | 'Pending Review'
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateUserRoleAndStatusByAdmin(
  adminUser: FirebaseUser,
  uid: string,
  nextRole: 'candidate' | 'employer' | 'admin',
  nextStatus: 'Active' | 'Suspended' | 'Pending Review'
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      role: nextRole,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });

    const adminMarkerRef = doc(db, 'admins', uid);
    if (nextRole === 'admin') {
      const existingMarker = await getDoc(adminMarkerRef).catch(() => null);
      const createdAtVal =
        existingMarker && existingMarker.exists()
          ? (existingMarker.data().createdAt as Timestamp) || serverTimestamp()
          : serverTimestamp();
      await setDoc(adminMarkerRef, {
        uid,
        grantedBy: adminUser.uid,
        createdAt: createdAtVal,
        updatedAt: serverTimestamp(),
      });
    } else if (uid !== adminUser.uid) {
      await deleteDoc(adminMarkerRef).catch(() => {});
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function provisionUserAccountByAdmin(
  adminUser: FirebaseUser,
  payload: {
    fullName: string;
    email: string;
    phone?: string;
    password: string;
    role: 'candidate' | 'employer' | 'admin';
    status?: 'Active' | 'Pending Review';
  }
): Promise<{ uid: string; email: string }> {
  const cleanEmail = payload.email.trim();
  const cleanName = payload.fullName.trim() || 'Competia User';
  const cleanPhone = (payload.phone || '').trim();
  const initialStatus: 'Active' | 'Pending Review' =
    payload.status || (payload.role === 'employer' ? 'Active' : 'Active');

  const secondaryApp = initializeApp(
    firebaseConfig,
    `admin-provisioner-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
  );
  const secondaryAuth = getAuth(secondaryApp);

  let createdUid = '';
  try {
    const cred = await createUserWithEmailAndPassword(
      secondaryAuth,
      cleanEmail,
      payload.password
    );
    const newUser = cred.user;
    createdUid = newUser.uid;
    await updateProfile(newUser, { displayName: cleanName.slice(0, 120) });
  } catch (err) {
    throw new Error(formatFirebaseAuthError(err));
  } finally {
    await signOut(secondaryAuth).catch(() => {});
    await deleteApp(secondaryApp).catch(() => {});
  }

  const userPath = `users/${createdUid}`;
  try {
    await setDoc(doc(db, 'users', createdUid), {
      uid: createdUid,
      displayName: cleanName.slice(0, 120),
      role: payload.role,
      status: initialStatus,
      otpVerified: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'users', createdUid, 'private', 'contact'), {
      ownerId: createdUid,
      email: cleanEmail.slice(0, 160),
      phone: cleanPhone.slice(0, 40),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (payload.role === 'admin') {
      await setDoc(doc(db, 'admins', createdUid), {
        uid: createdUid,
        grantedBy: adminUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    return { uid: createdUid, email: cleanEmail };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, userPath);
  }
}

export async function saveAssessmentRuleToFirestore(
  user: FirebaseUser,
  rule: AssessmentRuleRecord
): Promise<void> {
  const cleanId = rule.id.replace(/[^a-zA-Z0-9_-]/g, '-');
  const path = `assessmentRules/${cleanId}`;
  try {
    const ref = doc(db, 'assessmentRules', cleanId);
    const snap = await getDoc(ref);
    const createdAtValue = snap.exists()
      ? (snap.data().createdAt as Timestamp) || serverTimestamp()
      : serverTimestamp();
    await setDoc(ref, {
      category: rule.category.slice(0, 120),
      title: rule.title.slice(0, 200),
      summary: rule.summary.slice(0, 1000),
      weightLabel: rule.weightLabel.slice(0, 64),
      status: rule.status,
      createdBy: snap.exists() ? snap.data().createdBy : user.uid,
      createdAt: createdAtValue,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveEscalatedCaseResolutionToFirestore(
  user: FirebaseUser,
  item: EscalatedCaseRecord
): Promise<void> {
  const cleanId = item.id.replace(/[^a-zA-Z0-9_-]/g, '-');
  const path = `escalatedCases/${cleanId}`;
  try {
    const ref = doc(db, 'escalatedCases', cleanId);
    const snap = await getDoc(ref);
    const createdAtValue = snap.exists()
      ? (snap.data().createdAt as Timestamp) || serverTimestamp()
      : serverTimestamp();
    await setDoc(ref, {
      candidateName: item.candidateName.slice(0, 120),
      assessmentTitle: item.assessmentTitle.slice(0, 200),
      flagReason: item.flagReason.slice(0, 1000),
      aiConfidence: item.aiConfidence,
      status: item.status,
      resolvedBy: user.uid,
      createdAt: createdAtValue,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
