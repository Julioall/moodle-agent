# ADR-0007 — Validação, rastreabilidade e recuperação

**Estado:** direção aceita; gates técnicos propostos | **Data:** 2026-12-01

## Decisão
Leituras verificam tipos, escopo, completude, duplicidades e divergências; cruzam fontes quando necessário e preservam evidências. Checkpoints persistentes, agendamentos autorizados, concorrência adaptativa. Qualidade multidimensional. Testes unitários e integração no início; laboratório com fixtures/simulações e duas versões operacionais para certificação do MVP, expansão posterior. Gates independentes e rollback testado.

## Alternativas e consequências
Aceitar sucesso por retorno não vazio ou por teste escrito exclusivamente pelo gerador é insuficiente. Testes reais exigem ambiente autorizado, dados sintéticos e recursos. Não declarar snapshot, compatibilidade, qualidade ou aprovação sem prova.

Ver [testes](../testing-strategy.md), [aceitação](../acceptance-criteria.md) e [roadmap](../roadmap.md).
