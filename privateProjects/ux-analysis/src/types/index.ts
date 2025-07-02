// PersonaLens Type Definitions

export interface PersonaConfig {
  id: string;
  name: string;
  description: string;
  cognitiveTraits: CognitiveTraits;
  behaviorPatterns: BehaviorPatterns;
  flavorInfo: FlavorInfo;
}

export interface CognitiveTraits {
  attentionSpan: 'short' | 'medium' | 'long';
  processingSpeed: 'slow' | 'moderate' | 'fast';
  riskTolerance: 'low' | 'medium' | 'high';
  techSavviness: 'low' | 'medium' | 'high';
  patternRecognition: 'poor' | 'average' | 'excellent';
}

export interface BehaviorPatterns {
  clickPattern: 'careful' | 'impulsive' | 'methodical';
  scrollBehavior: 'scan' | 'thorough' | 'skip';
  errorResponse: 'retry' | 'abandon' | 'seek_help';
  navigationStyle: 'linear' | 'exploratory' | 'goal_oriented';
}

export interface FlavorInfo {
  avatar?: string;
  catchPhrase?: string;
  quirks: string[];
  preferences: string[];
}

export interface ActionLog {
  timestamp: number;
  action: ActionType;
  element?: string;
  value?: string;
  thinking?: string;
  duration: number;
  success: boolean;
  error?: string;
}

export type ActionType = 
  | 'click'
  | 'type'
  | 'scroll'
  | 'hover'
  | 'navigate'
  | 'wait'
  | 'screenshot'
  | 'evaluate';

export interface SessionData {
  sessionId: string;
  personaId: string;
  targetUrl: string;
  startTime: number;
  endTime?: number;
  actions: ActionLog[];
  finalState: 'completed' | 'abandoned' | 'error';
  insights: string[];
}

export interface AnalysisReport {
  sessionId: string;
  persona: PersonaConfig;
  qualitativeInsights: QualitativeInsight[];
  quantitativeMetrics: QuantitativeMetrics;
  recommendations: Recommendation[];
  generatedAt: number;
}

export interface QualitativeInsight {
  category: 'usability' | 'navigation' | 'content' | 'emotion';
  insight: string;
  severity: 'low' | 'medium' | 'high';
  evidence: string[];
}

export interface QuantitativeMetrics {
  totalDuration: number;
  actionCount: number;
  errorCount: number;
  scrollDistance: number;
  clicksPerPage: number;
  averageActionDelay: number;
}

export interface Recommendation {
  priority: 'low' | 'medium' | 'high';
  category: string;
  description: string;
  expectedImpact: string;
}