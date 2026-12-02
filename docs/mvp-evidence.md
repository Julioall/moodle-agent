# Matriz de evidências do MVP

Esta matriz acompanha os [critérios normativos](acceptance-criteria.md). **Parcial** significa que a evidência cobre apenas o cenário descrito. **Pendente** significa que ainda falta uma demonstração do critério. A certificação depende de revisão independente e dos gates G0–G5 aplicáveis.

| Critério | Estado | Evidência verificada | Próxima verificação |
|---|---|---|---|
| AC-01 | Parcial | Em ambas as versões, duas visitas à página do próprio perfil confirmaram o ID da fixture antes e depois da leitura. Após remover a sessão, o login indicou indisponibilidade. O cenário integrado detectou a troca para uma segunda conta com acesso ao mesmo curso e não encaminhou dados dessa conta. | Demonstrar o vínculo de instalação, conta e sessão na ponte do produto, com autorização para as rotas usadas. |
| AC-02 | Parcial | O coletor percorreu dois links sintéticos no Chromium, preservando a rota e o orçamento (`6cbdefa`). | Exercitar a navegação autorizada com contexto de conta e estratégia adaptativa em Moodle real. |
| AC-03 | Parcial | A extração Chromium coincidiu com os registros esperados e reteve as URLs sintéticas (`1aae1a4`, `6cbdefa`). | Executar a extração pela ponte, com origem, horário e estratégia, e comparar com referência independente. |
| AC-04 | Parcial | Testes detectaram lacunas, duplicatas, totais conflitantes, filtros divergentes e cobertura desconhecida em tabelas sintéticas (`60b65ea`, `1aae1a4`, `6cbdefa`). | Reproduzir as condições em DOM Moodle e verificar o efeito sobre a completude na saída do produto. |
| AC-05 | Parcial | A mesma observação de curso autenticado passou em Moodle 4.5.16 e 5.1.9, Boost, `en`, papel `editingteacher`. O cenário `--moodle` transferiu as evidências das abas via Playwright e recebeu resposta do host pela extensão e Native Messaging nas duas versões. O verificador reprovou a continuidade quando o curso foi recarregado na mesma URL. | Substituir a mediação do verificador pela operação da ponte autorizada, com validação de aba, conta, documento e sessão. |
| AC-06 | Parcial | O Ollama propôs uma receita para uma solicitação sintética fixa. O executor reproduziu a referência e o construtor produziu um manifesto versionado (`455cb7f`, `b30df08`). | Receber uma solicitação inédita, resolver a tarefa e montar o pacote funcional completo a partir do resultado. |
| AC-07 | Parcial | Os testes do runtime rejeitaram dados divergentes e comandos fora do contrato. A prova no navegador e o [revisor do artefato](tool-lifecycle.md) compararam a proposta com duas referências sintéticas e o revisor confirmou que entradas incompletas e colunas ausentes falham. | Demonstrar geração automática dos testes, execução do gate externo versionado e bloqueio de disponibilidade diante de falha. |
| AC-08 | Parcial | O manifesto proposto vincula receita, identidade, versão e escopo fixo ao digest (`b30df08`). O Chrome exibiu uma proposta válida no painel e rejeitou um digest alterado. | Pedir aprovação explícita do artefato por um canal confiável, testar rejeição e invalidar a aprovação se o artefato mudar. |
| AC-09 | Pendente | O painel lateral de diagnóstico está empacotado e a conexão com o host foi verificada em Chromium (`e6c2850`, `f91de3d`). | Exibir somente ferramentas aprovadas no catálogo orbital com versão, categoria, estado e compatibilidade. |
| AC-10 | Parcial | O executor rodou a receita sintética com saída determinística e sem consultar o modelo (`431e8fe`, `455cb7f`). | Reexecutar pelo catálogo uma ferramenta consolidada com os provedores desligados. |
| AC-11 | Parcial | Os testes sintéticos detectaram campos ocultos, células mescladas e estrutura incompatível. O teste unitário do observador detectou cabeçalho ausente ou ambíguo (`1aae1a4`, `97ee942`). | Alterar a interface onde a ferramenta estiver registrada e confirmar que o produto sinaliza ou desativa a estratégia afetada. |
| AC-12 | Pendente | Ainda sem evidência de correção e atualização controlada de uma ferramenta ativa. | Gerar uma versão corrigida, bloquear regressões no gate independente e verificar a ativação sem ampliação de escopo. |
| AC-13 | Parcial | A suíte verificou reabertura em outro processo, separação por escopo e rejeição de corrupção. O Chromium retomou a coleta de fixture sem duplicar registros (`1820685`, `9fbcb6d`). | Revalidar identidade, autorização e filtros após interrupção de uma tarefa Moodle pela ponte. |
| AC-14 | Parcial | O verificador Chromium confirmou que o coletor sintético não requisitou um link com parâmetro de edição. A extensão de diagnóstico opera sem permissões de origem (`6cbdefa`, `e6c2850`). | Verificar os caminhos reais de escrita e ações ambíguas com política, isolamento e revisão independente. |
| AC-15 | Pendente | O teste de remoção do host validou a sinalização de desconexão (`f91de3d`). Ainda falta uma ativação de ferramenta sujeita a rollback. | Injetar falha na ativação e demonstrar recuperação de versão, estado e modo seguro sem IA. |

## Ambiente e reprodução

- **Testes locais** — Windows, Node.js 24.22.1. `npm ci --ignore-scripts` e `npm test`. A suíte mais recente nesse registro passou os 40 testes.
- **Navegador** — Chrome for Testing 159.0.8154.6 em Windows, com perfil descartável e dados sintéticos. Os comandos estão no [estado do desenvolvimento](development-status.md) e na [prova de transporte](transport-probe.md).
- **Modelo** — Ollama 0.40.19 e `gemma3:1b` no loopback, com prompt sintético fixo e resposta estruturada.
- **Moodle** — [Laboratório](../laboratory/moodle/README.md) com 4.5.16 e 5.1.9. O [perfil de compatibilidade](compatibility.md) registra os resultados autenticados em cada ambiente.

A implantação privilegiada permanece sujeita à avaliação do isolamento e à aprovação da versão exata do supervisor. A preparação institucional inclui revisão independente, autorização e validação na estação e na instalação concedidas.
