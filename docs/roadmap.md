# Roadmap

Sequência proposta, sem datas prometidas. A cada etapa manter documentação, testes e evidência. Não antecipar relatórios ou auditorias específicas.

| Fase | Entrega e gate de saída |
|---|---|
| 0 — Fundação | Documentos, ADRs, contratos iniciais, pendências e baseline de segurança; G0. |
| 1 — PoCs bloqueantes | Host local e ponte tipada; isolamento real por SO, política read-only, supervisor protegido, kill switch e recuperação mínima; sem dados reais. |
| 2 — Percepção | Observar DOM, contexto, acessibilidade, navegação autorizada, tabelas, paginação, evidência; AC-01–04. |
| 3 — Compatibilidade | Estratégias por capacidade, fixtures e teste operacional em duas versões; AC-05. |
| 4 — Fatia vertical agentiva | Modelo local/externo configurável, planejamento adaptativo, criação de uma ferramenta inédita, testes e aprovação; AC-06–08. |
| 5 — Catálogo e runtime | Menu orbital, categorias, interface declarativa e execução determinística; AC-09–10. |
| 6 — Evolução e persistência | Detecção de falha, correção, checkpoints, Git, atualização controlada e rollback; AC-11–13/15. |
| 7 — Certificação MVP | Gates independentes, isolamento e escrita bloqueada (AC-14), evidências AC-01–15. |
| 8 — Expansão | Multimodalidade completa, memórias e incremental, import/export, backups avançados, proatividade, agendamentos, mais versões/SOs. |
| 9 — Evolução ampliada | Núcleo evolutivo com rollout/rollback comprovados; escrita futura somente após política específica e autorização. |

As fases 1–4 devem ser percorridas como fatias pequenas integradas: testar a hipótese de geração de ferramentas cedo, não construir todo o framework antes do primeiro fluxo. Laboratório começa unitário/integração e cresce conforme necessidade. Agendamentos dependem de navegador/sessão ativa e autorização; após fechar, checkpoint persiste, não prometer acesso com máquina desligada.

## Pendências e decisões a validar

- P01: isolamento real e broker por SO; critérios de escape e limites.
- P02: plataforma inicial, mecanismo de instalação/identidade do host, extensão manual, atualização e Firefox.
- P03: runtime local, modelo/hardware, adaptadores de provedor, orçamento e segurança de credenciais.
- P04: armazenamento, retenção, criptografia, backup e proteção de logs.
- P05: política institucional e transmissão externa, incluindo retenção do provedor; bloqueia uso real.
- P06: versões exatas, ambiente de teste, papéis, temas e dados sintéticos; baseline de desempenho.
- P07: design visual e acessibilidade, catálogo declarativo.
- P08: versionamento de contratos, dependências, assinatura/integridade, ativação e recuperação de supervisor.
- P09: licença, propriedade e distribuição de módulos gerados/importados.
- P10: escopo e classificação de risco de escrita futura.

Próximo incremento recomendado: especificar e implementar PoC da ponte e supervisor com leitura de fixture Moodle, bloqueio de ação mutante, checkpoint e teste de isolamento. Não declarar compatibilidade ou segurança até evidência.
