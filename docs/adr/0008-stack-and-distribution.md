# ADR-0008 — Stack inicial e distribuição

**Estado:** proposto, com direção de linguagem/distribuição aceita | **Data:** 2026-12-01

## Decisão proposta
Monorepo TypeScript predominante; Python se houver justificativa. Node.js para motor, React para UI, WebExtensions/Manifest V3 para Chromium, Native Messaging, SQLite, Git, Zod/JSON Schema e Vitest. Playwright e Docker candidatos para testes operacionais; adaptadores de modelo local (Ollama ou equivalente) e APIs externas. Fixar versões após PoCs, evitar dependências supérfluas.

## Decisões aceitas
Instalação manual, extensão + motor local, arquitetura multiplataforma incluindo Firefox futuro. Git local gerenciado pelo agente, branches e versões estáveis. Nenhum provedor obrigatório.

## Alternativas e consequências
Linguagem única facilita manutenção, Python pode servir processamento especializado isolado. APIs, empacotamento, sandbox, hardware e plataformas exigem testes. Não assumir que instalação manual remove restrições de navegador. Não licenciar ou distribuir componentes sem decisão do mantenedor.

## Gate
Comparar PoCs por compatibilidade, isolamento, custo, manutenção e instalação. Registrar ADR substituto se escolha mudar. Ver [arquitetura](../architecture.md).
