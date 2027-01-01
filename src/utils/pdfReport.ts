import { jsPDF } from 'jspdf';
import type {
  ConfidenceBreakdown,
  CompetencyScoreItem,
  AssessmentViolationState,
  AssessmentEvaluationResult,
  CandidateProfile,
  ApplicantCandidate,
  GeneratedAssessment,
  AssessmentEvaluationRecord,
} from '../types';

export interface EvaluationDimensions {
  problemSolving: number;
  technicalSkill: number;
  practicalApplication: number;
  consistencyEdgeCases: number;
}

export interface CandidateAnalyticsPdfData {
  reportContext: 'candidate' | 'employer';
  candidateName: string;
  candidateRole?: string;
  email?: string;
  phone?: string;
  location?: string;
  experience?: string;
  educationSummary?: string;
  cvFileName?: string;
  status?: string;
  assessmentId?: string;
  taskTitle?: string;
  skillTested?: string;
  overallAssessmentScore?: number | null;
  confidenceScore: number;
  verifiedSkillsCount?: number;
  passed?: boolean;
  evaluatedAt?: string;
  evaluationSource?: string;
  signatureVerified?: boolean;
  employerNotified?: boolean;
  executionNote?: string;
  evaluationSummary?: string;
  confidenceBreakdown?: ConfidenceBreakdown | null;
  dimensions?: EvaluationDimensions | null;
  competencyScores?: CompetencyScoreItem[];
  strengths?: string[];
  improvements?: string[];
  recommendations?: string[];
  keySkills?: string[];
  violations?: AssessmentViolationState | null;
}

// Palette matching Competia AI UI
const COLORS = {
  navy: '#0F1E36',
  navySoft: '#1B3154',
  blue: '#2563EB',
  blueLight: '#DBEAFE',
  blueBg: '#EFF6FF',
  emerald: '#10B981',
  emeraldDark: '#047857',
  emeraldBg: '#ECFDF5',
  emeraldBorder: '#A7F3D0',
  amber: '#D97706',
  amberDark: '#92400E',
  amberBg: '#FFFBEB',
  amberBorder: '#FDE68A',
  rose: '#E11D48',
  roseDark: '#9F1239',
  roseBg: '#FFF1F2',
  roseBorder: '#FECDD3',
  indigo: '#4F46E5',
  indigoDark: '#3730A3',
  indigoBg: '#EEF2FF',
  indigoBorder: '#C7D2FE',
  slate900: '#0F172A',
  slate700: '#334155',
  slate600: '#475569',
  slate500: '#64748B',
  slate400: '#94A3B8',
  slate200: '#E2E8F0',
  slate100: '#F1F5F9',
  slate50: '#F8FAFC',
  white: '#FFFFFF',
};

/**
 * Normalize text for jsPDF's built-in Helvetica (WinAnsi) encoding so
 * special dashes, quotes, checkmarks, or arrows never render as garbled glyphs.
 */
function sanitizePdfText(input?: string | null): string {
  if (!input) return '';
  return String(input)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u2022/g, '*')
    .replace(/\u00B7/g, '|')
    .replace(/\u00A0/g, ' ')
    .replace(/[\u2713\u2714\u2705]/g, '[OK]')
    .replace(/[\u2192]/g, '->')
    .replace(/[\u2190]/g, '<-')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA1-\xFF]/g, '')
    .trim();
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function sanitizeFileSegment(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'candidate'
  );
}

function formatScoreColor(score: number): string {
  if (score >= 75) return COLORS.emerald;
  if (score >= 55) return COLORS.blue;
  return COLORS.amber;
}

function createHiDpiCanvas(widthPx: number, heightPx: number, scale = 3) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(widthPx * scale);
  canvas.height = Math.round(heightPx * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context for PDF chart rendering.');
  }
  ctx.scale(scale, scale);
  return { canvas, ctx, width: widthPx, height: heightPx };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/**
 * Chart 1: Radial Donut Gauge for Overall Confidence Score (or Practical Score).
 */
