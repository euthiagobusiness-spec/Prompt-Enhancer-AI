"use client";

import { useRef, useState } from "react";
import { Check, Clipboard, Copy, Loader2, Sparkles } from "lucide-react";
import type { EnhancementResult, PromptInput } from "@/lib/prompt/types";

const initialInput = "";

export function PromptEnhancerApp() {
  const [rawPrompt, setRawPrompt] = useState(initialInput);
  const [result, setResult] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "selected">("idle");
  const [error, setError] = useState("");
  const outputRef = useRef<HTMLTextAreaElement>(null);

  const canEnhance = rawPrompt.trim().length > 3 && status !== "loading";

  async function enhance() {
    if (!canEnhance) return;

    setStatus("loading");
    setError("");
    setCopyStatus("idle");

    const input: PromptInput = {
      rawPrompt,
      objective:
        "Expandir o pedido em um prompt detalhado, com no mínimo 10 linhas, começando com 'Atue como...' e pronto para outra IA interpretar.",
      audience: "modelo de IA",
      context:
        "O usuário quer transformar uma frase simples em uma ordem altamente específica, com função especialista, contexto, tarefa detalhada, formato esperado, restrições e critérios de qualidade.",
      mode: "chatgpt",
      depth: "advanced",
      externalResearchRequested: false,
    };

    try {
      const response = await fetch("/api/enhance", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        throw new Error(`Falha HTTP ${response.status}`);
      }

      const data = (await response.json()) as EnhancementResult;
      setResult(data.improvedPrompt);
      setStatus("idle");
    } catch (caughtError) {
      setStatus("error");
      setError(caughtError instanceof Error ? caughtError.message : "Não foi possível melhorar o prompt.");
    }
  }

  function clearAll() {
    setRawPrompt("");
    setResult("");
    setStatus("idle");
    setError("");
    setCopyStatus("idle");
  }

  function copyResult() {
    if (!result || !outputRef.current) return;

    outputRef.current.focus();
    outputRef.current.select();
    outputRef.current.setSelectionRange(0, outputRef.current.value.length);

    try {
      setCopyStatus(document.execCommand("copy") ? "copied" : "selected");
    } catch {
      setCopyStatus("selected");
    }

    window.setTimeout(() => setCopyStatus("idle"), 1600);
  }

  return (
    <main className="min-h-screen bg-[#f5f6f8] px-4 py-6 text-slate-950 sm:px-6 lg:px-8">
      <section className="mx-auto flex min-h-[calc(100vh-48px)] w-full max-w-5xl flex-col">
        <header className="mb-5 border-b border-slate-200 pb-5">
          <div>
            <div className="inline-flex h-8 items-center gap-2 rounded-md border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-800">
              <Sparkles className="h-4 w-4 text-cyan-700" />
              Prompt Enhancer AI
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-normal text-slate-950">Melhore seu prompt</h1>
          </div>
        </header>

        <div className="grid flex-1 gap-4 lg:grid-cols-2">
          <div className="flex min-h-[420px] flex-col rounded-lg border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-900">O que você quer pedir para outra IA?</h2>
            </div>
            <textarea
              value={rawPrompt}
              onChange={(event) => setRawPrompt(event.target.value)}
              placeholder="Digite aqui o que você quer que a IA entenda..."
              className="min-h-[320px] flex-1 resize-none border-0 bg-white px-4 py-4 text-base leading-7 text-slate-900 outline-none placeholder:text-slate-400"
            />
            <div className="flex flex-col gap-2 border-t border-slate-200 p-3 sm:flex-row">
              <button
                type="button"
                onClick={enhance}
                disabled={!canEnhance}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-md bg-slate-950 px-4 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {status === "loading" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {status === "loading" ? "Melhorando..." : "Melhorar prompt"}
              </button>
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex h-11 items-center justify-center rounded-md border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Limpar
              </button>
            </div>
          </div>

          <div className="flex min-h-[420px] flex-col rounded-lg border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-900">Prompt detalhado</h2>
              <button
                type="button"
                onClick={copyResult}
                disabled={!result}
                className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {copyStatus === "copied" ? (
                  <Check className="h-4 w-4" />
                ) : copyStatus === "selected" ? (
                  <Clipboard className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copyStatus === "copied" ? "Copiado" : copyStatus === "selected" ? "Selecionado" : "Copiar"}
              </button>
            </div>
            <textarea
              ref={outputRef}
              readOnly
              value={result}
              placeholder="O prompt detalhado aparecerá aqui."
              className="min-h-[320px] flex-1 resize-none border-0 bg-white px-4 py-4 font-mono text-sm leading-6 text-slate-800 outline-none placeholder:font-sans placeholder:text-slate-400"
            />
            {status === "error" ? (
              <p className="border-t border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800">{error}</p>
            ) : null}
          </div>
        </div>
      </section>
    </main>
  );
}
