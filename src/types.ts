export type ScreenId =
  | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10
  | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19
  | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28
  | 29 | 30 | 31 | 32 | 33 | 34;

export type ScreenGroup =
  | 'SHARED + CANDIDATE START'
  | 'CANDIDATE COMPLETION'
  | 'EMPLOYER / HR PORTAL'
  | 'ADMIN PORTAL';

export interface ScreenMetadata {
  id: ScreenId;
  numberStr: string;
  title: string;
  group: ScreenGroup;
  description: string;
  suggestedRole: 'candidate' | 'employer' | 'admin' | 'shared';
}

export type SkillStatus = 'CLAIMED' | 'TESTED' | 'VERIFIED' | 'REVIEW_REQUIRED';

export interface SkillItem {
  id: string;
  name: string;
  category: 'technical' | 'framework' | 'problem_solving' | 'database';
  status: SkillStatus;
  confidence: 'High' | 'Medium' | 'Low';
  score?: number;
  evidenceSource?: string;
  extractionConfidence?: number;
  sourceFromCv?: string;
  verifiedAt?: string;
  verifiedNotes?: string;
}

export interface ExtractedProject {
  title: string;
  summary: string;
}

export interface ConfidenceBreakdown {
  skillAssessment: number; // out of 30
  problemSolving: number; // out of 25
  practicalApplication: number; // out of 20
  cvEvidence: number; // out of 15
  skillConsistency: number; // out of 10
}

export interface CandidateProfile {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  education: {
    university: string;
    degree: string;
    graduationYear: string;
    gpa: string;
  };
  experience: string;
  preferredRole: string;
  technicalSkills: string[];
  softSkills: string[];
  languages: string[];
  cvFileName?: string;
  cvFileSize?: string;
  extractedProjects?: ExtractedProject[];
  confidenceScore: number;
  verifiedCount: number;
  passportId?: string;
}

export interface CompanyProfile {
  ownerId?: string;
  companyName: string;
  industry: string;
  companySize: string;
  location: string;
  website: string;
  description: string;
  hrContact: string;
  hrEmail: string;
  hrPhone: string;
  planTier: 'basic' | 'pro' | 'enterprise';
  creditsRemaining: number;
  monthlyCreditsLimit: number;
}

export interface JobListing {
  id: string;
  ownerId?: string;
  title: string;
  company: string;
  location: string;
  type: string;
  salaryRange: string;
  department: string;
  description: string;
  requiredSkills: { name: string; priority: 'Critical' | 'High' | 'Medium'; rationale?: string }[];
  responsibilities: string[];
  qualifications: string[];
  assessmentDurationMinutes: number;
  applicantsCount: number;
  postedDate: string;
  status?: 'Open' | 'Closed' | 'Draft';
}

export interface DraftJobVacancy {
  title: string;
  company: string;
  department: string;
  location: string;
  type: string;
  salaryRange: string;
  description: string;
  education: string;
  minExperience: string;
  analyzedSkills: {
    id: string;
    name: string;
    importance: 'Critical' | 'High' | 'Medium' | 'Low';
    rationale: string;
  }[];
  responsibilities: string[];
  qualifications: string[];
  assessmentDurationMinutes: number;
}

export type ApplicationStatus =
  | 'Applied'
  | 'Assessment Pending'
  | 'Assessment Completed'
  | 'Under HR Review'
  | 'Shortlisted'
  | 'Interview Scheduled'
  | 'Hired'
  | 'Rejected'
  | 'Withdrawn'
  | 'Closed';

export interface ApplicationRecord {
  id: string;
  ownerId?: string;
  employerOwnerId?: string;
  jobId: string;
  jobTitle: string;
  company: string;
  candidateName?: string;
  appliedDate: string;
  status: ApplicationStatus;
  assessmentScore?: number;
  confidenceScore?: number;
  submittedCode?: string;
  evaluationSummary?: string;
  breakdown?: ConfidenceBreakdown;
  verifiedSkillsSnapshot?: { name: string; score?: number }[];
  interviewDetails?: string;
}

export interface ApplicantCandidate {
  id: string;
  applicationId?: string;
  ownerId?: string;
  name: string;
  avatar: string;
  email: string;
  phone: string;
  location: string;
  experience: string;
  keySkills: string[];
  assessmentScore: number;
  confidenceScore: number;
  verifiedSkillsCount: number;
  status: 'Shortlisted' | 'Under Review' | 'Interview Scheduled' | 'Pending Assessment' | 'Hired' | 'Rejected';
  breakdown: ConfidenceBreakdown;
  cvProject: string;
  assessmentEvidence: string;
  integritySignals: string;
  submittedCode?: string;
}

export interface AssessmentTask {
  id: number;
  title: string;
  type: 'coding' | 'system_design' | 'sql_query';
  skill: string;
  duration: string;
  problemStatement: string;
  inputDescription: string;
  expectedOutput: string;
  exampleInput: string;
  exampleOutput: string;
  starterCode: string;
  solutionRubrics: string[];
}

export interface AssessmentEvaluationResult {
  taskId: number;
  taskTitle: string;
  skillTested: string;
  submittedCode: string;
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
  evaluatedAt: string;
}

export interface PassportRecord {
  passportId: string;
  ownerId?: string;
  candidateName: string;
  preferredRole: string;
  university: string;
  confidenceScore: number;
  verifiedSkills: { name: string; score?: number }[];
  sha256Hash: string;
  issuedLabel: string;
  revoked?: boolean;
}

export interface AssessmentRuleRecord {
  id: string;
  category: string;
  title: string;
  summary: string;
  weightLabel: string;
  status: 'Verified In Production' | 'Active' | 'Pending Audit';
}

export interface EscalatedCaseRecord {
  id: string;
  candidateName: string;
  assessmentTitle: string;
  flagReason: string;
  aiConfidence: number;
  status: 'Review Required' | 'Approved' | 'Interview Requested';
  resolvedBy?: string;
}

export interface NotificationItem {
  id: string;
  recipientId: string;
  senderId?: string;
  title: string;
  description: string;
  timestamp: string;
  category: 'assessment' | 'application' | 'verification' | 'audit' | 'hiring';
  targetScreen: ScreenId;
  unread: boolean;
}

export interface BillingRecordItem {
  id: string;
  ownerId?: string;
  companyName: string;
  planTier: 'basic' | 'pro' | 'enterprise';
  amountPkr: number;
  creditsAdded: number;
  paymentMethod: 'jazzcash' | 'easypaisa' | 'card';
  referenceCode: string;
  status: 'Recorded (Manual/Simulated)' | 'Confirmed';
  createdAtLabel?: string;
  createdAtMs?: number;
}

export interface PlatformUserRecord {
  uid: string;
  displayName: string;
  email?: string;
  phone?: string;
  companyName?: string;
  industry?: string;
  planTier?: string;
  role: 'candidate' | 'employer' | 'admin';
  status: 'Active' | 'Suspended' | 'Pending Review';
  otpVerified?: boolean;
  joinedLabel?: string;
}