function renderDonutGaugePng(score: number, subtitle: string, titleLabel: string): string {
  const safeScore = clamp(Math.round(score), 0, 100);
  const { canvas, ctx, width, height } = createHiDpiCanvas(240, 210);

  ctx.fillStyle = COLORS.slate50;
  drawRoundedRect(ctx, 1, 1, width - 2, height - 2, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.slate200;
  ctx.lineWidth = 1;
  ctx.stroke();

  // Title
  ctx.fillStyle = COLORS.slate600;
  ctx.font = '700 10px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(titleLabel.toUpperCase(), width / 2, 22);

  // Ring geometry
  const cx = width / 2;
  const cy = 98;
  const radius = 56;
  const lineWidth = 13;

  // Track ring
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = COLORS.slate200;
  ctx.lineWidth = lineWidth;
  ctx.stroke();

  // Progress arc
  if (safeScore > 0) {
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + (safeScore / 100) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startAngle, endAngle);
    ctx.strokeStyle = formatScoreColor(safeScore);
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Numeric score
  ctx.fillStyle = COLORS.slate900;
  ctx.font = '800 34px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${safeScore}`, cx, cy - 4);

  ctx.fillStyle = COLORS.slate400;
  ctx.font = '600 10px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  ctx.fillText('OUT OF 100', cx, cy + 20);

  // Employability pill
  const pillColor =
    safeScore >= 80
      ? { bg: COLORS.emeraldBg, border: COLORS.emeraldBorder, text: COLORS.emeraldDark }
      : safeScore >= 65
      ? { bg: COLORS.blueBg, border: COLORS.blueLight, text: COLORS.blue }
      : { bg: COLORS.amberBg, border: COLORS.amberBorder, text: COLORS.amberDark };

  const pillWidth = Math.min(width - 24, 198);
  const pillX = (width - pillWidth) / 2;
  const pillY = 172;
  ctx.fillStyle = pillColor.bg;
  drawRoundedRect(ctx, pillX, pillY, pillWidth, 24, 12);
  ctx.fill();
  ctx.strokeStyle = pillColor.border;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = pillColor.text;
  ctx.font = '700 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(subtitle, cx, pillY + 12);

  return canvas.toDataURL('image/png');
}

/**
 * Chart 2: Weighted Confidence Breakdown Horizontal Bar Chart (5 factors, max 100 pts).
 */
function renderConfidenceBreakdownPng(breakdown: ConfidenceBreakdown): string {
  const { canvas, ctx, width, height } = createHiDpiCanvas(380, 210);

  ctx.fillStyle = COLORS.white;
  drawRoundedRect(ctx, 1, 1, width - 2, height - 2, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.slate200;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = COLORS.slate900;
  ctx.font = '700 11px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Weighted Confidence Score Breakdown', 16, 22);

  ctx.fillStyle = COLORS.slate500;
  ctx.font = '400 8.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  ctx.fillText('Normalized % fill against locked multi-factor weights (total 100 pts)', 16, 35);

  const items = [
    { label: 'Skill Assessment', value: clamp(breakdown.skillAssessment, 0, 30), max: 30, color: COLORS.blue },
    { label: 'Problem Solving', value: clamp(breakdown.problemSolving, 0, 25), max: 25, color: '#0EA5E9' },
    { label: 'Practical Application', value: clamp(breakdown.practicalApplication, 0, 20), max: 20, color: COLORS.indigo },
    { label: 'CV Evidence', value: clamp(breakdown.cvEvidence, 0, 15), max: 15, color: COLORS.emerald },
    { label: 'Skill Consistency', value: clamp(breakdown.skillConsistency, 0, 10), max: 10, color: '#14B8A6' },
  ];

  const barLeft = 128;
  const barWidth = 186;
  const startY = 56;
  const rowGap = 28;

  // Vertical percentage gridlines
  const ticks = [0, 25, 50, 75, 100];
  ctx.strokeStyle = COLORS.slate100;
  ctx.lineWidth = 1;
  ctx.fillStyle = COLORS.slate400;
  ctx.font = '600 8px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  for (const tick of ticks) {
    const x = barLeft + (tick / 100) * barWidth;
    ctx.beginPath();
    ctx.moveTo(x, startY - 6);
    ctx.lineTo(x, startY + rowGap * items.length - 10);
    ctx.stroke();
    ctx.fillText(`${tick}%`, x, height - 10);
  }

  items.forEach((item, idx) => {
    const y = startY + idx * rowGap;
    const pct = clamp(Math.round((item.value / item.max) * 100), 0, 100);

    // Label
    ctx.fillStyle = COLORS.slate700;
    ctx.font = '600 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.label, barLeft - 10, y + 6);

    // Track
    ctx.fillStyle = COLORS.slate100;
    drawRoundedRect(ctx, barLeft, y, barWidth, 12, 6);
    ctx.fill();

    // Fill
    if (pct > 0) {
      ctx.fillStyle = item.color;
      const fillW = Math.max(8, (pct / 100) * barWidth);
      drawRoundedRect(ctx, barLeft, y, fillW, 12, 6);
      ctx.fill();
    }

    // Score text
    ctx.fillStyle = COLORS.slate900;
    ctx.font = '700 9px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${item.value}/${item.max} pts`, barLeft + barWidth + 8, y + 6);
  });

  return canvas.toDataURL('image/png');
}

/**
 * Chart 3: 4-Dimension Evaluation Radar Chart.
 */
