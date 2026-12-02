# ADR-0005 — Ferramentas compostas e isolamento

**Estado:** direção aceita; tecnologia de sandbox pendente | **Data:** 2026-12-01

## Decisão
Ferramentas geradas possuem contratos, manifesto, versões, permissões, UI padronizada, dependências e testes. Podem compor outras ferramentas e ser refatoradas pelo agente. Execução determinística quando consolidada, runtime isolado com quotas CPU/memória/rede/tempo/arquivos. Import/export manual com quarentena, integridade, validação e autorização. Catálogo agrupado e adaptativo.

## Alternativas
Scripts no contexto privilegiado da extensão são rejeitados. node:vm não oferece barreira adequada. Composição declarativa de operações autorizadas é fallback inicial; módulos TypeScript/Python isolados dependem de PoC de enforcement no SO.

## Consequências
Sem prova de isolamento, não executar código arbitrário. Interface gerada declarativa, sem escalada transitiva de permissões. Ver [ciclo de ferramentas](../tool-lifecycle.md) e [ameaças](../threat-model.md).
