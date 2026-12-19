export type ProblemCategory =
  | 'Climate Change'
  | 'Water Security'
  | 'Food Security'
  | 'Education'
  | 'Healthcare Access'
  | 'Agriculture'
  | 'Poverty'
  | 'Environmental Pollution'
  | 'Disaster Management'
  | 'Energy'
  | 'Technology Access'
  | 'Social Inequality'
  | 'Other Global Challenges';

export const PROBLEM_CATEGORIES: ProblemCategory[] = [
  'Climate Change',
  'Water Security',
  'Food Security',
  'Education',
  'Healthcare Access',
  'Agriculture',
  'Poverty',
  'Environmental Pollution',
  'Disaster Management',
  'Energy',
  'Technology Access',
  'Social Inequality',
  'Other Global Challenges',
];

export type AgentId =
  | 'agent-01-discovery'
  | 'agent-02-evidence'
  | 'agent-03-root-cause'
  | 'agent-04-innovation'
  | 'agent-05-validation'
  | 'agent-06-simulation'
  | 'agent-07-resources'
  | 'agent-08-implementation'
  | 'agent-09-impact'
  | 'agent-10-ethics';

export type AgentStatus =
  | 'Idle'
  | 'Working'
  | 'Completed'
  | 'Needs Verification'
  | 'Failed';

export type ProjectLifecycleStatus =
  | 'Submitted'
  | 'Analyzing'
  | 'Pending Human Review'
  | 'Approved for Pilot'
  | 'Undergoing Validation'
  | 'Verified Outcome';

export type DataOrigin = 'LIVE_AI' | 'DEMONSTRATION';

export interface AgentMeta {
  id: AgentId;
  code: string;
  shortName: string;
  name: string;
  phase: 1 | 2 | 3 | 4;
  role: string;
  responsibilities: string[];
}

export const AGENT_DEFINITIONS: AgentMeta[] = [
  {
    id: 'agent-01-discovery',
    code: '01',
    shortName: 'Discovery',
    name: 'Global Discovery Agent',
    phase: 1,
    role: 'Problem framing, classification & context mapping',
    responsibilities: [
      'Understand submitted problems',
      'Classify by global category',
      'Identify affected communities',
      'Map geographic and social context',
      'Detect related systemic problems',
    ],
  },
  {
    id: 'agent-02-evidence',
    code: '02',
    shortName: 'Evidence',
    name: 'Evidence Research Agent',
    phase: 1,
    role: 'Grounded research & verification separation',
    responsibilities: [
      'Research available evidence',
      'Retrieve trustworthy sources when search is active',
      'Separate verified findings from assumptions',
      'Report publication context without inventing citations',
    ],
  },
  {
    id: 'agent-03-root-cause',
    code: '03',
    shortName: 'Root Cause',
    name: 'Root Cause Intelligence Agent',
    phase: 1,
    role: 'Causal systems decomposition',
    responsibilities: [
      'Identify structural underlying causes',
      'Analyze interconnected feedback factors',
      'Separate root causes from visible symptoms',
      'Build root-cause relationship diagrams',
    ],
  },
  {
    id: 'agent-04-innovation',
    code: '04',
    shortName: 'Innovation',
    name: 'Innovation Generation Agent',
    phase: 2,
    role: 'Multi-pathway solution architecture',
    responsibilities: [
      'Generate at least three distinct concepts',
      'Balance technological and non-technological paths',
      'Prioritize low-cost and resource-limited contexts',
      'Compare trade-offs across options',
    ],
  },
  {
    id: 'agent-05-validation',
    code: '05',
    shortName: 'Validation',
    name: 'Scientific Validation Agent',
    phase: 2,
    role: 'Plausibility testing & experimental design',
    responsibilities: [
      'Assess scientific and engineering plausibility',
      'Identify technical limitations',
      'Flag unsupported assumptions',
      'Recommend controlled validation experiments',
    ],
  },
  {
    id: 'agent-06-simulation',
    code: '06',
    shortName: 'Simulation',
    name: 'Solution Simulation Agent',
    phase: 3,
    role: 'Comparative scenario & risk modeling',
    responsibilities: [
      'Compare baseline, proposed, and alternative scenarios',
      'Estimate cost-benefit ranges',
      'Identify implementation risks',
      'Label every modeled value as an estimate',
    ],
  },
  {
    id: 'agent-07-resources',
    code: '07',
    shortName: 'Resources',
    name: 'Resource Intelligence Agent',
    phase: 3,
    role: 'Local resource & affordability optimization',
    responsibilities: [
      'Inventory required materials and skills',
      'Estimate implementation cost ranges',
      'Identify potential partner types',
      'Recommend locally available alternatives',
    ],
  },
  {
    id: 'agent-08-implementation',
    code: '08',
    shortName: 'Planning',
    name: 'Implementation Planning Agent',
    phase: 3,
    role: 'Execution roadmap & pilot sequencing',
    responsibilities: [
      'Build step-by-step rollout plans',
      'Map key stakeholders',
      'Set realistic phase timelines',
      'Define measurable pilot objectives',
    ],
  },
  {
    id: 'agent-09-impact',
    code: '09',
    shortName: 'Impact',
    name: 'Global Impact Intelligence Agent',
    phase: 3,
    role: 'Measurement frameworks & outcome integrity',
    responsibilities: [
      'Define rigorous social and environmental KPIs',
      'Design monitoring frameworks',
      'Separate projected estimates from measured outcomes',
      'Track verified progress only',
    ],
  },
  {
    id: 'agent-10-ethics',
    code: '10',
    shortName: 'Ethics',
    name: 'Ethics, Trust & Safety Agent',
    phase: 4,
    role: 'Safety audit, privacy & human oversight',
    responsibilities: [
      'Review solutions for safety and unintended harm',
      'Audit ethical and equity implications',
      'Protect community privacy',
      'Mandate human verification for high-impact decisions',
    ],
  },
];