function renderDimensionsRadarPng(dimensions: EvaluationDimensions): string {
  const { canvas, ctx, width, height } = createHiDpiCanvas(290, 228);

  ctx.fillStyle = COLORS.white;
  drawRoundedRect(ctx, 1, 1, width - 2, height - 2, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.slate200;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = COLORS.slate900;
  ctx.font = '700 10.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('4-Dimension Profile (Radar)', width / 2, 20);

  const cx = width / 2;
  const cy = 122;
  const maxR = 64;

  const axes = [
    { label: 'Problem Solving', value: clamp(dimensions.problemSolving, 0, 100), angle: -Math.PI / 2 },
    { label: 'Role / Domain', value: clamp(dimensions.technicalSkill, 0, 100), angle: 0 },
    { label: 'Practical App.', value: clamp(dimensions.practicalApplication, 0, 100), angle: Math.PI / 2 },
    { label: 'Consistency', value: clamp(dimensions.consistencyEdgeCases, 0, 100), angle: Math.PI },
  ];

  // Concentric diamond grid rings
  [0.25, 0.5, 0.75, 1.0].forEach((ratio) => {
    ctx.beginPath();
    axes.forEach((ax, i) => {
      const px = cx + Math.cos(ax.angle) * maxR * ratio;
      const py = cy + Math.sin(ax.angle) * maxR * ratio;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.strokeStyle = ratio === 1 ? COLORS.slate200 : COLORS.slate100;
    ctx.lineWidth = ratio === 1 ? 1.2 : 1;
    ctx.stroke();
  });

  // 70% pass benchmark diamond (dashed emerald)
  ctx.save();
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  axes.forEach((ax, i) => {
    const px = cx + Math.cos(ax.angle) * maxR * 0.7;
    const py = cy + Math.sin(ax.angle) * maxR * 0.7;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.strokeStyle = '#10B981';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();

  // Axis spokes
  axes.forEach((ax) => {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ax.angle) * maxR, cy + Math.sin(ax.angle) * maxR);
    ctx.strokeStyle = COLORS.slate200;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  });

  // Data polygon
  ctx.beginPath();
  axes.forEach((ax, i) => {
    const r = (ax.value / 100) * maxR;
    const px = cx + Math.cos(ax.angle) * r;
    const py = cy + Math.sin(ax.angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(37, 99, 235, 0.20)';
  ctx.fill();
  ctx.strokeStyle = COLORS.blue;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Vertex dots & labels
  axes.forEach((ax) => {
    const r = (ax.value / 100) * maxR;
    const vx = cx + Math.cos(ax.angle) * r;
    const vy = cy + Math.sin(ax.angle) * r;

    ctx.beginPath();
    ctx.arc(vx, vy, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.blue;
    ctx.fill();
    ctx.strokeStyle = COLORS.white;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Label placement
    const labelDist = maxR + 18;
    const lx = cx + Math.cos(ax.angle) * labelDist;
    const ly = cy + Math.sin(ax.angle) * labelDist;

    ctx.fillStyle = COLORS.slate700;
    ctx.font = '700 8.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    if (ax.angle === 0) {
      ctx.textAlign = 'left';
      ctx.fillText(ax.label, lx - 10, ly - 5);
      ctx.fillStyle = COLORS.blue;
      ctx.fillText(`${Math.round(ax.value)}%`, lx - 10, ly + 6);
    } else if (ax.angle === Math.PI) {
      ctx.textAlign = 'right';
      ctx.fillText(ax.label, lx + 10, ly - 5);
      ctx.fillStyle = COLORS.blue;
      ctx.fillText(`${Math.round(ax.value)}%`, lx + 10, ly + 6);
    } else if (ax.angle === -Math.PI / 2) {
      ctx.textAlign = 'center';
      ctx.fillText(`${ax.label}`, lx, ly - 5);
      ctx.fillStyle = COLORS.blue;
      ctx.fillText(`${Math.round(ax.value)}%`, lx, ly + 6);
    } else {
      ctx.textAlign = 'center';
      ctx.fillText(`${ax.label}`, lx, ly - 1);
      ctx.fillStyle = COLORS.blue;
      ctx.fillText(`${Math.round(ax.value)}%`, lx, ly + 10);
    }
  });

  // Legend
  ctx.fillStyle = COLORS.slate500;
  ctx.font = '600 7.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Blue area: Candidate score   |   Dashed green: 70% pass benchmark', width / 2, height - 10);

  return canvas.toDataURL('image/png');
}

/**
 * Chart 4: 4-Dimension Evaluation Vertical Bar Chart with 70% Pass Threshold.
 */
function renderDimensionsColumnPng(dimensions: EvaluationDimensions): string {
  const { canvas, ctx, width, height } = createHiDpiCanvas(330, 228);

  ctx.fillStyle = COLORS.white;
  drawRoundedRect(ctx, 1, 1, width - 2, height - 2, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.slate200;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = COLORS.slate900;
  ctx.font = '700 10.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Dimension Scores vs 70% Benchmark', 16, 20);

  const chartLeft = 36;
  const chartRight = width - 18;
  const chartTop = 44;
  const chartBottom = 180;
  const chartH = chartBottom - chartTop;
  const chartW = chartRight - chartLeft;

  // Horizontal gridlines
  [0, 25, 50, 75, 100].forEach((tick) => {
    const y = chartBottom - (tick / 100) * chartH;
    ctx.beginPath();
    ctx.moveTo(chartLeft, y);
    ctx.lineTo(chartRight, y);
    ctx.strokeStyle = tick === 0 ? COLORS.slate400 : COLORS.slate100;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = COLORS.slate400;
    ctx.font = '600 8px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${tick}%`, chartLeft - 6, y);
  });

  // Bars
  const bars = [
    { label: 'Problem\nSolving', value: clamp(dimensions.problemSolving, 0, 100) },
    { label: 'Role /\nDomain', value: clamp(dimensions.technicalSkill, 0, 100) },
    { label: 'Practical\nApp.', value: clamp(dimensions.practicalApplication, 0, 100) },
    { label: 'Consistency\n& Edge', value: clamp(dimensions.consistencyEdgeCases, 0, 100) },
  ];

  const slotW = chartW / bars.length;
  const barW = Math.min(42, slotW * 0.56);

  bars.forEach((bar, idx) => {
    const x = chartLeft + idx * slotW + (slotW - barW) / 2;
    const h = (bar.value / 100) * chartH;
    const y = chartBottom - h;

    ctx.fillStyle = formatScoreColor(bar.value);
    if (h > 2) {
      drawRoundedRect(ctx, x, y, barW, h, 5);
      ctx.fill();
    }

    // Value label above bar
    ctx.fillStyle = COLORS.slate900;
    ctx.font = '700 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`${Math.round(bar.value)}%`, x + barW / 2, Math.max(chartTop - 2, y - 4));

    // X-axis label
    const lines = bar.label.split('\n');
    ctx.fillStyle = COLORS.slate600;
    ctx.font = '600 8.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textBaseline = 'top';
    lines.forEach((line, lIdx) => {
      ctx.fillText(line, x + barW / 2, chartBottom + 6 + lIdx * 11);
    });
  });

  // 70% pass dashed line drawn on top
  const passY = chartBottom - 0.7 * chartH;
  ctx.save();
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(chartLeft, passY);
  ctx.lineTo(chartRight, passY);
  ctx.strokeStyle = COLORS.emeraldDark;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = COLORS.emeraldDark;
  ctx.font = '700 7.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.fillText('70% pass', chartRight, passY - 2);

  return canvas.toDataURL('image/png');
}

/**
 * Chart 5: Competency Rubric Horizontal Bar Chart.
 */
function renderCompetencyBarsPng(scores: CompetencyScoreItem[]): { dataUrl: string; heightMm: number } {
  const safeItems = scores.slice(0, 10);
  const rowHeight = 28;
  const headerH = 42;
  const footerH = 22;
  const widthPx = 620;
  const heightPx = headerH + safeItems.length * rowHeight + footerH;

  const { canvas, ctx, width, height } = createHiDpiCanvas(widthPx, heightPx);

  ctx.fillStyle = COLORS.white;
  drawRoundedRect(ctx, 1, 1, width - 2, height - 2, 12);
  ctx.fill();
  ctx.strokeStyle = COLORS.slate200;
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = COLORS.slate900;
  ctx.font = '700 11px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Competency Rubric Scores (Weighted)', 16, 20);

  ctx.fillStyle = COLORS.slate500;
  ctx.font = '400 8.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  ctx.fillText('Green: >=70% Strong   |   Blue: 50-69% Developing   |   Amber: <50% Needs Evidence', 16, 33);

  const barLeft = 228;
  const barWidth = 316;

  // Gridlines
  [0, 25, 50, 75, 100].forEach((tick) => {
    const x = barLeft + (tick / 100) * barWidth;
    ctx.beginPath();
    ctx.moveTo(x, headerH);
    ctx.lineTo(x, height - footerH);
    ctx.strokeStyle = tick === 70 ? COLORS.emeraldBorder : COLORS.slate100;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = COLORS.slate400;
    ctx.font = '600 8px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${tick}%`, x, height - 7);
  });

  safeItems.forEach((item, idx) => {
    const y = headerH + idx * rowHeight + 6;
    const score = clamp(Math.round(item.score), 0, 100);
    const labelRaw = sanitizePdfText(item.competency);
    const label = labelRaw.length > 30 ? `${labelRaw.slice(0, 28)}...` : labelRaw;

    ctx.fillStyle = COLORS.slate900;
    ctx.font = '600 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${label} (${item.weight}%)`, barLeft - 10, y + 7);

    // Track
    ctx.fillStyle = COLORS.slate100;
    drawRoundedRect(ctx, barLeft, y, barWidth, 14, 7);
    ctx.fill();

    // Fill
    if (score > 0) {
      ctx.fillStyle = score >= 70 ? COLORS.emerald : score >= 50 ? COLORS.blue : COLORS.amber;
      const fillW = Math.max(8, (score / 100) * barWidth);
      drawRoundedRect(ctx, barLeft, y, fillW, 14, 7);
      ctx.fill();
    }

    // Score text
    ctx.fillStyle = COLORS.slate900;
    ctx.font = '700 9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${score}%`, barLeft + barWidth + 10, y + 7);
  });

  // Maintain aspect ratio for 182mm content width
  const heightMm = (heightPx / widthPx) * 182;
  return { dataUrl: canvas.toDataURL('image/png'), heightMm };
}

/**
 * Generates and downloads a formatted multi-page A4 PDF report with embedded vector/high-DPI graphs.
 */
export function exportCandidateAnalyticsPdf(data: CandidateAnalyticsPdfData): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 14;
  const contentWidth = pageWidth - margin * 2; // 182mm
  const bottomLimit = pageHeight - 18;
  const generatedAt = new Date();
  const dateLabel = generatedAt.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const timeLabel = generatedAt.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  let y = 0;

  const drawContinuationHeader = () => {
    doc.setFillColor(COLORS.navy);
    doc.rect(0, 0, pageWidth, 12, 'F');
    doc.setFillColor(COLORS.emerald);
    doc.rect(0, 12, pageWidth, 0.8, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(COLORS.white);
    doc.text('COMPETIA AI', margin, 7.8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor('#CBD5E1');
    doc.text(
      `Candidate Analytics Report  |  ${sanitizePdfText(data.candidateName)}`,
      pageWidth - margin,
      7.8,
      { align: 'right' }
    );
    y = 20;
  };

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > bottomLimit) {
      doc.addPage();
      drawContinuationHeader();
    }
  };

  const drawSectionHeading = (title: string, subtitle?: string) => {
    ensureSpace(14);
    doc.setFillColor(COLORS.blue);
    doc.rect(margin, y, 2.2, 5.2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(COLORS.navy);
    doc.text(sanitizePdfText(title), margin + 4.5, y + 4.2);
    y += 7;
    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(COLORS.slate500);
      doc.text(sanitizePdfText(subtitle), margin + 4.5, y + 1.5);
      y += 4.5;
    }
  };

  // --- PAGE 1 HERO HEADER BANNER ---
  doc.setFillColor(COLORS.navy);
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setFillColor(COLORS.emerald);
  doc.rect(0, 34, pageWidth, 1.5, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(COLORS.white);
  doc.text('COMPETIA AI', margin, 14.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor('#CBD5E1');
  const subtitleText =
    data.reportContext === 'employer'
      ? 'Employer Verification & Candidate Assessment Analytics Report'
      : 'Candidate Assessment Analytics & Confidence Score Report';
  doc.text(subtitleText, margin, 21.5);

  if (data.assessmentId) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor('#94A3B8');
    doc.text(`Assessment Ref: ${sanitizePdfText(data.assessmentId)}`, margin, 28);
  }

  // Right side metadata inside banner
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor('#A7F3D0');
  doc.text(
    data.reportContext === 'employer' ? 'VERIFIED EVIDENCE DOSSIER' : 'CONFIDENCE ANALYTICS REPORT',
    pageWidth - margin,
    13,
    { align: 'right' }
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor('#E2E8F0');
  doc.text(`Generated: ${dateLabel} at ${timeLabel}`, pageWidth - margin, 19.5, { align: 'right' });
  if (data.evaluatedAt) {
    doc.setTextColor('#94A3B8');
    doc.text(`Evaluated: ${sanitizePdfText(data.evaluatedAt).slice(0, 34)}`, pageWidth - margin, 25.5, {
      align: 'right',
    });
  }

  y = 42;

  // --- CANDIDATE SUMMARY CARD ---
  const summaryCardH = 31;
  doc.setFillColor(COLORS.slate50);
  doc.setDrawColor(COLORS.slate200);
  doc.setLineWidth(0.3);
  doc.roundedRect(margin, y, contentWidth, summaryCardH, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(COLORS.slate900);
  doc.text(sanitizePdfText(data.candidateName) || 'Candidate', margin + 5, y + 8.5);

  const metaLineParts = [
    data.candidateRole ? sanitizePdfText(data.candidateRole) : '',
    data.experience ? sanitizePdfText(data.experience) : '',
    data.location ? sanitizePdfText(data.location) : '',
  ].filter(Boolean);
  if (metaLineParts.length > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(COLORS.slate600);
    doc.text(metaLineParts.join('  |  ').slice(0, 95), margin + 5, y + 14.5);
  }

  const contactParts = [
    data.email ? sanitizePdfText(data.email) : '',
    data.phone ? sanitizePdfText(data.phone) : '',
    data.cvFileName ? `CV: ${sanitizePdfText(data.cvFileName)}` : '',
  ].filter(Boolean);
  if (contactParts.length > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(COLORS.slate500);
    doc.text(contactParts.join('  |  ').slice(0, 105), margin + 5, y + 20);
  }

  if (data.taskTitle || data.skillTested) {
    const asmtLine = [
      data.taskTitle ? `Task: ${sanitizePdfText(data.taskTitle)}` : '',
      data.skillTested ? `Skill: ${sanitizePdfText(data.skillTested)}` : '',
    ]
      .filter(Boolean)
      .join('  |  ');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(COLORS.blue);
    doc.text(asmtLine.slice(0, 98), margin + 5, y + 26);
  }

  // Right KPI pills inside summary card
  const safeConfidence = clamp(Math.round(data.confidenceScore), 0, 100);
  const kpiX = pageWidth - margin - 62;
  // KPI 1: Confidence Score
  doc.setFillColor(COLORS.white);
  doc.setDrawColor(COLORS.slate200);
  doc.roundedRect(kpiX, y + 4.5, 28, 22, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6);
  doc.setTextColor(COLORS.slate500);
  doc.text('CONFIDENCE', kpiX + 14, y + 9.5, { align: 'center' });
  doc.setFontSize(14);
  doc.setTextColor(formatScoreColor(safeConfidence));
  doc.text(`${safeConfidence}`, kpiX + 14, y + 17.8, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(COLORS.slate400);
  doc.text('/ 100', kpiX + 14, y + 22.8, { align: 'center' });

  // KPI 2: Practical Assessment Score
  const hasAsmtScore = typeof data.overallAssessmentScore === 'number' && Number.isFinite(data.overallAssessmentScore);
  const safeAsmtScore = hasAsmtScore ? clamp(Math.round(data.overallAssessmentScore!), 0, 100) : null;
  doc.setFillColor(COLORS.white);
  doc.setDrawColor(COLORS.slate200);
  doc.roundedRect(kpiX + 31, y + 4.5, 28, 22, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6);
  doc.setTextColor(COLORS.slate500);
  doc.text('ASSESSMENT', kpiX + 45, y + 9.5, { align: 'center' });
  doc.setFontSize(14);
  doc.setTextColor(safeAsmtScore !== null ? formatScoreColor(safeAsmtScore) : COLORS.slate400);
  doc.text(safeAsmtScore !== null ? `${safeAsmtScore}%` : '--', kpiX + 45, y + 17.8, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.2);
  doc.setTextColor(COLORS.slate400);
  const kpiStatus =
    data.passed === true
      ? 'PASSED'
      : data.passed === false
      ? 'REVIEW'
      : sanitizePdfText(data.status || 'RECORDED').slice(0, 11).toUpperCase();
  doc.text(kpiStatus, kpiX + 45, y + 22.8, { align: 'center' });

  y += summaryCardH + 7;

  // --- ANALYTICS GRAPHS ROW 1: DONUT GAUGE + CONFIDENCE BREAKDOWN ---
  drawSectionHeading(
    'Confidence Score & Factor Analytics',
    'Visual overview of overall index and transparent weighted evidence breakdown'
  );

  const gaugeScore = data.confidenceBreakdown ? safeConfidence : safeAsmtScore ?? safeConfidence;
  const gaugeTitle = data.confidenceBreakdown ? 'Confidence Index' : 'Overall Score';
  const gaugeSubtitle =
    gaugeScore >= 80
      ? 'High Employability Confidence'
      : gaugeScore >= 65
      ? 'Moderate Confidence Index'
      : 'Developing Competency Index';

  const gaugePng = renderDonutGaugePng(gaugeScore, gaugeSubtitle, gaugeTitle);
  const row1H = 56;
  ensureSpace(row1H + 4);

  if (data.confidenceBreakdown) {
    const gaugeW = 64;
    const barW = contentWidth - gaugeW - 5;
    doc.addImage(gaugePng, 'PNG', margin, y, gaugeW, row1H);

    const breakdownPng = renderConfidenceBreakdownPng(data.confidenceBreakdown);
    doc.addImage(breakdownPng, 'PNG', margin + gaugeW + 5, y, barW, row1H);
  } else {
    doc.addImage(gaugePng, 'PNG', margin, y, 66, row1H);
    // Companion status card
    const infoX = margin + 71;
    const infoW = contentWidth - 71;
    doc.setFillColor(COLORS.white);
    doc.setDrawColor(COLORS.slate200);
    doc.roundedRect(infoX, y, infoW, row1H, 3, 3, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(COLORS.slate900);
    doc.text('Assessment Verification Snapshot', infoX + 5, y + 9);

    const rows: [string, string][] = [
      ['Result Status', data.passed === true ? 'Passed Practical Benchmark' : data.passed === false ? 'Evaluated - Review Recommended' : data.status || 'Recorded'],
      ['Verified Skills', data.verifiedSkillsCount !== undefined ? `${data.verifiedSkillsCount} skill(s)` : 'See competency breakdown'],
      ['Evaluation Engine', data.evaluationSource ? data.evaluationSource.toUpperCase() : 'Competia Rubric Engine'],
      ['HMAC Integrity', data.signatureVerified === true ? 'Server Signature Verified' : data.signatureVerified === false ? 'Unverified / Pending' : 'Not loaded'],
      ['Employer Notice', data.employerNotified ? 'Employer Notified' : 'Recorded in Workspace'],
    ];

    let ry = y + 17;
    rows.forEach(([k, v]) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.8);
      doc.setTextColor(COLORS.slate500);
      doc.text(k, infoX + 5, ry);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(COLORS.slate900);
      doc.text(sanitizePdfText(v), infoX + 42, ry);
      ry += 7.4;
    });
  }

  y += row1H + 8;

  // --- ANALYTICS GRAPHS ROW 2: 4-DIMENSION RADAR + COLUMN CHART ---
  if (data.dimensions) {
    ensureSpace(78);
    drawSectionHeading(
      '4-Dimension Evaluation Profile',
      'Balanced comparison across Problem Solving, Role Skill, Practical Application, and Consistency'
    );

    const row2H = 66;
    const radarW = 84;
    const colW = contentWidth - radarW - 5;

    const radarPng = renderDimensionsRadarPng(data.dimensions);
    const colPng = renderDimensionsColumnPng(data.dimensions);

    doc.addImage(radarPng, 'PNG', margin, y, radarW, row2H);
    doc.addImage(colPng, 'PNG', margin + radarW + 5, y, colW, row2H);

    y += row2H + 8;
  }

  // --- COMPETENCY RUBRIC GRAPH + DETAILS ---
  if (data.competencyScores && data.competencyScores.length > 0) {
    const chart = renderCompetencyBarsPng(data.competencyScores);
    ensureSpace(Math.min(chart.heightMm + 16, 120));
    drawSectionHeading(
      'Competency Rubric Breakdown',
      'Weighted rubric scores and evaluator rationale for each tested competency'
    );
    doc.addImage(chart.dataUrl, 'PNG', margin, y, contentWidth, chart.heightMm);
    y += chart.heightMm + 5;

    // Detailed rubric rationale cards
    data.competencyScores.forEach((comp) => {
      const reasonText = sanitizePdfText(comp.reason) || 'No detailed rationale provided.';
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      const wrapped = doc.splitTextToSize(reasonText, contentWidth - 10);
      const cardH = Math.max(15, 9 + wrapped.length * 3.6 + 3);
      ensureSpace(cardH + 2.5);

      doc.setFillColor(COLORS.slate50);
      doc.setDrawColor(COLORS.slate200);
      doc.roundedRect(margin, y, contentWidth, cardH, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(COLORS.slate900);
      doc.text(
        `${sanitizePdfText(comp.competency)}  (Weight: ${comp.weight}%)`,
        margin + 4,
        y + 5.5
      );

      const scoreClamped = clamp(Math.round(comp.score), 0, 100);
      doc.setTextColor(formatScoreColor(scoreClamped));
      doc.text(`${scoreClamped}%`, pageWidth - margin - 4, y + 5.5, { align: 'right' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(COLORS.slate600);
      doc.text(wrapped, margin + 4, y + 10.2);

      y += cardH + 2.5;
    });

    y += 4;
  }

  // --- EVALUATION SUMMARY & EXECUTION NOTE ---
  if (data.evaluationSummary || data.executionNote) {
    drawSectionHeading('Executive Summary');

    if (data.evaluationSummary) {
      const cleanSummary = sanitizePdfText(data.evaluationSummary);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      const lines = doc.splitTextToSize(cleanSummary, contentWidth - 10);
      const boxH = Math.max(14, 7 + lines.length * 4 + 4);
      ensureSpace(boxH + 3);

      doc.setFillColor(COLORS.blueBg);
      doc.setDrawColor(COLORS.blueLight);
      doc.roundedRect(margin, y, contentWidth, boxH, 2.5, 2.5, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.2);
      doc.setTextColor(COLORS.navy);
      doc.text('Evaluator Summary', margin + 5, y + 5.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);
      doc.setTextColor(COLORS.slate700);
      doc.text(lines, margin + 5, y + 10.2);
      y += boxH + 4;
    }

    if (data.executionNote) {
      const cleanNote = sanitizePdfText(data.executionNote);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.6);
      const lines = doc.splitTextToSize(cleanNote, contentWidth - 10);
      const boxH = Math.max(12, 6 + lines.length * 3.6 + 3);
      ensureSpace(boxH + 3);

      doc.setFillColor(COLORS.slate50);
      doc.setDrawColor(COLORS.slate200);
      doc.roundedRect(margin, y, contentWidth, boxH, 2, 2, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.6);
      doc.setTextColor(COLORS.slate700);
      doc.text('Code Execution Status', margin + 5, y + 5);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(COLORS.slate600);
      doc.text(lines, margin + 5, y + 9.2);
      y += boxH + 5;
    }
  }

  // --- STRENGTHS / IMPROVEMENTS / RECOMMENDATIONS ---
  const renderBulletCard = (
    title: string,
    items: string[],
    bg: string,
    border: string,
    titleColor: string,
    bodyColor: string
  ) => {
    const cleanItems = items.map((i) => sanitizePdfText(i)).filter(Boolean);
    if (cleanItems.length === 0) return;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    const wrappedEntries = cleanItems.map((item) =>
      doc.splitTextToSize(`-  ${item}`, contentWidth - 12)
    );
    const totalLines = wrappedEntries.reduce((sum, lines) => sum + lines.length, 0);
    const boxH = 10 + totalLines * 3.8 + cleanItems.length * 1.4 + 3;
    ensureSpace(boxH + 4);

    doc.setFillColor(bg);
    doc.setDrawColor(border);
    doc.roundedRect(margin, y, contentWidth, boxH, 2.5, 2.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(titleColor);
    doc.text(title, margin + 5, y + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(bodyColor);

    let ly = y + 11.2;
    wrappedEntries.forEach((lines) => {
      doc.text(lines, margin + 5, ly);
      ly += lines.length * 3.8 + 1.4;
    });

    y += boxH + 4;
  };

  const hasFeedbackLists =
    (data.strengths && data.strengths.length > 0) ||
    (data.improvements && data.improvements.length > 0) ||
    (data.recommendations && data.recommendations.length > 0);

  if (hasFeedbackLists) {
    drawSectionHeading('Qualitative Insights & Action Plan');
    renderBulletCard(
      'Demonstrated Strengths',
      data.strengths || [],
      COLORS.emeraldBg,
      COLORS.emeraldBorder,
      COLORS.emeraldDark,
      COLORS.slate700
    );
    renderBulletCard(
      'Areas for Improvement',
      data.improvements || [],
      COLORS.amberBg,
      COLORS.amberBorder,
      COLORS.amberDark,
      COLORS.slate700
    );
    renderBulletCard(
      'Recommended Next Steps',
      data.recommendations || [],
      COLORS.indigoBg,
      COLORS.indigoBorder,
      COLORS.indigoDark,
      COLORS.slate700
    );
  }

  // --- KEY SKILLS CHIPS (if present and useful) ---
  if (data.keySkills && data.keySkills.length > 0) {
    const skillsText = data.keySkills.map((s) => sanitizePdfText(s)).filter(Boolean).join('   |   ');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    const wrapped = doc.splitTextToSize(skillsText, contentWidth - 10);
    const boxH = 9 + wrapped.length * 3.8 + 3;
    ensureSpace(boxH + 4);

    doc.setFillColor(COLORS.slate50);
    doc.setDrawColor(COLORS.slate200);
    doc.roundedRect(margin, y, contentWidth, boxH, 2.5, 2.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(COLORS.navy);
    doc.text('Linked Profile Skills', margin + 5, y + 5.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(COLORS.slate600);
    doc.text(wrapped, margin + 5, y + 10.2);

    y += boxH + 5;
  }

  // --- PROCTORING / INTEGRITY VIOLATIONS ---
  if (data.violations && data.violations.violationCount > 0) {
    const v = data.violations;
    const isLocked = v.permanentlyLocked;
    const eventLines = v.events.length;
    const boxH = 14 + eventLines * 6.5 + 3;
    ensureSpace(boxH + 10);

    drawSectionHeading('Integrity & Proctoring Audit');

    doc.setFillColor(isLocked ? COLORS.roseBg : COLORS.amberBg);
    doc.setDrawColor(isLocked ? COLORS.roseBorder : COLORS.amberBorder);
    doc.roundedRect(margin, y, contentWidth, boxH, 2.5, 2.5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.6);
    doc.setTextColor(isLocked ? COLORS.roseDark : COLORS.amberDark);
    const statusBadge = isLocked
      ? 'Permanently Locked'
      : v.violationCount === 2
      ? '5-Min Timeout Triggered'
      : '2-Min Timeout Triggered';
    doc.text(
      `Full-Screen / Integrity Violations: ${v.violationCount} / 3  (${statusBadge})`,
      margin + 5,
      y + 6.5
    );

    let ey = y + 13;
    v.events.forEach((ev) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.6);
      doc.setTextColor(COLORS.slate900);
      doc.text(`Strike ${ev.strike}: ${sanitizePdfText(ev.reason)}`, margin + 5, ey);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(COLORS.slate600);
      const timeStr = new Date(ev.occurredAtIso).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      doc.text(`${sanitizePdfText(ev.timeoutLabel)}  |  ${timeStr}`, pageWidth - margin - 5, ey, {
        align: 'right',
      });
      ey += 6.2;
    });

    y += boxH + 6;
  }

  // --- ETHICAL AI / HUMAN-IN-THE-LOOP NOTICE ---
  ensureSpace(19);
  doc.setFillColor(COLORS.amberBg);
  doc.setDrawColor(COLORS.amberBorder);
  doc.roundedRect(margin, y, contentWidth, 16, 2.5, 2.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(COLORS.amberDark);
  doc.text('Ethical AI Governance & Human Decision Authority', margin + 5, y + 5.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(COLORS.slate700);
  const notice =
    'This report is an explainable competency analytics aid designed to support human hiring managers. Scores are NOT automated hiring or rejection decisions. Final evaluation remains solely with human reviewers.';
  doc.text(doc.splitTextToSize(notice, contentWidth - 10), margin + 5, y + 9.8);

  // --- FOOTER ON EVERY PAGE ---
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(COLORS.slate200);
    doc.setLineWidth(0.25);
    doc.line(margin, pageHeight - 12.5, pageWidth - margin, pageHeight - 12.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.2);
    doc.setTextColor(COLORS.slate400);
    doc.text(
      `Competia AI  |  Confidential Assessment Analytics Report  |  ${dateLabel}`,
      margin,
      pageHeight - 8
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 8, { align: 'right' });
  }

  const isoDay = generatedAt.toISOString().slice(0, 10);
  const fileName = `competia-report-${sanitizeFileSegment(data.candidateName)}-${isoDay}.pdf`;
  doc.save(fileName);
  return fileName;
}

/**
 * Helper to construct PDF payload from candidate workspace (Screen 14 & Screen 16).
 */
export function buildCandidatePdfData(params: {
  candidateProfile?: CandidateProfile | null;
  confidenceBreakdown?: ConfidenceBreakdown | null;
  latestEvaluation?: AssessmentEvaluationResult | null;
}): CandidateAnalyticsPdfData {
  const { candidateProfile, confidenceBreakdown, latestEvaluation } = params;
  const fallbackName = candidateProfile?.fullName || 'Candidate';
  const overallScore = latestEvaluation?.overallScore ?? null;
  const confidenceScore =
    candidateProfile?.confidenceScore ?? (overallScore !== null ? overallScore : 0);

  return {
    reportContext: 'candidate',
    candidateName: fallbackName,
    candidateRole: candidateProfile?.preferredRole || latestEvaluation?.skillTested,
    email: candidateProfile?.email,
    phone: candidateProfile?.phone,
    location: candidateProfile?.city,
    experience: candidateProfile?.experience,
    educationSummary: candidateProfile?.education?.university
      ? `${candidateProfile.education.degree || ''} ${candidateProfile.education.university}`.trim()
      : undefined,
    cvFileName: candidateProfile?.cvFileName,
    assessmentId: latestEvaluation?.assessmentId,
    taskTitle: latestEvaluation?.taskTitle,
    skillTested: latestEvaluation?.skillTested,
    overallAssessmentScore: overallScore,
    confidenceScore,
    verifiedSkillsCount: candidateProfile?.verifiedCount,
    passed: latestEvaluation?.passed,
    evaluatedAt: latestEvaluation?.evaluatedAt,
    evaluationSource: latestEvaluation?.evaluationSource,
    signatureVerified: latestEvaluation?.signatureVerified,
    employerNotified: latestEvaluation?.employerNotified,
    executionNote: latestEvaluation?.executionNote,
    evaluationSummary: latestEvaluation?.evaluationSummary,
    confidenceBreakdown: confidenceBreakdown || null,
    dimensions: latestEvaluation?.dimensions || null,
    competencyScores: latestEvaluation?.competencyScores || [],
    strengths: latestEvaluation?.strengths || [],
    improvements: latestEvaluation?.improvements || [],
    recommendations: latestEvaluation?.recommendations || [],
    keySkills: candidateProfile?.technicalSkills || [],
  };
}

/**
 * Helper to construct PDF payload from employer evidence dossier (Screen 26).
 */
export function buildEmployerPdfData(params: {
  candidate: ApplicantCandidate;
  assessment?: GeneratedAssessment | null;
  evaluation?: AssessmentEvaluationRecord | null;
  violations?: AssessmentViolationState | null;
  signatureVerified?: boolean;
}): CandidateAnalyticsPdfData {
  const { candidate, assessment, evaluation, violations, signatureVerified } = params;

  const hasMeaningfulBreakdown =
    candidate.breakdown &&
    (candidate.breakdown.skillAssessment > 0 ||
      candidate.breakdown.problemSolving > 0 ||
      candidate.breakdown.practicalApplication > 0 ||
      candidate.breakdown.cvEvidence > 0 ||
      candidate.breakdown.skillConsistency > 0);

  return {
    reportContext: 'employer',
    candidateName: candidate.name,
    candidateRole: assessment?.jobTitle || candidate.keySkills.slice(0, 2).join(', '),
    email: candidate.email,
    phone: candidate.phone,
    location: candidate.location,
    experience: candidate.experience,
    status: candidate.status,
    assessmentId: candidate.assessmentId || assessment?.id,
    taskTitle: assessment?.title || `Practical Assessment (${candidate.keySkills.slice(0, 2).join(', ')})`,
    skillTested: assessment?.requiredCompetencies?.slice(0, 2).join(', ') || candidate.keySkills.slice(0, 2).join(', '),
    overallAssessmentScore: evaluation?.overallScore ?? candidate.assessmentScore,
    confidenceScore: candidate.confidenceScore,
    verifiedSkillsCount: candidate.verifiedSkillsCount,
    passed: evaluation?.passed,
    evaluatedAt: evaluation?.evaluatedAtIso
      ? new Date(evaluation.evaluatedAtIso).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : undefined,
    evaluationSource: evaluation?.evaluationSource || candidate.evaluationSource,
    signatureVerified: signatureVerified,
    employerNotified: true,
    executionNote:
      evaluation?.executionStatus === 'sandbox_not_configured'
        ? 'No isolated code-execution sandbox is configured. Code responses were evaluated qualitatively by rubric analysis only.'
        : undefined,
    evaluationSummary: evaluation?.evaluationSummary || candidate.assessmentEvidence,
    confidenceBreakdown: hasMeaningfulBreakdown ? candidate.breakdown : null,
    dimensions: evaluation?.dimensions || null,
    competencyScores: evaluation?.competencyScores || [],
    strengths: evaluation?.strengths || [],
    improvements: evaluation?.weaknesses || [],
    recommendations: evaluation?.recommendations || [],
    keySkills: candidate.keySkills,
    violations: violations || null,
  };
}
