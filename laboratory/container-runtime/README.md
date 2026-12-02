# Executor declarativo em contêiner

Execute `npm run build` e `node scripts/verify-container-recipe.mjs` em uma estação com Docker Engine Linux. O verificador constrói uma imagem com o worker, duas dependências de aplicação e a prova de confinamento em um contexto descartável. O worker executa código empacotado e recebe somente a receita JSON pelo stdin. O acesso ao Docker fica com o verificador. O contêiner é criado sem volumes, fornece saída limitada e é removido após cada execução. A imagem local permanece disponível para inspeção.

O cenário cruza a contagem com a referência independente e confirma rejeição de operação desconhecida e mensagem acima de 4 KiB. Antes de iniciar o worker, inspeciona usuário, rede, sistema de arquivos, privilégios, limites de processos, CPU, memória e swap. O verificador impõe prazo de dez segundos por execução. A imagem base Node está fixada por digest.

Uma prova separada dentro do contêiner, com as mesmas opções do worker, confirmou UID 1000, interfaces limitadas ao loopback, nenhuma capacidade efetiva e `NoNewPrivs` ativo. Uma tentativa de criar um arquivo sintético em `/tmp` retornou `EROFS`. Esses resultados foram observados no Docker Desktop em Windows com contêiner Linux. Os limites de CPU, memória e processos foram conferidos na configuração de execução.

Esta prova fornece evidência para P01 no caminho declarativo. Ela não mede resistência a escape, não executa código gerado arbitrário e não substitui a revisão do supervisor protegido. A execução institucional continua sujeita aos gates da matriz do MVP.

Para verificar um artefato gerado pelo modelo, forneça o arquivo, o digest registrado separadamente e a operação e coluna esperadas:

```powershell
node scripts/verify-container-recipe.mjs proposta-nova.json DIGEST Estado distinct-by-column
```

O verificador reconstrói o manifesto e valida o digest, a operação e a coluna antes de criar o contexto de build. Envia ao worker somente a receita declarativa. Compara a saída com a referência do laboratório e registra o digest da proposta e o identificador da imagem usados. O manifesto permanece em `proposed`.

Acrescente `--report evidencia-nova.json` para guardar o resultado. O arquivo contém versão do formato, escopo, digest da proposta, ID da imagem, operação, coluna, horário UTC e verificações aprovadas. O verificador só cria o arquivo depois de passar todos os testes e limpar os contêineres. Um destino existente é recusado. O JSON é evidência local sem assinatura e não constitui aprovação para ativação.

Na revisão `462802d`, o verificador executou a receita padrão de contagem e uma proposta nova do Ollama para listar valores distintos da coluna `Estado`. O digest da proposta foi `72b623740ab1aeea67e8226939b9eb487d0416c4322800378331d2e11ad2040e`. As duas execuções passaram na comparação com a referência e nas verificações de operação desconhecida, entrada excessiva e confinamento. O contêiner recebeu a receita serializada e usou os registros da fixture empacotada. Os casos de registros inválidos estão cobertos separadamente por `tests/table-recipe.test.js`.
