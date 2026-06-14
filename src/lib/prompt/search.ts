import type { SearchAvailability } from "./types";

const configuredProvider = process.env.NEXT_PUBLIC_SEARCH_PROVIDER ?? "";

export function getSearchAvailability(requested: boolean): SearchAvailability {
  if (!configuredProvider) {
    return {
      available: false,
      requested,
      provider: null,
      reason:
        "Pesquisa externa indisponível: nenhuma API de busca foi configurada. A arquitetura está preparada para integrar SerpAPI, Tavily, Brave Search API ou Google Custom Search.",
    };
  }

  return {
    available: false,
    requested,
    provider: configuredProvider,
    reason:
      "Provider declarado, mas o conector de busca ainda não foi implementado. O sistema não simula pesquisa real.",
  };
}
