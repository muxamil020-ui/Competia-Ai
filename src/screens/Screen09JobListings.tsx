import React, { useState } from 'react';
import {
  Search,
  MapPin,
  Briefcase,
  Clock,
  Filter,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  DollarSign,
  Building,
} from 'lucide-react';
import { ScreenId, JobListing } from '../types';

interface ScreenProps {
  onNavigate: (id: ScreenId) => void;
  jobs: JobListing[];
  onSelectJob: (job: JobListing) => void;
  applicationsCount?: number;
}

export const Screen09JobListings: React.FC<ScreenProps> = ({
  onNavigate,
  jobs,
  onSelectJob,
  applicationsCount,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCity, setSelectedCity] = useState('All');
  const [selectedSkill, setSelectedSkill] = useState('All');

  const filteredJobs = jobs.filter((j) => {
    const matchesSearch =
      j.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      j.company.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCity = selectedCity === 'All' || j.location.includes(selectedCity);
    const matchesSkill =
      selectedSkill === 'All' ||
      j.requiredSkills.some((s) => s.name.toLowerCase() === selectedSkill.toLowerCase());
    return matchesSearch && matchesCity && matchesSkill;
  });

  return (
    <div className="max-w-7xl mx-auto py-4 @xl:py-8 px-2 @xl:px-6 space-y-6">
      {/* Title & Banner */}
      <div className="flex flex-col @2xl:flex-row @2xl:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
              Verified Technical Hiring Marketplace
            </span>
            <span className="text-xs text-slate-500">· Pakistan Software Industry</span>
          </div>
          <h2 className="text-xl @xl:text-3xl font-extrabold text-slate-900 tracking-tight">
            Explore Open Job Vacancies
          </h2>
          <p className="text-xs @xl:text-sm text-slate-500 mt-1">
            Jobs requiring Competia AI verified evidence rather than self-reported claims.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => onNavigate(19)}
            className="px-3.5 py-2 text-xs font-semibold border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors"
          >
            My Applications ({applicationsCount ?? 3})
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-3.5 @xl:p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex flex-col @xl:flex-row gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search jobs by title, company, or tech stack (e.g. Python, TechNova)..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              className="flex-1 @xl:flex-initial px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50 text-slate-700"
            >
              <option value="All">All Cities</option>
              <option value="Islamabad">Islamabad</option>
              <option value="Lahore">Lahore</option>
              <option value="Karachi">Karachi</option>
              <option value="Remote">Remote</option>
            </select>

            <select
              value={selectedSkill}
              onChange={(e) => setSelectedSkill(e.target.value)}
              className="flex-1 @xl:flex-initial px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-slate-50 text-slate-700"
            >
              <option value="All">All Skills</option>
              <option value="Python">Python</option>
              <option value="React">React</option>
              <option value="SQL">SQL</option>
              <option value="Problem Solving">Problem Solving</option>
            </select>
          </div>
        </div>

        {/* Quick Filter Tags */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs text-slate-500">
          <span className="font-semibold text-slate-700 flex items-center gap-1">
            <Filter className="w-3 h-3" /> Quick filters:
          </span>
          <button
            onClick={() => setSelectedSkill('Python')}
            className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${selectedSkill === 'Python' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            Python Developer
          </button>
          <button
            onClick={() => setSelectedSkill('React')}
            className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${selectedSkill === 'React' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            React / Frontend
          </button>
          <button
            onClick={() => setSelectedCity('Islamabad')}
            className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${selectedCity === 'Islamabad' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
          >
            Islamabad / Hybrid
          </button>
          <button
            onClick={() => {
              setSelectedCity('All');
              setSelectedSkill('All');
              setSearchTerm('');
            }}
            className="text-[11px] text-blue-600 hover:underline ml-auto"
          >
            Reset all filters
          </button>
        </div>
      </div>

      {/* Job Cards Grid */}
      <div className="grid grid-cols-1 @3xl:grid-cols-2 gap-4">
        {filteredJobs.map((job) => (
          <div
            key={job.id}
            className="bg-white rounded-xl border border-slate-200 p-4 @xl:p-6 shadow-2xs hover:border-blue-400 hover:shadow-md transition-all flex flex-col justify-between min-w-0"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-slate-900 hover:text-blue-600 transition-colors">
                    {job.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-slate-600 mt-1">
                    <span className="text-slate-900">{job.company}</span>
                    <span>·</span>
                    <span className="flex items-center gap-1 text-slate-500">
                      <MapPin className="w-3.5 h-3.5 shrink-0" /> {job.location}
                    </span>
                  </div>
                </div>

                <span className="text-[11px] font-semibold text-slate-400 bg-slate-50 px-2 py-0.5 rounded border border-slate-100 shrink-0">
                  {job.postedDate}
                </span>
              </div>

              <p className="text-xs text-slate-600 line-clamp-2 mt-2 leading-relaxed">
                {job.description}
              </p>

              {/* Required Skills & Importance */}
              <div className="mt-4">
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Required Competencies:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {job.requiredSkills.map((s) => (
                    <span
                      key={s.name}
                      className={`text-[11px] font-medium px-2 py-0.5 rounded border ${
                        s.priority === 'Critical'
                          ? 'bg-rose-50 text-rose-800 border-rose-200 font-semibold'
                          : 'bg-slate-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      {s.name} {s.priority === 'Critical' && '★'}
                    </span>
                  ))}
                </div>
              </div>

              {/* Assessment Duration Callout */}
              <div className="mt-4 p-2.5 bg-blue-50/70 border border-blue-100 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs text-blue-900">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>
                    <strong>Practical Assessment:</strong> ~{job.assessmentDurationMinutes} mins
                  </span>
                </span>
                <span className="text-[11px] font-bold text-blue-700">Online Code Challenge</span>
              </div>
            </div>

            {/* Bottom Card Footer */}
            <div className="pt-4 mt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-bold text-slate-900 block font-mono">
                  {job.salaryRange}
                </span>
                <span className="text-[10px] text-slate-400 font-medium">
                  {job.applicantsCount} verified applicants
                </span>
              </div>

              <button
                onClick={() => {
                  onSelectJob(job);
                  onNavigate(10);
                }}
                className="px-4 py-2 bg-[#0F1E36] hover:bg-blue-950 text-white text-xs font-bold rounded-lg shadow-2xs transition-all flex items-center gap-1.5"
              >
                <span>View Details</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
