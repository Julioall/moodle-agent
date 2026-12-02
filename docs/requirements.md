# Requisitos

Baseline conceitual. P0 = necessário para MVP; P1 = evolução aprovada, sem bloquear toda a primeira entrega; F = futuro. Priorização técnica proposta, não evidência de implementação.

| ID | Requisito | Prioridade |
|---|---|---|
| RF-01 | Reconhecer instalação Moodle autorizada e sessão vigente, escopo por conta e instalação. | P0 |
| RF-02 | Observar, localizar, navegar e extrair dados via interface, sem Web Service obrigatório. | P0 |
| RF-03 | Estruturar tabelas, texto, links, hierarquia, conteúdo dinâmico e exportações permitidas; detectar paginação, duplicidades e lacunas. | P0 |
| RF-04 | Percepção visual e acessibilidade; leitura de PDF, Word, Excel, imagens, materiais, SCORM, gráficos e vídeos/transcrições quando acessíveis e autorizados. Sem contornar proteção de conteúdo. | P1 |
| RF-05 | Descobrir capacidades progressivamente, selecionar estratégias por evidência, criar e manter adaptadores multiversão. | P0 |
| RF-06 | Investigar com planejamento adaptativo, ampliar coleta somente dentro do escopo, cruzar fontes, preservar divergências e declarar incerteza. | P0 |
| RF-07 | Oferecer criação de ferramenta após resolver tarefa inédita; gerar especificação, código, interface, testes, documentação e comparação de estratégias. | P0 |
| RF-08 | Revisar independentemente, testar, aprovar criação pelo usuário, registrar e executar ferramenta sem IA quando consolidada. | P0 |
| RF-09 | Catálogo dinâmico por categorias, contexto, favoritos, frequência, compatibilidade e permissões; composição de ferramentas e dependências versionadas. | P0/P1 |
| RF-10 | Monitorar, corrigir e atualizar automaticamente ferramentas de leitura após gates; detectar regressão, revalidar e restaurar. Escrita futura: aprovação por risco. | P0/F |
| RF-11 | Gerenciar autonomamente código e Git locais, branches, dependências, refatorações, documentação e evolução do núcleo com gate independente. | P1 |
| RF-12 | Alterações no supervisor e ampliação de permissões apenas com aprovação humana informada, vinculada à versão exata. | P0 |
| RF-13 | Memórias semântica, procedural, episódica, contextual, de dados e desenvolvimento; histórico contínuo, sincronização incremental quando verificável. | P0/P1 |
| RF-14 | Proveniência completa, logs pesquisáveis/exportáveis; planejar, inspecionar, pausar, cancelar, retomar por checkpoints. | P0 |
| RF-15 | Coletas recorrentes autorizadas, orçamentos por tarefa e concorrência adaptativa; modos aba atual, abas dedicadas ou janela exclusiva. | P1 |
| RF-16 | Modelos locais/externos intercambiáveis; descoberta, avaliação, roteamento por qualidade/custo/privacidade; ferramentas conhecidas sem IA. | P0/P1 |
| RF-17 | Importar/exportar ferramentas manualmente; validar integridade, dependências, isolamento e compatibilidade. | P1 |
| RF-18 | Atualizar conhecimento por fontes oficiais e experiências, monitorar mudanças Moodle e revalidar. | P1 |
| RF-19 | Backups locais incrementais criptografados, restauração seletiva/completa, verificação e modo seguro. | P0/P1 |
| RF-20 | Evoluir assistente sob demanda para sugestões proativas; não iniciar coleta extra sem escopo autorizado. | F |
| RF-21 | Operações acadêmicas de escrita em fase futura, com classificação de risco e aprovação correspondente. | F |

## Não funcionais

| ID | Requisito |
|---|---|
| RNF-01 | Persistência do produto exclusivamente local. Dados e segredos fora do Git. Transmissão externa explicitamente controlada. |
| RNF-02 | Isolamento do código não confiável, limites CPU/memória/tempo/rede/arquivos; deny-by-default; supervisor fora de alcance autônomo. |
| RNF-03 | Respeitar permissão efetiva, restrições de acesso e política institucional; MVP sem escrita ou operações ambíguas. |
| RNF-04 | Validar completude, tipos, identidade, filtros, consistência e fonte; não confundir ausência com desconhecido. |
| RNF-05 | Compatibilidade comprovada em pelo menos duas versões; não acoplar ao número de versão nem declarar suporte não testado. |
| RNF-06 | Arquitetura multiplataforma; Chrome/Edge como candidatos iniciais, Firefox futuro; matriz SO/navegador a validar. |
| RNF-07 | Limites adaptativos de tempo, páginas, bytes, tentativas, abas, custos e taxa; interromper diante de sobrecarga. |
| RNF-08 | Reprodutibilidade, versionamento, testes independentes, integridade de artefatos e restauração. |
| RNF-09 | Logs protegidos e pesquisáveis sem credenciais, conteúdo desnecessário ou raciocínio privado do modelo. |
| RNF-10 | UX acessível, navegação por teclado, estados explícitos, confirmação contextual e controle de emergência. |
| RNF-11 | Métricas: precisão, completude, confiabilidade, velocidade, recursos, compatibilidade, custo IA, manutenção, testes e falhas. |
| RNF-12 | Políticas configuráveis de retenção, exclusão, anonimização, exportação e arquivamento. |

Rastreabilidade de aceitação: [AC-01 a AC-15](acceptance-criteria.md). Requisitos P1/F não são declarações de disponibilidade. Limiares de carga, latência e desempenho permanecem em aberto.
