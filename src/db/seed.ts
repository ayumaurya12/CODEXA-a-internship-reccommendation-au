import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  applications,
  categories,
  internships,
  internshipSkills,
  skills,
  studentProfiles,
  studentSkills,
  users,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

const SEED_CATEGORIES = [
  {
    name: 'AI & Machine Learning',
    description: 'Deep learning, NLP, computer vision, and applied ML pipelines.',
  },
  {
    name: 'Full-Stack Web Development',
    description: 'Frontend interfaces, REST/GraphQL APIs, and relational databases.',
  },
  {
    name: 'Data Science & Analytics',
    description: 'Exploratory analysis, statistical modeling, and BI dashboards.',
  },
  {
    name: 'Cloud & DevOps',
    description: 'Containerization, CI/CD pipelines, and cloud infrastructure.',
  },
  {
    name: 'UI/UX & Product Design',
    description: 'User research, wireframing, design systems, and interactive prototyping.',
  },
  {
    name: 'Cybersecurity',
    description: 'Application security testing, SIEM analysis, and network defense.',
  },
  {
    name: 'Mobile App Development',
    description: 'Cross-platform and native Android/iOS mobile engineering.',
  },
  {
    name: 'Embedded & IoT Systems',
    description: 'Microcontrollers, firmware engineering, and edge telemetry.',
  },
];

const SEED_SKILLS = [
  { name: 'Python', category: 'Programming' },
  { name: 'TypeScript', category: 'Programming' },
  { name: 'JavaScript', category: 'Programming' },
  { name: 'Java', category: 'Programming' },
  { name: 'C++', category: 'Programming' },
  { name: 'SQL', category: 'Data' },
  { name: 'React', category: 'Web' },
  { name: 'Next.js', category: 'Web' },
  { name: 'Node.js', category: 'Web' },
  { name: 'Express.js', category: 'Web' },
  { name: 'Tailwind CSS', category: 'Web' },
  { name: 'PostgreSQL', category: 'Data' },
  { name: 'Machine Learning', category: 'AI/ML' },
  { name: 'PyTorch', category: 'AI/ML' },
  { name: 'TensorFlow', category: 'AI/ML' },
  { name: 'Scikit-learn', category: 'AI/ML' },
  { name: 'Pandas', category: 'Data' },
  { name: 'NumPy', category: 'Data' },
  { name: 'Power BI', category: 'Data' },
  { name: 'Docker', category: 'Cloud' },
  { name: 'Kubernetes', category: 'Cloud' },
  { name: 'AWS', category: 'Cloud' },
  { name: 'Linux', category: 'Cloud' },
  { name: 'Git', category: 'Tools' },
  { name: 'Figma', category: 'Design' },
  { name: 'UI/UX Research', category: 'Design' },
  { name: 'Design Systems', category: 'Design' },
  { name: 'Network Security', category: 'Security' },
  { name: 'Penetration Testing', category: 'Security' },
  { name: 'React Native', category: 'Mobile' },
  { name: 'Flutter', category: 'Mobile' },
  { name: 'Embedded C', category: 'Hardware' },
];

