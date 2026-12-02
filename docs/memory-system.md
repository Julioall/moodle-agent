# Memória, conhecimento e persistência

Armazenamento do produto exclusivamente no computador do usuário. Modelo híbrido de inferência não implica sincronização remota de memórias. Particionar por perfil local, instalação, conta Moodle, tarefa e finalidade; não reutilizar dados de uma identidade em outra.

| Categoria | Conteúdo | Política inicial proposta |
|---|---|---|
| Semântica | Conceitos, documentação e código público Moodle, versões e padrões | Fonte, versão, revisão e validade; revalidar com mudanças |
| Procedural | Estratégias, seletores, algoritmos e dependências | Versões, evidência de eficácia, revogação |
| Episódica | Tarefas, erros, descobertas, decisões operacionais | Metadados sanitizados; retenção configurável |
| Contextual | Preferências, tema, idioma e capacidades por instalação/conta | Escopo local; invalidar mudança de identidade |
| Dados | Registros acadêmicos, documentos, evidências e snapshots | Minimização, finalidade, validade, retenção mais restritiva |
| Desenvolvimento | Código, testes, ADRs, histórico de versões | Git local e evidências de build; sem dados reais |

## Conhecimento

Consultar repositório e documentação oficiais por versão; indexar metadados e referências, não copiar tudo indiscriminadamente. Registrar URL, revisão/tag, data, licença quando aplicável e observação real que confirma uma estratégia. Monitorar mudanças oficiais periodicamente, propor novos adaptadores e executar regressão antes de ativar. Dados obtidos por modelos ou terceiros não têm autoridade para atualizar políticas.

## Persistência e backup

SQLite é candidato a registros transacionais; blobs locais para arquivos com referências e hashes. Credenciais em cofre do SO; criptografia de backups com chaves protegidas. Avaliar criptografia de dados em repouso, proteção de arquivos e migração de esquema por SO. Índices e caches não constituem fonte primária; registrar origem e validade. Não persistir raciocínio privado, cookies, sesskey ou prompts contendo segredos.

Backups incrementais, histórico, integridade e restauração seletiva/completa. Testar restauração sem IA; incluir versões, catálogo, configurações e memórias permitidas, excluir caches e credenciais por padrão; reconciliar referências ao excluir dados. Restauração não reativa permissões expiradas nem versões revogadas. Usuário controla exportação, anonimização, retenção, exclusão e arquivamento; prazos concretos ainda não definidos. Histórico acadêmico não é retenção ilimitada. Ver [privacidade](privacy.md).

A prova sintética exporta um checkpoint por referência com AES-256-GCM, nonce aleatório e validação autenticada do escopo e da referência. Para restaurar em outro diretório de laboratório, o chamador precisa fornecer a mesma chave de 32 bytes, escopo e referência. A restauração revalida o formato e o hash antes de gravar. A prova Chromium grava o backup, restaura o checkpoint e retoma a paginação. O teste gera uma chave efêmera em memória. Cofre do SO, gerenciamento de chaves, retenção, backup incremental e integração com a recuperação do produto continuam pendentes.

No Windows, `pwsh -NoProfile -File scripts/verify-windows-checkpoint-backup.ps1` testa a proteção da chave de laboratório com DPAPI no escopo `CurrentUser`. Um novo processo PowerShell do mesmo usuário abre o arquivo protegido e passa a chave ao worker por stdin. O teste rejeita uma alteração no envelope da chave, confirma que o checkpoint restaurado coincide com a fixture e remove o diretório temporário. A proteção foi demonstrada para o mesmo usuário e a mesma estação. Integração com o cofre do produto, portabilidade, rotação e restauração entre usuários ou máquinas precisam de verificação própria.

O arquivo incremental de laboratório publica um backup criptografado por escopo e referência. Se a referência já estiver arquivada, revalida o backup existente antes de reutilizá-lo. A publicação por hard link local permite apenas um vencedor entre gravações concorrentes para a mesma referência, sem substituir o conteúdo anterior. Os testes verificaram duas versões, reutilização concorrente, rejeição com chave incompatível e restauração seletiva da versão antiga. O verificador DPAPI usa o mesmo arquivo incremental. Essa evidência cobre parte de RF-19. O armazenamento deve ser um diretório controlado no laboratório, em um sistema de arquivos que suporte hard links. Retenção, recuperação após falha de energia e backups dos demais componentes seguem pendentes.
