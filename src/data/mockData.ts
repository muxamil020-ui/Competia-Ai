import {
  CandidateProfile,
  JobListing,
  SkillItem,
  ApplicationRecord,
  ApplicantCandidate,
  AssessmentTask,
} from '../types';

export const INITIAL_CANDIDATE: CandidateProfile = {
  fullName: 'Muhammad Ahmed',
  email: 'muhammad.ahmed.dev@gmail.com',
  phone: '+92 301 8452190',
  city: 'Islamabad, Pakistan',
  education: {
    university: 'FAST-NUCES Islamabad',
    degree: 'BS Computer Science',
    graduationYear: '2024',
    gpa: '3.68 / 4.00',
  },
  experience: '1.5 Years (Junior Backend Engineer at CloudPak)',
  preferredRole: 'Full Stack / Python Developer',
  technicalSkills: ['Python', 'React', 'SQL', 'REST APIs', 'FastAPI', 'Docker', 'Git'],
  softSkills: ['Analytical Thinking', 'Cross-team Communication', 'Code Review'],
  languages: ['English (Professional)', 'Urdu (Native)'],
  cvFileName: 'Muhammad_Ahmed_CV_2026.pdf',
  cvFileSize: '1.8 MB',
  confidenceScore: 82,
  verifiedCount: 3,
};

export const INITIAL_SKILLS: SkillItem[] = [
  {
    id: 'sk-1',
    name: 'Python',
    category: 'technical',
    status: 'VERIFIED',
    confidence: 'High',
    score: 86,
    evidenceSource: 'Competia Practical Assessment #CP-8821',
    extractionConfidence: 94,
    sourceFromCv: 'CV Projects: E-Commerce Inventory Ledger & Data Pipeline',
    verifiedAt: '18 Sep 2026',
    verifiedNotes: 'Successfully executed algorithmic deduplication task with O(n) space-time efficiency.',
  },
  {
    id: 'sk-2',
    name: 'React',
    category: 'framework',
    status: 'TESTED',
    confidence: 'Medium',
    score: 78,
    evidenceSource: 'Frontend Assessment + GitHub Portfolio Sync',
    extractionConfidence: 91,
    sourceFromCv: 'Experience: Frontend UI modules at CloudPak',
    verifiedAt: '12 Sep 2026',
    verifiedNotes: 'Component state isolation verified; responsive hooks implementation confirmed.',
  },
  {
    id: 'sk-3',
    name: 'SQL',
    category: 'database',
    status: 'VERIFIED',
    confidence: 'High',
    score: 84,
    evidenceSource: 'Database Practical Challenge #DB-4412',
    extractionConfidence: 87,
    sourceFromCv: 'Academic Coursework + CloudPak PostgreSQL queries',
    verifiedAt: '15 Sep 2026',
    verifiedNotes: 'Passed complex window function aggregation and query plan optimization tests.',
  },
  {
    id: 'sk-4',
    name: 'REST APIs',
    category: 'technical',
    status: 'VERIFIED',
    confidence: 'High',
    score: 88,
    evidenceSource: 'Backend Architecture Lab #API-1029',
    extractionConfidence: 89,
    sourceFromCv: 'Projects: Microservice Token Limiter with JWT Authentication',
    verifiedAt: '19 Sep 2026',
    verifiedNotes: 'Built clean idempotency headers and structured status code handling.',
  },
  {
    id: 'sk-5',
    name: 'Java',
    category: 'technical',
    status: 'CLAIMED',
    confidence: 'Low',
    extractionConfidence: 76,
    sourceFromCv: 'Coursework: Object Oriented Programming (University Lab)',
    verifiedNotes: 'Self-reported in CV only. No assessment completed yet.',
  },
  {
    id: 'sk-6',
    name: 'Docker',
    category: 'technical',
    status: 'TESTED',
    confidence: 'Medium',
    score: 72,
    evidenceSource: 'DevOps Baseline Sandbox #DOC-3001',
    extractionConfidence: 82,
    sourceFromCv: 'CV Experience: Containerized microservices deployment',
    verifiedAt: '21 Sep 2026',
    verifiedNotes: 'Multi-stage Dockerfile construction tested with minimal image overhead.',
  },
];

