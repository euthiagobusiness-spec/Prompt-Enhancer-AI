import { getPromptMode } from "./config";
import { classifyPrompt } from "./classifier";
import type { PromptAnalysis, PromptInput } from "./types";

const vagueTerms = [
  "bom",
  "legal",
  "melhor",
  "profissional",
  "bonito",
  "rápido",
  "completo",
  "incrível",
  "perfeito",
  "isso",
  "algo",
  "coisa",
];

const formatSignals = [
  { signal: "tabela", format: "tabela comparativa" },
  { signal: "lista", format: "lista estruturada" },
  { signal: "json", format: "JSON válido" },
  { signal: "passo a passo", format: "passo a passo" },
  { signal: "roteiro", format: "roteiro estruturado" },
  { signal: "markdown", format: "Markdown com títulos e bullets" },
];

export function analyzePrompt(input: PromptInput): PromptAnalysis {
  const mode = getPromptMode(input.mode);
  const normalized = normalize(input.rawPrompt);
  const words = normalized.split(/\s+/).filter(Boolean);
  const classification = classifyPrompt(normalized);

  const ambiguities = findAmbiguities(normalized, words.length);
  const missingInformation = findMissingInformation(input, normalized);
  const targetAudience = inferAudience(input, normalized);
  const idealResponseFormat = inferFormat(normalized, mode.idealFormat);
  const desiredTone = inferTone(normalized, mode.defaultTone);
  const explicitContext = input.context.trim() || inferExplicitContext(normalized);
  const implicitContext = inferImplicitContext(input, normalized, classification.intent);

  return {
    primaryGoal: inferGoal(input, normalized),
    explicitContext,
    implicitContext,
    ambiguities,
    missingInformation,
    desiredTone,
    idealResponseFormat,
    targetAudience,
    interpretationRisks: findRisks(input, normalized, ambiguities, missingInformation),
    detectedIntent: getPromptMode(classification.intent).label,
    confidenceScore: calculateConfidence(words.length, missingInformation.length, ambiguities.length, classification.score),
  };
}

