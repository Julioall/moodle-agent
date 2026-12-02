# Protocolo de evolução autônoma

O agente pode criar e modificar ferramentas, estratégias, adaptadores e núcleo evolutivo. **Supervisor, política, chaves de ativação e recuperação ficam fora do domínio de escrita autônoma.** A constituição não pode ser alterada como efeito colateral de uma atualização.

## Pipeline de mudança

1. Registrar causa/objetivo, requisitos, plano, escopo, componentes e risco.
2. Criar branch/worktree local experimental isolada, base versionada; gerar diff, dependências e documentação. Nenhuma mudança direta na versão ativa.
3. Construir em ambiente restrito com inputs sintéticos; dependências fixadas e aprovadas. Sem segredos reais, acesso Moodle de produção ou rede livre.
4. Executar testes próprios e gates independentes do supervisor, comparação com versão estável, análise de permissões e dependências; preservar resultados.
5. Produzir artefato imutável com digest, manifesto, compatibilidade, migrações reversíveis e plano de rollback; verificar integridade.
6. Autorizar ativação conforme matriz. Supervisor deve controlar publicação e ponte. Implantação local gradual quando tecnicamente suportada, health check e rollback automático se falhar. Proteger contra ativação de versão revogada.
7. Registrar versão ativa, motivo, aprovações e métricas. Monitorar regressão; manter última versão estável utilizável e cópia de estado compatível.

## Matriz de autoridade

| Mudança | Autorização |
|---|---|
| Investigação dentro da tarefa | Sem aprovação adicional |
| Nova ferramenta | Humana, vinculada a escopo e artefato/manifesto |
| Atualização de leitura sem escopo novo | Automática após gates independentes |
| Refatoração e núcleo evolutivo sem mudança de política | Automática após gates independentes e rollback |
| Expansão de permissões/dados/destinos | Humana explícita |
| Supervisor, política e mecanismo de recuperação | Humana explícita após explicação e validação independente |
| Escrita Moodle | Bloqueada no MVP; futura política proporcional ao risco |

Atualização do supervisor apresenta o que muda, por quê, diff, permissões afetadas, riscos, evidências e procedimento de recuperação. Aprovação expira e é vinculada a hash; mudança do artefato invalida aprovação. Mecanismo confiável fora do componente alterado deve aplicar atualização, sem autoaprovação.

## Git e recuperação

Git local separado de repositório público; branches experimentais, commits, tags estáveis, lockfiles, diffs e changelog. Não reescrever histórico estável nem efetuar push remoto por padrão. Supervisor e recuperação devem sobreviver a falha ou indisponibilidade do núcleo; kill switch interrompe runtime e ponte, cancela leases e impede novas ações. Checkpoints podem ser preservados sem continuar a tarefa. Migração com backup verificado e reversibilidade; testar falha durante ativação e restauração. Se não houver rollback seguro, bloquear ativação.

## Limites técnicos

A extensão instalada não é um arquivo comum que o modelo possa reescrever livremente. Evolução do motor é separada do pacote empacotado; mudanças deste exigem processo de build e instalação/reload compatível com navegador. Isolamento e ativação segura por plataforma são gates de prova de conceito. Sem prova, usar composição declarativa ou manter módulos inativos.
