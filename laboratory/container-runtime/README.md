# Executor declarativo em contêiner

Execute `npm run build` e `node scripts/verify-container-recipe.mjs` em uma estação com Docker Engine Linux. O verificador constrói uma imagem com três arquivos de aplicação em um contexto descartável. O worker executa código empacotado e recebe somente a receita JSON pelo stdin. O acesso ao Docker fica com o verificador. O contêiner é criado sem volumes, fornece saída limitada e é removido após cada execução. A imagem local permanece disponível para inspeção.

O cenário cruza a contagem com a referência independente e confirma rejeição de operação desconhecida e mensagem acima de 4 KiB. Antes de iniciar o worker, inspeciona usuário, rede, sistema de arquivos, privilégios, limites de processos, CPU, memória e swap. O verificador impõe prazo de dez segundos por execução. A imagem base Node está fixada por digest.

Esta prova fornece evidência para P01 no caminho declarativo. Ela não mede resistência a escape, não executa código gerado arbitrário e não substitui a revisão do supervisor protegido. A execução institucional continua sujeita aos gates da matriz do MVP.