function normalize(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function inferGoal(input: PromptInput, prompt: string): string {
  if (input.objective.trim()) {
    return input.objective.trim();
  }

  if (!prompt) {
    return "Transformar uma intenção ainda não informada em um pedido claro e executável.";
  }

  const firstSentence = prompt.split(/[.!?]/)[0]?.trim();
  if (firstSentence && firstSentence.length > 12) {
    return firstSentence.length > 160 ? `${firstSentence.slice(0, 157)}...` : firstSentence;
  }

  return "Obter uma resposta útil a partir do prompt original.";
}

function inferExplicitContext(prompt: string): string {
  if (!prompt) {
    return "Nenhum contexto explícito foi informado.";
  }

  const contextIndicators = ["para ", "sobre ", "no contexto", "minha empresa", "meu projeto", "meu cliente"];
  const hasContext = contextIndicators.some((indicator) => prompt.toLowerCase().includes(indicator));

  return hasContext
    ? "O prompt contém algum contexto, mas ele ainda precisa ser delimitado para reduzir interpretações abertas."
    : "O prompt quase não explicita contexto operacional, cenário de uso ou restrições.";
}

function inferImplicitContext(input: PromptInput, prompt: string, detectedIntent: string): string {
  const mode = getPromptMode(input.mode);
  const details = [];

  if (input.mode !== detectedIntent) {
    details.push(`O usuário escolheu o modo ${mode.shortLabel}, mesmo que a classificação automática sugira outro foco.`);
  }

  if (prompt.length < 140) {
    details.push("Por ser curto, o pedido exige completar intenção, formato e critérios de qualidade.");
  }

  details.push(`O melhor enquadramento é tratar a tarefa como ${mode.taskFocus.slice(0, 3).join(", ")}.`);
  return details.join(" ");
}

function findAmbiguities(prompt: string, wordCount: number): string[] {
  const lower = prompt.toLowerCase();
  const found = vagueTerms.filter((term) => lower.includes(term));
  const ambiguities = found.map((term) => `Termo vago ou subjetivo: "${term}".`);

  if (wordCount > 0 && wordCount < 12) {
    ambiguities.push("O prompt é muito curto para fixar escopo, contexto e resultado esperado.");
  }

  if (!/[?.!]$/.test(prompt) && prompt.length > 0) {
    ambiguities.push("A frase termina sem uma instrução ou pergunta claramente fechada.");
  }

  return unique(ambiguities).slice(0, 6);
}

function findMissingInformation(input: PromptInput, prompt: string): string[] {
  const lower = prompt.toLowerCase();
  const missing: string[] = [];

  if (!input.objective.trim()) missing.push("Objetivo final mensurável ou decisão esperada.");
  if (!input.audience.trim() && !lower.includes("para ")) missing.push("Público-alvo ou perfil de quem receberá a resposta.");
  if (!input.context.trim() && prompt.length < 220) missing.push("Contexto adicional, cenário de uso ou restrições do projeto.");
  if (!formatSignals.some(({ signal }) => lower.includes(signal))) missing.push("Formato de saída desejado.");
  if (!lower.includes("não ") && !lower.includes("evite") && !lower.includes("sem ")) missing.push("Restrições, limites ou critérios do que evitar.");
  if (!lower.includes("exemplo") && input.depth !== "basic") missing.push("Exemplos, referências ou parâmetros de qualidade.");

  return missing.slice(0, 7);
}

function inferAudience(input: PromptInput, prompt: string): string {
  if (input.audience.trim()) {
    return input.audience.trim();
  }

  const lower = prompt.toLowerCase();
  if (lower.includes("cliente")) return "clientes ou compradores potenciais";
  if (lower.includes("aluno") || lower.includes("estudante")) return "estudantes";
  if (lower.includes("dev") || lower.includes("programador")) return "desenvolvedores";
  if (lower.includes("gestor") || lower.includes("empresa")) return "gestores ou público corporativo";
  return "público-alvo não especificado";
}

function inferFormat(prompt: string, fallback: string): string {
  const lower = prompt.toLowerCase();
  const match = formatSignals.find(({ signal }) => lower.includes(signal));
  return match?.format ?? fallback;
}

function inferTone(prompt: string, fallback: string): string {
  const lower = prompt.toLowerCase();
  if (lower.includes("formal")) return "formal e técnico";
  if (lower.includes("simples") || lower.includes("iniciante")) return "simples, didático e sem jargão";
  if (lower.includes("persuasivo")) return "persuasivo e direto";
  if (lower.includes("criativo")) return "criativo e expressivo";
  return fallback;
}

function findRisks(input: PromptInput, prompt: string, ambiguities: string[], missing: string[]): string[] {
  const risks: string[] = [];

  if (missing.length > 2) risks.push("O modelo pode preencher lacunas com premissas incorretas.");
  if (ambiguities.length > 1) risks.push("Termos subjetivos podem gerar uma resposta bonita, mas pouco acionável.");
  if (prompt.length < 80) risks.push("A resposta tende a ficar genérica se não houver escopo e critérios.");
  if (input.externalResearchRequested) risks.push("Pesquisa externa foi solicitada, mas só deve ser usada quando houver integração real configurada.");

  risks.push("Sem critérios de avaliação, o modelo pode entregar uma resposta difícil de auditar.");
  return unique(risks).slice(0, 5);
}

function calculateConfidence(wordCount: number, missingCount: number, ambiguityCount: number, classificationScore: number): number {
  const lengthScore = Math.min(30, wordCount * 1.4);
  const penalty = missingCount * 7 + ambiguityCount * 4;
  return Math.max(18, Math.min(96, Math.round(classificationScore * 0.45 + lengthScore + 20 - penalty)));
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}
