# Arquitetura

## Decisões e fronteiras

Arquitetura aprovada: extensão + motor local, armazenamento local, processamento híbrido, sessão autenticada do navegador, supervisor independente. TypeScript predominante; Python opcional se necessário. Node.js, React, SQLite, Native Messaging, Zod, Vitest e ferramentas de build são propostas, não dependências fechadas. Ver [ADRs](adr/README.md).

```mermaid
flowchart TD
  U[Usuário] --> E[Extensão: painel e menu orbital]
  E <--> B[Ponte tipada e verificação de sessão]
  B <--> M[Moodle autorizado]
  E <--> S[Supervisor e broker de capacidades]
  S <--> N[Motor local evolutivo]
  N --> R[Runtime isolado de ferramentas]
  R --> S
  N --> L[Memórias e Git locais]
  N --> T[Laboratório e validação]
  N --> P[Gateway de modelos]
  P --> S
  S --> A[Modelo local ou externo autorizado]
  S --> V[Modo seguro e recuperação]
```

O diagrama é lógico. Toda operação sensível de browser, disco, rede, instalação ou ativação deve passar pelo supervisor ou broker protegido; o motor não recebe acesso direto irrestrito a esses recursos. Armazenamento local tem escopos distintos.

## Componentes

| Componente | Responsabilidade |
|---|---|
| Extensão | Menu orbital, painel, permissões de origem, observação do DOM e execução de primitivas empacotadas; não executar código gerado arbitrário. |
| Ponte | Mensagens versionadas, identidade da instalação/conta, referência de página/elemento, escopo, autenticação local, validação e cancelamento. |
| Supervisor | Política, orçamento, mediação, gates independentes, autorização humana, verificação de artefatos, ativação e recuperação; sem alteração autônoma. |
| Núcleo | Orquestração, planejamento adaptativo, investigação, construção e evolução; não é autoridade de segurança. |
| Percepção | Contexto, semântica, DOM, acessibilidade, visual e documentos; minimização e origem. |
| Strategy engine | Descoberta, seleção, execução, revalidação e registro de estratégias por capacidades. |
| Tool builder/registry | Especificação, geração, dependências, interface declarativa, manifesto, versões e catálogo. |
| Runtime | Executar módulos em isolamento real, acesso somente via capacidades mediadas, limites e encerramento. |
| Laboratório | Fixtures sanitizadas, simulações, testes unitários/integração iniciais, instalações de teste multiversão conforme evolução. |
| Memória | Seis categorias, partições por instalação/conta, snapshots, índices e retenção. |
| Gateway IA | Provedores configurados, credenciais protegidas, seleção por tarefa, regras de transmissão e custos. |
| Scheduler | Checkpoints duráveis, leases, limites, pausa/cancelamento, agendamentos autorizados. |

## Fluxo de uma tarefa

Pedido → normalizar escopo/orçamento → observar → resolver estratégia → executar primitiva autorizada → validar e cruzar → adaptar plano ou declarar limite → persistir evidência → apresentar resultado → eventualmente propor ferramenta. Revalidar sessão antes de cada operação sensível e após troca de página, retomada ou mudança de usuário. Falha de autorização não é motivo para fallback.

Primitivas candidatas: observe_page, inspect_element, find_elements, read_text, read_table, read_links, read_attributes, read_pagination, wait_for_element, navigate_read, interact_read, download_authorized, verify_data. Cliques, navegação, filtros e downloads só se classificados como não mutantes e autorizados; não expor click genérico, eval, fetch arbitrário, POST arbitrário ou shell ao runtime. GET não é garantia de leitura. Em caso de dúvida, bloquear.

## Comunicação e execução

Native Messaging é candidato oficial; manter adaptadores de navegador, versionamento e limites de mensagens, handshake de instalação e identidade do host, validação de envelopes e prevenção de replay. Avaliar canal para payloads grandes (fragmentação limitada e verificada). Host registrado não é sozinho uma prova de identidade de processo. Nenhum endpoint de rede aberto por padrão. Evitar dependência do ciclo de vida do service worker: estado durável no motor local.

Modelos não recebem credenciais nem controle direto da ponte; chamadas passam por política de dados e orçamento. Um modelo local executa via adaptador, não precisa estar embarcado na extensão.

## Layout proposto

```text
apps/{extension,local-engine,supervisor}/
packages/{agent-core,browser-bridge,perception,model-providers,
  memory,knowledge,tool-registry,tool-builder,tool-runtime,
  strategy-engine,validation,security,scheduler,evolution,contracts,ui}/
laboratory/{fixtures,experiments}/
tools/      # inicialmente sem ferramentas acadêmicas
tests/      # gates independentes
docs/adr/
scripts/
```

Criar diretórios quando necessários, não scaffolding vazio indiscriminado. Dados reais, memórias, Git evolutivo do usuário e backups ficam em diretórios de dados locais fora deste repositório. Não publicar automaticamente código ou dados gerados.

## Pendências técnicas bloqueantes

PoC de isolamento por SO (processo separado por si só não é sandbox), comunicação local, proteção de arquivos do supervisor e recuperação, distribuição/atualização da extensão manual, instalação do host, gestão de credenciais, hardware/modelo local. Se o isolamento não for comprovado, limitar execução a operações declarativas pré-implementadas. Não prometer autoatualização do pacote da extensão: componentes empacotados podem exigir reinstalação/reload controlado conforme navegador.
