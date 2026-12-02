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

## Próximo incremento

Especificar o envelope da ponte e montar uma prova local de transporte com mensagens sintéticas. O transporte precisa de testes para enquadramento, limite de tamanho, encerramento e mensagens malformadas. A etapa de operação privilegiada depende de aprovação vinculada à versão exata do supervisor e da prova de enforcement exigida por C06, C08 e RF-12. O caminho declarativo permanece disponível para o laboratório enquanto o isolamento de código gerado é avaliado.
