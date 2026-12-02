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
