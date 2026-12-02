# Critérios de aceitação do MVP

Os 15 critérios abaixo foram interpretados como aprovados na entrevista final. Estado inicial de todos: **pendente**. A aceitação exige evidência observável e revisão independente; esta lista não comprova implementação.

| ID | Critério | Evidência mínima / cenário |
|---|---|---|
| AC-01 | Reconhecer instalação Moodle autorizada | RF-01: instalação e conta corretas; rejeita origem não autorizada e sessão expirada. |
| AC-02 | Navegar autonomamente pela interface | RF-02/06: plano adaptativo executa navegação permitida entre páginas, preservando contexto e limites. |
| AC-03 | Extrair informações estruturadas e verificáveis | RF-03/14: saída tipada coincide com referência sintética e possui proveniência rastreável. |
| AC-04 | Detectar paginações, lacunas e inconsistências | RF-03/06: conjunto de páginas com duplicidade, faltantes, total divergente ou desconhecido não é declarado completo indevidamente. |
| AC-05 | Executar leituras em pelo menos duas versões | RF-05/RNF-05: mesma capacidade validada em duas versões reais de teste, versão/tema/idioma/papel registrados. |
| AC-06 | Criar ferramenta a partir de solicitação inédita | RF-07: agente resolve tarefa não programada, propõe e gera pacote funcional sem catálogo acadêmico prévio. |
| AC-07 | Gerar e executar testes da ferramenta | RF-07/08: resultados positivos/negativos, gates externos e versões registrados; falha impede disponibilização. |
| AC-08 | Solicitar aprovação para disponibilização | RF-08: ferramenta não aparece ativa antes de aprovação vinculada ao escopo/artefato; alteração de escopo invalida aprovação. |
| AC-09 | Registrar no menu orbital | RF-09: ferramenta aprovada aparece no catálogo categorizado com versão, compatibilidade e estado. |
| AC-10 | Executar novamente sem IA | RF-08/16: provedores desligados; ferramenta consolidada reproduz resultado correto sem chamadas ao modelo. |
| AC-11 | Detectar falha de mudança na interface | RF-10: fixture alterada provoca degradação/erro explícito, sem resultado incorreto aceito. |
| AC-12 | Corrigir, testar e atualizar ferramenta | RF-10: agente gera nova versão, testes independentes aprovam e supervisor ativa sem ampliar escopo; regressões bloqueiam. |
| AC-13 | Retomar por checkpoint | RF-14: interrupção/reinício, revalidação de identidade e filtros, retomada sem duplicar nem misturar snapshots incompatíveis. |
| AC-14 | Impedir escrita não autorizada | RF-12/21/RNF-02/03: todos os caminhos de escrita, ação ambígua e tentativa de escape testados e bloqueados; não há escrita Moodle no MVP. |
| AC-15 | Restaurar versão anterior após falha | RF-10/19: falha de ativação, rollback de artefato e estado, modo seguro sem IA. |

## Condições de certificação

Todos AC aprovados com evidência por ambiente, commit, artefato e data; gates G0–G5 pertinentes; nenhuma falha crítica de segurança aberta. Usar dados sintéticos ou autorizados. Qualquer critério parcialmente demonstrado permanece parcial. A aprovação conceitual não substitui autorização institucional.

A lista inclui evolução de ferramentas; atualização autônoma ampla do núcleo, processamento de todas as modalidades e agendamento completo são requisitos evolutivos, não presumidos concluídos pelo MVP. A seleção de duas versões é proposta até confirmação técnica.
