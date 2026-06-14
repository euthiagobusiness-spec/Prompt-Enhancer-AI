import { NextResponse } from "next/server";
import { enhancePromptWithNvidia } from "@/lib/prompt/nvidia";
import type { PromptInput } from "@/lib/prompt/types";

export async function POST(request: Request) {
  try {
    const input = (await request.json()) as PromptInput;

    if (!input.rawPrompt || input.rawPrompt.trim().length < 4) {
      return NextResponse.json({ error: "Prompt bruto obrigatório." }, { status: 400 });
    }

    const result = await enhancePromptWithNvidia(input);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Não foi possível processar o prompt." }, { status: 500 });
  }
}
