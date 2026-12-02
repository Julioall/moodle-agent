# Privacidade e governança dos dados

## Decisões e interpretação

Persistência exclusivamente local. Inferência híbrida, com modelo local e provedores externos configuráveis. O responsável expressou preferência inicial por permitir envio de todas as categorias de informação aos modelos. Isso é uma preferência de produto, não autorização institucional nem obrigação de enviar tudo. Nenhuma transferência de dados acadêmicos reais é liberada por esta especificação. Adotar bloqueio de transmissão até configuração/autorizações aplicáveis verificadas; minimizar o payload mesmo quando a categoria estiver permitida. Nunca enviar segredos de autenticação, cookies ou tokens.

## Fluxos

| Categoria | Persistência | Transmissão |
|---|---|---|
| Credenciais de provedor | Cofre local do SO | Apenas ao respectivo serviço de autenticação, nunca no conteúdo do modelo |
| Sessão Moodle | Navegador | Não exportar nem persistir no motor |
| Dados acadêmicos e documentos | Local, escopo por conta/instalação | Apenas finalidade, categoria e destino autorizados; minimizar |
| HTML/capturas | Local sanitizado, quando necessário | Mesma política, remover segredos e informação irrelevante |
| Conhecimento público | Local, referência de origem | Permitido conforme configuração/licença |
| Código/testes | Git local, sintético | Não publicar automaticamente; revisão de conteúdo |
| Telemetria/logs | Local, sanitizado | Exportação consciente; sem telemetria remota por padrão |

Provedor externo pode ter retenção e tratamento próprios. Não prometer que armazenamento local implica ausência de cópias externas. Mostrar destino, categorias, finalidade, política aplicável e custo; permitir modelo exclusivamente local. Configuração de transmissão por instalação, usuário, provedor, finalidade, tipo de dado e tarefa, deny-by-default para segredos e destinos não autorizados.

## Governança

Mapear dados, bases e finalidades aplicáveis, papéis institucionais, condições de transferência, contratos de provedor, retenção, acesso e atendimento a solicitações de titulares antes de uso real. Considerar legislação aplicável, inclusive LGPD no Brasil, com validação institucional/jurídica. Não declarar conformidade legal sem avaliação. Usuário deve poder excluir, anonimizar, exportar e arquivar respeitando obrigações aplicáveis; tratar índices, caches e backups no ciclo de exclusão. Logs protegidos por escopo, integridade, minimização e retenção.

## Pendências

Prazos por categoria, política institucional, modelos/destinos permitidos, tratamento de menores quando aplicável, criptografia em repouso, resposta a incidentes, política de backup e avaliação de transferência. Até resolução, desenvolvimento e teste usam dados sintéticos ou sanitizados autorizados.
