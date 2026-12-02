# ADR-0003 — Compatibilidade orientada por capacidades

**Estado:** aceito conceitualmente | **Data:** 2026-12-01

## Contexto
Mesmo Moodle pode renderizar interfaces distintas por tema, função, idioma e plugin. Versão isolada não prova capacidade.

## Decisão
Descobrir perfil por evidência da interface real; resolver estratégias intercambiáveis, com adaptadores específicos apenas onde necessário. Agente cria, testa e mantém adaptadores; conhecimento oficial e histórico orientam, não substituem observação. Negativa de acesso encerra operação.

## Alternativas
Adaptador fixo por versão: custo de manutenção e fragilidade. Seletor universal: não cobre customizações. Modelo livre sem validação: inconsistente.

## Consequências
Certificar pelo menos duas versões; 4.5 e 5.1 são candidatas não testadas. Registrar ambiente e cobertura; invalidar perfil quando contexto muda. Ver [compatibilidade](../compatibility.md) e [contrato de leitura](../read-contract.md).
