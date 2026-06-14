import type { PromptModeId } from "./types";

const keywordMap: Record<PromptModeId, string[]> = {
  chatgpt: ["chatgpt", "responda", "explique", "me ajude", "ideia", "prompt"],
  codex: ["código", "programa", "repo", "bug", "api", "typescript", "react", "next", "python", "teste"],
  image: ["imagem", "foto", "ilustração", "render", "logo", "visual", "cena", "cinematográfico"],
  marketing: ["marketing", "campanha", "copy", "anúncio", "landing", "marca", "posicionamento"],
  study: ["estudar", "aprender", "aula", "resumo", "exercício", "prova", "matéria"],
  sales: ["vendas", "cliente", "proposta", "objeção", "negociação", "fechamento", "lead"],
  automation: ["automação", "workflow", "zapier", "make", "integração", "rotina", "agendar"],
  technical: ["técnico", "arquitetura", "documentação", "processo", "sistema", "requisito"],
  creative: ["história", "criativo", "roteiro", "narrativa", "campanha criativa", "conceito"],
  academic: ["artigo", "tcc", "pesquisa", "acadêmico", "referência", "metodologia", "ensaio"],
};

export function classifyPrompt(rawPrompt: string): { intent: PromptModeId; score: number } {
  const text = rawPrompt.toLowerCase();
  const scores = Object.entries(keywordMap).map(([mode, keywords]) => {
    const score = keywords.reduce((total, keyword) => total + (text.includes(keyword) ? 1 : 0), 0);
    return { mode: mode as PromptModeId, score };
  });

  const best = scores.sort((a, b) => b.score - a.score)[0];
  return {
    intent: best.score > 0 ? best.mode : "chatgpt",
    score: Math.min(100, 45 + best.score * 12),
  };
}
