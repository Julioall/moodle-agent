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

## Evidência para encerrar as pendências

| Pendência | Quando resolver | Evidência esperada |
|---|---|---|
| P01, P08 | Antes de ativar código gerado | Revisão independente do isolamento, bloqueio de capacidades fora do escopo e restauração da versão anterior após falha simulada. Enquanto o isolamento estiver pendente, usar somente operações declarativas pré-implementadas conforme a [arquitetura](architecture.md). |
| P02 | Antes do piloto na estação institucional | Instalação, conexão, interrupção e remoção reproduzidas no SO e navegador escolhidos, sob as políticas da estação. |
| P03, P05 | Antes de processar dados institucionais | Registrar autorização e finalidade com o responsável institucional. Para transmissão externa, registrar provedor, categorias permitidas e retenção. A prova sintética local pode avançar enquanto essa decisão estiver pendente. |
| P04 | Antes de persistir dados do piloto | Demonstrar segregação por instalação e conta, exclusão conforme retenção e restauração de backup sintético com verificação de integridade. |
| P06, P07 | Antes da certificação do MVP | Comparar resultados com referência independente em duas versões identificadas e verificar por teclado inspeção, pausa e cancelamento. Registrar combinações testadas e limitações. |
| P09 | Antes da distribuição correspondente | Registrar decisão do responsável sobre licença e direitos dos componentes distribuídos. |
| P10 | Na proposta de fase de escrita | Registrar decisão humana específica para a nova fase. O MVP encerra com a verificação dos bloqueios de escrita de AC-14. |

Na revisão de encerramento, cruzar cada requisito P0 e a parcela P0 de requisitos mistos com a evidência do ambiente e do commit. Em particular, RF-12 pede aprovação humana vinculada à versão exata do supervisor e RF-13 pede evidência da persistência e segregação de memória. Uma execução que bloqueia escrita ou retoma um checkpoint, isoladamente, cobre apenas parte dessas obrigações. Registrar as lacunas restantes junto aos [critérios de aceitação](acceptance-criteria.md) e repetir o gate afetado após a correção.
