# Estado do desenvolvimento

## Fundação executável

O primeiro incremento implementa a reconciliação de cobertura para páginas sintéticas. Cobre parcelas de RF-03 e RNF-04 e produz evidência unitária parcial para AC-04. A aceitação exige que a coleta também detecte paginação, filtros e lacunas na interface. Os demais critérios permanecem pendentes.

| Decisão | Implementação e limite |
|---|---|
| Stack inicial | TypeScript, Node.js 24 e runner de testes nativo. Dependências apenas de desenvolvimento, fixadas no lockfile. |
| Escopo da evidência | Função pura, sem origem de dados externa. Os testes usam IDs e totais escritos independentemente do algoritmo. |
| Consistência | A cobertura reflete a sequência e a contagem fornecidas. A origem, a atualidade e a consistência temporal exigem evidência da estratégia coletora. |
| Estado | Nenhuma persistência ou migração. Reverter o commit restaura a fundação documental. |

Verificado em Windows com Node.js 24.22.1 e npm 11.19.1. Execute `npm ci --ignore-scripts` e `npm test`. O build passou e os cinco testes passaram, sem falhas nem testes ignorados.

## Prova de transporte local

O segundo incremento validou enquadramento binário, limite de comprimento, UTF-8 estrito, um envelope v1 sintético e encerramento em subprocesso. São evidências parciais para P02, P08 e T08, no escopo de G1–G2. Em Windows, `npm test` passou com 10 testes, sem falhas ou ignorados. Os [detalhes da prova](transport-probe.md) registram os limites e a reversão.

## Próximo incremento

O build já produz a extensão de diagnóstico em `dist/extension`. A verificação do pacote e os cenários do painel com API simulada elevaram a suíte a 12 testes aprovados, sem falhas ou ignorados. A evidência de RNF-06 e RNF-10 segue parcial.

O lançador Windows e o registro reversível do host estão implementados. O teste direto confirmou resposta binária com stdin aberto. O teste do registro confirmou a criação e remoção de uma chave Chrome em HKCU usando um ID sintético. A escolha de um lançador .NET pequeno permite ao Chrome iniciar um executável Windows enquanto o motor permanece em TypeScript.

O teste de navegador demonstrou o round-trip na extensão Chromium de laboratório e a falha esperada após remoção do registro. A evidência cobre parte de P02 e RNF-06 em Windows com Chrome for Testing 159.0.8154.6. Veja os [comandos e limites](transport-probe.md).

## Percepção de tabelas sintéticas

O adaptador de laboratório extrai texto e IDs de duas páginas HTML sintéticas no Chromium. O verificador cruza a extração com registros esperados e testa cobertura parcial e completa, duplicidade, filtros divergentes, estados de acesso, carregamento e mudanças incompatíveis no DOM. O teste fornece evidência parcial para RF-03, RNF-04 e AC-03/04/11. As duas páginas são abertas pelo verificador e a próxima página é metadado da fixture. A compatibilidade Moodle e a navegação autônoma continuam pendentes.

O build e os 12 testes do `npm test` passaram no Windows. Com o Playwright de laboratório configurado conforme a [prova de transporte](transport-probe.md), execute `node scripts/verify-synthetic-perception.mjs (Join-Path $lab 'node_modules/playwright/index.mjs')`. O verificador passou no Chromium 159.0.8154.6 e intercepta as requisições em memória, sem servidor externo.

## Paginação no laboratório

O coletor percorre duas páginas sintéticas no Chromium e reconcilia seus registros e URLs. O verificador registrou as duas requisições esperadas no cenário positivo e somente a primeira quando o link continha uma ação de edição. Os testes unitários verificaram orçamento, destino fora da rota, divergência de URL, negativa de acesso e descarte após cancelamento. `npm test` passou com 16 testes. O verificador de percepção e paginação passou no Chromium 159.0.8154.6. Evidência parcial para RF-02, RF-03, RNF-04 e AC-02/03/04/14, restrita às fixtures.

