import { getDepthLevel, getPromptMode } from "./config";
import type { PromptAnalysis, PromptDiagnostic, PromptInput } from "./types";

export function createDiagnostic(input: PromptInput, analysis: PromptAnalysis): PromptDiagnostic {
  const mode = getPromptMode(input.mode);
  const depth = getDepthLevel(input.depth);

  return {
    originalIntent: analysis.primaryGoal,
    problems: [
      ...analysis.ambiguities,
      ...analysis.missingInformation.map((item) => `Informação ausente: ${item}`),
      ...analysis.interpretationRisks,
    ].slice(0, 8),
    improvements: [
      `Reformular o pedido no modo ${mode.label}.`,
      `Aplicar profundidade ${depth.label}: ${depth.strategy}.`,
      "Definir papel/persona, tarefa, contexto, formato de saída e critérios de qualidade.",
      "Adicionar restrições para reduzir respostas genéricas e interpretações livres.",
      "Separar objetivo, público-alvo e entregáveis em blocos claros.",
    ],
    additionalInformation: analysis.missingInformation.slice(0, 6),
    complementaryQuestions: createQuestions(input, analysis),
  };
}

function createQuestions(input: PromptInput, analysis: PromptAnalysis): string[] {
  const questions: string[] = [];

  if (!input.objective.trim()) {
    questions.push("Qual decisão, entrega ou resultado final você quer obter com a resposta?");
  }

  if (!input.audience.trim() && analysis.targetAudience === "público-alvo não especificado") {
    questions.push("Quem vai usar ou receber a resposta gerada?");
  }

  if (!input.context.trim()) {
    questions.push("Qual é o contexto do projeto, empresa, disciplina, produto ou situação?");
  }

  if (analysis.idealResponseFormat.includes("seções")) {
    questions.push("Você prefere resposta em checklist, plano de ação, tabela, roteiro ou texto corrido?");
  }

  if (input.depth === "expert") {
    questions.push("Há exemplos de respostas boas ou ruins que o modelo deve seguir ou evitar?");
  }

  return questions.slice(0, 5);
}
