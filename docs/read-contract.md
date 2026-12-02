# Contrato de observação, leitura e evidência

**Proposta de contrato v1**, a implementar e testar. Unidade de leitura = instalação + conta + tarefa + escopo + página/filtros + instante. Identidade do Moodle pode ser desconhecida; não inferir acesso de um seletor.

## Observação

### Adaptador de laboratório

`observeSyntheticTable` recebe a raiz de uma fixture `moodle-table-v1` aberta pelo laboratório. Os atributos da fixture sinalizam estado, página, próxima página, total e chave de filtros. O adaptador lê uma tabela visível de células de texto simples com IDs explícitos. Limita a leitura a 100 linhas, 12 colunas e 256 caracteres por célula. Células ocultas, controles, células mescladas, cabeçalhos ambíguos e metadados inválidos encerram a extração com falha.

Uma tabela observada produz registros e metadados que podem alimentar a reconciliação de cobertura. Estados simulados de acesso negado, sessão expirada e carregamento produzem apenas o status. Os marcadores da fixture são dados de teste. A prova ainda exige identificação independente de sessão, contexto e capacidades antes de uma coleta real.

O coletor de laboratório inicia em `https://fixture.invalid/table?page=1` e só avança se houver um único link de continuação com o caminho relativo exato da página seguinte. Confere a URL observada, o número da página, a chave dos filtros e a sequência de colunas antes de aceitar registros. O limite é de 1 a 20 páginas por execução. O retorno preserva as URLs e tabelas aceitas, a cobertura reconciliada e um motivo de encerramento separado. O sinal de cancelamento é entregue ao adaptador; uma resposta que chega após o cancelamento é descartada.

Nível 1: título, URL sanitizada, contexto e navegação. Nível 2: headings, roles, rótulos, tabelas, links e controles. Nível 3: registros estruturados e metadados. Nível 4: fragmento sanitizado e visual sob demanda. Não enviar DOM completo por padrão. Não ler campos ocultos de sessão, segredos ou outros domínios sem autorização.

Referência de elemento deve ser opaca, vinculada a pageId/revisão e expirar quando DOM/navegação mudar. Resolver por papel/nome acessível, atributos estáveis e contexto, com unicidade e validação; não clicar no primeiro de múltiplos resultados. Observar de novo quando necessário.

## Resultado

```json
{
  "schemaVersion": "1",
  "taskId": "synthetic-task",
  "source": {
    "installationId": "local-installation",
    "accountScope": "opaque-account",
    "url": "https://moodle.example.invalid/user/index.php?id=123",
    "pageType": "participants",
    "moodleVersion": null,
    "theme": null,
    "locale": "pt-BR",
    "collectedAt": "2026-12-01T12:00:00Z",
    "filters": {}
  },
  "strategy": {"id":"example","version":"0.1.0","toolVersion":null},
  "collection": {
    "status":"partial",
    "expectedRecords":120,
    "collectedRecords":117,
    "pagesRead":6,
    "duplicates":0,
    "coverage":0.975,
    "snapshotConsistency":"unknown"
  },
  "validation":{"schemaValid":true,"checks":[],"warnings":["missing records"]},
  "evidenceRefs":[],
  "records":[]
}
```

Exemplo de envelope, números e registros ilustrativos (records omitidos no exemplo, não resultado executável). Em execução, contagens devem corresponder a registros e evidências persistidos. expectedRecords e coverage são nulos sem denominador confiável. Cobertura 100% não prova consistência temporal.

Estados: complete (escopo integral verificável), partial (parte conhecida), unknown (cobertura indeterminada), unavailable (fonte não disponível), forbidden (acesso negado), inconsistent (divergência não resolvida), failed (erro), cancelled (interrupção). Zero registros confirmado é diferente de indisponibilidade.

## Validação obrigatória

- Conferir escopo, conta, filtros, identidade de cada registro, tipos e unidades; preservar valores brutos relevantes e normalizados.
- Detectar paginação, filtros ocultos relevantes, carregamento assíncrono, ordenação instável, repetição de páginas e registros duplicados. Limitar ciclos e tentativas.
- Comparar total anunciado, conjunto de IDs únicos e páginas percorridas; se fonte muda durante coleta, não declarar snapshot atômico sem prova. Reiniciar ou marcar inconsistência/temporalidade.
- Cruzar fontes independentes quando necessário, sem presumir que duas projeções da mesma tabela sejam independentes; preservar valores, timestamps, filtros, autoridade e motivo da escolha.
- Incremental somente com cursor/marcador confiável e cobertura reconciliada; se não há marcador, recolher integralmente ou indicar limitação.
- Downloads nativos autorizados são preferíveis quando escopo, formato, atualidade e total são equivalentes; tratar fórmulas, arquivos e mídia como dados não confiáveis.

## Evidência e checkpoints

### Reconciliação de páginas no laboratório

`assessCoverage` recebe evidências tipadas agrupadas por instalação, conta, tarefa e chave de filtros. A estratégia fornecedora deve normalizar os filtros, informar totais somente quando confiáveis e representar a sequência de páginas começando em 1. O reconciliador aceita páginas fora de ordem, exige sequência contígua até o fim para declarar cobertura completa e rejeita mistura de escopos, números inválidos ou páginas repetidas.

IDs duplicados, totais conflitantes, múltiplos finais e contagem acima do total sinalizam inconsistência. Quando o total é zero, a coleta pode confirmar ausência e a proporção permanece nula. A consistência temporal permanece desconhecida. Estados de acesso, cancelamento e falha pertencem à camada responsável pela coleta.

O checkpoint de laboratório guarda a versão do formato, o escopo e o SHA-256 de cada página aceita, incluindo metadados, cabeçalhos e células. A retomada relê o prefixo desde a primeira página sob o orçamento total da execução. Divergência interrompe a coleta e preserva o checkpoint anterior. Registros devolvidos provêm da leitura corrente. O armazenamento local publica cada checkpoint por renomeação no mesmo diretório, particiona por escopo e usa o hash do documento como referência. Os hashes detectam divergências e alterações, sem comprovar a autenticidade do emissor ou da sessão.

Registrar origem/URL sanitizada, horário, versão de ferramenta/estratégia, características Moodle, parâmetros/filtros, validações, HTML sanitizado, capturas quando necessárias, erros/tentativas, transformações e modelo/versão usado (ou nenhum). Referenciar objetos locais com hash de integridade e política de retenção. Não gravar segredos em URL/HTML. Checkpoint registra plano, versões, cursores, cobertura, orçamentos e escopo; retomada revalida autorização e atualidade, não mistura snapshots incompatíveis.
