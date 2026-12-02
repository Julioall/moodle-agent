# Compatibilidade multiversão

Decisão: capacidades observadas, não versão como condição única. Moodle 5.1 é referência inicial, não limite. Priorizar duas versões representativas (proposta: 4.5 e 5.1), depois expandir com demanda e calendário oficial. Nenhuma versão está certificada.

## Perfil de instalação

Chave por origem/base path autorizado, conta, função efetiva/contexto, idioma, tema, versão se conhecida e assinatura estrutural. Capacidades têm estado unknown, observed, verified, unavailable, forbidden, degraded; evidência, estratégia, data e prazo. Não inferir que professor de um curso tem acesso em outro. Revalidar após mudanças de sessão, perfil, tema, versão ou DOM.

## Resolução de estratégias

1. Exportação nativa visível/autorizada se equivalente.
2. Reconhecimento estrutural (atributos, tabelas, relações e padrões estáveis).
3. Reconhecimento semântico (roles, nome acessível, tradução e contexto).
4. Investigação multimodal/assistida para estrutura desconhecida.
5. Adaptador específico se a diferença exigir; registrar evidência e regressão.

Falha estrutural permite estratégia alternativa autorizada; acesso negado encerra aquela operação. Não sondar rotas ocultas, endpoints internos ou recursos inacessíveis para contornar política. Se o modelo não puder comprovar uma ação não mutante, interromper.

## Base de conhecimento

Os checkouts de laboratório 4.5.16 e 5.1.9 definem a página de curso com o prefixo de tipo `course-view-` e usam `header#page-header` no Boost. O observador experimental confirma a rota exata, a unicidade do título visível e a existência de uma única região principal. A inspeção estática dos dois checkouts orientou a estratégia. A confirmação operacional depende do cenário autenticado.

Referenciar branches/tags oficiais, templates Mustache, padrões DOM, acessibilidade, seletores e cenários Behat, com versão e contexto. Temas podem sobrescrever templates e seletores; HTML efetivamente observado é autoridade operacional. Monitorar releases oficiais, revalidar e promover novas estratégias somente após gates.

## Matriz inicial

| Cenário | 4.5 | 5.1 | Outras versões |
|---|---|---|---|
| Reconhecimento e navegação | Pendente | Pendente | Não avaliado |
| Tabelas, paginação, filtros e conteúdo dinâmico | Pendente | Pendente | Não avaliado |
| Evidência, completude e negação de acesso | Pendente | Pendente | Não avaliado |
| Falha e recuperação de estratégia | Pendente | Pendente | Não avaliado |

Registrar versão exata, navegador/SO, tema, idioma, papel, plugins relevantes, fixtures, commit e resultado. Proposta inicial: Boost e Classic, pt-BR e en, professor e coordenador conforme permissões reais. Customizações são avaliadas sob demanda; compatibilidade potencial não é certificação. Suporte a versão legada não significa recomendação de uso inseguro.
