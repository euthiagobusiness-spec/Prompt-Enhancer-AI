export type PromptModeId =
  | "chatgpt"
  | "codex"
  | "image"
  | "marketing"
  | "study"
  | "sales"
  | "automation"
  | "technical"
  | "creative"
  | "academic";

export type DepthId = "basic" | "intermediate" | "advanced" | "expert";

export type PromptInput = {
  rawPrompt: string;
  objective: string;
  audience: string;
  context: string;
  mode: PromptModeId;
  depth: DepthId;
  externalResearchRequested: boolean;
};

export type PromptModeConfig = {
  id: PromptModeId;
  label: string;
  shortLabel: string;
  persona: string;
  defaultTone: string;
  idealFormat: string;
  taskFocus: string[];
  qualityCriteria: string[];
  constraints: string[];
};

export type DepthConfig = {
  id: DepthId;
  label: string;
  shortLabel: string;
  description: string;
  strategy: string;
  sections: string[];
};

export type PromptAnalysis = {
  primaryGoal: string;
  explicitContext: string;
  implicitContext: string;
  ambiguities: string[];
  missingInformation: string[];
  desiredTone: string;
  idealResponseFormat: string;
  targetAudience: string;
  interpretationRisks: string[];
  detectedIntent: string;
  confidenceScore: number;
};

export type PromptDiagnostic = {
  originalIntent: string;
  problems: string[];
  improvements: string[];
  additionalInformation: string[];
  complementaryQuestions: string[];
};

export type SearchAvailability = {
  available: boolean;
  requested: boolean;
  provider: string | null;
  reason: string;
};

export type EnhancementResult = {
  id: string;
  createdAt: string;
  input: PromptInput;
  analysis: PromptAnalysis;
  diagnostic: PromptDiagnostic;
  search: SearchAvailability;
  improvedPrompt: string;
  provider: EnhancementProvider;
};

export type EnhancementProvider = {
  name: "local" | "nvidia";
  model: string;
  usedExternalApi: boolean;
  status: "ok" | "fallback";
  message: string;
};
