# Validação da ideia

Registro de descoberta de 2026-12-01. A pesquisa indica viabilidade para uma prova de conceito de leitura autorizada. Demanda, instalação institucional e confiabilidade operacional permanecem por medir.

## Evidências de descoberta

- Uma extensão de referência fornecida pelo responsável reúne correções, datas e relatórios de notas, acesso e auditoria. O catálogo e os módulos de radar e correção em lote ajudam a identificar tarefas recorrentes para investigar com professores.
- Um script de auditoria fornecido pelo responsável reúne, por sala, evidências de materiais, atividades, webaulas e pendências de correção. Preserva leitura parcial, contador desconhecido e envio de relatório sem comprovação. A análise dos dois exemplos foi estática.
- O Chrome documenta leitura do DOM por scripts da extensão, e Chrome e Edge oferecem comunicação com host local. O piloto precisa verificar se as políticas institucionais permitem a extensão e o host. [Scripts de conteúdo](https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts) · [Native Messaging no Chrome](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging) · [Políticas de extensões do Edge](https://learn.microsoft.com/en-us/deployedge/microsoft-edge-manage-extensions)
- O Moodle HQ mantém um ambiente Docker de teste e usa Behat para testar a interface. Isso permite montar duas instalações de laboratório com dados sintéticos e resultados esperados definidos independentemente da coleta do agente. [Moodle Docker](https://github.com/moodlehq/moodle-docker) · [Testes do Moodle](https://moodledev.io/general/development/process/testing)

## Cenários experimentais

| Público | Tarefa sintética | Evidência esperada |
|---|---|---|
| Professor | Identificar atividades do curso autorizado com envios aguardando correção. | Atividade, origem, contador quando disponível e cobertura da leitura. |
| Coordenação | Comparar um conjunto autorizado de salas quanto a atividades e pendências. | Evidência por sala, pendências confirmadas e motivo para cada leitura parcial, desconhecida ou negada. |

Os cenários exercitam RF-01 a RF-03, RF-06 e RF-14. São exemplos de laboratório. O catálogo inicial permanece regido pela [visão do produto](product-vision.md). Manter os materiais originais externos ao repositório e criar fixtures sintéticas independentes.

### Como avaliar

1. Comparar com uma referência definida antes da execução. Incluir paginação, duplicação, sessão expirada, acesso negado e filtros divergentes. Distinguir zero confirmado de contador indisponível. Presença de atividade na interface do professor e visibilidade discente são observações distintas. Confirmar envio de relatório requer evidência específica de envio.
2. Transformar uma solicitação inédita em proposta de ferramenta, vinculá-la à aprovação do usuário e repetir a tarefa sem IA. Uma receita declarativa composta de primitivas de leitura empacotadas é uma candidata para a prova de conceito. Exercita AC-06 a AC-08 e AC-10 conforme o [ciclo de ferramentas](tool-lifecycle.md).
3. Repetir em duas versões Moodle de teste e introduzir uma mudança de interface. Conferir se o resultado continua correto ou sinaliza perda de cobertura. Registrar versão, tema, idioma e papel conforme a [matriz de compatibilidade](compatibility.md).
4. Em descoberta com professores e coordenadores, medir frequência das tarefas, tempo manual e assistido, correções necessárias e esforço de conferência. Registrar o contexto e comparar com a rotina existente antes de definir metas.

A aprovação dos cenários depende de execução observável e segue os [critérios de aceitação](acceptance-criteria.md) e o [contrato de leitura](read-contract.md).
