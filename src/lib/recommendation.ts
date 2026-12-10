export interface StudentRecommendationInput {
  branch: string;
  interests: string[];
  experienceLevel: string;
  preferredLocation: string;
  preferredWorkMode: string;
  skills: string[];
}

export interface InternshipForScoring {
  id: number;
  title: string;
  companyName: string;
  companyMonogram: string;
  companyColor: string;
  domain: string;
  description: string;
  responsibilities: string;
  stipendAmount: number;
  stipendDisplay: string;
  durationMonths: number;
  location: string;
  workMode: string;
  experienceRequired: string;
  preferredBranches: string[];
  requiredSkills: string[];
  isSampleDemo: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface ScoreBreakdown {
  skillsScore: number;
  interestScore: number;
  experienceScore: number;
  locationScore: number;
  finalScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  reasons: string[];
}

export interface RecommendedInternship extends InternshipForScoring {
  match: ScoreBreakdown;
}

const EXPERIENCE_RANK: Record<string, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
};

function normalizeToken(value: string): string {
  return value.trim().toLowerCase();
}

function getDomainTokens(text: string): string[] {
  return normalizeToken(text)
    .split(/[^a-z0-9+.#]+/)
    .filter((token) => token.length > 1 && token !== 'and' && token !== 'the');
}

function computeSkillsScore(
  studentSkills: string[],
  requiredSkills: string[],
): { score: number; matchedSkills: string[]; missingSkills: string[] } {
  if (requiredSkills.length === 0) {
    return { score: 100, matchedSkills: [], missingSkills: [] };
  }

  const normalizedStudentSet = new Set(studentSkills.map(normalizeToken));
  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];

  for (const reqSkill of requiredSkills) {
    const normReq = normalizeToken(reqSkill);
    if (normalizedStudentSet.has(normReq)) {
      matchedSkills.push(reqSkill);
    } else {
      missingSkills.push(reqSkill);
    }
  }

  const score = Math.round((matchedSkills.length / requiredSkills.length) * 100);
  return { score, matchedSkills, missingSkills };
}

function computeInterestScore(
  studentInterests: string[],
  studentBranch: string,
  internshipDomain: string,
  preferredBranches: string[],
): { score: number; interestMatched: boolean; branchMatched: boolean } {
  const normDomain = normalizeToken(internshipDomain);
  const domainTokens = getDomainTokens(internshipDomain);

  let interestPoints = 0;
  let interestMatched = false;

  for (const interest of studentInterests) {
    const normInterest = normalizeToken(interest);
    if (!normInterest) continue;

    if (
      normInterest === normDomain ||
      normDomain.includes(normInterest) ||
      normInterest.includes(normDomain)
    ) {
      interestPoints = 70;
      interestMatched = true;
      break;
    }

    const interestTokens = getDomainTokens(interest);
    const overlap = interestTokens.filter((t) => domainTokens.includes(t));
    if (overlap.length > 0) {
      interestPoints = Math.max(interestPoints, 45);
      interestMatched = true;
    }
  }

  let branchPoints = 0;
  let branchMatched = false;
  const normBranch = normalizeToken(studentBranch);

  if (normBranch) {
    const branchMatchExact = preferredBranches.some((b) => {
      const nb = normalizeToken(b);
      return (
        nb === 'all branches' ||
        nb === normBranch ||
        normBranch.includes(nb) ||
        nb.includes(normBranch)
      );
    });

    if (branchMatchExact) {
      branchPoints = 30;
      branchMatched = true;
    } else if (
      (normBranch.includes('computer') ||
        normBranch.includes('cse') ||
        normBranch.includes('it') ||
        normBranch.includes('information') ||
        normBranch.includes('software')) &&
      (normDomain.includes('web') ||
        normDomain.includes('ai') ||
        normDomain.includes('data') ||
        normDomain.includes('cloud') ||
        normDomain.includes('cyber') ||
        normDomain.includes('mobile') ||
        normDomain.includes('software'))
    ) {
      branchPoints = 20;
      branchMatched = true;
    }
  }

  return {
    score: Math.min(100, interestPoints + branchPoints),
    interestMatched,
    branchMatched,
  };
}

function computeExperienceScore(
  studentLevel: string,
  requiredLevel: string,
): number {
  const sRank = EXPERIENCE_RANK[normalizeToken(studentLevel)] ?? 1;
  const rRank = EXPERIENCE_RANK[normalizeToken(requiredLevel)] ?? 1;

  if (sRank >= rRank) return 100;
  if (sRank === rRank - 1) return 60;
  return 25;
}

function computeLocationScore(
  preferredLocation: string,
  preferredWorkMode: string,
  internshipLocation: string,
  internshipWorkMode: string,
): number {
  const normPrefLoc = normalizeToken(preferredLocation);
  const normPrefMode = normalizeToken(preferredWorkMode);
  const normIntLoc = normalizeToken(internshipLocation);
  const normIntMode = normalizeToken(internshipWorkMode);

  if (normIntMode === 'remote') {
    if (
      normPrefMode === 'remote' ||
      normPrefMode === 'any' ||
      normPrefLoc === 'remote' ||
      normPrefLoc === '' ||
      normPrefLoc === 'anywhere'
    ) {
      return 100;
    }
    return 85;
  }

  if (
    normPrefLoc &&
    (normIntLoc.includes(normPrefLoc) || normPrefLoc.includes(normIntLoc))
  ) {
    if (
      normPrefMode === 'any' ||
      normPrefMode === '' ||
      normPrefMode === normIntMode
    ) {
      return 100;
    }
    return 85;
  }

  if (normPrefLoc === 'anywhere' || normPrefLoc === 'any' || normPrefLoc === '') {
    return 75;
  }

  if (normIntMode === 'hybrid' && (normPrefMode === 'hybrid' || normPrefMode === 'any')) {
    return 55;
  }

  return 25;
}

export function calculateInternshipMatch(
  student: StudentRecommendationInput,
  internship: InternshipForScoring,
): ScoreBreakdown {
  const skillsResult = computeSkillsScore(
    student.skills,
    internship.requiredSkills,
  );
  const interestResult = computeInterestScore(
    student.interests,
    student.branch,
    internship.domain,
    internship.preferredBranches,
  );
  const experienceScore = computeExperienceScore(
    student.experienceLevel,
    internship.experienceRequired,
  );
  const locationScore = computeLocationScore(
    student.preferredLocation,
    student.preferredWorkMode,
    internship.location,
    internship.workMode,
  );

  // Weighted scoring formula:
  // Final Score = (Skills * 0.50) + (Interest * 0.20) + (Experience * 0.15) + (Location * 0.15)
  const finalScore = Math.round(
    skillsResult.score * 0.5 +
      interestResult.score * 0.2 +
      experienceScore * 0.15 +
      locationScore * 0.15,
  );

  const reasons: string[] = [];

  if (skillsResult.matchedSkills.length > 0) {
    reasons.push(
      `Matches ${skillsResult.matchedSkills.length} of ${internship.requiredSkills.length} required skills (${skillsResult.matchedSkills.join(', ')})`,
    );
  } else if (internship.requiredSkills.length > 0) {
    reasons.push(
      `Requires ${internship.requiredSkills.slice(0, 3).join(', ')} — adding these skills will boost your score significantly`,
    );
  }

  if (interestResult.interestMatched && interestResult.branchMatched) {
    reasons.push(
      `Strong alignment with your ${internship.domain} interests and ${student.branch || 'academic'} background`,
    );
  } else if (interestResult.interestMatched) {
    reasons.push(`Directly matches your interest in ${internship.domain}`);
  } else if (interestResult.branchMatched) {
    reasons.push(`Fits your academic branch (${student.branch})`);
  }

  if (experienceScore === 100) {
    reasons.push(
      `Your ${student.experienceLevel || 'Beginner'} experience level meets the ${internship.experienceRequired} requirement`,
    );
  } else {
    reasons.push(
      `Stretch role: asks for ${internship.experienceRequired} level (you are ${student.experienceLevel || 'Beginner'})`,
    );
  }

  if (locationScore >= 85) {
    reasons.push(
      internship.workMode === 'Remote'
        ? 'Remote work mode fits your flexible preference'
        : `${internship.location} (${internship.workMode}) matches your location preference`,
    );
  } else {
    reasons.push(
      `Located in ${internship.location} (${internship.workMode}), outside your primary preference (${student.preferredLocation || 'Any'})`,
    );
  }

  return {
    skillsScore: skillsResult.score,
    interestScore: interestResult.score,
    experienceScore,
    locationScore,
    finalScore,
    matchedSkills: skillsResult.matchedSkills,
    missingSkills: skillsResult.missingSkills,
    reasons,
  };
}

export function rankInternshipsForStudent(
  student: StudentRecommendationInput,
  internships: InternshipForScoring[],
): {
  ranked: RecommendedInternship[];
  recommendedSkillsToLearn: Array<{
    skill: string;
    demandCount: number;
    potentialLift: number;
  }>;
} {
  const ranked: RecommendedInternship[] = internships
    .map((internship) => ({
      ...internship,
      match: calculateInternshipMatch(student, internship),
    }))
    .sort((a, b) => b.match.finalScore - a.match.finalScore);

  const skillDemand = new Map<string, number>();
  for (const item of ranked.slice(0, 8)) {
    for (const missing of item.match.missingSkills) {
      skillDemand.set(missing, (skillDemand.get(missing) ?? 0) + 1);
    }
  }

  const recommendedSkillsToLearn = Array.from(skillDemand.entries())
    .map(([skill, demandCount]) => ({
      skill,
      demandCount,
      potentialLift: Math.min(25, demandCount * 6),
    }))
    .sort((a, b) => b.demandCount - a.demandCount)
    .slice(0, 6);

  return { ranked, recommendedSkillsToLearn };
}
