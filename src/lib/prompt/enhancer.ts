import { analyzePrompt } from "./analyzer";
import { getDepthLevel, getPromptMode } from "./config";
import { createDiagnostic } from "./diagnostic";
import { getSearchAvailability } from "./search";
import type { EnhancementResult, PromptAnalysis, PromptInput } from "./types";

export function enhancePrompt(input: PromptInput): EnhancementResult {
  const safeInput = {
    ...input,
    rawPrompt: input.rawPrompt.trim(),
    objective: input.objective.trim(),
    audience: input.audience.trim(),
    context: input.context.trim(),
  };
  const analysis = analyzePrompt(safeInput);
  const diagnostic = createDiagnostic(safeInput, analysis);
  const search = getSearchAvailability(safeInput.externalResearchRequested);

  return {
    id: createId(),
    createdAt: new Date().toISOString(),
    input: safeInput,
    analysis,
    diagnostic,
    search,
    improvedPrompt: buildImprovedPrompt(safeInput, analysis, search.reason),
    provider: {
      name: "local",
      model: "deterministic-local-engine",
      usedExternalApi: false,
      status: "fallback",
      message: "Resultado gerado localmente sem chamada externa.",
    },
  };
}

function buildImprovedPrompt(input: PromptInput, analysis: PromptAnalysis, searchReason: string): string {
  const mode = getPromptMode(input.mode);
  const depth = getDepthLevel(input.depth);
  const sections: string[] = [];

  sections.push(`# Prompt otimizado - ${mode.shortLabel}`);
  sections.push(`Atue como ${mode.persona}.`);

  sections.push(
    section("Contexto", [
      input.context || analysis.explicitContext,
      `Contexto implícito considerado: ${analysis.implicitContext}`,
      input.externalResearchRequested
        ? `Pesquisa externa: ${searchReason}`
        : "Pesquisa externa: não utilizar pesquisa externa nesta execução.",
    ]),
  );

  sections.push(
    section("Objetivo", [
      input.objective || analysis.primaryGoal,
      "Entregar uma resposta útil, específica e diretamente aplicável ao problema apresentado.",
    ]),
  );

  if (depth.id !== "basic") {
    sections.push(
      section("Público-alvo", [
        input.audience || analysis.targetAudience,
        "Ajuste linguagem, exemplos e nível de detalhe para esse público.",
      ]),
    );
  }

  sections.push(
    section("Tarefa principal", [
      "Analise o pedido original, identifique a intenção central e produza uma resposta otimizada para o objetivo declarado.",
      `Pedido original: "${input.rawPrompt || "PROMPT ORIGINAL NÃO INFORMADO"}"`,
    ]),
  );

  if (depth.id === "advanced" || depth.id === "expert") {
    sections.push(
      section("Processo de execução", [
        "Verifique se há ambiguidade, falta de contexto ou risco de interpretação antes de responder.",
        "Declare premissas importantes quando precisar inferir algo.",
        "Priorize clareza, utilidade prática e precisão sobre volume de texto.",
        "Se uma informação crítica estiver ausente, faça perguntas objetivas antes de concluir.",
      ]),
    );
  }

  if (depth.id === "expert") {
    sections.push(
      section("Reconstrução estratégica", [
        "Defina papel/persona, contexto, tarefa, objetivo, restrições, formato de saída e critérios de avaliação.",
        "Inclua exemplos ou parâmetros quando eles reduzirem margem de erro.",
        "Antecipe interpretações equivocadas e bloqueie respostas genéricas.",
      ]),
    );
  }

  sections.push(section("Formato de saída", [analysis.idealResponseFormat, ...formatInstructions(input.depth)]));

  sections.push(
    section("Restrições", [
      ...mode.constraints,
      "Não invente dados, fontes, métricas, APIs, pesquisas ou funcionalidades inexistentes.",
      "Não entregue uma reformulação superficial: melhore a eficiência do pedido.",
      "Se houver incerteza relevante, explique a incerteza de forma breve e proponha a pergunta necessária.",
    ]),
  );

  sections.push(
    section("Critérios de qualidade", [
      ...mode.qualityCriteria,
      "A resposta deve ser clara, completa, contextualizada, acionável e fácil de avaliar.",
      "Evite generalidades e recomendações que serviriam para qualquer caso.",
    ]),
  );

  if (analysis.missingInformation.length > 0) {
    sections.push(
      section("Informações que podem melhorar o resultado", analysis.missingInformation.map((item) => `- ${item}`)),
    );
  }

  return sections.join("\n\n");
}

function formatInstructions(depth: PromptInput["depth"]): string[] {
  if (depth === "basic") {
    return ["Use títulos curtos e organize a resposta em blocos objetivos."];
  }

  if (depth === "intermediate") {
    return ["Use Markdown com seções claras, bullets e uma conclusão prática."];
  }

  if (depth === "advanced") {
    return ["Use Markdown, critérios de decisão, checklist final e próximos passos."];
  }

  return [
    "Use Markdown com diagnóstico, solução estruturada, critérios de avaliação, riscos e próximos passos.",
    "Quando houver lacunas críticas, inclua perguntas complementares no final.",
  ];
}

function section(title: string, lines: string[]): string {
  const normalized = lines.filter(Boolean).map((line) => {
    if (line.startsWith("- ")) return line;
    return `- ${line}`;
  });

  return `## ${title}\n${normalized.join("\n")}`;
}

function createId(): string {
  return `prompt-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}
