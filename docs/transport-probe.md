# Prova de transporte local

O processo de laboratório recebe um quadro no stdin e emite uma resposta no stdout. O cabeçalho é um inteiro sem sinal de 32 bits na ordem de bytes nativa, seguido pelo JSON em UTF-8. O comprimento conta bytes. O limite de laboratório é 64 KiB por quadro em ambos os sentidos. A escolha segue o formato do [Native Messaging do Chrome](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging#native-messaging-protocol), com um limite menor que os do navegador.

| Direção | Envelope v1 |
|---|---|
| Requisição | `{"version":1,"type":"transport.probe"}` |
| Resposta | `{"version":1,"type":"transport.ready"}` |

A prova encerra após a primeira resposta. EOF sem quadro encerra normalmente. Cabeçalho ou corpo incompleto, comprimento inválido, UTF-8 ou JSON inválido e envelope incompatível fazem o processo retornar código 1 e emitir uma mensagem fixa no stderr. O teste integra um subprocesso real e constrói os quadros de entrada independentemente do codificador.

Execute `npm ci --ignore-scripts` e `npm test`. O build disponibiliza a prova em `dist/local-engine/transport-probe.js`. A reversão do commit remove o contrato experimental e seus testes. A prova é efêmera e roda sem instalação, registro de host ou migração.

O round-trip verifica enquadramento e contrato sintético. Identidade do host, autenticação do canal, prevenção de replay, encerramento pelo navegador e registro no Windows exigem a integração real. O protocolo sintético não transporta dados Moodle e não constitui evidência de autorização.
