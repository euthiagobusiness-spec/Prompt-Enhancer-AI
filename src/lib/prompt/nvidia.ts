import { enhancePrompt } from "./enhancer";
import type { EnhancementResult, PromptInput } from "./types";

const NVIDIA_BASE_URL = process.env.NVIDIA_BASE_URL ?? "https://integrate.api.nvidia.com/v1";
const NVIDIA_MODEL = process.env.NVIDIA_MODEL ?? "meta/llama-3.1-8b-instruct";

type ChatCompletionResponse = {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
};

export async function enhancePromptWithNvidia(input: PromptInput): Promise<EnhancementResult> {
  const apiKey = process.env.NVIDIA_API_KEY;
  const localDraft = enhancePrompt(input);

  if (!apiKey) {
    return withFallbackProvider(localDraft, "NVIDIA_API_KEY não configurada no servidor.");
  }

  try {
    const response = await fetch(`${NVIDIA_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: NVIDIA_MODEL,
        temperature: 0.25,
        max_tokens: 3200,
        messages: [
          {
            role: "system",
            content:
              "Você é um especialista sênior em engenharia de prompts. Sua única tarefa é transformar pedidos simples em prompts longos, específicos, detalhados e prontos para copiar e colar em outra IA. Responda somente com o prompt final, em forma de ordem direta para a próxima IA executar. Nunca escreva instruções sobre como construir o prompt.",
          },
          {
            role: "user",
            content: buildNvidiaInstruction(input, localDraft),
          },
        ],
      }),
    });

    if (!response.ok) {
      return withFallbackProvider(localDraft, `NVIDIA API retornou HTTP ${response.status}.`);
    }

    const payload = (await response.json()) as ChatCompletionResponse;
    const content = payload.choices?.[0]?.message?.content;

    if (!content) {
      return withFallbackProvider(localDraft, "NVIDIA API não retornou conteúdo utilizável.");
    }

    return {
      ...localDraft,
      improvedPrompt: cleanNvidiaPrompt(content),
      provider: {
        name: "nvidia",
        model: NVIDIA_MODEL,
        usedExternalApi: true,
        status: "ok",
        message: "Resultado gerado pela NVIDIA NIM API.",
      },
    };
  } catch (error) {
    return withFallbackProvider(
      localDraft,
      error instanceof Error ? `Falha ao chamar NVIDIA API: ${error.message}` : "Falha desconhecida ao chamar NVIDIA API.",
    );
  }
}

function buildNvidiaInstruction(input: PromptInput, localDraft: EnhancementResult): string {
  return [
    "Transforme o texto do usuário em um prompt extremamente detalhado para outra IA interpretar e executar.",
    "",
    "Regras obrigatórias:",
    "- Entregue somente o prompt final reformulado.",
    "- Não inclua diagnóstico, comentários, explicações, título de análise, JSON ou frases como 'claro, aqui está'.",
    "- Não escreva frases metalinguísticas como 'explique qual é a função', 'descreva a autoridade', 'liste exatamente', 'defina o formato', 'inclua uma regra' ou qualquer comando para construir o prompt.",
    "- Transforme essas metainstruções em conteúdo final já resolvido. Exemplo ruim: 'Explique qual é a função dessa IA'. Exemplo correto: 'Sua função é criar uma imagem de um céu no pôr do sol que seja única, atraente e visualmente marcante.'.",
    "- Preserve a intenção original do usuário.",
    "- A saída deve ter no mínimo 10 linhas não vazias.",
    "- O prompt final deve parecer uma ordem direta para uma IA executar imediatamente.",
    "- Comece obrigatoriamente com: 'Atue como ...'.",
    "- Depois de 'Atue como', infira a função mais adequada ao pedido original. Exemplo: estrategista de vendas, professor, advogado, programador, designer, roteirista, consultor financeiro, especialista em marketing etc.",
    "- Na primeira parte, já escreva diretamente a autoridade da função, a experiência, o domínio técnico e a responsabilidade principal, sem pedir para a IA explicar isso.",
    "- Em seguida, escreva diretamente a tarefa destrinchada em instruções detalhadas, específicas e acionáveis.",
    "- Inclua diretamente objetivo final, contexto provável, tarefas principais, subtarefas, critérios de qualidade, restrições, formato de resposta esperado e cuidados contra respostas genéricas.",
    "- Se alguma informação estiver faltando, inclua no próprio prompt uma instrução para a IA fazer perguntas objetivas antes de assumir detalhes.",
    "- Use linguagem forte, clara e imperativa, como uma instrução profissional.",
    "- Prefira parágrafos curtos ou linhas separadas para facilitar cópia e uso direto.",
    "- Não invente fatos específicos sobre o usuário, empresa, produto, valores, prazos ou resultados.",
    "- Não invente dados, pesquisa externa, métricas ou detalhes que o usuário não informou.",
    "- Escreva em português do Brasil.",
    "",
    "Formato esperado do prompt final, já preenchido e sem rótulos obrigatórios:",
    "Atue como [função especialista inferida], com formação de alto nível e ampla experiência prática na área.",
    "Sua função é [executar diretamente a tarefa pedida pelo usuário, de forma específica e contextualizada].",
    "Você deve [instrução detalhada 1].",
    "Você deve [instrução detalhada 2].",
    "Considere [contexto, critérios, restrições e formato final].",
    "Evite [erros, respostas genéricas e suposições indevidas].",
    "Se faltar informação essencial, pergunte objetivamente antes de prosseguir.",
    "",
    `Texto original: ${input.rawPrompt}`,
    input.objective ? `Objetivo adicional: ${input.objective}` : "",
    input.audience ? `Público-alvo: ${input.audience}` : "",
    input.context ? `Contexto adicional: ${input.context}` : "",
    "",
    "Referência local opcional, se útil:",
    localDraft.improvedPrompt,
  ]
    .filter(Boolean)
    .join("\n");
}

function cleanNvidiaPrompt(content: string): string {
  return content
    .trim()
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .replace(/^prompt final reformulado:\s*/i, "")
    .trim();
}

function withFallbackProvider(result: EnhancementResult, message: string): EnhancementResult {
  return {
    ...result,
    improvedPrompt: buildSimpleFallbackPrompt(result.input),
    provider: {
      name: "local",
      model: "deterministic-local-engine",
      usedExternalApi: false,
      status: "fallback",
      message,
    },
  };
}

function buildSimpleFallbackPrompt(input: PromptInput): string {
  return [
    "Atue como um especialista sênior em engenharia de prompts e interpretação de instruções para modelos de IA.",
    "Você se formou nas melhores instituições do mundo na área relacionada ao pedido e domina profundamente análise de intenção, clareza de instruções e execução orientada a resultado.",
    `Sua função é executar esta solicitação com máximo nível de clareza, detalhamento e precisão: ${input.rawPrompt}`,
    "Analise a intenção central do pedido e entregue uma resposta completa, objetiva e diretamente utilizável.",
    "Organize a execução em etapas claras, com começo, meio e fim, sem deixar pontos importantes implícitos.",
    "Considere o contexto provável do pedido, mas não invente fatos específicos que não foram informados.",
    "Produza uma resposta com alto nível de detalhe, evitando generalidades, frases vagas e orientações superficiais.",
    "Inclua critérios claros de qualidade para garantir que o resultado final seja útil, completo, coerente e aplicável.",
    "Se a tarefa exigir formato específico, entregue a resposta em uma estrutura organizada, fácil de ler e pronta para uso.",
    "Se faltar alguma informação essencial para executar bem a tarefa, faça perguntas objetivas antes de assumir detalhes importantes.",
    "Mantenha a linguagem em português do Brasil, com tom profissional, direto e assertivo.",
    "Não explique como construir o prompt, não dê instruções ao usuário e não descreva o processo de reformulação.",
    "Execute a tarefa como uma ordem recebida, entregando somente o resultado final solicitado.",
  ].join("\n");
}