## Próximo incremento

O [laboratório Moodle](../laboratory/moodle/README.md) define duas instalações locais reproduzíveis para 4.5.16 e 5.1.9, com portas de loopback distintas e imagens fixadas por digest. A suíte Node foi limitada a `tests/*.test.js` depois que a descoberta automática incluiu JavaScript do checkout externo. Com a correção, `npm test` passou os 16 testes.

O laboratório inclui uma fixture CLI de curso e professor e um cenário de navegador para comparar o redirecionamento sem sessão e a navegação autenticada. O PHP dos dois contêineres aceitou a sintaxe da fixture, o verificador passou em `node --check` e `npm test` passou os 16 testes. Os instaladores ainda estavam aplicando os plugins Moodle na última inspeção. A fixture e o cenário autenticado aguardam a conclusão da instalação.

O observador de página de curso agora integra o cenário autenticado. Foi derivado dos checkouts oficiais fixados e retorna ID, título visível e idioma, com estados explícitos para sessão indisponível, rota desconhecida e DOM degradado. `npm test` passou com 19 testes, incluindo três testes unitários do observador. Essa é evidência parcial de RF-02/03/05 e AC-03/11. A execução do observador em Moodle real ainda depende de concluir a instalação dos plugins.

O comando `scripts/verify-moodle-lab.ps1` aguarda os instaladores Docker, valida a prontidão, prepara a fixture e inicia o Chromium. Com prazo reduzido de um segundo e os dois instaladores ativos, interrompeu a execução antes da preparação. A execução com prazo normal segue o cenário completo.

As duas instalações terminaram com código 0. O primeiro acesso ao Moodle 5.1 repetia o redirecionamento para o login por divergência entre a porta interna e a configurada em `wwwroot`. A composição corrigida alinha as portas e reproduziu HTTP 200. O verificador autenticado executou as duas versões com código 0, encontrou o curso sintético e comprovou degradação após alteração de DOM e indisponibilidade após remoção da sessão. AC-05 passa a parcial. O próximo teste precisa exercitar a mesma observação pela ponte autorizada. Veja o [perfil registrado](compatibility.md).

O cenário autenticado passou também com o [subprocesso de evidência](transport-probe.md) no caminho de saída. Para cada versão, os estados observado, degradado e indisponível foram reconhecidos após o enquadramento binário e a validação local. A suíte passou com 38 testes, incluindo rejeição de origem externa, parâmetros extras, IDs divergentes e comandos fora do contrato. Essa evidência cobre parte de RF-02/03/14. O Playwright inicia o subprocesso diretamente, portanto AC-05 permanece parcial até a ponte autorizada exercer a operação.

A etapa de operação privilegiada depende de aprovação vinculada à versão exata do supervisor e da prova de enforcement exigida por C06, C08 e RF-12.

## Retomada no laboratório

O coletor sintético devolve um checkpoint serializável. Ao retomar, relê o prefixo e confere o escopo e os hashes de página antes de avançar. Divergência encerra a tentativa e mantém o checkpoint anterior.

O armazenamento de laboratório persiste checkpoints em diretórios de escopo separados. Os testes confirmaram leitura em outro processo, isolamento por instalação, conta, tarefa e filtro, snapshots concorrentes distintos e rejeição de corrupção. O verificador Chromium salvou, carregou e usou o checkpoint para retomar a coleta. `npm test` passou os 24 testes. A evidência continua parcial para RF-13/14 e AC-13. Permissões do diretório no Windows, retenção, recuperação após perda de energia e verificação da sessão Moodle exigem evidência própria. O armazenamento atual pressupõe um diretório de laboratório controlado pelo usuário; para reversão, remova somente esse diretório descartável e reverta o commit.

## Inferência local de laboratório

A prova envia um prompt constante e sintético ao Ollama no loopback, usando `gemma3:1b`, com prazo de 30 segundos e limite de 32 KiB na resposta. A saída passa por validação independente e produz apenas o nome do modelo e o valor esperado. O verificador não oferece entradas de usuário ou Moodle, planejamento ou execução de ferramentas. A evidência cobre parte de P03 e RF-16.

