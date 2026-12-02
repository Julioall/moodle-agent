# Experiência do usuário

Decisões: painel lateral como canal principal; botão central de acesso à IA e ferramentas orbitais; catálogo agrupado e adaptativo. Referência conceitual: extensão SENAI apresentada pelo responsável, sem copiar código ou ativos neste repositório.

## Fluxos

- Botão central abre conversa: pedido, escopo, orçamento e plano operacional resumido.
- Durante execução: etapa, páginas, registros, cobertura quando conhecida, limitações, evidências, custo e tempo; controles pausar, cancelar, retomar e parada global.
- Ferramenta orbital: executar diretamente ou abrir formulário/painel próprio conforme manifesto. Contexto, categorias, favoritos, frequência, permissões e compatibilidade determinam ordenação. Busca no catálogo completo; não esconder a razão de uma ferramenta estar desativada.
- Nova ferramenta: mostrar resultado da investigação, finalidade, entradas/saídas, fontes, permissões e proposta de automação. Aprovação humana antes da disponibilização. Mostrar versão e estado de validação.
- Falha: informar o que ocorreu, efeito sobre cobertura, alternativa permitida e estado de correção; não disfarçar coleta incompleta.
- Evolução crítica: apresentar alteração, razão, diff compreensível, risco, evidências, permissões e recuperação. Aprovação explícita e separada para supervisor.

## Interface gerada

Componentes tipados: texto, campos, seletores, tabelas, progresso, resultados, filtros, exportação local e confirmação. Renderização segura pela extensão, escape de conteúdo, sem execução de HTML/script remoto. Suportar teclado, foco, contraste, leitores de tela, rótulos e alternativa ao menu radial. Interface não deve encobrir ações ou dados do Moodle.

## Modos de navegação

Aba atual, abas dedicadas ou janela exclusiva conforme tarefa; o usuário pode continuar trabalhando. Concorrência e frequência respeitam orçamento e estado do Moodle. Não tomar posse de abas não autorizadas. Em Firefox futuro, adaptar painel/sidebar e permissões conforme APIs disponíveis. Sem protótipo visual final aprovado; componentes acima são requisitos de experiência.