export interface EvidenceSource {
  title: string;
  publisher?: string;
  url?: string;
  date?: string;
  kind: 'SEARCH_GROUNDED' | 'FRAMEWORK_REFERENCE' | 'USER_PROVIDED';
  summary: string;
}

export interface RootCauseNode {
  id: string;
  label: string;
  type: 'symptom' | 'direct_cause' | 'structural_root' | 'external_driver';
  description: string;
}

export interface RootCauseEdge {
  from: string;
  to: string;
  relationship: string;
}

export interface SolutionConcept {
  id: string;
  name: string;
  approachType: 'Low-Cost / Community' | 'Hybrid / Socio-Technical' | 'Advanced / Technical';
  description: string;
  innovationFactor: string;
  technicalRequirements: string[];
  estimatedCostRange: string;
  costMidpointUsd: number;
  implementationDifficulty: 'Low' | 'Moderate' | 'High';
  potentialBenefits: string[];
  risksAndLimitations: string[];
  supportingEvidence: string;
  evidenceLevel: 'Established Practice' | 'Emerging Evidence' | 'Conceptual — Needs Testing';
  validationRequirements: string[];
  timeframeMonths: number;
}

export interface SimulationMetricPoint {
  period: string;
  baseline: number;
  proposed: number;
  alternative: number;
}

export interface SimulationScenario {
  id: 'baseline' | 'proposed' | 'alternative';
  label: string;
  summary: string;
  estimatedCostUsd: string;
  resourceRequirements: string[];
  projectedOutcome: string;
  environmentalImplication: string;
  socialImpactSummary: string;
  keyRisks: string[];
  estimatedReductionPct: number;
  estimatedTimeToEffectMonths: number;
  confidenceNote: string;
}

export interface ImplementationPhase {
  phase: string;
  title: string;
  duration: string;
  objectives: string[];
  stakeholders: string[];
  pilotMilestone: string;
}

export interface ImpactIndicator {
  indicator: string;
  baselineValue: string;
  targetEstimate: string;
  measuredOutcome: string | null;
  measurementMethod: string;
  frequency: string;
  dimension: 'Social' | 'Environmental' | 'Economic' | 'Resilience';
}

export interface EthicsFlag {
  area: 'Safety' | 'Privacy' | 'Equity' | 'Dual-Use' | 'Governance' | 'Evidence Integrity';
  severity: 'Low' | 'Moderate' | 'High';
  concern: string;
  mitigation: string;
}

export interface AgentRunRecord {
  agentId: AgentId;
  status: AgentStatus;
  assignedTask: string;
  summary: string;
  structuredData: Record<string, unknown> | null;
  citations: EvidenceSource[];
  startedAt?: string;
  completedAt?: string;
  durationMs?: number;
  error?: string;
  requiresHumanReview?: boolean;
  dataOrigin: DataOrigin;
}

