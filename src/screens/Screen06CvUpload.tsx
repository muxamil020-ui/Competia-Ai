import React, { useState, useRef } from 'react';
import {
  Upload,
  FileText,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Sparkles,
  Loader2,
  ClipboardType,
} from 'lucide-react';
import { ScreenId, CandidateProfile, SkillItem } from '../types';
import { parseCvWithAi } from '../services/competiaService';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  candidateProfile: CandidateProfile;
  setCandidateProfile: React.Dispatch<React.SetStateAction<CandidateProfile>>;
  skills: SkillItem[];
  setSkills: React.Dispatch<React.SetStateAction<SkillItem[]>>;
  onSaveWorkspace?: (profile: CandidateProfile, skills: SkillItem[]) => Promise<void> | void;
}

const DEFAULT_CV_SAMPLE = `MUHAMMAD AHMED
Islamabad, Pakistan | muhammad.ahmed.dev@gmail.com | +92 301 8452190
EDUCATION
FAST-NUCES Islamabad — BS Computer Science (2024) | CGPA: 3.68 / 4.00
EXPERIENCE
Junior Backend Engineer — CloudPak Technologies (1.5 Years)
- Built Python microservices with FastAPI, PostgreSQL transactions, and RESTful API contracts.
- Implemented React admin dashboards and containerized services with Docker.
PROJECTS
1. E-Commerce Customer & Inventory Ledger: Python + PostgreSQL pipeline handling 50k customer records with CNIC/phone deduplication logic.
2. Distributed Token-Bucket API Gateway: Rate-limiting middleware in FastAPI with Redis caching and JWT auth.`;

