# Política de segurança

Estado: especificação inicial; não há release certificada. Não use dados acadêmicos reais antes dos gates de segurança e da autorização institucional.

## Comunicação de vulnerabilidades

Reporte vulnerabilidades de forma privada ao mantenedor, preferencialmente pelo recurso de reporte privado do GitHub se habilitado. Não abra issue pública com credenciais, informações de alunos ou evidências exploráveis. Inclua versão, impacto, reprodução mínima com dados sintéticos e mitigação proposta. O canal e os prazos formais de resposta ainda precisam ser definidos.

## Limites obrigatórios

- Autenticação Moodle pela sessão do navegador; não coletar/exportar cookies, sesskey, senhas ou tokens. Não solicitar privilégios administrativos no Moodle.
- Extensão empacota a ponte de operações tipadas. Nenhum eval, código arbitrário ou execução de shell exposta ao modelo.
- Motor local isolado e separado do supervisor; sem rede, arquivos, subprocessos ou segredos para módulos por padrão. A política de acesso deve ser aplicada fora do processo não confiável.
- Permissões por instalação, identidade, tarefa, ferramenta, versão, dados e prazo; revogação imediata. No MVP, deny-by-default para escrita e ações de efeito incerto (mesmo GET pode alterar estado).
- Não contornar negativas, bloqueios de automação ou limites do serviço. Suspender perante sessão expirada, mudança de conta ou instalação.
- Logs sanitizados, trilha de integridade, criptografia de backups e modo seguro independente. Chaves no armazenamento seguro do SO; nenhuma chave em Git.
- Ferramentas importadas ficam em quarentena; validar formato, tamanho, paths, integridade, dependências, permissões, testes e compatibilidade. Assinatura/integridade não implica confiança no código.
- Modelo externo é destino de dados; autorização, finalidade, retenção e política de transferência devem ser avaliadas. Permissão funcional de leitura não implica permissão de exportação.

Consulte [modelo de ameaças](docs/threat-model.md), [privacidade](docs/privacy.md), [evolução](docs/evolution-protocol.md) e [testes](docs/testing-strategy.md).
