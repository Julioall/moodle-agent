# Ferramentas orbitais e runtime

## Fluxo

Investigar tarefa inédita → executar leitura e validar → apresentar resultado e propor ferramenta → aprovação explícita da criação/disponibilização → especificar entradas/saídas, código, UI, estratégia, permissões e testes → revisão independente → ativação pelo supervisor → registro orbital → execução direta sem IA → monitoramento → correção ou otimização → nova validação e ativação/rollback.

A aprovação deve identificar funcionalidade e permissões; se o artefato final ampliar escopo, obter nova aprovação. No MVP nenhuma ferramenta de escrita. Atualizações de leitura validadas podem ser automáticas se não expandirem autoridade; escrita futura exige classificação de risco. Importadas ficam em quarentena e requerem validação e aprovação antes de ativar.

## Pacote proposto

```text
tool-id/
  manifest.json
  specification.md
  src/
  strategies/
  schemas/
  ui/
  tests/
  compatibility.json
  README.md
  CHANGELOG.md
```

Manifesto v1 (proposta, exemplo genérico não implementado):

```json
{
  "schemaVersion":1,
  "id":"example.read",
  "version":"0.1.0",
  "category":"Leitura",
  "entrypoint":"src/main.js",
  "runtime":"isolated-typescript",
  "inputSchema":"schemas/input.json",
  "outputSchema":"schemas/output.json",
  "permissions":["moodle.observe","moodle.read"],
  "capabilities":["table.read"],
  "dependencies":[],
  "ui":"ui/form.json",
  "risk":"read",
  "artifactDigest":"assigned-by-builder"
}
```

O supervisor valida manifesto, entradas/saídas, hashes, paths, dependências bloqueadas em versões exatas, permissões efetivas e orçamento. Nenhuma dependência herda autoridade superior à do chamador. Impedir ciclos, escalada transitiva, código de instalação não revisado e chamadas arbitrárias. A UI gerada usa componentes padronizados e esquema declarativo, sem HTML/script arbitrário com privilégios.

## Estados e maturidade

Estados: proposed, building, quarantined, testing, awaiting_approval, active, degraded, disabled, revoked, archived. Maturidade: investigação → experimental → funcional → validada → consolidada. Não quantificar maturidade com percentuais fictícios. Versão ativa é imutável; atualizações criam versões novas. Resolver versão pela compatibilidade comprovada e estado de segurança, mantendo rollback de versões permitidas. Falha de interface degrada ou desativa, não amplia permissões.

## Composição e distribuição

Ferramentas podem chamar outras por contratos, compartilhar componentes e refatorar duplicações; validar grafo de impacto e regressão antes de ativar alteração compartilhada. Exportação manual inclui artefato, manifesto, dependências, hashes, documentação e testes; não inclui dados acadêmicos, segredos, logs ou preferências pessoais por padrão. Importação deve impedir path traversal, arquivos excessivos, links simbólicos perigosos, dependências não autorizadas e execução durante instalação.

## Qualidade

O runtime de laboratório aceita uma receita JSON v1 para agrupar e contar valores de uma coluna de tabela sintética. O contrato aceita apenas `version`, `operation` e `column`. Antes da contagem, exige páginas contíguas, filtros e cabeçalhos coerentes, identificadores únicos e reconciliação com o total declarado. O caminho executa sem modelo e sem capacidade de leitura externa. O cenário de autoria com modelo local gera somente uma proposta sintética para teste. Gates de aprovação, ativação, catálogo e execução isolada de código continuam pendentes.

A proposta experimental inclui um manifesto imutável com versão de esquema, identificador, versão da ferramenta, escopo fixo de tabela sintética e receita validada. O digest SHA-256 deriva do JSON canônico para vincular a revisão à versão exata. Uma nova receita ou versão produz outro digest. O formato não emite aprovações e o digest não substitui a validação ou decisão humana.

Na reabertura de uma proposta serializada, o construtor valida o estado, o escopo e a receita e recalcula o digest. A suíte verificou rejeição de substituição da receita, troca de escopo e declaração de estado ativo. O verificador de laboratório executou o documento reaberto e comparou a contagem com a referência independente.

Para produzir um artefato de revisão local, acrescente `--proposal-file caminho-novo.json` ao cenário Chromium com `--propose`. O arquivo só é criado após os testes do cenário e a criação falha se o destino já existir. Registre o digest mostrado na execução e rode `node scripts/review-table-draft.mjs caminho-novo.json DIGEST`. O comando reabre a proposta com o digest fornecido separadamente, compara a contagem em uma segunda fixture e verifica que dados incompletos e mudanças de coluna interrompem a execução. O relatório mantém o estado `proposed`; a revisão de laboratório não concede permissões.

