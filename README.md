# Prompt Enhancer AI

Aplicação web simples para transformar uma frase curta em um prompt longo, específico e detalhado, pronto para ser usado em outra IA.

## Rodar localmente

```bash
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

## Arquitetura

- `src/components/prompt-enhancer`: tela única com entrada, botão de melhoria e saída.
- `src/app/api/enhance`: rota server-side que chama a NVIDIA NIM API.
- `src/lib/prompt`: integração NVIDIA e fallback local.

## Escopo

O app não tem modos, histórico, diagnóstico, exportação, pesquisa externa ou painéis avançados. Ele só reformula o texto do usuário em um prompt detalhado, com no mínimo 10 linhas, começando com uma instrução do tipo `Atue como...`.

## NVIDIA NIM API

A geração principal usa a rota server-side `POST /api/enhance`, que chama a NVIDIA NIM API em modo OpenAI-compatible.

Configure localmente:

```bash
NVIDIA_API_KEY=nvapi-...
NVIDIA_BASE_URL=https://integrate.api.nvidia.com/v1
NVIDIA_MODEL=meta/llama-3.1-8b-instruct
```

O arquivo `.env.local` é ignorado pelo Git. A chave não deve ser colocada em componentes client-side.

## Scripts

```bash
npm run lint
npm run build
```