export interface OrchestratorPlan {
  strategySummary: string;
  complexity: 'Moderate' | 'Complex' | 'High-Impact Critical';
  selectedAgentIds: AgentId[];
  delegatedTasks: Array<{ agentId: AgentId; task: string }>;
  highImpactEscalation: boolean;
  escalationReason?: string;
  conflictsDetected: string[];
  finalSynthesis: string;
  reasoningSummary: string;
  evidenceDisclosure: string;
  roadmapHeadline: string;
  dataOrigin: DataOrigin;
  modelUsed?: string;
  orchestratedAt: string;
}

export interface CommunityFeedbackItem {
  id: string;
  authorLabel: string;
  isAnonymous: boolean;
  role: string;
  message: string;
  createdAt: string;
  moderationStatus: 'Approved' | 'Pending Review' | 'Flagged';
}

export interface ModerationReport {
  id: string;
  problemId: string;
  problemTitle: string;
  targetType: 'problem' | 'feedback';
  targetId: string;
  reason: string;
  reportedAt: string;
  status: 'Open' | 'Reviewed — Approved' | 'Reviewed — Removed';
}

export interface ProblemRecord {
  id: string;
  title: string;
  description: string;
  country: string;
  countryCode: string; // ISO 3166-1 numeric code for world-atlas topojson matching
  region: string;
  coordinates: [number, number]; // [lon, lat]
  category: ProblemCategory;
  affectedCommunity: string;
  supportingInfo?: string;
  isAnonymous: boolean;
  isDemoData: boolean;
  dataOrigin: DataOrigin;
  lifecycleStatus: ProjectLifecycleStatus;
  moderationStatus: 'Approved' | 'Pending Human Review' | 'Flagged';
  createdAt: string;
  updatedAt: string;
  orchestratorPlan: OrchestratorPlan | null;
  agents: Record<AgentId, AgentRunRecord>;
  rootCauseGraph?: {
    nodes: RootCauseNode[];
    edges: RootCauseEdge[];
    symptomsSummary: string[];
    rootCausesSummary: string[];
  };
  solutions: SolutionConcept[];
  selectedSolutionId: string | null;
  simulation?: {
    label: string;
    metricLabel: string;
    metricUnit: string;
    disclaimer: string;
    scenarios: SimulationScenario[];
    timeline: SimulationMetricPoint[];
  };
  implementationPlan?: {
    pilotSiteNote: string;
    phases: ImplementationPhase[];
  };
  impactIndicators: ImpactIndicator[];
  ethicsReview?: {
    overallRiskLevel: 'Low' | 'Moderate' | 'High';
    humanVerificationRequired: boolean;
    decisionRationale: string;
    flags: EthicsFlag[];
    privacyGuidance: string;
  };
  featuredImageKey?: 'water' | 'food' | 'disaster';
  feedback: CommunityFeedbackItem[];
}

export interface PlatformStats {
  totalProblems: number;
  liveProblems: number;
  demoProblems: number;
  problemsAnalyzed: number;
  solutionsProposed: number;
  approvedForPilot: number;
  undergoingValidation: number;
  verifiedOutcomes: number;
  openModerationReports: number;
  totalAgentRunsCompleted: number;
  categoryBreakdown: Array<{ category: string; count: number }>;
  lifecycleBreakdown: Array<{ stage: string; count: number }>;
  isMixedDemoData: boolean;
}

export type AppView =
  | 'dashboard'
  | 'discovery'
  | 'command'
  | 'map'
  | 'innovation'
  | 'simulation'
  | 'impact'
  | 'community'
  | 'presentation';

export interface OrchestratorSSEEvent {
  type:
    | 'orchestrator_start'
    | 'orchestrator_plan'
    | 'agent_status'
    | 'orchestrator_synthesis'
    | 'orchestrator_complete'
    | 'orchestrator_error';
  problemId: string;
  agentId?: AgentId;
  status?: AgentStatus;
  message?: string;
  agent?: AgentRunRecord;
  plan?: OrchestratorPlan;
  problem?: ProblemRecord;
  error?: string;
  code?: string;
  timestamp: string;
}
