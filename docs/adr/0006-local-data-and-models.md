# ADR-0006 — Dados locais e modelos intercambiáveis

**Estado:** decisões conceituais aceitas; política de transmissão pendente | **Data:** 2026-12-01

## Decisão
Persistência exclusivamente no computador. Seis memórias e backups incrementais criptografados com restauração seletiva/completa. Modelos locais e externos, descoberta e seleção por desempenho, custo e política; credenciais em cofre. Preferência do responsável: inicialmente permitir todas as categorias de dados para IA, sujeita a autorização institucional e finalidade. Segredos nunca compõem prompts; bloquear transmissão não autorizada.

## Alternativas e consequências
Persistência em servidor central descartada. Inferência apenas local é opção de configuração, não obrigação. Fornecedor externo pode reter dados: armazenamento local não elimina essa possibilidade. Política, prazos e provedores precisam ser avaliados antes de dados reais.

Ver [memórias](../memory-system.md) e [privacidade](../privacy.md).