const SEED_INTERNSHIPS = [
  {
    title: 'Applied Machine Learning Intern',
    companyName: 'Aetheris AI Labs',
    companyMonogram: 'AA',
    companyColor: '#1E40AF',
    domain: 'AI & Machine Learning',
    description:
      'Work alongside applied ML engineers to build predictive ranking and NLP feature pipelines for enterprise document search.',
    responsibilities:
      'Clean training corpora, benchmark Scikit-learn and PyTorch baselines, evaluate precision/recall metrics, and document model cards.',
    stipendAmount: 25000,
    stipendDisplay: '₹25,000 / month',
    durationMonths: 6,
    location: 'Bengaluru',
    workMode: 'Hybrid',
    experienceRequired: 'Intermediate',
    preferredBranches: ['Computer Science', 'AI & Data Science', 'Information Technology'],
    requiredSkills: ['Python', 'Machine Learning', 'PyTorch', 'Scikit-learn', 'SQL'],
  },
  {
    title: 'Full-Stack TypeScript Engineering Intern',
    companyName: 'Veloce Cloud Systems',
    companyMonogram: 'VC',
    companyColor: '#0F172A',
    domain: 'Full-Stack Web Development',
    description:
      'Contribute to customer-facing SaaS dashboards using React, TypeScript, Express.js, and PostgreSQL.',
    responsibilities:
      'Build accessible UI components, design type-safe REST endpoints, write PostgreSQL queries, and participate in code reviews.',
    stipendAmount: 22000,
    stipendDisplay: '₹22,000 / month',
    durationMonths: 4,
    location: 'Bengaluru',
    workMode: 'Remote',
    experienceRequired: 'Beginner',
    preferredBranches: ['Computer Science', 'Information Technology', 'Electronics & Communication'],
    requiredSkills: ['React', 'TypeScript', 'Node.js', 'Express.js', 'PostgreSQL'],
  },
  {
    title: 'Data Science & BI Analytics Intern',
    companyName: 'Meridian FinTech',
    companyMonogram: 'MF',
    companyColor: '#4338CA',
    domain: 'Data Science & Analytics',
    description:
      'Analyze student credit cohorts, cohort retention funnels, and build automated executive KPI dashboards.',
    responsibilities:
      'Write complex SQL aggregations, transform datasets in Pandas, and deliver weekly Power BI insights to product managers.',
    stipendAmount: 18000,
    stipendDisplay: '₹18,000 / month',
    durationMonths: 3,
    location: 'Mumbai',
    workMode: 'Hybrid',
    experienceRequired: 'Beginner',
    preferredBranches: ['Computer Science', 'Data Science', 'Mathematics & Computing', 'Commerce & Analytics'],
    requiredSkills: ['Python', 'SQL', 'Pandas', 'NumPy', 'Power BI'],
  },
  {
    title: 'Frontend Product Engineering Intern',
    companyName: 'Kinetix Workspace',
    companyMonogram: 'KW',
    companyColor: '#2563EB',
    domain: 'Full-Stack Web Development',
    description:
      'Craft responsive, fast web workflows for collaborative team planning software used by university clubs.',
    responsibilities:
      'Implement component primitives in React and Tailwind CSS, optimize rendering performance, and integrate REST APIs.',
    stipendAmount: 16000,
    stipendDisplay: '₹16,000 / month',
    durationMonths: 3,
    location: 'Remote',
    workMode: 'Remote',
    experienceRequired: 'Beginner',
    preferredBranches: ['All Branches'],
    requiredSkills: ['React', 'JavaScript', 'Tailwind CSS', 'Git'],
  },
  {
    title: 'Cloud Infrastructure & DevOps Intern',
    companyName: 'Stratos Compute',
    companyMonogram: 'SC',
    companyColor: '#1E293B',
    domain: 'Cloud & DevOps',
    description:
      'Automate containerized microservice deployments, observability alerts, and CI workflows on cloud clusters.',
    responsibilities:
      'Write multi-stage Dockerfiles, manage Linux deployment scripts, assist with Kubernetes manifests and AWS IAM hygiene.',
    stipendAmount: 24000,
    stipendDisplay: '₹24,000 / month',
    durationMonths: 6,
    location: 'Hyderabad',
    workMode: 'On-site',
    experienceRequired: 'Intermediate',
    preferredBranches: ['Computer Science', 'Information Technology', 'Electronics & Communication'],
    requiredSkills: ['Docker', 'Linux', 'AWS', 'Kubernetes', 'Git'],
  },
  {
    title: 'Product UI/UX Design Intern',
    companyName: 'Studio Forma Digital',
    companyMonogram: 'SF',
    companyColor: '#6D28D9',
    domain: 'UI/UX & Product Design',
    description:
      'Partner with product engineers to design clear user journeys, wireframes, and reusable Figma design tokens.',
    responsibilities:
      'Conduct student usability interviews, maintain Figma component libraries, and hand off responsive specs.',
    stipendAmount: 15000,
    stipendDisplay: '₹15,000 / month',
    durationMonths: 3,
    location: 'Pune',
    workMode: 'Remote',
    experienceRequired: 'Beginner',
    preferredBranches: ['All Branches'],
    requiredSkills: ['Figma', 'UI/UX Research', 'Design Systems', 'Tailwind CSS'],
  },
  {
    title: 'Cybersecurity & AppSec Analyst Intern',
    companyName: 'Sentinel Grid Tech',
    companyMonogram: 'SG',
    companyColor: '#0F172A',
    domain: 'Cybersecurity',
    description:
      'Assist security engineers with vulnerability triage, OWASP API audits, and Linux hardening checklists.',
    responsibilities:
      'Run automated static/dynamic scans, reproduce reported bugs safely, and prepare remediation guidance.',
    stipendAmount: 20000,
    stipendDisplay: '₹20,000 / month',
    durationMonths: 4,
    location: 'Delhi NCR',
    workMode: 'Hybrid',
    experienceRequired: 'Intermediate',
    preferredBranches: ['Computer Science', 'Cybersecurity', 'Information Technology'],
    requiredSkills: ['Network Security', 'Penetration Testing', 'Linux', 'Python'],
  },
  {
    title: 'Computer Vision Research Intern',
    companyName: 'OptiSense Robotics',
    companyMonogram: 'OR',
    companyColor: '#1D4ED8',
    domain: 'AI & Machine Learning',
    description:
      'Train and quantize lightweight object detection models for automated warehouse inspection cameras.',
    responsibilities:
      'Curate labeled frames, run PyTorch and TensorFlow experiments, and benchmark inference latency.',
    stipendAmount: 28000,
    stipendDisplay: '₹28,000 / month',
    durationMonths: 6,
    location: 'Bengaluru',
    workMode: 'On-site',
    experienceRequired: 'Advanced',
    preferredBranches: ['Computer Science', 'AI & Data Science', 'Robotics & Automation'],
    requiredSkills: ['Python', 'PyTorch', 'TensorFlow', 'Machine Learning', 'C++'],
  },
  {
    title: 'Cross-Platform Mobile Engineering Intern',
    companyName: 'PulseCampus Apps',
    companyMonogram: 'PC',
    companyColor: '#4F46E5',
    domain: 'Mobile App Development',
    description:
      'Ship offline-ready student planner features in React Native and Flutter with clean state management.',
    responsibilities:
      'Build mobile screens, connect REST endpoints, profile frame rates, and fix cross-device layout issues.',
    stipendAmount: 17500,
    stipendDisplay: '₹17,500 / month',
    durationMonths: 4,
    location: 'Chennai',
    workMode: 'Hybrid',
    experienceRequired: 'Beginner',
    preferredBranches: ['Computer Science', 'Information Technology'],
    requiredSkills: ['React Native', 'TypeScript', 'Flutter', 'Git'],
  },
  {
    title: 'Backend API & Database Intern',
    companyName: 'LedgerPulse Core',
    companyMonogram: 'LP',
    companyColor: '#1E3A8A',
    domain: 'Full-Stack Web Development',
    description:
      'Design high-reliability relational schemas and low-latency API endpoints for institutional billing workflows.',
    responsibilities:
      'Optimize PostgreSQL indexes, build Express.js endpoints, write integration tests, and document API contracts.',
    stipendAmount: 21000,
    stipendDisplay: '₹21,000 / month',
    durationMonths: 5,
    location: 'Hyderabad',
    workMode: 'Hybrid',
    experienceRequired: 'Intermediate',
    preferredBranches: ['Computer Science', 'Information Technology'],
    requiredSkills: ['Node.js', 'Express.js', 'PostgreSQL', 'SQL', 'TypeScript'],
  },
  {
    title: 'Embedded Firmware & IoT Telemetry Intern',
    companyName: 'VoltGrid Telemetry',
    companyMonogram: 'VG',
    companyColor: '#312E81',
    domain: 'Embedded & IoT Systems',
    description:
      'Develop low-power sensor acquisition firmware and MQTT telemetry forwarders for smart campus energy meters.',
    responsibilities:
      'Write Embedded C routines, debug UART/SPI buses, and verify packet integrity against Python test harnesses.',
    stipendAmount: 19000,
    stipendDisplay: '₹19,000 / month',
    durationMonths: 6,
    location: 'Pune',
    workMode: 'On-site',
    experienceRequired: 'Intermediate',
    preferredBranches: ['Electronics & Communication', 'Electrical Engineering', 'Computer Science'],
    requiredSkills: ['Embedded C', 'C++', 'Python', 'Linux'],
  },
  {
    title: 'Next.js Growth Engineering Intern',
    companyName: 'BrightPath EduTech',
    companyMonogram: 'BP',
    companyColor: '#2563EB',
    domain: 'Full-Stack Web Development',
    description:
      'Build SEO-friendly course discovery pages, interactive assessments, and analytics instrumentation in Next.js.',
    responsibilities:
      'Develop server-rendered React pages, refine Tailwind layouts, and analyze conversion metrics.',
    stipendAmount: 14000,
    stipendDisplay: '₹14,000 / month',
    durationMonths: 2,
    location: 'Delhi NCR',
    workMode: 'Remote',
    experienceRequired: 'Beginner',
    preferredBranches: ['All Branches'],
    requiredSkills: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'],
  },
];

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  await seedPromise;
}

