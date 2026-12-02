# Prova de transporte local

O processo de laboratório recebe um quadro no stdin e emite uma resposta no stdout. O cabeçalho é um inteiro sem sinal de 32 bits na ordem de bytes nativa, seguido pelo JSON em UTF-8. O comprimento conta bytes. O limite de laboratório é 64 KiB por quadro em ambos os sentidos. A escolha segue o formato do [Native Messaging do Chrome](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging#native-messaging-protocol), com um limite menor que os do navegador.

| Direção | Envelope v1 |
|---|---|
| Requisição | `{"version":1,"type":"transport.probe"}` |
| Resposta | `{"version":1,"type":"transport.ready"}` |

A prova encerra após a primeira resposta. EOF sem quadro encerra normalmente. Cabeçalho ou corpo incompleto, comprimento inválido, UTF-8 ou JSON inválido e envelope incompatível fazem o processo retornar código 1 e emitir uma mensagem fixa no stderr. O teste integra um subprocesso real e constrói os quadros de entrada independentemente do codificador.

Execute `npm ci --ignore-scripts` e `npm test`. O build disponibiliza a prova em `dist/local-engine/transport-probe.js`. A reversão do commit remove o contrato experimental e seus testes. A prova é efêmera e roda sem instalação, registro de host ou migração.

O round-trip verifica enquadramento e contrato sintético. Identidade do host, autenticação do canal, prevenção de replay, encerramento pelo navegador e registro no Windows exigem a integração real. O protocolo sintético não transporta dados Moodle e não constitui evidência de autorização.

## Painel de diagnóstico

O build empacota a extensão Manifest V3 em `dist/extension`. No Chromium, use **Carregar sem compactação** em `chrome://extensions` com o modo de desenvolvedor ativo. Fixe a extensão na barra e selecione o ícone para abrir o painel lateral. O botão **Testar conexão** envia a requisição sintética ao host `org.moodle_agent.transport_probe` e aguarda até cinco segundos. Em um perfil sem esse host, o painel deve informar que o teste falhou. Desinstale a extensão pela mesma página ao encerrar o teste.

O pacote solicita somente `nativeMessaging` e `sidePanel`. O teste automatizado do painel simula a API do navegador para verificar resposta válida, versão incompatível, desconexão e liberação dos ouvintes.

## Lançador Windows

Após `npm run build`, execute `./scripts/build-windows-probe.ps1` com o SDK .NET 10 e Node.js 24. O pacote usa o runtime .NET 10 da máquina e inclui uma cópia local do Node.js. O executável em `dist/windows-probe` encaminha os bytes para a prova TypeScript em `dist/local-engine`. Preserve essa disposição dos diretórios.

Para configurar o Chrome, execute `./scripts/register-windows-probe.ps1 -Action Install -Browser Chrome -ExtensionId ID`, usando o ID da extensão de laboratório mostrado no navegador. O registro fica no usuário atual e a origem autorizada é exata. Remova o registro com `./scripts/register-windows-probe.ps1 -Action Remove -Browser Chrome`. O script recusa substituir ou remover um registro que aponte para outro manifesto. Remova o registro antes de mover o diretório. O seletor `Edge` usa a chave correspondente do Edge e ainda requer verificação.

Foi observado um round-trip pelo executável com stdin aberto e a criação e remoção da chave Chrome com ID sintético. O navegador ainda precisa demonstrar que inicia esse executável e entrega a resposta ao painel.
