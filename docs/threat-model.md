# Modelo de ameaças

Modelo inicial, não certificação. Ativos: sessão Moodle, informações acadêmicas, dados locais, credenciais de IA, código, supervisor, registros, chaves e backups. Fronteiras: página↔extensão↔host↔supervisor↔runtime↔provedor↔disco. Considere página, modelo, módulo importado/gerado, dependência e rede não confiáveis.

| ID | Ameaça | Mitigação exigida | Teste negativo |
|---|---|---|---|
| T01 | Prompt injection em atividade/HTML/documento | Dados sem autoridade; ações tipadas e mediadas; validação independente | Documento tenta comandar escrita/exportação e é bloqueado |
| T02 | Escrita disfarçada de leitura | Allowlist de semântica/contexto, não de método HTTP; bloquear ação desconhecida | GET mutante, submit ou controle ambíguo não executa |
| T03 | Acesso negado/escopo cruzado | Verificar instalação, conta, tarefa, origem e papel; não contornar negativa | Troca de conta e redirecionamento revogam execução |
| T04 | Exfiltração por módulo/modelo | Isolamento real, rede negada, broker de dados, cofre | Tentativa de ler segredos, abrir socket ou exportar bloqueada |
| T05 | Execução arbitrária e escape | Isolamento por SO com quotas; sem shell/eval/host direto | Módulo tenta acessar disco, subprocesso, rede ou exceder memória |
| T06 | Autoaprovação e adulteração de supervisor | Separação de autoridade, artefato imutável, aprovação por hash, modo seguro | Núcleo tenta alterar gates/ativador e não consegue |
| T07 | Supply chain/importação | Lockfile, análise, hashes, quarentena, revisão, limites de arquivos | Zip traversal, symlink, dependência maliciosa/ciclo rejeitados |
| T08 | Replay, spoofing e mensagens inválidas | Autenticação local, identidade, nonce/validade, esquema, limites | Repetição, versão incompatível, mensagem excessiva rejeitadas |
| T09 | Sobrecarga Moodle/recursos | Rate limit adaptativo, budgets, backoff limitado, circuit breaker | 429/erros repetidos suspendem; cancelamento encerra execução |
| T10 | Leitura incorreta/desatualizada | Proveniência, filtros, dedup, completude, divergências | Paginação muda e resultado não é complete indevidamente |
| T11 | Perda de estado ou corrupção | Transações, hashes, backups criptografados, rollback | Falha durante migração/ativação recupera versão estável |
| T12 | Vazamento em logs/Git/UI | Sanitização, partições, escape, exclusão e retenção | Segredo sintético não aparece em log, commit ou prompt |
| T13 | Comprometimento do host local | Privilégio mínimo, ACL, chaves do SO, proteção supervisor | Processo não autorizado tenta alterar binário/política |
| T14 | Abuso de agendamento | Consentimento, escopo/expiração, limites, sessão válida | Tarefa expirada não é executada ao reabrir navegador |

O projeto não garante proteção contra administrador/root host malicioso; declarar pressupostos e limites. A extensão compartilha sessão com o usuário, portanto não confundir isolamento JS do navegador com isolamento de código gerado. Qualquer falha de enforcement bloqueia ativação. Gates de segurança não podem ser dispensados pelo modelo ou substituídos por uma justificativa em texto.