async function runSeed(): Promise<void> {
  const existingInternships = await db
    .select({ value: count() })
    .from(internships);
  if ((existingInternships[0]?.value ?? 0) > 0) {
    return;
  }

  for (const cat of SEED_CATEGORIES) {
    await db
      .insert(categories)
      .values(cat)
      .onConflictDoNothing({ target: categories.name });
  }

  for (const sk of SEED_SKILLS) {
    await db
      .insert(skills)
      .values(sk)
      .onConflictDoNothing({ target: skills.name });
  }

  const allSkills = await db.select().from(skills);
  const skillMap = new Map(allSkills.map((s) => [s.name.toLowerCase(), s.id]));

  const createdInternshipIds: number[] = [];

  for (const item of SEED_INTERNSHIPS) {
    const inserted = await db
      .insert(internships)
      .values({
        title: item.title,
        companyName: item.companyName,
        companyMonogram: item.companyMonogram,
        companyColor: item.companyColor,
        domain: item.domain,
        description: item.description,
        responsibilities: item.responsibilities,
        stipendAmount: item.stipendAmount,
        stipendDisplay: item.stipendDisplay,
        durationMonths: item.durationMonths,
        location: item.location,
        workMode: item.workMode,
        experienceRequired: item.experienceRequired,
        preferredBranches: item.preferredBranches,
        isSampleDemo: true,
        isActive: true,
      })
      .returning();

    const row = inserted[0];
    if (row) {
      createdInternshipIds.push(row.id);
      for (const reqSkillName of item.requiredSkills) {
        const skillId = skillMap.get(reqSkillName.toLowerCase());
        if (skillId) {
          await db
            .insert(internshipSkills)
            .values({ internshipId: row.id, skillId })
            .onConflictDoNothing();
        }
      }
    }
  }

  // Seed 3 showcase demo student profiles (passwordHash: null — non-login faculty demo roster)
  const demoStudents = [
    {
      uid: 'demo_student_ananya',
      email: 'ananya.demo@codexa-sample.edu',
      fullName: 'Ananya Sharma (Demo)',
      collegeName: 'National Institute of Technology, Bengaluru',
      degree: 'B.Tech',
      branch: 'Computer Science',
      academicYear: '3rd Year',
      experienceLevel: 'Intermediate',
      experienceSummary: 'Built 2 full-stack academic projects and a Kaggle classification notebook.',
      interests: ['AI & Machine Learning', 'Full-Stack Web Development'],
      preferredLocation: 'Bengaluru',
      preferredWorkMode: 'Hybrid',
      skills: ['Python', 'React', 'TypeScript', 'SQL', 'Machine Learning', 'Scikit-learn'],
    },
    {
      uid: 'demo_student_rohan',
      email: 'rohan.demo@codexa-sample.edu',
      fullName: 'Rohan Kulkarni (Demo)',
      collegeName: 'Pune Institute of Computer Technology',
      degree: 'B.E.',
      branch: 'Information Technology',
      academicYear: '4th Year',
      experienceLevel: 'Intermediate',
      experienceSummary: 'Maintains campus open-source club tooling and Dockerized lab servers.',
      interests: ['Cloud & DevOps', 'Full-Stack Web Development'],
      preferredLocation: 'Pune',
      preferredWorkMode: 'Remote',
      skills: ['Docker', 'Linux', 'AWS', 'Node.js', 'PostgreSQL', 'Git'],
    },
    {
      uid: 'demo_student_meera',
      email: 'meera.demo@codexa-sample.edu',
      fullName: 'Meera Nair (Demo)',
      collegeName: 'Anna University, Chennai',
      degree: 'M.Sc.',
      branch: 'Data Science',
      academicYear: '2nd Year',
      experienceLevel: 'Beginner',
      experienceSummary: 'Completed data visualization capstone analyzing public transit ridership.',
      interests: ['Data Science & Analytics', 'UI/UX & Product Design'],
      preferredLocation: 'Mumbai',
      preferredWorkMode: 'Hybrid',
      skills: ['Python', 'SQL', 'Pandas', 'Power BI', 'Figma'],
    },
  ];

  for (let i = 0; i < demoStudents.length; i++) {
    const stu = demoStudents[i];
    const [u] = await db
      .insert(users)
      .values({
        uid: stu.uid,
        email: stu.email,
        fullName: stu.fullName,
        role: 'student',
        passwordHash: null,
      })
      .onConflictDoNothing({ target: users.uid })
      .returning();

    if (u) {
      const [profile] = await db
        .insert(studentProfiles)
        .values({
          userId: u.id,
          collegeName: stu.collegeName,
          degree: stu.degree,
          branch: stu.branch,
          academicYear: stu.academicYear,
          experienceLevel: stu.experienceLevel,
          experienceSummary: stu.experienceSummary,
          interests: stu.interests,
          preferredLocation: stu.preferredLocation,
          preferredWorkMode: stu.preferredWorkMode,
          bio: 'Sample student profile seeded for faculty demonstration.',
        })
        .returning();

      if (profile) {
        for (const sName of stu.skills) {
          const sId = skillMap.get(sName.toLowerCase());
          if (sId) {
            await db
              .insert(studentSkills)
              .values({
                studentId: profile.id,
                skillId: sId,
                proficiency: 'Intermediate',
              })
              .onConflictDoNothing();
          }
        }
      }

      if (createdInternshipIds[i]) {
        await db
          .insert(applications)
          .values({
            studentUserId: u.id,
            internshipId: createdInternshipIds[i],
            status: i === 0 ? 'Shortlisted' : i === 1 ? 'Selected' : 'Pending',
            coverNote: 'Sample demonstration application record.',
            matchScoreAtApply: i === 0 ? 88 : i === 1 ? 82 : 76,
          })
          .onConflictDoNothing();
      }
    }
  }
}