Também é possível enviar uma nova solicitação sintética via CLI após `npm run build`, com o Ollama local e `gemma3:1b` disponíveis. A proposta produzida pelo comando aguarda revisão. Defina a coluna esperada independentemente da resposta do modelo e use o digest exibido na primeira etapa.

```powershell
node scripts/propose-table-draft.mjs 'Count entries by activity name in the synthetic table.' proposta-nova.json
node scripts/review-table-draft.mjs proposta-nova.json DIGEST Atividade
```

O destino deve ser novo. Quando o modelo retorna `unsupported`, o comando informa o estado sem criar arquivo. A suíte operacional em Windows executou uma proposta por `Atividade` e verificou a recusa de uma solicitação sintética de exclusão.

Para gerar uma revisão com o Ollama, acrescente `--revise anterior.json DIGEST_ANTERIOR Estado count-by-column 1.0.2` ao comando de autoria. O revisor verifica o arquivo anterior e exige uma versão maior antes de consultar o modelo. O candidato conserva a identidade e o escopo e fica em `proposed`. Um ensaio gerou a revisão 1.0.2 para listar valores distintos e confirmou a saída e as recusas de entrada pelos testes de referência.

A operação `distinct-by-column` lista valores únicos na ordem da primeira ocorrência, com os mesmos requisitos de cobertura e escopo da contagem. Para revisar uma proposta de valores distintos em `Estado`, use `node scripts/review-table-draft.mjs proposta-nova.json DIGEST Estado distinct-by-column`. A revisão compara tanto a operação quanto a coluna com as escolhas esperadas. O painel informa a operação antes de exibir o digest.

Após validar o arquivo e seu digest, o painel oferece **Testar com dados sintéticos**. A prévia roda o executor declarativo sobre a mesma tabela de referência usada pelo revisor CLI. Um arquivo novo limpa o resultado da seleção anterior. O cenário Chromium verificou as duas operações com o host removido. A prévia preserva o estado de proposta e oferece evidência parcial de execução sem IA para AC-10.

O painel também aceita o relatório JSON emitido pelo [verificador em contêiner](../laboratory/container-runtime/README.md). Exibe a imagem e o horário quando o relatório corresponde ao digest, escopo, operação e coluna da proposta aberta. O teste em Chromium carregou um relatório correspondente e rejeitou outro vinculado a uma proposta diferente. O relatório é sem assinatura e permanece uma referência de revisão. A correspondência dos campos não comprova origem nem autoriza ativação.

No painel da extensão, **Revisar proposta de laboratório** abre esse JSON local e exibe identidade, versão, escopo, coluna e digest. A validação compartilha o contrato com o motor e recalcula o hash no navegador. A verificação no Chromium confirmou a apresentação do arquivo íntegro e a rejeição de um digest alterado com o host nativo desregistrado. Para revisar a origem, compare o digest exibido com o registrado separadamente na verificação. A aprovação e a ativação exigem etapas próprias.

Medir precisão contra referência, completude, divergências, falhas, latência, recursos, custo IA, cobertura de testes, manutenibilidade e compatibilidade; registrar denominador, ambiente, amostra, versão e data. Testes escritos pela ferramenta não bastam. Nenhuma tool consolidada pode depender de chamada ao modelo para o caminho determinístico anunciado.

O construtor de rascunhos pode propor uma revisão para uma coluna renomeada usando um mapeamento fornecido separadamente. Exige que a coluna anterior tenha desaparecido e que o novo cabeçalho apareça uma única vez. Preserva a operação, a identidade e o escopo e exige versão maior. O teste alterou `Estado` para `Situação`, confirmou a falha da receita anterior e reproduziu a contagem com a candidata. O mapeamento semântico e a ativação continuam sujeitos à revisão.

Para revisar a sequência de dois rascunhos sintéticos, execute `node scripts/review-table-revision.mjs anterior.json DIGEST_ANTERIOR Estado count-by-column candidata.json DIGEST_CANDIDATA Estado distinct-by-column`. Use os digests e as operações e colunas esperadas de cada versão. O revisor verifica ambos os arquivos, exige a mesma identidade e o mesmo escopo e compara as versões numericamente. Executa cada receita contra sua referência e confirma a rejeição de entradas incompletas ou com coluna ausente. A saída associa os dois digests e os testes ao estado `proposed`. O ensaio usou versões sintéticas 1.0.0 e 1.0.1 e validou a candidata em contêiner pelo digest `c556cbb13c48e8a3b7092f82bbb3e933bc26106bccd55ab1789d1f0bc5746097`. A ativação depende do supervisor aprovado.