export const INITIAL_JOBS: JobListing[] = [
  {
    id: 'job-101',
    title: 'Software Developer (Python / Full Stack)',
    company: 'TechNova Solutions',
    location: 'Islamabad / Hybrid (Sector F-7)',
    type: 'Full-time',
    salaryRange: 'PKR 140,000 – PKR 210,000 / month',
    department: 'Engineering & Cloud Services',
    description:
      'TechNova is hiring a high-potential Software Developer to build enterprise data microservices and real-time dashboard APIs. Competia AI practical evaluation required to assess genuine backend problem-solving.',
    requiredSkills: [
      { name: 'Python', priority: 'Critical' },
      { name: 'REST APIs', priority: 'High' },
      { name: 'SQL', priority: 'High' },
      { name: 'Problem Solving', priority: 'Critical' },
      { name: 'React', priority: 'Medium' },
    ],
    responsibilities: [
      'Design and maintain scalable Python RESTful services using modern frameworks.',
      'Develop clean relational database schemas and optimize query execution plans.',
      'Integrate frontend React components with secure asynchronous endpoints.',
      'Write robust unit and integration tests with clear algorithmic complexity bounds.',
    ],
    qualifications: [
      'Bachelor’s in Computer Science, Software Engineering or related discipline.',
      '1+ years of demonstrated hands-on software development experience.',
      'Verified Competia AI practical assessment in Python & Data Manipulation.',
    ],
    assessmentDurationMinutes: 35,
    applicantsCount: 28,
    postedDate: '2 days ago',
  },
  {
    id: 'job-102',
    title: 'Full Stack React & Node Engineer',
    company: 'PakSoft Technologies',
    location: 'Lahore (Gulberg III) / Remote',
    type: 'Full-time',
    salaryRange: 'PKR 170,000 – PKR 250,000 / month',
    department: 'Web Platforms',
    description:
      'Join PakSoft’s fintech product division to engineer reactive web applications. Candidates must pass a real-world component lifecycle and state consistency practical assessment.',
    requiredSkills: [
      { name: 'React', priority: 'Critical' },
      { name: 'TypeScript', priority: 'High' },
      { name: 'REST APIs', priority: 'High' },
      { name: 'SQL', priority: 'Medium' },
    ],
    responsibilities: [
      'Implement modular, responsive UI workflows with stateful transactional guards.',
      'Collaborate with product designers to create WCAG-compliant web portals.',
    ],
    qualifications: [
      'Proven experience building production single-page applications.',
      'Competia tested score ≥ 75% in Frontend Architecture.',
    ],
    assessmentDurationMinutes: 40,
    applicantsCount: 42,
    postedDate: 'Yesterday',
  },
  {
    id: 'job-103',
    title: 'Data Analyst & Automation Associate',
    company: 'CodeSphere Labs',
    location: 'Karachi (Shahrah-e-Faisal)',
    type: 'Full-time',
    salaryRange: 'PKR 120,000 – PKR 160,000 / month',
    department: 'Data Intelligence',
    description:
      'Analyze transaction workflows and generate business intelligence reports. Practical SQL and Python aggregation assessment required.',
    requiredSkills: [
      { name: 'SQL', priority: 'Critical' },
      { name: 'Python', priority: 'High' },
      { name: 'Problem Solving', priority: 'Critical' },
    ],
    responsibilities: [
      'Transform unstructured customer records into normalized analytics schemas.',
      'Identify anomalies in payment gateway logs using statistical grouping.',
    ],
    qualifications: [
      'Strong grasp of relational joins, window functions, and pandas/SQL pipelines.',
    ],
    assessmentDurationMinutes: 30,
    applicantsCount: 19,
    postedDate: '3 days ago',
  },
  {
    id: 'job-104',
    title: 'BPO Customer Support Specialist (Technical)',
    company: 'DigitalEdge Pakistan',
    location: 'Rawalpindi / Islamabad',
    type: 'Full-time',
    salaryRange: 'PKR 85,000 – PKR 115,000 / month',
    department: 'Client Operations',
    description:
      'Manage tier-2 technical escalation tickets for UK & US enterprise SaaS clients. Requires situational reasoning and response verification assessment.',
    requiredSkills: [
      { name: 'Problem Solving', priority: 'Critical' },
      { name: 'English (Professional)', priority: 'High' },
      { name: 'Technical Troubleshooting', priority: 'High' },
    ],
    responsibilities: [
      'Triage incoming platform bug reports and articulate resolution paths.',
      'Maintain 98% resolution SLA while maintaining empathetic tone.',
    ],
    qualifications: [
      'Excellent verbal and written English communication.',
      'Demonstrated troubleshooting proficiency in Competia assessment.',
    ],
    assessmentDurationMinutes: 25,
    applicantsCount: 34,
    postedDate: '5 days ago',
  },
];

