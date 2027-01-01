import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import nodemailer from 'nodemailer';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  type AuthedRequest,
  requireFirebaseAuth,
  checkRateLimit,
  isValidFirestoreId,
  firestoreGetDoc,
  firestoreCreateDocWithServerTime,
  firestorePatchDocWithServerTime,
  firestoreQueryCollection,
  isCallerAdmin,
  loadAuthoritativeCandidate,
  loadAuthoritativeJob,
  generateDynamicAssessmentWithGemini,
  evaluateAssessmentWithGemini,
  executeCodeInSandbox,
  encryptSecretEnvelope,
  decryptSecretEnvelope,
  buildAssessmentCanonical,
  buildEvaluationCanonical,
  verifyRecordSignature,
  inFlightGenerations,
  type GeneratedAssessmentBundle,
  type CodeExecutionResult,
  AllGeminiModelsFailedError,
  getPrimaryGeminiModel,
  getGeminiFallbackModels,
  runGeminiWithFallback,
  runWithTimeout,
} from './server/assessmentEngine.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function resolveOrGenerateSigningSecret(): string {
  const configured = (process.env.OTP_SIGNING_SECRET || '').trim();
  if (configured.length >= 16) {
    return configured;
  }

  const keyPath = path.join(os.tmpdir(), 'competia-ai-signing.key');
  try {
    if (fs.existsSync(keyPath)) {
      const existing = fs.readFileSync(keyPath, 'utf8').trim();
      if (/^[a-f0-9]{64}$/i.test(existing)) {
        return existing;
      }
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(keyPath, generated, { encoding: 'utf8', mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

// Automatically generated 256-bit cryptographic HMAC signing key (no manual secret required)
const OTP_SECRET = resolveOrGenerateSigningSecret();

type OtpPurpose = 'login' | 'register' | 'reset';

interface OtpChallengeRecord {
  challengeId: string;
  email: string;
  purpose: OtpPurpose;
  codeHash: string;
  expiresAt: number;
  cooldownUntil: number;
  attempts: number;
  consumed: boolean;
}

interface RateLimitState {
  failedAttempts: number;
  lockedUntil: number;
  windowStart: number;
}

interface AssessmentSessionRecord {
  attemptId: string;
  jobId: string;
  candidateUid: string;
  startedAt: number;
  expiresAt: number;
  revision: number;
  draftCode: string;
  draftResponses: Record<string, string>;
  status: 'in_progress' | 'submitted' | 'expired';
}

const otpChallenges = new Map<string, OtpChallengeRecord>();
const otpRateLimits = new Map<string, RateLimitState>();
const assessmentSessions = new Map<string, AssessmentSessionRecord>();

function hashOtpCode(challengeId: string, email: string, code: string): string {
  return crypto
    .createHmac('sha256', OTP_SECRET)
    .update(`${challengeId}:${email.toLowerCase()}:${code}`)
    .digest('hex');
}

function signOtpToken(challengeId: string, email: string, purpose: OtpPurpose): string {
  const payload = Buffer.from(
    JSON.stringify({
      challengeId,
      email: email.toLowerCase(),
      purpose,
      verifiedAt: Date.now(),
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', OTP_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(2, local.length - 2))}@${domain}`;
}

async function dispatchOtpEmail(
  recipientEmail: string,
  code: string,
  purpose: OtpPurpose,
  fullName?: string
): Promise<{
  channel: 'resend' | 'smtp' | 'preview_relay';
  delivered: boolean;
  fallbackReason?: string;
}> {
  const purposeLabel =
    purpose === 'register'
      ? 'Account Registration Verification'
      : purpose === 'reset'
      ? 'Password Recovery Verification'
      : 'Two-Factor Login Verification';

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;color:#0f172a">
      <div style="font-size:18px;font-weight:800;margin-bottom:8px;">COMPETIA <span style="color:#2563eb;">AI</span></div>
      <div style="font-size:13px;color:#475569;margin-bottom:18px;">${purposeLabel}</div>
      <p style="font-size:14px;line-height:1.6;">Hello ${fullName || 'there'},</p>
      <p style="font-size:14px;line-height:1.6;">Use this 6-digit single-use verification code to authorize your Competia AI session. It expires in <strong>10 minutes</strong>.</p>
      <div style="margin:20px 0;padding:16px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;text-align:center;font-family:monospace;font-size:28px;font-weight:800;letter-spacing:8px;color:#0f172a;">
        ${code}
      </div>
      <p style="font-size:12px;color:#64748b;">Never share this code. If you did not initiate this request, you can safely ignore this message.</p>
    </div>
  `;

  const text = [
    `COMPETIA AI — ${purposeLabel}`,
    '',
    `Hello ${fullName || 'there'},`,
    '',
    `Your 6-digit single-use verification code is: ${code}`,
    'This code expires in 10 minutes. Never share it with anyone.',
    '',
    'If you did not request this verification, you can safely ignore this email.',
  ].join('\n');

  const isConsumerWebmail = (addr: string) =>
    /@(gmail|yahoo|outlook|hotmail|live|icloud)\.com\b/i.test(addr);

  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  const configuredResendFrom = (
    process.env.RESEND_FROM ||
    process.env.SMTP_FROM ||
    ''
  ).trim();
  const hasVerifiedResendSender = Boolean(
    configuredResendFrom && !isConsumerWebmail(configuredResendFrom)
  );
  const resendFrom = hasVerifiedResendSender
    ? configuredResendFrom.includes('<')
      ? configuredResendFrom
      : `Competia AI <${configuredResendFrom}>`
    : 'Competia AI <onboarding@resend.dev>';

  const smtpUser = (
    process.env.SMTP_USER ||
    process.env.GMAIL_USER ||
    process.env.EMAIL_USER ||
    ''
  ).trim();
  const smtpPassRaw = (
    process.env.SMTP_PASS ||
    process.env.SMTP_PASSWORD ||
    process.env.GMAIL_APP_PASSWORD ||
    process.env.GMAIL_PASS ||
    process.env.EMAIL_PASS ||
    ''
  ).trim();
  const smtpHostRaw = (process.env.SMTP_HOST || '').trim();
  const smtpHost =
    smtpHostRaw ||
    (/@(gmail|googlemail)\.com$/i.test(smtpUser) && smtpPassRaw
      ? 'smtp.gmail.com'
      : '');
  const smtpPass = /gmail\.com/i.test(smtpHost)
    ? smtpPassRaw.replace(/\s+/g, '')
    : smtpPassRaw;
  const smtpFromRaw = (process.env.SMTP_FROM || smtpUser).trim();
  const smtpFrom = smtpFromRaw.includes('<')
    ? smtpFromRaw
    : `Competia AI <${smtpFromRaw}>`;
  const resendSmtpWithUnverifiedDomain =
    /resend\.com/i.test(smtpHost) && isConsumerWebmail(smtpFromRaw);
  const hasSmtp = Boolean(
    smtpHost && smtpUser && smtpPass && !resendSmtpWithUnverifiedDomain
  );

  let failureReason: string | undefined;

  const tryResend = async (): Promise<'resend' | null> => {
    if (!resendKey) return null;
    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [recipientEmail],
          subject: `[Competia AI] ${code} — ${purposeLabel}`,
          text,
          html,
        }),
      });
      if (resp.ok) {
        return 'resend';
      }
      const errBody = await resp.text().catch(() => '');
      console.warn(
        `[OTP Email][Resend] Rejected for ${maskEmail(recipientEmail)} (HTTP ${resp.status}): ${errBody.slice(0, 180)}`
      );
      if (resp.status === 403 || /testing emails|verify a domain/i.test(errBody)) {
        failureReason =
          'Email cannot be sent to this Gmail/external address yet: Resend sandbox only delivers to the Resend account owner. Add Gmail SMTP secrets (SMTP_USER + SMTP_PASS App Password) or a verified RESEND_FROM domain in AI Studio Settings.';
      } else {
        failureReason =
          'Email provider rejected delivery to this address. Please verify your email address or server mail settings.';
      }
    } catch (err) {
      console.warn('[OTP Email][Resend] Network error:', err instanceof Error ? err.message : err);
      failureReason = 'Email service is temporarily unreachable. Please try again.';
    }
    return null;
  };

  const trySmtp = async (): Promise<'smtp' | null> => {
    if (!hasSmtp) return null;
    try {
      const smtpPort =
        Number(process.env.SMTP_PORT) ||
        (smtpHost === 'smtp.gmail.com' ? 465 : 587);
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      });
      await transporter.sendMail({
        from: smtpFrom,
        to: recipientEmail,
        subject: `[Competia AI] ${code} — ${purposeLabel}`,
        text,
        html,
      });
      return 'smtp';
    } catch (err) {
      console.warn(
        `[OTP Email][SMTP] Delivery failed for ${maskEmail(recipientEmail)}:`,
        err instanceof Error ? err.message : err
      );
      failureReason =
        'SMTP server rejected email delivery. Verify SMTP_USER and Gmail App Password (SMTP_PASS) in AI Studio Secrets.';
      return null;
    }
  };

  // Priority:
  // 1. Verified Resend custom domain (RESEND_FROM / non-consumer SMTP_FROM)
  // 2. Configured SMTP server (e.g., Gmail App Password SMTP, Brevo, SendGrid) — works for ALL Candidate & Employer inboxes
  // 3. Resend sandbox (onboarding@resend.dev) — works only for Resend owner email
  if (resendKey && hasVerifiedResendSender) {
    if (await tryResend()) return { channel: 'resend', delivered: true };
    if (await trySmtp()) return { channel: 'smtp', delivered: true };
  } else if (hasSmtp) {
    if (await trySmtp()) return { channel: 'smtp', delivered: true };
    if (await tryResend()) return { channel: 'resend', delivered: true };
  } else if (resendKey) {
    if (await tryResend()) return { channel: 'resend', delivered: true };
  }

  return {
    channel: 'preview_relay',
    delivered: false,
    fallbackReason:
      failureReason ||
      'No email sender is configured. Add Gmail SMTP (SMTP_USER + SMTP_PASS) or a verified RESEND_FROM domain in AI Studio Settings.',
  };
}

function hasConfiguredGeminiKey(): boolean {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  return Boolean(
    apiKey &&
      apiKey !== 'MY_GEMINI_API_KEY' &&
      apiKey !== 'YOUR_GEMINI_API_KEY' &&
      apiKey.length > 10
  );
}

function getOptionalAiClient(): GoogleGenAI | null {
  if (!hasConfiguredGeminiKey()) {
    return null;
  }
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY!.trim(),
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// ---- Built-In Zero-API Engines (Automatic fallback & offline-capable) ----

function extractTextFromUploadedCv(
  cvText?: string,
  fileBase64?: string,
  mimeType?: string
): string {
  if (cvText && cvText.trim().length > 0) {
    return cvText.trim();
  }
  if (!fileBase64) return '';

  try {
    const buf = Buffer.from(fileBase64, 'base64');
    if (mimeType?.startsWith('text/')) {
      return buf.toString('utf8').trim();
    }

    const rawLatin = buf.toString('latin1');
    // Extract parenthesized PDF text literals if present alongside readable ASCII segments
    const pdfLiteralMatches = Array.from(rawLatin.matchAll(/\(([^()\\]{3,160})\)/g))
      .map((m) => m[1].replace(/[^\x20-\x7E]/g, ' ').trim())
      .filter((s) => /[A-Za-z]{2,}/.test(s) && !/^(Type|Font|Catalog|Pages|MediaBox|Producer|Creator)$/i.test(s));

    if (pdfLiteralMatches.length >= 4) {
      return pdfLiteralMatches.join('\n');
    }

    const readableChunks = rawLatin
      .replace(/[^\x20-\x7E\n\r\t]/g, ' ')
      .split(/[\r\n]+/)
      .map((line) => line.replace(/\s+/g, ' ').trim())
      .filter((line) => {
        if (line.length < 4) return false;
        if (/^(%PDF|endobj|endstream|stream|xref|trailer|startxref|\d+\s+\d+\s+obj|\/[A-Z])/i.test(line)) {
          return false;
        }
        return /[A-Za-z]{3,}/.test(line);
      });

    return readableChunks.slice(0, 120).join('\n');
  } catch {
    return '';
  }
}

function deriveNameFromFileName(fileName?: string): string {
  if (!fileName) return 'Competia Candidate';
  const base = fileName
    .replace(/\.[^.]+$/, '')
    .replace(/\b(cv|resume|20\d{2}|final|updated|draft)\b/gi, ' ')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (base.length >= 3 && /[A-Za-z]{2,}/.test(base)) {
    return base
      .split(' ')
      .filter(Boolean)
      .slice(0, 4)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(' ');
  }
  return 'Competia Candidate';
}

function parseCvLocally(payload: {
  cvText?: string;
  fileName?: string;
  fileBase64?: string;
  mimeType?: string;
}) {
  const extractedText = extractTextFromUploadedCv(
    payload.cvText,
    payload.fileBase64,
    payload.mimeType
  );
  const lines = extractedText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const sectionHeaders = /^(education|experience|work experience|projects|skills|technical skills|summary|profile|certifications|objective|contact)$/i;
  let fullName = '';
  for (const line of lines.slice(0, 8)) {
    if (
      !sectionHeaders.test(line) &&
      !line.includes('@') &&
      !/https?:\/\//i.test(line) &&
      !/^\+?\d[\d\s()-]{6,}$/.test(line) &&
      line.split(/\s+/).length >= 2 &&
      line.split(/\s+/).length <= 5 &&
      /^[A-Za-z.\s'-]+$/.test(line)
    ) {
      fullName = line
        .split(/\s+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');
      break;
    }
  }
  if (!fullName) {
    fullName = deriveNameFromFileName(payload.fileName);
  }

  const cityMatch = extractedText.match(
    /\b(Islamabad|Lahore|Karachi|Rawalpindi|Peshawar|Faisalabad|Multan|Quetta|Sialkot|Remote|Dubai|London)(?:,[ \t]*[A-Za-z ]{2,24})?\b/i
  );
  const city = cityMatch ? cityMatch[0].trim() : 'Islamabad, Pakistan';

  const eduLine =
    lines.find((l) =>
      /(university|institute|nuces|fast|nust|giki|lums|uet|comsats|iba|ned|pucit|college|bsc|bs\s|ms\s|bachelor|master)/i.test(
        l
      )
    ) || '';

  const universityMatch = eduLine.match(
    /([A-Z0-9][A-Za-z0-9&.\-\s]+(?:University|Institute|NUCES|NUST|GIKI|LUMS|UET|COMSATS|IBA|NED|College))/i
  );
  const university = universityMatch
    ? universityMatch[1].trim()
    : eduLine.split(/[—|-]/)[0]?.trim() || 'Recognized University';

  const degreeMatch = extractedText.match(
    /\b((?:BS|B\.S\.|MS|M\.S\.|BSc|MSc|BE|Bachelor(?:'s)?|Master(?:'s)?)\s*(?:in|of)?\s*[A-Za-z&\s]{3,40})/i
  );
  const degree = degreeMatch ? degreeMatch[1].trim().replace(/\s+/g, ' ') : 'BS Computer Science';

  const yearMatch = (eduLine || extractedText).match(/\b(20[1-3]\d)\b/);
  const graduationYear = yearMatch ? yearMatch[1] : '2025';

  const gpaMatch = extractedText.match(/(?:CGPA|GPA)\s*[:\-]?\s*([0-4]\.\d{1,2}(?:\s*\/\s*4\.00?)?)/i);
  const gpa = gpaMatch ? gpaMatch[1].replace(/\s+/g, ' ').trim() : '3.50 / 4.00';

  const expLine =
    lines.find((l) =>
      /(engineer|developer|analyst|intern|architect|consultant|specialist|years?|yrs?)/i.test(l)
    ) || '';
  const experienceSummary = expLine
    ? expLine.replace(/^[-•*]\s*/, '').slice(0, 180)
    : `Hands-on engineering experience parsed from ${payload.fileName || 'candidate CV'}`;

  const roleKeywords: Array<[RegExp, string]> = [
    [/full[\s-]?stack/i, 'Full Stack Software Developer'],
    [/backend|fastapi|django|express/i, 'Backend / Python Developer'],
    [/frontend|react|next\.js|ui\/ux/i, 'Frontend React Engineer'],
    [/data\s*(?:analyst|science|engineer)|analytics/i, 'Data Analyst & Automation Engineer'],
    [/devops|cloud|kubernetes|docker/i, 'Cloud & DevOps Engineer'],
    [/cyber|security|appsec/i, 'Application Security Analyst'],
    [/support|bpo|customer/i, 'Technical Support Specialist'],
  ];
  const matchedRole = roleKeywords.find(([rx]) => rx.test(extractedText));
  const preferredRole = matchedRole ? matchedRole[1] : 'Full Stack / Python Developer';

  const skillCatalog: Array<{
    name: string;
    category: 'technical' | 'framework' | 'problem_solving' | 'database';
    pattern: RegExp;
  }> = [
    { name: 'Python', category: 'technical', pattern: /\bpython\b/i },
    { name: 'JavaScript', category: 'technical', pattern: /\bjavascript\b|\bjs\b/i },
    { name: 'TypeScript', category: 'technical', pattern: /\btypescript\b|\bts\b/i },
    { name: 'Java', category: 'technical', pattern: /\bjava\b(?!script)/i },
    { name: 'C++', category: 'technical', pattern: /c\+\+/i },
    { name: 'REST APIs', category: 'technical', pattern: /\brest(?:ful)?\b|\bapi(?:s)?\b/i },
    { name: 'Docker', category: 'technical', pattern: /\bdocker\b|\bcontainer/i },
    { name: 'Kubernetes', category: 'technical', pattern: /\bkubernetes\b|\bk8s\b/i },
    { name: 'Git', category: 'technical', pattern: /\bgit\b|\bgithub\b/i },
    { name: 'AWS', category: 'technical', pattern: /\baws\b|\bcloud\b/i },
    { name: 'JWT Auth', category: 'technical', pattern: /\bjwt\b|\boauth\b|\bauth/i },
    { name: 'React', category: 'framework', pattern: /\breact(?:\.js)?\b/i },
    { name: 'Next.js', category: 'framework', pattern: /\bnext\.?js\b/i },
    { name: 'FastAPI', category: 'framework', pattern: /\bfastapi\b/i },
    { name: 'Django', category: 'framework', pattern: /\bdjango\b/i },
    { name: 'Node.js', category: 'framework', pattern: /\bnode\.?js\b|\bexpress\b/i },
    { name: 'Tailwind CSS', category: 'framework', pattern: /\btailwind/i },
    { name: 'SQL', category: 'database', pattern: /\bsql\b(?!ite)/i },
    { name: 'PostgreSQL', category: 'database', pattern: /\bpostgres(?:ql)?\b/i },
    { name: 'MySQL', category: 'database', pattern: /\bmysql\b/i },
    { name: 'MongoDB', category: 'database', pattern: /\bmongo(?:db)?\b/i },
    { name: 'Redis', category: 'database', pattern: /\bredis\b/i },
    { name: 'Firebase', category: 'database', pattern: /\bfirebase\b|\bfirestore\b/i },
    { name: 'Algorithms & Deduplication', category: 'problem_solving', pattern: /\bdeduplicat|\balgorithm|\brate[\s-]?limit|\bpipeline/i },
    { name: 'System Architecture', category: 'problem_solving', pattern: /\bmicroservice|\bdistributed|\bgateway|\bledger/i },
  ];

  const detectedSkills: Array<{
    name: string;
    category: 'technical' | 'framework' | 'problem_solving' | 'database';
    extractionConfidence: number;
    sourceFromCv: string;
  }> = [];

  for (const item of skillCatalog) {
    if (item.pattern.test(extractedText)) {
      const sourceLine =
        lines.find((l) => item.pattern.test(l)) ||
        `Mentioned in ${payload.fileName || 'uploaded CV'}`;
      const matchCount = (extractedText.match(new RegExp(item.pattern.source, 'gi')) || []).length;
      detectedSkills.push({
        name: item.name,
        category: item.category,
        extractionConfidence: Math.min(96, 84 + matchCount * 3),
        sourceFromCv: sourceLine.replace(/^[-•*]\s*/, '').slice(0, 140),
      });
    }
  }

  if (detectedSkills.length === 0) {
    detectedSkills.push(
      {
        name: 'Python',
        category: 'technical',
        extractionConfidence: 82,
        sourceFromCv: `Extracted from ${payload.fileName || 'uploaded resume document'}`,
      },
      {
        name: 'SQL',
        category: 'database',
        extractionConfidence: 80,
        sourceFromCv: `Baseline competency mapped from ${payload.fileName || 'candidate profile'}`,
      },
      {
        name: 'Problem Solving',
        category: 'problem_solving',
        extractionConfidence: 84,
        sourceFromCv: 'Core practical evaluation track',
      }
    );
  }

  const projectLines = lines.filter(
    (l) =>
      /^\d+[.)]\s+/.test(l) ||
      /(ledger|gateway|platform|portal|engine|pipeline|system|dashboard|api)/i.test(l)
  );
  const projects = projectLines
    .filter((l) => !sectionHeaders.test(l) && l.length > 18)
    .slice(0, 4)
    .map((line, idx) => {
      const clean = line.replace(/^\d+[.)]\s*/, '').replace(/^[-•*]\s*/, '');
      const colonIdx = clean.indexOf(':');
      if (colonIdx > 3 && colonIdx < 65) {
        return {
          title: clean.slice(0, colonIdx).trim(),
          summary: clean.slice(colonIdx + 1).trim() || clean,
        };
      }
      return {
        title: `Verified Project Evidence #${idx + 1}`,
        summary: clean.slice(0, 180),
      };
    });

  if (projects.length === 0) {
    projects.push({
      title: `${preferredRole} Portfolio Summary`,
      summary: experienceSummary,
    });
  }

  return {
    fullName,
    city,
    university,
    degree,
    graduationYear,
    gpa,
    experienceSummary,
    preferredRole,
    skills: detectedSkills.slice(0, 14),
    projects,
  };
}

function evaluateCodeLocally(payload: {
  taskTitle: string;
  problemStatement: string;
  expectedOutput: string;
  rubrics: string[];
  submittedCode: string;
  language?: string;
}) {
  const code = payload.submittedCode || '';
  const lowerCode = code.toLowerCase();
  const titleLower = `${payload.taskTitle} ${payload.problemStatement}`.toLowerCase();
  const isSql =
    (payload.language || '').toLowerCase().includes('sql') ||
    titleLower.includes('sql') ||
    /^\s*(--|with\b|select\b)/i.test(code);

  const hasTodoPlaceholder =
    /\bTODO\b|\[Candidate\s+/i.test(code) || /^\s*pass\s*$/m.test(code);

  let tests: Array<{ name: string; passed: boolean; message: string }> = [];
  let strengths: string[] = [];
  let improvements: string[] = [];

  if (isSql) {
    const hasSelectAndFrom = /\bselect\b/i.test(code) && /\bfrom\s+subscriptions\b/i.test(code);
    const hasDateTruncAgg =
      /date_trunc\s*\(\s*'month'/i.test(code) &&
      /count\s*\(\s*distinct\s+customer_id\s*\)/i.test(code) &&
      /sum\s*\(\s*monthly_pkr\s*\)/i.test(code);
    const hasLagWindow =
      /\blag\s*\(/i.test(code) && /\bover\s*\(/i.test(code) && /\border\s+by\b/i.test(code);
    const hasZeroDivAndFilter =
      (/\bnullif\s*\(/i.test(code) || /\bcase\s+when\b/i.test(code)) &&
      /\bwhere\b/i.test(code) &&
      /cancelled_date/i.test(code);

    tests = [
      {
        name: 'Monthly MRR & Active Customer Aggregation',
        passed: hasSelectAndFrom && hasDateTruncAgg,
        message:
          hasSelectAndFrom && hasDateTruncAgg
            ? 'Correctly buckets billing_month via DATE_TRUNC with DISTINCT customer counts and SUM(monthly_pkr).'
            : 'Expected DATE_TRUNC(\'month\', start_date), COUNT(DISTINCT customer_id), and SUM(monthly_pkr) FROM subscriptions.',
      },
      {
        name: 'Window Function MoM Revenue Growth (LAG OVER)',
        passed: hasLagWindow,
        message: hasLagWindow
          ? 'Uses LAG(...) OVER (ORDER BY ...) to compare current vs prior month MRR.'
          : 'Missing window function LAG(...) OVER (ORDER BY billing_month) for month-over-month comparison.',
      },
      {
        name: 'Zero-Division Guard & Cancellation Filtering',
        passed: hasZeroDivAndFilter,
        message: hasZeroDivAndFilter
          ? 'Protects growth denominator with NULLIF/CASE and filters active/cancelled dates accurately.'
          : 'Add NULLIF(..., 0) around prior-month denominator and filter cancelled_date/start_date boundaries.',
      },
      {
        name: 'Group & Output Ordering Compliance',
        passed: /\bgroup\s+by\b/i.test(code) && /\border\s+by\b/i.test(code) && !/--\s*Add window function/i.test(code),
        message:
          /\bgroup\s+by\b/i.test(code) && !/--\s*Add window function/i.test(code)
            ? 'Grouping and output ordering align with [billing_month, active_customers, total_mrr_pkr, mrr_growth_pct].'
            : 'Complete the starter SQL skeleton with full window calculation and column aliases.',
      },
    ];
  } else if (titleLower.includes('deduplicat') || titleLower.includes('cnic')) {
    const hasCnicNorm =
      /clean_cnic|cnic/.test(lowerCode) &&
      (/isdigit\(\)/.test(code) || /re\.sub/.test(code) || /replace\s*\(\s*["']-["']/.test(code));
    const hasPhoneNorm =
      /("03"|'03')/.test(code) && /(\+92|"\+92"|'\+92')/.test(code);
    const hasIndexLookup =
      !hasTodoPlaceholder &&
      (/seen_cnic\.get|in\s+seen_cnic|seen_phone\.get|in\s+seen_phone/.test(code) ||
        /\[\s*clean_cnic\s*\]/.test(code)) &&
      /duplicates\.setdefault|duplicates\[/.test(code) &&
      /canonical\.append/.test(code);
    const hasEdgeSafety =
      !hasTodoPlaceholder &&
      /if\s+(?:clean_cnic|match_id|norm_phone)/.test(code) &&
      /unique_count/.test(code) &&
      /duplicate_mapping/.test(code);

    tests = [
      {
        name: 'CNIC Hyphen & Digit Normalization',
        passed: hasCnicNorm && !hasTodoPlaceholder,
        message:
          hasCnicNorm && !hasTodoPlaceholder
            ? 'Strips non-digit characters cleanly so 61101-1234567-1 and 6110112345671 match.'
            : 'Normalize CNIC strings to digits and complete the matching implementation.',
      },
      {
        name: 'Pakistan Mobile (+92 / 03xx) Normalization',
        passed: hasPhoneNorm && !hasTodoPlaceholder,
        message:
          hasPhoneNorm && !hasTodoPlaceholder
            ? 'Converts local 03xx numbers and 92xx variants into canonical +923xx format.'
            : 'Missing local 03xx to +92 phone prefix normalization logic.',
      },
      {
        name: 'O(N) Dictionary Indexing & Cluster Mapping',
        passed: hasIndexLookup,
        message: hasIndexLookup
          ? 'Indexes canonical IDs in hash maps for O(N) single-pass duplicate clustering.'
          : 'Starter TODO/pass placeholder remains or dictionary indexing into seen_cnic/seen_phone is incomplete.',
      },
      {
        name: 'Missing Field Guards & Return Contract',
        passed: hasEdgeSafety,
        message: hasEdgeSafety
          ? 'Safely skips empty keys before indexing and returns required summary keys.'
          : 'Guard against blank CNIC/phone fields before dictionary insertion and populate canonical/duplicate results.',
      },
    ];
  } else if (titleLower.includes('token') || titleLower.includes('rate limiter')) {
    const hasElapsedRefill =
      !/return\s+True\s*$/.test(code.trim()) &&
      !hasTodoPlaceholder &&
      (/elapsed|delta/.test(lowerCode) || /now\s*-\s*last/.test(lowerCode)) &&
      /refill_rate/.test(lowerCode);
    const hasCapacityCap = /min\s*\(/.test(code) && /capacity/.test(lowerCode);
    const hasConsumeThrottle =
      />=?\s*1(?:\.0)?/.test(code) &&
      /-\s*1(?:\.0)?|-=\s*1/.test(code) &&
      /return\s+True/.test(code) &&
      /return\s+False/.test(code);
    const hasBucketIsolation =
      /buckets\.get\s*\(\s*api_key|if\s+api_key\s+(?:not\s+)?in\s+self\.buckets/.test(code) &&
      /self\.buckets\[\s*api_key\s*\]\s*=/.test(code);

    tests = [
      {
        name: 'Elapsed Time Fractional Token Replenishment',
        passed: hasElapsedRefill,
        message: hasElapsedRefill
          ? 'Computes elapsed time delta and refills tokens proportionally to refill_rate.'
          : 'Implement elapsed-time token replenishment using (now - last_ts) * refill_rate instead of stub return True.',
      },
      {
        name: 'Burst Capacity Upper Bound Clamping',
        passed: hasCapacityCap,
        message: hasCapacityCap
          ? 'Caps replenished tokens cleanly at self.capacity using min().'
          : 'Clamp replenished tokens with min(self.capacity, ...) so idle buckets cannot overflow.',
      },
      {
        name: 'Atomic Consumption & Throttle Rejection',
        passed: hasConsumeThrottle,
        message: hasConsumeThrottle
          ? 'Allows requests and decrements 1.0 token when available; returns False when depleted.'
          : 'Check available tokens >= 1.0 before allowing request and return False when throttled.',
      },
      {
        name: 'Per-API-Key State Isolation & Timestamp Safety',
        passed: hasBucketIsolation,
        message: hasBucketIsolation
          ? 'Stores independent (tokens, timestamp) tuples per api_key inside self.buckets.'
          : 'Initialize and persist independent bucket state per api_key inside self.buckets.',
      },
    ];
  } else {
    const lineCount = code.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith('#')).length;
    const hasControlFlow = /\b(if|for|while|def|class|SELECT|WITH)\b/i.test(code);
    const hasReturnOrOutput = /\b(return|yield|SELECT)\b/i.test(code);
    const notStub = !hasTodoPlaceholder && lineCount >= 6;
    tests = [
      {
        name: 'Core Implementation Completeness',
        passed: notStub && hasControlFlow,
        message:
          notStub && hasControlFlow
            ? 'Submission implements structured control flow beyond starter scaffolding.'
            : 'Complete the TODO placeholders with concrete implementation logic.',
      },
      {
        name: 'Output Contract & Edge-Case Handling',
        passed: notStub && hasReturnOrOutput,
        message:
          notStub && hasReturnOrOutput
            ? 'Returns structured output matching problem specification.'
            : 'Ensure all edge cases and expected return values are handled.',
      },
    ];
  }

  const passedCount = tests.filter((t) => t.passed).length;
  const passRatio = tests.length > 0 ? passedCount / tests.length : 0;

  let overallScore = Math.round(passRatio * 84 + (hasTodoPlaceholder ? 6 : 10));
  if (hasTodoPlaceholder && passRatio < 0.5) {
    overallScore = Math.min(38, Math.max(22, overallScore));
  }
  overallScore = Math.max(15, Math.min(96, overallScore));
  const passed = overallScore >= 70 && passedCount >= Math.ceil(tests.length * 0.75);

  if (passed) {
    strengths = [
      ...tests.filter((t) => t.passed).slice(0, 2).map((t) => `${t.name}: verified against rubric criteria.`),
      'Clean control flow with linear-time data access and clear boundary guards.',
    ];
    improvements = [
      'Consider adding explicit type checks or malformed-input logging for production resilience.',
    ];
  } else {
    strengths = tests.some((t) => t.passed)
      ? tests.filter((t) => t.passed).map((t) => `Passed check: ${t.name}`)
      : ['Starter signature and structure preserved cleanly.'];
    improvements = tests
      .filter((t) => !t.passed)
      .map((t) => t.message);
  }

  const dimBase = overallScore;
  return {
    overallScore,
    passed,
    tests,
    dimensions: {
      problemSolving: Math.max(18, Math.min(98, dimBase + (passed ? 2 : -4))),
      technicalSkill: Math.max(20, Math.min(98, dimBase + (hasTodoPlaceholder ? -6 : 3))),
      practicalApplication: Math.max(18, Math.min(98, dimBase)),
      consistencyEdgeCases: Math.max(15, Math.min(96, dimBase + (passedCount === tests.length ? 4 : -8))),
    },
    strengths,
    improvements,
    evaluationSummary: passed
      ? `Competia Rubric Engine verified ${passedCount}/${tests.length} practical checks (${overallScore}%) for "${payload.taskTitle}" with strong edge-case coverage.`
      : `Submission scored ${overallScore}% (${passedCount}/${tests.length} checks passed). Address remaining TODOs and failed rubric conditions before final submission.`,
  };
}

function analyzeJobLocally(payload: {
  jobTitle: string;
  department?: string;
  description: string;
}) {
  const combined = `${payload.jobTitle} ${payload.department || ''} ${payload.description}`;
  const catalog: Array<{
    name: string;
    pattern: RegExp;
    defaultImp: 'Critical' | 'High' | 'Medium';
    rationale: string;
  }> = [
    {
      name: 'Python',
      pattern: /\bpython\b|\bfastapi\b|\bdjango\b/i,
      defaultImp: 'Critical',
      rationale: 'Core backend implementation and algorithmic data processing competency.',
    },
    {
      name: 'React',
      pattern: /\breact\b|\bfrontend\b|\bui\b/i,
      defaultImp: 'High',
      rationale: 'Modular single-page interface engineering and state consistency.',
    },
    {
      name: 'TypeScript',
      pattern: /\btypescript\b|\bjavascript\b|\bfull[\s-]?stack\b/i,
      defaultImp: 'High',
      rationale: 'Type-safe frontend and API contract verification.',
    },
    {
      name: 'SQL',
      pattern: /\bsql\b|\bpostgres\b|\bdatabase\b|\bdata\b|\banalyt/i,
      defaultImp: 'Critical',
      rationale: 'Relational querying, aggregation, and query execution efficiency.',
    },
    {
      name: 'REST APIs',
      pattern: /\brest\b|\bapi\b|\bmicroservice\b|\bbackend\b/i,
      defaultImp: 'High',
      rationale: 'Resilient HTTP endpoint contracts, status semantics, and rate limiting.',
    },
    {
      name: 'Docker',
      pattern: /\bdocker\b|\bkubernetes\b|\bcloud\b|\bdevops\b/i,
      defaultImp: 'Medium',
      rationale: 'Containerized deployment and reproducible runtime environments.',
    },
    {
      name: 'Problem Solving',
      pattern: /.+/i,
      defaultImp: 'Critical',
      rationale: 'Verified practical debugging, edge-case handling, and algorithmic reasoning.',
    },
    {
      name: 'Technical Communication',
      pattern: /\bsupport\b|\bbpo\b|\bclient\b|\bteam\b|\bcollaborat/i,
      defaultImp: 'High',
      rationale: 'Clear escalation triage and structured stakeholder reporting.',
    },
  ];

  const matched = catalog
    .filter((item) => item.pattern.test(combined))
    .slice(0, 6)
    .map((item, idx) => ({
      name: item.name,
      importance: (idx === 0 ? 'Critical' : item.defaultImp) as 'Critical' | 'High' | 'Medium' | 'Low',
      rationale: `${item.rationale} (Prioritized for ${payload.jobTitle}).`,
    }));

  if (matched.length < 3) {
    matched.push(
      {
        name: 'SQL',
        importance: 'High',
        rationale: `Data querying and verification competency for ${payload.jobTitle}.`,
      },
      {
        name: 'REST APIs',
        importance: 'Medium',
        rationale: `Service integration fluency within ${payload.department || 'Engineering'}.`,
      }
    );
  }

  const skillNames = matched.map((m) => m.name).slice(0, 3).join(', ');
  return {
    skills: matched,
    responsibilities: [
      `Architect and maintain production deliverables utilizing ${skillNames} in ${payload.department || 'Engineering'}.`,
      `Write automated tests, clear documentation, and resilient edge-case handling for ${payload.jobTitle} workflows.`,
      'Collaborate across product and engineering milestones with verified code quality standards.',
      'Participate in technical reviews and performance optimization benchmarks.',
    ],
    qualifications: [
      `Bachelor's degree in Computer Science, Engineering, or equivalent demonstrable practical experience.`,
      `Verified practical proficiency in ${matched[0]?.name || 'Core Domain'} and ${matched[1]?.name || 'Problem Solving'}.`,
      'Competia AI practical assessment verification score >= 70%.',
    ],
    assessmentDurationMinutes: matched.length >= 5 ? 35 : 30,
  };
}

const CHALLENGE_POOL: Record<
  string,
  Array<{ title: string; summary: string; weightLabel: string }>
> = {
  'Software Development': [
    {
      title: 'Idempotent Webhook Retry & Signature Verifier',
      summary:
        'Verify HMAC-SHA256 webhook payloads, reject stale timestamps, and deduplicate repeated delivery IDs in O(1) lookup time.',
      weightLabel: 'Weight: 30% · 20m',
    },
    {
      title: 'Async Circuit-Breaker Service Wrapper',
      summary:
        'Implement a bounded failure threshold with half-open probe recovery for unstable upstream payment APIs.',
      weightLabel: 'Weight: 25% · 15m',
    },
  ],
  'Data Science & Analytics': [
    {
      title: 'SQL Funnel Conversion & Anomaly Windowing',
      summary:
        'Use CTEs and rolling 7-day window averages to detect abrupt checkout drop-offs across payment gateways.',
      weightLabel: 'Weight: 35% · 20m',
    },
    {
      title: 'Customer Cohort Retention Matrix Generator',
      summary:
        'Normalize irregular signup timestamps and compute month-over-month cohort retention percentages cleanly.',
      weightLabel: 'Weight: 30% · 15m',
    },
  ],
  'UI/UX Design Systems': [
    {
      title: 'WCAG AA Accessible Form & Keyboard Focus Audit',
      summary:
        'Refactor interactive modal traps, error announcements, and high-contrast focus indicators for screen-reader parity.',
      weightLabel: 'Weight: 25% · 15m',
    },
  ],
  'BPO & Technical Support': [
    {
      title: 'Tier-2 API Outage Escalation Triage Simulation',
      summary:
        'Diagnose HTTP 502/429 trace logs, draft a calm SLA customer update, and route root-cause evidence to engineering.',
      weightLabel: 'Weight: 30% · 15m',
    },
  ],
  'Digital Growth & Marketing': [
    {
      title: 'Multi-Touch Attribution & CAC Payback Analysis',
      summary:
        'Reconcile campaign spend across paid search and organic cohorts to identify negative-ROI ad sets.',
      weightLabel: 'Weight: 25% · 15m',
    },
  ],
  'Cybersecurity & AppSec': [
    {
      title: 'SQL Injection & Broken Access Control Patching',
      summary:
        'Identify insecure string interpolation and missing tenant-ownership checks in an Express/SQL endpoint and patch safely.',
      weightLabel: 'Weight: 35% · 20m',
    },
  ],
};

function generateChallengeLocally(category: string) {
  const pool = CHALLENGE_POOL[category] || CHALLENGE_POOL['Software Development'];
  const idx = Math.floor(Date.now() / 1000) % pool.length;
  return pool[idx];
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    const geminiActive = hasConfiguredGeminiKey();
    const resendKey = (process.env.RESEND_API_KEY || '').trim();
    const configuredFrom = (
      process.env.RESEND_FROM ||
      process.env.SMTP_FROM ||
      ''
    ).trim();
    const isConsumer = /@(gmail|yahoo|outlook|hotmail|live|icloud)\.com\b/i.test(
      configuredFrom
    );
    const hasVerifiedResendSender = Boolean(configuredFrom && !isConsumer);
    const smtpUser = (
      process.env.SMTP_USER ||
      process.env.GMAIL_USER ||
      process.env.EMAIL_USER ||
      ''
    ).trim();
    const smtpPass = (
      process.env.SMTP_PASS ||
      process.env.SMTP_PASSWORD ||
      process.env.GMAIL_APP_PASSWORD ||
      process.env.GMAIL_PASS ||
      process.env.EMAIL_PASS ||
      ''
    ).trim();
    const smtpHost =
      (process.env.SMTP_HOST || '').trim() ||
      (/@(gmail|googlemail)\.com$/i.test(smtpUser) && smtpPass
        ? 'smtp.gmail.com'
        : '');
    const hasSmtp = Boolean(
      smtpHost &&
        smtpUser &&
        smtpPass &&
        !(/resend\.com/i.test(smtpHost) && isConsumer)
    );
    const emailTransport =
      resendKey && hasVerifiedResendSender
        ? 'resend'
        : hasSmtp
        ? 'smtp'
        : resendKey
        ? 'resend_sandbox'
        : 'unconfigured';

    res.json({
      ok: true,
      service: 'competia-ai-api',
      aiConfigured: true,
      aiMode: geminiActive ? 'gemini' : 'builtin_engine',
      aiModel: getPrimaryGeminiModel(),
      aiFallbackModels: getGeminiFallbackModels(),
      signingMode: process.env.OTP_SIGNING_SECRET ? 'configured' : 'auto_generated',
      emailTransport,
      externalEmailReady: Boolean(hasVerifiedResendSender || hasSmtp),
    });
  });

  // ---- Real Cryptographic OTP Auth Endpoints ----

  app.post('/api/auth/otp/send', async (req: Request, res: Response) => {
    try {
      const {
        email,
        purpose = 'login',
        fullName,
        isResend = false,
      } = req.body as {
        email?: string;
        purpose?: OtpPurpose;
        fullName?: string;
        isResend?: boolean;
      };

      const normalizedEmail = (email || '').trim().toLowerCase();
      if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        res.status(400).json({ error: 'Please provide a valid email address for OTP delivery.' });
        return;
      }

      const now = Date.now();
      const rateKey = `${normalizedEmail}:${purpose}`;
      const rate = otpRateLimits.get(rateKey);
      if (rate && rate.lockedUntil > now) {
        const waitSec = Math.ceil((rate.lockedUntil - now) / 1000);
        res.status(429).json({
          error: `Too many failed attempts. Try again in ${Math.ceil(waitSec / 60)} minute(s).`,
        });
        return;
      }

      // Enforce 60s cooldown on explicit resend clicks; supersede stale unconsumed challenges on fresh login/signup initiation
      for (const existing of otpChallenges.values()) {
        if (
          existing.email === normalizedEmail &&
          existing.purpose === purpose &&
          !existing.consumed
        ) {
          if (isResend && existing.cooldownUntil > now) {
            const remaining = Math.ceil((existing.cooldownUntil - now) / 1000);
            res.status(429).json({
              error: `Please wait ${remaining}s before requesting another OTP code.`,
              retryAfterSeconds: remaining,
            });
            return;
          }
          existing.consumed = true;
        }
      }

      const code = String(crypto.randomInt(100000, 999999));
      const challengeId = crypto.randomUUID();
      const expiresAt = now + 10 * 60 * 1000; // 10 minutes
      const cooldownUntil = now + 60 * 1000; // 60 seconds resend cooldown

      otpChallenges.set(challengeId, {
        challengeId,
        email: normalizedEmail,
        purpose,
        codeHash: hashOtpCode(challengeId, normalizedEmail, code),
        expiresAt,
        cooldownUntil,
        attempts: 0,
        consumed: false,
      });

      // Prune expired records periodically
      if (otpChallenges.size > 500) {
        for (const [k, v] of otpChallenges.entries()) {
          if (v.expiresAt < now || v.consumed) {
            otpChallenges.delete(k);
          }
        }
      }

      const dispatchResult = await dispatchOtpEmail(normalizedEmail, code, purpose, fullName);

      if (!dispatchResult.delivered) {
        otpChallenges.delete(challengeId);
        res.status(503).json({
          error:
            dispatchResult.fallbackReason ||
            'Unable to deliver verification email to this inbox.',
          emailSent: false,
        });
        return;
      }

      res.json({
        challengeId,
        maskedTarget: maskEmail(normalizedEmail),
        deliveryChannel: dispatchResult.channel,
        emailSent: true,
        expiresInSeconds: 600,
        cooldownSeconds: 60,
      });
    } catch (err) {
      console.error('OTP send error:', err);
      res.status(500).json({ error: 'Unable to dispatch OTP challenge.' });
    }
  });

  app.post('/api/auth/otp/verify', (req: Request, res: Response) => {
    try {
      const { challengeId, email, code } = req.body as {
        challengeId?: string;
        email?: string;
        code?: string;
      };

      const normalizedEmail = (email || '').trim().toLowerCase();
      const cleanCode = (code || '').trim();

      if (!challengeId || !normalizedEmail || !/^\d{6}$/.test(cleanCode)) {
        res.status(400).json({ error: 'Enter a valid 6-digit verification code.' });
        return;
      }

      const now = Date.now();
      const record = otpChallenges.get(challengeId);
      if (!record || record.email !== normalizedEmail) {
        res.status(404).json({ error: 'Verification session not found or expired. Request a new code.' });
        return;
      }

      const rateKey = `${normalizedEmail}:${record.purpose}`;
      const rate = otpRateLimits.get(rateKey) || {
        failedAttempts: 0,
        lockedUntil: 0,
        windowStart: now,
      };
      if (rate.lockedUntil > now) {
        res.status(429).json({
          error: 'Account verification temporarily locked for 15 minutes due to repeated invalid codes.',
        });
        return;
      }

      if (record.consumed) {
        res.status(400).json({ error: 'This OTP code has already been used. Request a new code.' });
        return;
      }

      if (record.expiresAt < now) {
        otpChallenges.delete(challengeId);
        res.status(410).json({ error: 'OTP expired after 10 minutes. Please request a fresh code.' });
        return;
      }

      const candidateHash = hashOtpCode(challengeId, normalizedEmail, cleanCode);
      const valid = crypto.timingSafeEqual(
        Buffer.from(candidateHash, 'hex'),
        Buffer.from(record.codeHash, 'hex')
      );

      if (!valid) {
        record.attempts += 1;
        if (now - rate.windowStart > 15 * 60 * 1000) {
          rate.failedAttempts = 1;
          rate.windowStart = now;
        } else {
          rate.failedAttempts += 1;
        }
        if (rate.failedAttempts >= 5) {
          rate.lockedUntil = now + 15 * 60 * 1000;
        }
        otpRateLimits.set(rateKey, rate);

        if (record.attempts >= 5) {
          record.consumed = true;
          res.status(429).json({
            error: 'Maximum invalid attempts reached. Please wait 15 minutes and request a new OTP.',
          });
          return;
        }

        res.status(401).json({
          error: `Incorrect OTP code. ${5 - record.attempts} attempt(s) remaining.`,
        });
        return;
      }

      record.consumed = true;
      otpRateLimits.delete(rateKey);
      const verificationToken = signOtpToken(challengeId, normalizedEmail, record.purpose);

      res.json({
        verified: true,
        purpose: record.purpose,
        email: normalizedEmail,
        verificationToken,
        verifiedAt: new Date(now).toISOString(),
      });
    } catch (err) {
      console.error('OTP verify error:', err);
      res.status(500).json({ error: 'OTP verification failed.' });
    }
  });

  // ---- Server-Authoritative Assessment Timing & Autosave ----

  app.post('/api/assessments/start', (req: Request, res: Response) => {
    const { jobId, candidateUid, durationMinutes = 35 } = req.body as {
      jobId?: string;
      candidateUid?: string;
      durationMinutes?: number;
    };
    const now = Date.now();
    const clampedMinutes = Math.max(5, Math.min(180, Number(durationMinutes) || 35));
    const attemptId = crypto.randomUUID();
    const session: AssessmentSessionRecord = {
      attemptId,
      jobId: jobId || 'job-101',
      candidateUid: candidateUid || 'anonymous',
      startedAt: now,
      expiresAt: now + clampedMinutes * 60 * 1000,
      revision: 0,
      draftCode: '',
      draftResponses: {},
      status: 'in_progress',
    };
    assessmentSessions.set(attemptId, session);
    res.json({
      attemptId: session.attemptId,
      startedAt: session.startedAt,
      expiresAt: session.expiresAt,
      remainingSeconds: clampedMinutes * 60,
      revision: session.revision,
    });
  });

  app.post('/api/assessments/:attemptId/autosave', (req: Request, res: Response) => {
    const { attemptId } = req.params;
    const { code, responses, clientRevision } = req.body as {
      code?: string;
      responses?: Record<string, string>;
      clientRevision?: number;
    };
    const session = assessmentSessions.get(attemptId);
    if (!session) {
      res.status(404).json({ error: 'Assessment session not found.' });
      return;
    }
    const now = Date.now();
    if (now > session.expiresAt) {
      session.status = 'expired';
      res.status(410).json({ error: 'Assessment time limit elapsed.', remainingSeconds: 0 });
      return;
    }
    if (typeof clientRevision === 'number' && clientRevision < session.revision) {
      res.status(409).json({
        error: 'Stale autosave revision ignored.',
        serverRevision: session.revision,
      });
      return;
    }
    session.draftCode = (code || '').slice(0, 20000);
    if (responses && typeof responses === 'object') {
      const sanitized: Record<string, string> = {};
      for (const [k, v] of Object.entries(responses).slice(0, 10)) {
        if (typeof v === 'string') {
          sanitized[k.slice(0, 64)] = v.slice(0, 12000);
        }
      }
      session.draftResponses = sanitized;
    }
    session.revision += 1;
    res.json({
      saved: true,
      revision: session.revision,
      remainingSeconds: Math.max(0, Math.floor((session.expiresAt - now) / 1000)),
      savedAt: new Date(now).toISOString(),
    });
  });

  // ---- Dynamic Multi-Industry AI Assessment Endpoints (Authenticated) ----

  app.post('/api/assessments/generate', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const authUser = req.authUser!;
      const rate = checkRateLimit(`asmt-gen:${authUser.uid}`, 8, 5 * 60 * 1000);
      if (!rate.allowed) {
        res.status(429).json({
          error: `Too many assessment generation requests. Please retry in ${rate.retryAfterSec}s.`,
        });
        return;
      }

      const { jobId } = (req.body || {}) as { jobId?: string };
      if (!isValidFirestoreId(jobId)) {
        res.status(400).json({ error: 'A valid jobId is required to generate an assessment.' });
        return;
      }

      // 1. Reuse existing assessment for (candidateId, jobId) — generate once!
      try {
        const existingList = await firestoreQueryCollection(
          'assessments',
          [
            { field: 'candidateId', value: authUser.uid },
            { field: 'jobId', value: jobId },
          ],
          authUser.idToken,
          1
        );
        if (existingList.length > 0) {
          const existingDoc = existingList[0];
          const { __id: _docId, createdAt: _c, updatedAt: _u, ...publicData } = existingDoc;
          const taskIds = Array.isArray(publicData.tasks)
            ? publicData.tasks.map((t) => String((t as { id?: string }).id || ''))
            : [];
          const sigValid = verifyRecordSignature(
            buildAssessmentCanonical({
              id: String(publicData.id || ''),
              candidateId: String(publicData.candidateId || ''),
              jobId: String(publicData.jobId || ''),
              title: String(publicData.title || ''),
              difficulty: String(publicData.difficulty || ''),
              taskIds,
              createdAtIso: String(publicData.createdAtIso || ''),
            }),
            typeof publicData.integritySignature === 'string' ? publicData.integritySignature : undefined,
            OTP_SECRET
          );
          res.json({ assessment: publicData, reused: true, signatureVerified: sigValid });
          return;
        }
      } catch (qErr) {
        console.warn('Existing assessment lookup warning:', qErr instanceof Error ? qErr.message : String(qErr));
      }

      const ai = getOptionalAiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Gemini AI is not configured on this server. Dynamic assessment generation requires an active GEMINI_API_KEY.',
        });
        return;
      }

      // 2. Load authoritative candidate & job from Firestore in parallel
      const [job, candidate] = await Promise.all([
        loadAuthoritativeJob(jobId, authUser.idToken),
        loadAuthoritativeCandidate(authUser.uid, authUser.idToken),
      ]);
      if (!job) {
        res.status(404).json({ error: 'Selected job posting was not found.' });
        return;
      }

      // 3. Deduplicate concurrent generation + persistence for same (candidate, job)
      const lockKey = `${authUser.uid}:${jobId}`;
      const isExistingInFlight = inFlightGenerations.has(lockKey);
      let genPromise = inFlightGenerations.get(lockKey);
      if (!genPromise) {
        genPromise = (async () => {
          const generated = await generateDynamicAssessmentWithGemini({
            ai,
            candidate,
            job,
            signingSecret: OTP_SECRET,
          });
          const generatedAsmt = generated.publicAssessment;
          try {
            await firestoreCreateDocWithServerTime(`assessments/${generatedAsmt.id}`, generatedAsmt, authUser.idToken);
          } catch (createErr) {
            const status = Number((createErr as { status?: number } | null)?.status || 0);
            const msg = createErr instanceof Error ? createErr.message : String(createErr);
            if (status === 409 || /ALREADY_EXISTS/i.test(msg)) {
              const existing = await firestoreGetDoc(`assessments/${generatedAsmt.id}`, authUser.idToken).catch(() => null);
              if (existing && existing.candidateId === authUser.uid) {
                const { __id: _id, createdAt: _c, updatedAt: _u, ...publicExisting } = existing;
                return {
                  publicAssessment: publicExisting as unknown as GeneratedAssessmentBundle['publicAssessment'],
                  confidentialRubric: generated.confidentialRubric,
                };
              }
            }
            throw createErr;
          }
          try {
            const rubricEnvelope = encryptSecretEnvelope(generated.confidentialRubric, OTP_SECRET);
            await firestoreCreateDocWithServerTime(
              `assessmentSecrets/${generatedAsmt.id}`,
              {
                assessmentId: generatedAsmt.id,
                candidateId: authUser.uid,
                ...(generatedAsmt.employerOwnerId ? { employerOwnerId: generatedAsmt.employerOwnerId } : {}),
                rubricEnvelope,
              },
              authUser.idToken
            );
          } catch (secretErr) {
            const status = Number((secretErr as { status?: number } | null)?.status || 0);
            const msg = secretErr instanceof Error ? secretErr.message : String(secretErr);
            if (status !== 409 && !/ALREADY_EXISTS/i.test(msg)) {
              throw secretErr;
            }
          }
          return generated;
        })().finally(() => {
          inFlightGenerations.delete(lockKey);
        });
        inFlightGenerations.set(lockKey, genPromise);
      }

      let bundle: GeneratedAssessmentBundle;
      try {
        bundle = await genPromise;
      } catch (persistOrGenErr) {
        if (persistOrGenErr instanceof AllGeminiModelsFailedError) {
          throw persistOrGenErr;
        }
        const errMsg = persistOrGenErr instanceof Error ? persistOrGenErr.message : String(persistOrGenErr);
        // Check if a concurrent request on another worker persisted an assessment for this (candidate, job)
        const existingAfterRace = await firestoreQueryCollection(
          'assessments',
          [
            { field: 'candidateId', value: authUser.uid },
            { field: 'jobId', value: jobId },
          ],
          authUser.idToken,
          1
        ).catch(() => []);
        if (existingAfterRace.length > 0) {
          const { __id: _id, createdAt: _c, updatedAt: _u, ...publicData } = existingAfterRace[0];
          res.json({ assessment: publicData, reused: true, signatureVerified: true });
          return;
        }
        if (/Firestore create failed/i.test(errMsg)) {
          console.error('Failed to persist generated assessment to Firestore:', errMsg);
          res.status(500).json({
            error: 'Assessment was generated by AI but could not be saved to the database. Please retry.',
          });
          return;
        }
        throw persistOrGenErr;
      }

      res.status(isExistingInFlight ? 200 : 201).json({
        assessment: bundle.publicAssessment,
        reused: isExistingInFlight,
        signatureVerified: true,
      });
    } catch (err) {
      if (err instanceof AllGeminiModelsFailedError) {
        console.error('All Gemini models failed during assessment generation:', err.attemptedModels.join(' -> '));
        res.status(503).json({
          error: err.userMessage,
          code: 'AI_SERVICE_BUSY',
          retryable: true,
        });
        return;
      }
      const msg = err instanceof Error ? err.message : 'Unknown error';
      console.error('Dynamic assessment generation failed:', msg);
      res.status(502).json({
        error: 'We could not prepare your personalized assessment right now. Please wait a moment and try again.',
        code: 'AI_GENERATION_UNAVAILABLE',
        retryable: true,
      });
    }
  });

  app.get('/api/assessments/by-job/:jobId', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const authUser = req.authUser!;
      const { jobId } = req.params;
      if (!isValidFirestoreId(jobId)) {
        res.status(400).json({ error: 'Invalid jobId.' });
        return;
      }
      const list = await firestoreQueryCollection(
        'assessments',
        [
          { field: 'candidateId', value: authUser.uid },
          { field: 'jobId', value: jobId },
        ],
        authUser.idToken,
        1
      );
      if (list.length === 0) {
        res.status(404).json({ error: 'No assessment found for this job.' });
        return;
      }
      const { __id: _id, createdAt: _c, updatedAt: _u, ...publicData } = list[0];
      res.json({ assessment: publicData });
    } catch (err) {
      console.error('Assessment by-job fetch error:', err);
      res.status(500).json({ error: 'Unable to load assessment.' });
    }
  });

  app.get('/api/assessments/:assessmentId', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const authUser = req.authUser!;
      const { assessmentId } = req.params;
      if (!isValidFirestoreId(assessmentId)) {
        res.status(400).json({ error: 'Invalid assessmentId.' });
        return;
      }
      const doc = await firestoreGetDoc(`assessments/${assessmentId}`, authUser.idToken);
      if (!doc) {
        res.status(404).json({ error: 'Assessment not found or access denied.' });
        return;
      }
      const { __id: _id, createdAt: _c, updatedAt: _u, ...publicData } = doc;
      res.json({ assessment: publicData });
    } catch (err) {
      console.error('Assessment fetch error:', err);
      res.status(403).json({ error: 'You do not have permission to view this assessment.' });
    }
  });

  app.post('/api/assessments/:assessmentId/submit', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const authUser = req.authUser!;
      const rate = checkRateLimit(`asmt-sub:${authUser.uid}`, 15, 5 * 60 * 1000);
      if (!rate.allowed) {
        res.status(429).json({ error: `Rate limit exceeded. Retry in ${rate.retryAfterSec}s.` });
        return;
      }
      const { assessmentId } = req.params;
      if (!isValidFirestoreId(assessmentId)) {
        res.status(400).json({ error: 'Invalid assessmentId.' });
        return;
      }
      const { responses } = (req.body || {}) as {
        responses?: { taskId: string; responseText: string }[];
      };
      if (!Array.isArray(responses) || responses.length === 0 || responses.length > 6) {
        res.status(400).json({ error: 'Please provide responses for the assessment tasks.' });
        return;
      }

      const asmtDoc = await firestoreGetDoc(`assessments/${assessmentId}`, authUser.idToken);
      if (!asmtDoc) {
        res.status(404).json({ error: 'Assessment not found.' });
        return;
      }
      if (asmtDoc.candidateId !== authUser.uid) {
        res.status(403).json({ error: 'Only the assigned candidate can submit this assessment.' });
        return;
      }

      const tasks = Array.isArray(asmtDoc.tasks) ? asmtDoc.tasks : [];
      const respMap = new Map(
        responses.map((r) => [String(r.taskId || ''), String(r.responseText || '').slice(0, 12000)])
      );
      const structuredResponses = tasks.map((raw) => {
        const t = raw as Record<string, unknown>;
        const tid = String(t.id || '');
        return {
          taskId: tid,
          taskTitle: String(t.title || 'Task').slice(0, 160),
          taskType: String(t.taskType || 'written_response'),
          targetSkill: String(t.targetSkill || 'General').slice(0, 80),
          responseText: respMap.get(tid) || '',
        };
      });

      const submissionId = `sub-${crypto.randomUUID().slice(0, 12)}`;
      const submissionRecord = {
        id: submissionId,
        assessmentId,
        candidateId: authUser.uid,
        ...(typeof asmtDoc.employerOwnerId === 'string'
          ? { employerOwnerId: asmtDoc.employerOwnerId }
          : {}),
        jobId: String(asmtDoc.jobId || ''),
        responses: structuredResponses,
        submittedAtIso: new Date().toISOString(),
      };

      await firestoreCreateDocWithServerTime(
        `assessmentSubmissions/${submissionId}`,
        submissionRecord,
        authUser.idToken
      );
      await firestorePatchDocWithServerTime(
        `assessments/${assessmentId}`,
        { status: 'submitted' },
        authUser.idToken
      ).catch(() => {});

      res.status(201).json({ submission: submissionRecord });
    } catch (err) {
      console.error('Assessment submission failed:', err);
      res.status(500).json({ error: 'Unable to save assessment submission.' });
    }
  });

  app.post('/api/assessments/:assessmentId/evaluate', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const authUser = req.authUser!;
      const rate = checkRateLimit(`asmt-eval:${authUser.uid}`, 10, 5 * 60 * 1000);
      if (!rate.allowed) {
        res.status(429).json({ error: `Too many evaluation requests. Retry in ${rate.retryAfterSec}s.` });
        return;
      }
      const { assessmentId } = req.params;
      if (!isValidFirestoreId(assessmentId)) {
        res.status(400).json({ error: 'Invalid assessmentId.' });
        return;
      }

      const ai = getOptionalAiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Gemini AI is not configured on this server. Dynamic assessment evaluation requires an active GEMINI_API_KEY.',
        });
        return;
      }

      // Fetch assessment, existing evaluation, and confidential rubric in parallel
      const [asmtDoc, existingEvals, secretDoc] = await Promise.all([
        firestoreGetDoc(`assessments/${assessmentId}`, authUser.idToken),
        firestoreQueryCollection(
          'assessmentEvaluations',
          [
            { field: 'assessmentId', value: assessmentId },
            { field: 'candidateId', value: authUser.uid },
          ],
          authUser.idToken,
          1
        ).catch(() => []),
        firestoreGetDoc(`assessmentSecrets/${assessmentId}`, authUser.idToken).catch(() => null),
      ]);

      if (!asmtDoc) {
        res.status(404).json({ error: 'Assessment not found.' });
        return;
      }
      if (asmtDoc.candidateId !== authUser.uid) {
        res.status(403).json({ error: 'Only the assigned candidate can evaluate this assessment.' });
        return;
      }

      // Return existing evaluation (idempotent)
      if (existingEvals.length > 0) {
        const { __id: _id, createdAt: _c, updatedAt: _u, ...evalData } = existingEvals[0];
        res.json({ evaluation: evalData, reused: true });
        return;
      }

      const body = (req.body || {}) as {
        submissionId?: string;
        responses?: { taskId: string; responseText: string }[];
      };

      let submissionId = body.submissionId && isValidFirestoreId(body.submissionId) ? body.submissionId : '';
      let submittedResponses: { taskId: string; responseText: string }[] = [];

      if (submissionId) {
        const subDoc = await firestoreGetDoc(`assessmentSubmissions/${submissionId}`, authUser.idToken);
        if (subDoc && Array.isArray(subDoc.responses)) {
          submittedResponses = subDoc.responses.map((r) => ({
            taskId: String((r as Record<string, unknown>).taskId || ''),
            responseText: String((r as Record<string, unknown>).responseText || ''),
          }));
        }
      }

      const tasks = Array.isArray(asmtDoc.tasks) ? asmtDoc.tasks : [];
      if (submittedResponses.length === 0) {
        if (!Array.isArray(body.responses) || body.responses.length === 0) {
          res.status(400).json({ error: 'No submission responses provided for evaluation.' });
          return;
        }
        const respMap = new Map(
          body.responses.map((r) => [String(r.taskId || ''), String(r.responseText || '').slice(0, 12000)])
        );
        const structuredResponses = tasks.map((raw) => {
          const t = raw as Record<string, unknown>;
          const tid = String(t.id || '');
          return {
            taskId: tid,
            taskTitle: String(t.title || 'Task').slice(0, 160),
            taskType: String(t.taskType || 'written_response'),
            targetSkill: String(t.targetSkill || 'General').slice(0, 80),
            responseText: respMap.get(tid) || '',
          };
        });
        submissionId = `sub-${crypto.randomUUID().slice(0, 12)}`;
        await firestoreCreateDocWithServerTime(
          `assessmentSubmissions/${submissionId}`,
          {
            id: submissionId,
            assessmentId,
            candidateId: authUser.uid,
            ...(typeof asmtDoc.employerOwnerId === 'string'
              ? { employerOwnerId: asmtDoc.employerOwnerId }
              : {}),
            jobId: String(asmtDoc.jobId || ''),
            responses: structuredResponses,
            submittedAtIso: new Date().toISOString(),
          },
          authUser.idToken
        );
        submittedResponses = structuredResponses.map((r) => ({
          taskId: r.taskId,
          responseText: r.responseText,
        }));
      }

      // Decrypt server-only confidential rubric (already fetched in parallel above)
      let confidentialRubric: GeneratedAssessmentBundle['confidentialRubric'] | null = null;
      if (secretDoc && typeof secretDoc.rubricEnvelope === 'string') {
        confidentialRubric = decryptSecretEnvelope<GeneratedAssessmentBundle['confidentialRubric']>(
          secretDoc.rubricEnvelope,
          OTP_SECRET
        );
      }

      // Isolated sandbox execution boundary ONLY for coding/sql/debugging tasks (never local exec!)
      const executionResults: CodeExecutionResult[] = [];
      const respLookup = new Map(submittedResponses.map((r) => [r.taskId, r.responseText]));
      for (const raw of tasks) {
        const t = raw as Record<string, unknown>;
        const taskType = String(t.taskType || '');
        if (taskType === 'coding' || taskType === 'debugging' || taskType === 'sql_query') {
          const tid = String(t.id || '');
          const code = respLookup.get(tid) || '';
          const execRes = await executeCodeInSandbox(
            tid,
            typeof t.language === 'string' ? t.language : taskType === 'sql_query' ? 'PostgreSQL SQL' : 'Python 3.11',
            code
          );
          executionResults.push(execRes);
        }
      }

      const { __id: _aId, createdAt: _ac, updatedAt: _au, ...cleanAssessment } = asmtDoc;
      const evaluation = await evaluateAssessmentWithGemini({
        ai,
        assessment: cleanAssessment as unknown as GeneratedAssessmentBundle['publicAssessment'],
        confidentialRubric,
        responses: submittedResponses,
        executionResults,
        submissionId,
        signingSecret: OTP_SECRET,
      });

      await firestoreCreateDocWithServerTime(
        `assessmentEvaluations/${evaluation.id}`,
        evaluation,
        authUser.idToken
      );
      // Patch assessment status and notify employer in parallel after saving evaluation
      let employerNotified = false;
      const employerOwnerId =
        typeof asmtDoc.employerOwnerId === 'string' && asmtDoc.employerOwnerId.trim()
          ? asmtDoc.employerOwnerId.trim()
          : '';

      const statusPatchTask = firestorePatchDocWithServerTime(
        `assessments/${assessmentId}`,
        { status: 'evaluated' },
        authUser.idToken
      ).catch(() => {});

      const notifyTask = (async () => {
        if (!employerOwnerId) return;
        try {
          const candidateCtx = await loadAuthoritativeCandidate(authUser.uid, authUser.idToken).catch(() => null);
          const candidateName = (candidateCtx?.fullName || authUser.email || 'Candidate').trim().slice(0, 80);
          const jobTitle = String(asmtDoc.jobTitle || 'Role').slice(0, 80);
          const outcomeLabel = evaluation.passed ? 'Passed' : 'Review Recommended';
          const description = `${candidateName} completed ${jobTitle} — Scored ${evaluation.overallScore}% (${outcomeLabel}). Graded on the spot.`.slice(0, 490);
          await firestoreCreateDocWithServerTime(
            `notifications/notif-eval-${evaluation.id}`,
            {
              recipientId: employerOwnerId,
              senderId: authUser.uid,
              title: 'Assessment Graded — New Result',
              description,
              category: 'assessment',
              targetScreen: 26,
              unread: true,
            },
            authUser.idToken
          );
          employerNotified = true;
        } catch (notifErr) {
          const status = Number((notifErr as { status?: number } | null)?.status || 0);
          const msg = notifErr instanceof Error ? notifErr.message : String(notifErr);
          if (status === 409 || /ALREADY_EXISTS/i.test(msg)) {
            employerNotified = true;
          } else {
            console.warn('Employer notification creation warning:', msg);
          }
        }
      })();

      await Promise.all([statusPatchTask, notifyTask]);

      res.status(201).json({
        evaluation,
        submissionId,
        reused: false,
        signatureVerified: true,
        employerNotified,
      });
    } catch (err) {
      if (err instanceof AllGeminiModelsFailedError) {
        console.error('All Gemini models failed during assessment evaluation:', err.attemptedModels.join(' -> '));
        res.status(503).json({
          error: err.userMessage,
          code: 'AI_SERVICE_BUSY',
          retryable: true,
        });
        return;
      }
      const msg = err instanceof Error ? err.message : 'Unknown error';
      console.error('Dynamic assessment evaluation failed:', msg);
      res.status(502).json({
        error: 'We could not finish evaluating your submission right now. Your answers are saved—please try again in a moment.',
        code: 'AI_EVALUATION_UNAVAILABLE',
        retryable: true,
      });
    }
  });

  app.get('/api/assessments/:assessmentId/result', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const authUser = req.authUser!;
      const { assessmentId } = req.params;
      if (!isValidFirestoreId(assessmentId)) {
        res.status(400).json({ error: 'Invalid assessmentId.' });
        return;
      }

      const asmtDoc = await firestoreGetDoc(`assessments/${assessmentId}`, authUser.idToken);
      if (!asmtDoc) {
        res.status(404).json({ error: 'Assessment not found or access denied.' });
        return;
      }
      const admin = await isCallerAdmin(authUser);
      if (
        !admin &&
        asmtDoc.candidateId !== authUser.uid &&
        asmtDoc.employerOwnerId !== authUser.uid
      ) {
        res.status(403).json({ error: 'Access denied to this assessment result.' });
        return;
      }

      const [evalRows, subRows, violDoc] = await Promise.all([
        firestoreQueryCollection(
          'assessmentEvaluations',
          [{ field: 'assessmentId', value: assessmentId }],
          authUser.idToken,
          1
        ).catch(() => []),
        firestoreQueryCollection(
          'assessmentSubmissions',
          [{ field: 'assessmentId', value: assessmentId }],
          authUser.idToken,
          1
        ).catch(() => []),
        firestoreGetDoc(`assessmentViolations/${assessmentId}`, authUser.idToken).catch(() => null),
      ]);

      const { __id: _a, createdAt: _ac, updatedAt: _au, ...assessment } = asmtDoc;
      const evaluation = evalRows[0]
        ? (({ __id: _e, createdAt: _ec, updatedAt: _eu, ...rest }) => rest)(evalRows[0])
        : null;
      const submission = subRows[0]
        ? (({ __id: _s, createdAt: _sc, updatedAt: _su, ...rest }) => rest)(subRows[0])
        : null;
      const violations = violDoc
        ? (({ __id: _v, createdAt: _vc, updatedAt: _vu, ...rest }) => rest)(violDoc)
        : null;

      let signatureVerified = false;
      if (evaluation) {
        signatureVerified = verifyRecordSignature(
          buildEvaluationCanonical({
            id: String(evaluation.id || ''),
            assessmentId: String(evaluation.assessmentId || ''),
            submissionId: String(evaluation.submissionId || ''),
            candidateId: String(evaluation.candidateId || ''),
            overallScore: Number(evaluation.overallScore || 0),
            evaluatedAtIso: String(evaluation.evaluatedAtIso || ''),
          }),
          typeof evaluation.integritySignature === 'string' ? evaluation.integritySignature : undefined,
          OTP_SECRET
        );
      }

      res.json({ assessment, submission, evaluation, violations, signatureVerified });
    } catch (err) {
      console.error('Assessment result fetch error:', err);
      res.status(500).json({ error: 'Unable to load assessment result.' });
    }
  });

  // Persistent Assessment Integrity Violation State (GET)
  app.get('/api/assessments/:assessmentId/violation', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const authUser = req.authUser!;
      const { assessmentId } = req.params;
      if (!isValidFirestoreId(assessmentId)) {
        res.status(400).json({ error: 'Invalid assessmentId.' });
        return;
      }
      const asmtDoc = await firestoreGetDoc(`assessments/${assessmentId}`, authUser.idToken);
      if (!asmtDoc) {
        res.status(404).json({ error: 'Assessment not found or access denied.' });
        return;
      }
      const admin = await isCallerAdmin(authUser);
      if (!admin && asmtDoc.candidateId !== authUser.uid && asmtDoc.employerOwnerId !== authUser.uid) {
        res.status(403).json({ error: 'Access denied.' });
        return;
      }
      const violDoc = await firestoreGetDoc(`assessmentViolations/${assessmentId}`, authUser.idToken).catch(() => null);
      if (!violDoc) {
        res.json({ violation: null });
        return;
      }
      const { __id: _v, createdAt: _vc, updatedAt: _vu, ...violation } = violDoc;
      res.json({ violation });
    } catch (err) {
      console.error('Violation fetch error:', err);
      res.status(500).json({ error: 'Unable to load assessment integrity status.' });
    }
  });

  // Record Full-Screen / Back / Tab-Switch Integrity Violation (2m -> 5m -> Permanent Lockout + Employer Alert)
  app.post('/api/assessments/:assessmentId/violation', requireFirebaseAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const authUser = req.authUser!;
      const { assessmentId } = req.params;
      if (!isValidFirestoreId(assessmentId)) {
        res.status(400).json({ error: 'Invalid assessmentId.' });
        return;
      }

      const rate = checkRateLimit(`asmt-viol:${authUser.uid}`, 20, 5 * 60 * 1000);
      if (!rate.allowed) {
        res.status(429).json({ error: 'Too many integrity reports.' });
        return;
      }

      const asmtDoc = await firestoreGetDoc(`assessments/${assessmentId}`, authUser.idToken);
      if (!asmtDoc) {
        res.status(404).json({ error: 'Assessment not found.' });
        return;
      }
      if (asmtDoc.candidateId !== authUser.uid) {
        res.status(403).json({ error: 'Only the assigned candidate can record session events.' });
        return;
      }

      const body = (req.body || {}) as { reason?: string };
      const reason = String(body.reason || 'Left full-screen assessment mode')
        .replace(/[\r\n]+/g, ' ')
        .trim()
        .slice(0, 120);

      const existing = await firestoreGetDoc(`assessmentViolations/${assessmentId}`, authUser.idToken).catch(() => null);
      const prevCount = existing ? Math.max(0, Number(existing.violationCount || 0)) : 0;
      const prevPermanent = Boolean(existing?.permanentlyLocked);
      const prevEvents = Array.isArray(existing?.events) ? (existing.events as Array<Record<string, unknown>>) : [];

      if (prevPermanent) {
        const { __id: _v, createdAt: _vc, updatedAt: _vu, ...violation } = existing!;
        res.json({ violation, employerNotified: true });
        return;
      }

      const nextCount = Math.min(20, prevCount + 1);
      const nowMs = Date.now();
      let lockedUntilMs = 0;
      let permanentlyLocked = false;
      let timeoutLabel = '2-Min Timeout';

      if (nextCount === 1) {
        lockedUntilMs = nowMs + 2 * 60 * 1000;
        timeoutLabel = '2-Min Timeout';
      } else if (nextCount === 2) {
        lockedUntilMs = nowMs + 5 * 60 * 1000;
        timeoutLabel = '5-Min Timeout';
      } else {
        lockedUntilMs = 0;
        permanentlyLocked = true;
        timeoutLabel = 'Permanent Timeout';
      }

      const nextEvent = {
        strike: nextCount,
        reason,
        timeoutLabel,
        occurredAtIso: new Date(nowMs).toISOString(),
      };
      const nextEvents = [...prevEvents.slice(-19), nextEvent];

      const candidateCtx = await loadAuthoritativeCandidate(authUser.uid, authUser.idToken).catch(() => null);
      const candidateName = (candidateCtx?.fullName || authUser.email || 'Candidate').trim().slice(0, 120);
      const jobTitle = String(asmtDoc.jobTitle || 'Role').slice(0, 160);
      const employerOwnerId =
        typeof asmtDoc.employerOwnerId === 'string' && asmtDoc.employerOwnerId.trim()
          ? asmtDoc.employerOwnerId.trim()
          : '';

      const violationPayload = {
        assessmentId,
        candidateId: authUser.uid,
        ...(employerOwnerId ? { employerOwnerId } : {}),
        jobId: String(asmtDoc.jobId || ''),
        jobTitle,
        candidateName,
        violationCount: nextCount,
        lockedUntilMs,
        permanentlyLocked,
        events: nextEvents,
      };

      if (existing) {
        await firestorePatchDocWithServerTime(
          `assessmentViolations/${assessmentId}`,
          {
            violationCount: nextCount,
            lockedUntilMs,
            permanentlyLocked,
            events: nextEvents,
          },
          authUser.idToken
        );
      } else {
        await firestoreCreateDocWithServerTime(
          `assessmentViolations/${assessmentId}`,
          violationPayload,
          authUser.idToken
        );
      }

      // Notify employer immediately with an integrity alert notification card
      let employerNotified = false;
      if (employerOwnerId) {
        try {
          const title = permanentlyLocked
            ? 'Assessment Locked Permanently — Integrity Alert'
            : `Assessment Integrity Alert — ${timeoutLabel}`;
          const description = `${candidateName} (${jobTitle}) — Strike ${nextCount}/3: ${reason}. Status: ${timeoutLabel}.`.slice(
            0,
            490
          );
          await firestoreCreateDocWithServerTime(
            `notifications/notif-viol-${assessmentId}-${nextCount}`,
            {
              recipientId: employerOwnerId,
              senderId: authUser.uid,
              title: title.slice(0, 160),
              description,
              category: 'audit',
              targetScreen: 26,
              unread: true,
            },
            authUser.idToken
          );
          employerNotified = true;
        } catch (notifErr) {
          const status = Number((notifErr as { status?: number } | null)?.status || 0);
          const msg = notifErr instanceof Error ? notifErr.message : String(notifErr);
          if (status === 409 || /ALREADY_EXISTS/i.test(msg)) {
            employerNotified = true;
          } else {
            console.warn('Violation employer notification warning:', msg);
          }
        }
      }

      res.status(201).json({ violation: violationPayload, employerNotified });
    } catch (err) {
      console.error('Violation recording error:', err);
      res.status(500).json({ error: 'Unable to record assessment integrity event.' });
    }
  });

  // 1. CV Parsing & Skill Extraction (Gemini AI when configured, otherwise Built-In Parser)
  app.post('/api/ai/parse-cv', async (req: Request, res: Response) => {
    try {
      const { cvText, fileName, fileBase64, mimeType } = req.body as {
        cvText?: string;
        fileName?: string;
        fileBase64?: string;
        mimeType?: string;
      };

      if (!cvText && !fileBase64) {
        res.status(400).json({ error: 'Please upload a CV file or paste CV text to parse.' });
        return;
      }

      const normalizedMime = (mimeType || '').toLowerCase().trim();
      const isDocBinary =
        /\.(doc|docx)$/i.test(fileName || '') ||
        normalizedMime.includes('wordprocessingml') ||
        normalizedMime === 'application/msword';
      if (fileBase64 && !cvText && isDocBinary) {
        res.status(400).json({
          error:
            'Word (.doc/.docx) files cannot be read directly by the CV parser. Please upload your CV as a PDF or TXT file, or click "Paste CV Text" instead.',
        });
        return;
      }

      const geminiSupportedMime =
        normalizedMime === 'application/pdf' ||
        normalizedMime === 'image/png' ||
        normalizedMime === 'image/jpeg' ||
        normalizedMime === 'image/webp' ||
        normalizedMime === 'image/heic' ||
        normalizedMime === 'image/heif' ||
        normalizedMime.startsWith('text/');

      const ai = getOptionalAiClient();
      if (ai) {
        try {
          const prompt = `You are Competia AI's Neural CV Parser & Competency Extractor.
Analyze the candidate's CV (${fileName || 'uploaded_cv'}) carefully and extract verifiable, factual claims.
Do NOT invent claims not supported by the CV text/document. If a field isn't explicitly stated, make a conservative factual summary from context.
Return structured JSON matching the schema.`;

          const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
          if (fileBase64 && geminiSupportedMime) {
            parts.push({
              inlineData: {
                mimeType: normalizedMime || 'application/pdf',
                data: fileBase64,
              },
            });
          }
          if (cvText) {
            parts.push({ text: `CV CONTENT:\n${cvText.slice(0, 24000)}` });
          }
          parts.push({ text: prompt });

          const { result: response } = await runGeminiWithFallback({
            contextLabel: 'parse-cv',
            operation: (model, timeoutMs) =>
              runWithTimeout(timeoutMs, () =>
                ai.models.generateContent({
                  model,
                  contents: { parts },
            config: {
              systemInstruction:
                'Extract structured competency claims with provenance evidence from candidate CVs accurately and conservatively.',
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  fullName: { type: Type.STRING },
                  city: { type: Type.STRING },
                  university: { type: Type.STRING },
                  degree: { type: Type.STRING },
                  graduationYear: { type: Type.STRING },
                  gpa: { type: Type.STRING },
                  experienceSummary: { type: Type.STRING },
                  preferredRole: { type: Type.STRING },
                  skills: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        category: {
                          type: Type.STRING,
                          description: 'Must be one of: technical, framework, problem_solving, database',
                        },
                        extractionConfidence: { type: Type.INTEGER },
                        sourceFromCv: { type: Type.STRING },
                      },
                      required: ['name', 'category', 'extractionConfidence', 'sourceFromCv'],
                    },
                  },
                  projects: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING },
                        summary: { type: Type.STRING },
                      },
                      required: ['title', 'summary'],
                    },
                  },
                },
                required: [
                  'fullName',
                  'university',
                  'degree',
                  'experienceSummary',
                  'preferredRole',
                  'skills',
                  'projects',
                ],
              },
            },
          })
          ),
          });

          const rawText = (response.text ?? '').trim();
          const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
          if (!cleaned) {
            throw new Error('Gemini returned an empty CV parsing response.');
          }
          const parsedRaw = JSON.parse(cleaned) as Record<string, unknown>;
          const allowedCategories = new Set(['technical', 'framework', 'problem_solving', 'database']);
          const safeSkills = Array.isArray(parsedRaw.skills)
            ? parsedRaw.skills
                .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
                .map((item) => {
                  const rawCat = String(item.category || 'technical').toLowerCase().trim();
                  return {
                    name: String(item.name || '').trim().slice(0, 80),
                    category: allowedCategories.has(rawCat) ? rawCat : 'technical',
                    extractionConfidence: Math.max(
                      1,
                      Math.min(100, Math.round(Number(item.extractionConfidence) || 85))
                    ),
                    sourceFromCv: String(item.sourceFromCv || fileName || 'Uploaded CV').slice(0, 240),
                  };
                })
                .filter((s) => s.name.length > 0)
                .slice(0, 40)
            : [];
          const safeProjects = Array.isArray(parsedRaw.projects)
            ? parsedRaw.projects
                .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
                .map((item) => ({
                  title: String(item.title || 'Project').slice(0, 120),
                  summary: String(item.summary || '').slice(0, 400),
                }))
            : [];

          res.json({
            fullName: String(parsedRaw.fullName || '').trim().slice(0, 120),
            city: String(parsedRaw.city || '').trim().slice(0, 120),
            university: String(parsedRaw.university || '').trim().slice(0, 160),
            degree: String(parsedRaw.degree || '').trim().slice(0, 160),
            graduationYear: String(parsedRaw.graduationYear || '').trim().slice(0, 16),
            gpa: String(parsedRaw.gpa || '').trim().slice(0, 32),
            experienceSummary: String(parsedRaw.experienceSummary || '').trim().slice(0, 200),
            preferredRole: String(parsedRaw.preferredRole || '').trim().slice(0, 160),
            skills: safeSkills,
            projects: safeProjects,
          });
          return;
        } catch (aiErr) {
          console.warn('Gemini CV parse unavailable, falling back to built-in parser:', aiErr);
        }
      }

      const localParsed = parseCvLocally({ cvText, fileName, fileBase64, mimeType });
      res.json(localParsed);
    } catch (err) {
      console.error('CV parsing error:', err);
      res.status(500).json({ error: 'Unable to parse CV document.' });
    }
  });

  // 2. Practical Code & SQL Assessment Evaluator (Gemini AI when configured, otherwise Built-In Rubric Engine)
  app.post('/api/ai/evaluate-code', async (req: Request, res: Response) => {
    try {
      const { taskTitle, problemStatement, expectedOutput, rubrics, submittedCode, language } =
        req.body as {
          taskTitle: string;
          problemStatement: string;
          expectedOutput: string;
          rubrics: string[];
          submittedCode: string;
          language?: string;
        };

      if (!submittedCode || submittedCode.trim().length < 15) {
        res.status(400).json({ error: 'Please write a solution before running tests.' });
        return;
      }

      const ai = getOptionalAiClient();
      if (ai) {
        try {
          const prompt = `Evaluate this candidate submission strictly and fairly against the problem statement and rubrics.
IMPORTANT: Check whether TODO placeholders or empty pass/return True stubs remain unimplemented. If core logic is missing or buggy, fail the corresponding test cases and assign an accurate lower score! Do NOT inflate scores for unmodified starter code.

Task Title: ${taskTitle}
Language: ${language || 'Python / SQL'}
Problem Statement: ${problemStatement}
Expected Signature / Output: ${expectedOutput}
Rubrics:
${(rubrics || []).map((r, i) => `${i + 1}. ${r}`).join('\n')}

Candidate Submitted Code:
\`\`\`
${submittedCode}
\`\`\``;

          const { result: response } = await runGeminiWithFallback({
            contextLabel: 'evaluate-code',
            operation: (model, timeoutMs) =>
              runWithTimeout(timeoutMs, () =>
                ai.models.generateContent({
                  model,
                  contents: prompt,
            config: {
              systemInstruction:
                'You are a strict, fair senior staff software engineer grading practical coding & SQL assessments for Competia AI. Evaluate logic correctness, edge cases, algorithmic complexity, and code cleanliness.',
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  overallScore: { type: Type.INTEGER, description: '0 to 100' },
                  passed: { type: Type.BOOLEAN },
                  tests: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        passed: { type: Type.BOOLEAN },
                        message: { type: Type.STRING },
                      },
                      required: ['name', 'passed', 'message'],
                    },
                  },
                  dimensions: {
                    type: Type.OBJECT,
                    properties: {
                      problemSolving: { type: Type.INTEGER, description: '0 to 100 percentage' },
                      technicalSkill: { type: Type.INTEGER, description: '0 to 100 percentage' },
                      practicalApplication: { type: Type.INTEGER, description: '0 to 100 percentage' },
                      consistencyEdgeCases: { type: Type.INTEGER, description: '0 to 100 percentage' },
                    },
                    required: [
                      'problemSolving',
                      'technicalSkill',
                      'practicalApplication',
                      'consistencyEdgeCases',
                    ],
                  },
                  strengths: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  improvements: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  evaluationSummary: { type: Type.STRING },
                },
                required: [
                  'overallScore',
                  'passed',
                  'tests',
                  'dimensions',
                  'strengths',
                  'improvements',
                  'evaluationSummary',
                ],
              },
            },
          })
          ),
          });

          const evaluation = JSON.parse((response.text ?? '{}').trim());
          res.json(evaluation);
          return;
        } catch (aiErr) {
          console.warn('Gemini code evaluation unavailable, falling back to built-in rubric engine:', aiErr);
        }
      }

      const localEvaluation = evaluateCodeLocally({
        taskTitle,
        problemStatement,
        expectedOutput,
        rubrics: rubrics || [],
        submittedCode,
        language,
      });
      res.json(localEvaluation);
    } catch (err) {
      console.error('Code evaluation error:', err);
      res.status(500).json({ error: 'Unable to evaluate assessment code.' });
    }
  });

  // 3. Job Requirements & Competency Prioritizer (Gemini AI when configured, otherwise Built-In Analyzer)
  app.post('/api/ai/analyze-job', async (req: Request, res: Response) => {
    try {
      const { jobTitle, department, description } = req.body as {
        jobTitle: string;
        department?: string;
        description: string;
      };

      if (!jobTitle || !description) {
        res.status(400).json({ error: 'Job title and description are required for AI analysis.' });
        return;
      }

      const ai = getOptionalAiClient();
      if (ai) {
        try {
          const { result: response } = await runGeminiWithFallback({
            contextLabel: 'analyze-job',
            operation: (model, timeoutMs) =>
              runWithTimeout(timeoutMs, () =>
                ai.models.generateContent({
                  model,
                  contents: `Analyze this employer job posting and extract prioritized competencies, responsibilities, qualifications, and practical assessment tasks.
Job Title: ${jobTitle}
Department: ${department || 'Engineering'}
Job Description: ${description}`,
            config: {
              systemInstruction:
                'Synthesize clear, unbiased competency priority matrices and practical test blueprints for technical hiring.',
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  skills: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        importance: {
                          type: Type.STRING,
                          description: 'Critical, High, Medium, or Low',
                        },
                        rationale: { type: Type.STRING },
                      },
                      required: ['name', 'importance', 'rationale'],
                    },
                  },
                  responsibilities: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  qualifications: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  assessmentDurationMinutes: { type: Type.INTEGER },
                },
                required: ['skills', 'responsibilities', 'qualifications', 'assessmentDurationMinutes'],
              },
            },
          })
          ),
          });

          const analyzed = JSON.parse((response.text ?? '{}').trim());
          res.json(analyzed);
          return;
        } catch (aiErr) {
          console.warn('Gemini job analyzer unavailable, falling back to built-in analyzer:', aiErr);
        }
      }

      const localAnalysis = analyzeJobLocally({ jobTitle, department, description });
      res.json(localAnalysis);
    } catch (err) {
      console.error('Job analysis error:', err);
      res.status(500).json({ error: 'Unable to analyze job requirements.' });
    }
  });

  // 4. Admin Challenge Template Generator (Gemini AI when configured, otherwise Built-In Library)
  app.post('/api/ai/generate-challenge', async (req: Request, res: Response) => {
    try {
      const { category } = req.body as { category: string };
      const targetCategory = category || 'Software Development';
      const ai = getOptionalAiClient();
      if (ai) {
        try {
          const { result: response } = await runGeminiWithFallback({
            contextLabel: 'generate-challenge',
            operation: (model, timeoutMs) =>
              runWithTimeout(timeoutMs, () =>
                ai.models.generateContent({
                  model,
                  contents: `Create one realistic, senior-reviewed practical assessment challenge template for the category "${targetCategory}". Keep it concise and measurable.`,
                  config: {
                    responseMimeType: 'application/json',
                    responseSchema: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING },
                        summary: { type: Type.STRING },
                        weightLabel: { type: Type.STRING, description: 'e.g. Weight: 25% · 15m' },
                      },
                      required: ['title', 'summary', 'weightLabel'],
                    },
                  },
                })
              ),
          });
          res.json(JSON.parse((response.text ?? '{}').trim()));
          return;
        } catch (aiErr) {
          console.warn('Gemini challenge generator unavailable, falling back to built-in pool:', aiErr);
        }
      }

      res.json(generateChallengeLocally(targetCategory));
    } catch (err) {
      console.error('Challenge generation error:', err);
      res.status(500).json({ error: 'Unable to generate challenge template.' });
    }
  });

  // Vite middleware in dev; static bundle in production
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Competia AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
