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

Os checkouts de laboratório 4.5.16 e 5.1.9 definem a página de curso com o prefixo de tipo `course-view-` e usam `header#page-header` no Boost. O observador experimental confirma a rota exata, a unicidade do título visível e a existência de uma única região principal. O cenário autenticado confirmou essa estrutura nas duas versões sob o perfil abaixo.

Referenciar branches/tags oficiais, templates Mustache, padrões DOM, acessibilidade, seletores e cenários Behat, com versão e contexto. Temas podem sobrescrever templates e seletores; HTML efetivamente observado é autoridade operacional. Monitorar releases oficiais, revalidar e promover novas estratégias somente após gates.

## Matriz inicial

| Cenário | 4.5 | 5.1 | Outras versões |
|---|---|---|---|
| Reconhecimento e navegação | Curso sintético observado em 4.5.16 | Curso sintético observado em 5.1.9 | Não avaliado |
| Tabelas, paginação, filtros e conteúdo dinâmico | Pendente | Pendente | Não avaliado |
| Evidência, completude e negação de acesso | Pendente | Pendente | Não avaliado |
| Falha e recuperação de estratégia | Título oculto sinalizou degradação | Título oculto sinalizou degradação | Não avaliado |

Ambiente verificado no Windows com Docker e Chrome for Testing 159.0.8154.6. Moodle 4.5.16 e 5.1.9, build 20261112, tema Boost, idioma `en` e papel `editingteacher` no curso sintético. O teste navegou pela interface e observou ID, título e idioma nas duas versões. O título oculto produziu `degraded` e a retirada de cookies no contexto descartável produziu `unavailable`. Evidência do cenário em `91f35cc` com ambiente corrigido em `467bda8`, reproduzível pelo [verificador do laboratório](../laboratory/moodle/README.md). A execução usa Playwright e o módulo compilado, com a integração pela ponte do produto ainda pendente.

Em ambos os ambientes, a estratégia de identificação pelo link de perfil no menu da conta retornou `unknown`. Com a sessão removida e a página redirecionada ao login, retornou `unavailable`. O teste não enviou identificadores de conta ao host. Para reproduzir, defina `MOODLE_LAB_ACCOUNT_18045=unknown` e `MOODLE_LAB_ACCOUNT_18051=unknown` no ambiente do verificador autenticado.

Com os identificadores da fixture obtidos separadamente no banco de laboratório e fornecidos nas mesmas variáveis, o verificador confirmou a correspondência antes e depois da observação nas duas versões. Foram duas visitas adicionais à página de próprio perfil e dois retornos ao curso na mesma aba de teste. O observador leu apenas a rota do marcador de perfil e não clicou no link de edição. O resultado registrado contém o estado da verificação, sem expor o ID.

O observador de seções usa os marcadores oficiais `data-for="section"`, `data-id` e `data-number`, e lê o título visível correspondente em `.sectionname`. Em Chromium 159.0.8154.6, as duas versões exibiram as seções de referência nas posições 1 e 2. O resultado descreve somente o DOM visível na página atual. Seções marcadas como ocultas ou órfãs são ignoradas. Numeração ou identidade duplicada interrompe a leitura com degradação. Para reproduzir pelo verificador autenticado, execute a preparação da fixture atualizada com `MOODLE_LAB_SECTIONS=1`.

Registrar versão exata, navegador/SO, tema, idioma, papel, plugins relevantes, fixtures, commit e resultado. Proposta inicial: Boost e Classic, pt-BR e en, professor e coordenador conforme permissões reais. Customizações são avaliadas sob demanda; compatibilidade potencial não é certificação. Suporte a versão legada não significa recomendação de uso inseguro.