export const INITIAL_APPLICATIONS: ApplicationRecord[] = [
  {
    id: 'APP-9921',
    jobId: 'job-101',
    jobTitle: 'Software Developer (Python / Full Stack)',
    company: 'TechNova Solutions',
    appliedDate: '22 Sep 2026',
    status: 'Under HR Review',
    assessmentScore: 82,
    confidenceScore: 82,
  },
  {
    id: 'APP-9844',
    jobId: 'job-102',
    jobTitle: 'Full Stack React & Node Engineer',
    company: 'PakSoft Technologies',
    appliedDate: '16 Sep 2026',
    status: 'Shortlisted',
    assessmentScore: 88,
    confidenceScore: 86,
  },
  {
    id: 'APP-9710',
    jobId: 'job-103',
    jobTitle: 'Data Analyst & Automation Associate',
    company: 'CodeSphere Labs',
    appliedDate: '10 Sep 2026',
    status: 'Assessment Completed',
    assessmentScore: 84,
    confidenceScore: 81,
  },
];

export const MOCK_APPLICANTS: ApplicantCandidate[] = [
  {
    id: 'cand-1',
    name: 'Muhammad Ahmed',
    avatar: 'MA',
    email: 'muhammad.ahmed.dev@gmail.com',
    phone: '+92 301 8452190',
    location: 'Islamabad, Pakistan',
    experience: '1.5 yrs (CloudPak)',
    keySkills: ['Python', 'SQL', 'React', 'REST APIs'],
    assessmentScore: 82,
    confidenceScore: 82,
    verifiedSkillsCount: 3,
    status: 'Shortlisted',
    breakdown: {
      skillAssessment: 27, // out of 30
      problemSolving: 21,  // out of 25
      practicalApplication: 17, // out of 20
      cvEvidence: 12,      // out of 15
      skillConsistency: 5, // out of 10
    },
    cvProject: 'Inventory Management Ledger with PostgreSQL & FastAPI',
    assessmentEvidence: 'Executed O(n) algorithmic deduplication and REST idempotent controller.',
    integritySignals: '100% Verified. Natural typing velocity (68 wpm), zero abnormal tab-switching.',
  },
  {
    id: 'cand-2',
    name: 'Ali Khan',
    avatar: 'AK',
    email: 'ali.khan.se@outlook.com',
    phone: '+92 321 4458912',
    location: 'Rawalpindi, Pakistan',
    experience: '2.0 yrs (Systems Ltd)',
    keySkills: ['Python', 'Django', 'SQL', 'Docker'],
    assessmentScore: 86,
    confidenceScore: 88,
    verifiedSkillsCount: 4,
    status: 'Shortlisted',
    breakdown: {
      skillAssessment: 28,
      problemSolving: 23,
      practicalApplication: 18,
      cvEvidence: 13,
      skillConsistency: 6,
    },
    cvProject: 'High-throughput payment reconciliation backend',
    assessmentEvidence: 'Solved customer deduplication with Bloom filter + normalized hash map.',
    integritySignals: 'Verified session. Uniform focus duration across 35 minutes.',
  },
  {
    id: 'cand-3',
    name: 'Ayesha Malik',
    avatar: 'AM',
    email: 'ayesha.malik.fast@gmail.com',
    phone: '+92 333 9123841',
    location: 'Islamabad, Pakistan',
    experience: '1.0 yr (DevsInc)',
    keySkills: ['Python', 'FastAPI', 'React', 'PostgreSQL'],
    assessmentScore: 78,
    confidenceScore: 76,
    verifiedSkillsCount: 2,
    status: 'Under Review',
    breakdown: {
      skillAssessment: 24,
      problemSolving: 19,
      practicalApplication: 15,
      cvEvidence: 12,
      skillConsistency: 6,
    },
    cvProject: 'Micro-services patient billing portal',
    assessmentEvidence: 'Clean functional code with 3/4 edge case tests passed.',
    integritySignals: 'Verified session. Standard typing cadence with allowed brief pause.',
  },
  {
    id: 'cand-4',
    name: 'Hassan Shah',
    avatar: 'HS',
    email: 'hassan.shah.se@gmail.com',
    phone: '+92 345 7712398',
    location: 'Lahore, Pakistan',
    experience: '2.5 yrs (Netsol)',
    keySkills: ['Python', 'REST APIs', 'AWS', 'Flask'],
    assessmentScore: 68,
    confidenceScore: 64,
    verifiedSkillsCount: 1,
    status: 'Under Review',
    breakdown: {
      skillAssessment: 20,
      problemSolving: 16,
      practicalApplication: 13,
      cvEvidence: 10,
      skillConsistency: 5,
    },
    cvProject: 'Enterprise document archiving engine',
    assessmentEvidence: 'Completed base algorithm but encountered quadratic time limits on large inputs.',
    integritySignals: 'Session logged normal activity; review flagged for optimization inquiry.',
  },
];

