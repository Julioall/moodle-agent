# ADR-0001 — Independência e limites do produto

**Estado:** aceito conceitualmente | **Data:** 2026-12-01

## Contexto
Web Service indisponível motivou um agente que compreende a interface. Relatórios específicos não foram definidos e não devem conduzir a arquitetura.

## Decisão
Novo projeto Moodle Agent independente de Julioall/moodle, especializado exclusivamente em Moodle. Público inicial professores/coordenadores. Sessão autenticada do navegador, sem dependência de REST ou plugin servidor. MVP exclusivamente leitura, catálogo acadêmico vazio. Escrita e proatividade ampla são evolução futura, com controles.

## Alternativas e consequências
Reutilizar o backend anterior ou criar macros específicas foi descartado como dependência estrutural. A interface varia, portanto exige descoberta, evidência e testes. Respeitar restrições institucionais; indisponibilidade do Web Service não autoriza contornar controles.

## Revisão
Somente com alteração explícita de escopo e análise de segurança. Ver [visão](../product-vision.md) e [requisitos](../requirements.md).
