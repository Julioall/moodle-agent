# ADR-0004 — Evolução autônoma sob autoridade independente

**Estado:** aceito conceitualmente | **Data:** 2026-12-01

## Contexto
Usuário deseja que IA evolua ferramentas e núcleo, inclusive refatorações, correções e otimizações.

## Decisão
Núcleo evolutivo pode ser modificado automaticamente após validação independente, implantação gradual quando possível e rollback. Supervisor de segurança/recuperação, política e raízes de confiança não são modificáveis autonomamente. Alteração de supervisor exige explicar o que muda e por quê, riscos, testes, diff e aprovação explícita vinculada ao artefato. Nova ferramenta exige aprovação; atualizações read-only sem escopo novo podem ser automáticas; escrita futura por risco.

## Alternativas e consequências
Autoaprovação total é rejeitada por conflito de autoridade. Aprovação manual de toda correção reduz autonomia. Separação exige proteção real no SO e gate fora do candidato. Se não for possível comprovar, não ativar mudança.

Ver [constituição](../../CONSTITUTION.md) e [protocolo](../evolution-protocol.md).