export const ASSESSMENT_TASKS: AssessmentTask[] = [
  {
    id: 1,
    title: 'Customer Record Deduplication Algorithm',
    type: 'coding',
    skill: 'Python / Algorithmic Problem Solving',
    duration: '15 mins',
    problemStatement:
      'TechNova processes customer billing batches where records may have identical CNIC numbers or normalized phone numbers with slightly different formatting (e.g. "+92301...", "0301...", or hyphens). Write a Python function `deduplicate_records(records)` that returns a list of unique primary customer objects and an array of detected duplicate IDs.',
    inputDescription:
      'List of dictionaries with keys: id (str), name (str), cnic (str), phone (str), email (str).',
    expectedOutput:
      'Dictionary with: "unique_records" (list) and "duplicate_mapping" (dict mapping canonical_id -> list of duplicate ids).',
    exampleInput: `[
  {"id": "C-01", "name": "Muhammad Ahmed", "cnic": "61101-1234567-1", "phone": "+923018452190"},
  {"id": "C-02", "name": "M. Ahmed", "cnic": "6110112345671", "phone": "0301-8452190"},
  {"id": "C-03", "name": "Ali Khan", "cnic": "37405-9876543-3", "phone": "+923214458912"}
]`,
    exampleOutput: `{
  "unique_count": 2,
  "canonical_ids": ["C-01", "C-03"],
  "duplicate_mapping": {"C-01": ["C-02"]}
}`,
    starterCode: `def deduplicate_records(records: list[dict]) -> dict:
    """
    Normalizes CNIC and phone formats to identify duplicate records.
    Returns canonical records and duplicate clusters.
    """
    canonical = []
    duplicates = {}
    seen_cnic = {}
    seen_phone = {}
    
    # TODO: Implement normalization and deduplication logic
    for item in records:
        # Standardize CNIC (remove hyphens/spaces)
        clean_cnic = "".join(ch for ch in item.get("cnic", "") if ch.isdigit())
        # Standardize phone (convert local 03xx to +923xx)
        raw_phone = "".join(ch for ch in item.get("phone", "") if ch.isdigit() or ch == "+")
        
        # Match against index
        # [Candidate writes implementation here]
        pass
        
    return {
        "unique_count": len(canonical),
        "canonical_ids": [r["id"] for r in canonical],
        "duplicate_mapping": duplicates
    }
`,
    solutionRubrics: [
      'CNIC normalization handles 13-digit variants with or without hyphens',
      'Pakistan phone normalization handles 0300 and +92300 standardizations',
      'O(N) linear time complexity with dictionary indexing',
      'Correct edge case handling for missing or malformed fields',
    ],
  },
  {
    id: 2,
    title: 'Idempotent Token-Bucket Rate Limiter',
    type: 'coding',
    skill: 'REST APIs & Systems Engineering',
    duration: '10 mins',
    problemStatement:
      'Construct a thread-safe token bucket rate limiter in Python for a financial microservice. The service must allow a maximum burst capacity of 10 requests, refilling at 2 tokens per second per API key.',
    inputDescription:
      'Class `TokenBucketLimiter(capacity=10, refill_rate=2.0)` with method `allow_request(api_key: str, timestamp: float) -> bool`.',
    expectedOutput:
      'Boolean `True` if request is allowed within current quota, `False` if throttled (HTTP 429 response simulation).',
    exampleInput: 'limiter.allow_request("pk_live_tech_99", 1727218900.0)',
    exampleOutput: 'True (remaining tokens: 9.0)',
    starterCode: `import time

class TokenBucketLimiter:
    def __init__(self, capacity: int = 10, refill_rate: float = 2.0):
        self.capacity = capacity
        self.refill_rate = refill_rate
        self.buckets = {} # api_key -> (tokens, last_refill_timestamp)

    def allow_request(self, api_key: str, current_time: float = None) -> bool:
        now = current_time or time.time()
        # [Candidate implements token replenishment and consumption]
        return True
`,
    solutionRubrics: [
      'Accurate fractional token replenishment based on elapsed delta-time',
      'Capped tokens do not exceed maximum capacity',
      'Thread/dictionary isolation between distinct API keys',
    ],
  },
  {
    id: 3,
    title: 'SQL Monthly Cohort Churn & Revenue Aggregation',
    type: 'sql_query',
    skill: 'SQL & Database Optimization',
    duration: '10 mins',
    problemStatement:
      'Given a table `subscriptions(id, customer_id, plan_tier, monthly_pkr, start_date, cancelled_date)`, write a SQL query using window functions that returns the monthly Recurring Revenue (MRR in PKR) and the net customer retention rate month-over-month for Q3 2026.',
    inputDescription: 'PostgreSQL 15 table schema with 100,000 transaction records.',
    expectedOutput: 'Columns: [billing_month, active_customers, total_mrr_pkr, mrr_growth_pct].',
    exampleInput: 'SELECT ... FROM subscriptions ...',
    exampleOutput: '2026-07 | 1,420 | 10,650,000 PKR | +14.2%',
    starterCode: `-- Write your PostgreSQL query below:
SELECT 
    DATE_TRUNC('month', start_date) AS billing_month,
    COUNT(DISTINCT customer_id) AS active_customers,
    SUM(monthly_pkr) AS total_mrr_pkr
FROM subscriptions
-- Add window function for month-over-month growth:
GROUP BY 1
ORDER BY 1 DESC;
`,
    solutionRubrics: [
      'Correct application of DATE_TRUNC and window LAG() functions',
      'Accurate date boundary filtering for cancellation states',
      'Indexes utilized on (start_date, cancelled_date)',
    ],
  },
];