Execute `npm run build` e, com o Ollama em execução no endereço padrão, confirme a instalação do modelo com `ollama list`. A prova pode ser reproduzida com:

```powershell
node --input-type=module -e 'import {probeLocalModel} from "./dist/model-providers/ollama-probe.js"; console.log(await probeLocalModel())'
```

No Windows com Ollama 0.40.19, a execução retornou `{ model: 'gemma3:1b', color: 'blue' }`. Os 27 testes de `npm test` passaram, incluindo rejeição de campos inesperados, JSON malformado e resposta parcial ou excedente. O comando e seus testes seguem o [contrato oficial de geração do Ollama](https://docs.ollama.com/api/generate).

## Receita declarativa de laboratório

Uma receita JSON v1 valida e agrupa valores de uma coluna em dados sintéticos já coletados. A execução é determinística e independe de IA. A suíte verifica tabelas completas, vazias, parciais, duplicadas e divergentes, bem como operações e campos inesperados. O verificador Chromium aplicou a receita às duas páginas sintéticas e comparou a contagem com o resultado esperado. A evidência para RF-08, RF-16 e AC-10 é parcial, pois a receita ainda não participa da cadeia de geração, aprovação e disponibilização de uma ferramenta consolidada.

O cenário opcional `--propose` do verificador sintético usa o Ollama para selecionar uma coluna de agrupamento de um conjunto fechado, valida o JSON e mantém o resultado como proposta. Em Windows, Ollama 0.40.19 com `gemma3:1b` propôs o agrupamento por `Estado`. O Chromium 159.0.8154.6 confirmou as duas páginas de entrada e o executor reproduziu a contagem esperada sem consultar o modelo. `npm test` passou os 31 testes, incluindo a rejeição de permissões e de colunas fora do contrato. A evidência de RF-07 e AC-06 permanece parcial. O cenário usa uma solicitação sintética constante e não ativa a proposta para uso no produto.

O construtor de laboratório vincula a proposta ao escopo sintético e à versão exata por digest. A suíte de 33 testes confirmou a serialização, a mudança de digest após alteração de identidade, versão ou receita, e a rejeição de autoridade declarada pela proposta. O cenário `--propose` executa a verificação de resultado sobre a receita do manifesto e imprime seu digest. A aprovação e a ativação continuam pendentes.

O modelo local passou a receber uma solicitação sintética de até 512 bytes para escolher entre as colunas conhecidas. Em Ollama, duas solicitações distintas produziram as colunas esperadas, `Estado` e `Atividade`. A seleção permanece restrita à operação declarativa já validada.

O contrato local também admite o estado `unsupported`, sem receita. O Ollama respondeu com agrupamento para o pedido de contagem e recusou o pedido sintético de exclusão. Na suíte de 44 testes, respostas de recusa com coluna ou campos inesperados falharam na validação. A classificação do modelo ajuda a explicar o resultado ao usuário. O executor continua limitado às operações declarativas empacotadas.

A prova OpenAI de laboratório envia somente uma frase sintética fixa pela Responses API, com `store: false`, prazo e limites de saída. A chave entra no cabeçalho de autenticação. Os testes de contrato passaram com transporte controlado e a execução real ainda exige uma chave disponibilizada ao processo e um modelo habilitado. O total da suíte passou a 43 testes. A prova é independente do produto e não recebe dados Moodle. [Referência da Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create).

Para executar a prova real, compile com `npm run build` e disponibilize `OPENAI_API_KEY` e `MOODLE_AGENT_OPENAI_MODEL` no ambiente do processo. Execute `node scripts/verify-openai-probe.mjs` sem argumentos. A chave fica fora da linha de comando e o sucesso imprime somente `{"status":"verified"}`. Código de saída 2 indica argumentos ou configuração ausente, e código 1 indica falha da prova. O comando envia uma única solicitação sintética ao provedor.