export const Screen06CvUpload: React.FC<ScreenProps> = ({
  onNavigate,
  candidateProfile,
  setCandidateProfile,
  skills,
  setSkills,
  onSaveWorkspace,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [cvText, setCvText] = useState(DEFAULT_CV_SAMPLE);
  const [selectedFile, setSelectedFile] = useState<{
    name: string;
    size: string;
    mimeType: string;
    base64?: string;
    text?: string;
  } | null>(null);

  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionStage, setExtractionStage] = useState(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const readFilePayload = (file: File) => {
    setErrorMsg(null);
    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('CV file is too large (max 10 MB). Please upload a smaller PDF/TXT file or paste your CV text.');
      return;
    }
    const sizeLabel =
      file.size >= 1024 * 1024
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;

    if (file.type.startsWith('text/') || /\.(txt|md)$/i.test(file.name)) {
      const reader = new FileReader();
      reader.onload = () => {
        const textVal = String(reader.result || '');
        setCvText(textVal);
        setSelectedFile({
          name: file.name,
          size: sizeLabel,
          mimeType: file.type || 'text/plain',
          text: textVal,
        });
      };
      reader.readAsText(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        const commaIdx = dataUrl.indexOf(',');
        const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
        setSelectedFile({
          name: file.name,
          size: sizeLabel,
          mimeType: file.type || 'application/pdf',
          base64,
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      readFilePayload(file);
    }
  };

  const runRealAiExtraction = async () => {
    setErrorMsg(null);
    setIsExtracting(true);
    setExtractionStage(1);

    const t1 = setTimeout(() => setExtractionStage(2), 700);
    const t2 = setTimeout(() => setExtractionStage(3), 1500);

    try {
      const parsed = await parseCvWithAi(
        selectedFile?.base64
          ? {
              fileName: selectedFile.name,
              fileBase64: selectedFile.base64,
              mimeType: selectedFile.mimeType,
            }
          : {
              cvText: selectedFile?.text || cvText,
              fileName: selectedFile?.name || candidateProfile.cvFileName || 'Candidate_CV.txt',
            }
      );

      // Merge extracted skills cleanly while preserving any already verified skills
      const rawSkills = Array.isArray(parsed?.skills) ? parsed.skills : [];
      const existingByName = new Map(skills.map((s) => [s.name.toLowerCase(), s]));
      const nextSkills: SkillItem[] = rawSkills
        .filter((item) => item && typeof item.name === 'string' && item.name.trim().length > 0)
        .map((item, idx) => {
          const prev = existingByName.get(item.name.toLowerCase());
          if (prev && (prev.status === 'VERIFIED' || prev.status === 'TESTED')) {
            return {
              ...prev,
              extractionConfidence: item.extractionConfidence || 85,
              sourceFromCv: item.sourceFromCv || '',
            };
          }
          const validCat =
            item.category === 'technical' ||
            item.category === 'framework' ||
            item.category === 'problem_solving' ||
            item.category === 'database'
              ? item.category
              : 'technical';
          return {
            id: prev?.id || `sk-ai-${Date.now()}-${idx}`,
            name: item.name.trim(),
            category: validCat,
            status: 'CLAIMED',
            confidence: (item.extractionConfidence || 85) >= 90 ? 'Medium' : 'Low',
            proficiency: prev?.proficiency || 'Intermediate',
            ...(prev?.experienceDuration ? { experienceDuration: prev.experienceDuration } : {}),
            ...(prev?.description ? { description: prev.description } : {}),
            extractionConfidence: item.extractionConfidence || 85,
            sourceFromCv: item.sourceFromCv || '',
          };
        });

      const updatedProfile: CandidateProfile = {
        ...candidateProfile,
        fullName: parsed.fullName || candidateProfile.fullName || 'Candidate',
        city: parsed.city || candidateProfile.city,
        education: {
          university: parsed.university || candidateProfile.education.university,
          degree: parsed.degree || candidateProfile.education.degree,
          graduationYear: parsed.graduationYear || candidateProfile.education.graduationYear,
          gpa: parsed.gpa || candidateProfile.education.gpa,
        },
        experience: parsed.experienceSummary || candidateProfile.experience,
        preferredRole: parsed.preferredRole || candidateProfile.preferredRole,
        technicalSkills: nextSkills.map((s) => s.name),
        extractedProjects:
          Array.isArray(parsed.projects) && parsed.projects.length > 0
            ? parsed.projects
            : candidateProfile.extractedProjects,
        cvFileName: selectedFile?.name || candidateProfile.cvFileName || 'Candidate_CV.pdf',
        cvFileSize: selectedFile?.size || candidateProfile.cvFileSize || '1.8 MB',
      };

      setCandidateProfile(updatedProfile);
      setSkills(nextSkills);
      try {
        await onSaveWorkspace?.(updatedProfile, nextSkills);
      } catch {
        // Non-blocking: parsed CV is already loaded into state so user can review & save on Screen 7
      }
      onNavigate(7);
    } catch (err: any) {
      setErrorMsg(err?.message || 'AI CV parsing failed. Please verify the file format or pasted CV text.');
    } finally {
      clearTimeout(t1);
      clearTimeout(t2);
      setIsExtracting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6">
      {/* Step Progress Header */}
      <div className="mb-6 @xl:mb-8">
        <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-semibold text-slate-500 mb-2">
          <span>Candidate Onboarding</span>
          <span className="text-blue-600 font-bold">Step 2 of 3: CV Upload &amp; AI Extraction</span>
        </div>
        <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
          <div className="h-full bg-blue-600 w-2/3 transition-all duration-300"></div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 @xl:p-8">
        <div className="border-b border-slate-100 pb-5 @xl:pb-6 mb-5 @xl:mb-6">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-200">
              Stage 01: Competia AI CV Parser
            </span>
          </div>
          <h2 className="text-xl @xl:text-2xl font-bold text-slate-900 tracking-tight">Upload Your CV</h2>
          <p className="text-xs text-slate-500 mt-1">
            Upload a real PDF or text resume (or paste resume text) — Competia AI extracts structured skills, education, and project provenance.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt,.md,.doc,.docx"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* Drag & Drop / Browse Box */}
        <div
          onClick={() => !isExtracting && fileInputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f) readFilePayload(f);
          }}
          className="border-2 border-dashed border-slate-300 hover:border-blue-500 bg-slate-50/60 hover:bg-blue-50/30 rounded-2xl p-5 @xl:p-8 text-center cursor-pointer transition-all duration-200 group mb-5"
        >
          <div className="w-14 h-14 @xl:w-16 @xl:h-16 rounded-2xl bg-white shadow-xs border border-slate-200 text-blue-600 flex items-center justify-center mx-auto mb-4 group-hover:scale-105 transition-transform">
            <Upload className="w-7 h-7 @xl:w-8 @xl:h-8" />
          </div>

          <h3 className="text-sm @xl:text-base font-bold text-slate-900 mb-1">
            Drag &amp; drop your CV here, or <span className="text-blue-600 underline">Browse Local File</span>
          </h3>
          <p className="text-xs text-slate-500 mb-4">
            Supports PDF, TXT, MD documents up to 10 MB
          </p>

          <div className="flex flex-col @lg:flex-row items-stretch @lg:items-center justify-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              className="px-4 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
            >
              Choose PDF / Resume File
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowPasteBox((prev) => !prev);
              }}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <ClipboardType className="w-3.5 h-3.5" />
              <span>{showPasteBox ? 'Hide Paste Text Box' : 'Paste / Edit CV Text'}</span>
            </button>
            <button
              type="button"
              disabled={isExtracting}
              onClick={(e) => {
                e.stopPropagation();
                runRealAiExtraction();
              }}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold shadow-xs disabled:opacity-60 flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Run Live AI Extraction</span>
            </button>
          </div>
        </div>

        {/* Optional Paste CV Text Area */}
        {showPasteBox && (
          <div className="mb-5 p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span>Candidate CV Content (Editable for Live AI Extraction)</span>
              <button
                type="button"
                onClick={() => {
                  setSelectedFile(null);
                  setCvText(DEFAULT_CV_SAMPLE);
                }}
                className="text-blue-600 hover:underline text-[11px]"
              >
                Reset to Sample CV
              </button>
            </div>
            <textarea
              rows={7}
              value={cvText}
              onChange={(e) => {
                setSelectedFile(null);
                setCvText(e.target.value);
              }}
              className="w-full p-3 text-xs font-mono border border-slate-300 rounded-lg bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500"
              placeholder="Paste your plain-text CV or resume here..."
            />
          </div>
        )}

        {errorMsg && (
          <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* File Preview Card */}
        <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl mb-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-200 shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 truncate">
                  {selectedFile?.name || candidateProfile.cvFileName || 'Muhammad_Ahmed_CV_2026.pdf'}
                </div>
                <div className="text-[11px] text-slate-500 font-mono truncate">
                  {selectedFile?.size || candidateProfile.cvFileSize || '1.8 MB'} · {selectedFile ? 'Ready to upload & parse' : 'Sample CV Ready'}
                </div>
              </div>
            </div>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 flex items-center gap-1 shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" /> Ready for AI Extraction
            </span>
          </div>

          {/* AI Extraction Live Banner */}
          {isExtracting && (
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-900">
              <div className="flex items-center gap-2 font-bold mb-1">
                <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />
                <span>Competia AI is extracting structured CV skills &amp; project provenance...</span>
              </div>
              <div className="space-y-1 text-[11px] text-blue-700 pl-6">
                <div className={extractionStage >= 1 ? 'font-semibold' : 'opacity-40'}>
                  ✓ Uploading &amp; tokenizing resume structure
                </div>
                <div className={extractionStage >= 2 ? 'font-semibold' : 'opacity-40'}>
                  ✓ Extracting university degree, roles &amp; project citations
                </div>
                <div className={extractionStage >= 3 ? 'font-semibold' : 'opacity-40'}>
                  ✓ Scoring extraction confidence against technical skill taxonomy
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex flex-col-reverse @xl:flex-row items-stretch @xl:items-center justify-between gap-3 pt-4 border-t border-slate-100">
          <button
            type="button"
            onClick={() => onNavigate(5)}
            className="text-xs text-slate-600 hover:text-slate-900 font-medium text-center @xl:text-left"
          >
            ← Back to Profile Setup
          </button>
          <button
            type="button"
            disabled={isExtracting}
            onClick={runRealAiExtraction}
            className="w-full @xl:w-auto px-5 py-2.5 bg-[#0F1E36] hover:bg-blue-950 text-white font-semibold text-xs @xl:text-sm rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 group disabled:opacity-60"
          >
            <span>{isExtracting ? 'Analyzing CV with AI...' : 'Parse CV & Review Extracted Info'}</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
};
