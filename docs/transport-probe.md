# Prova de transporte local

O processo de laboratório recebe um quadro no stdin e emite uma resposta no stdout. O cabeçalho é um inteiro sem sinal de 32 bits na ordem de bytes nativa, seguido pelo JSON em UTF-8. O comprimento conta bytes. O limite de laboratório é 64 KiB por quadro em ambos os sentidos. A escolha segue o formato do [Native Messaging do Chrome](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging#native-messaging-protocol), com um limite menor que os do navegador.

| Direção | Envelope v1 |
|---|---|
| Requisição | `{"version":1,"type":"transport.probe"}` |
| Resposta | `{"version":1,"type":"transport.ready"}` |

A prova encerra após a primeira resposta. EOF sem quadro encerra normalmente. Cabeçalho ou corpo incompleto, comprimento inválido, UTF-8 ou JSON inválido e envelope incompatível fazem o processo retornar código 1 e emitir uma mensagem fixa no stderr. O teste integra um subprocesso real e constrói os quadros de entrada independentemente do codificador.

Execute `npm ci --ignore-scripts` e `npm test`. O build disponibiliza a prova em `dist/local-engine/transport-probe.js`. A reversão do commit remove o contrato experimental e seus testes. A prova é efêmera e roda sem instalação, registro de host ou migração.

O round-trip verifica o enquadramento e o contrato sintético. A integração Windows verifica a inicialização e o encerramento do canal registrado em Chromium. A autenticação do processo e a autorização de acesso ao Moodle exigem validação própria.

Uma conexão de laboratório pode enviar `transport.session.open` v1 para receber `transport.session.challenge` com um desafio aleatório de 128 bits. O cliente tem cinco segundos para enviar `transport.session.verify` v1 com o valor recebido na mesma conexão. O host responde com `transport.session.verified` e encerra após o aceite. O teste em Chromium verificou o aceite e a rejeição do desafio anterior em uma segunda conexão. A evidência cobre a continuidade da conexão e a rejeição dessa repetição. A prova usa envelopes sintéticos sem dados Moodle.

## Painel de diagnóstico

A suíte de subprocesso verifica também a rejeição de resposta sem sessão, o fechamento da entrada antes da confirmação e a expiração do desafio com a entrada ainda aberta. Nos três casos, o host termina com código de erro sem enviar confirmação.

O build empacota a extensão Manifest V3 em `dist/extension`. No Chromium, use **Carregar sem compactação** em `chrome://extensions` com o modo de desenvolvedor ativo. Fixe a extensão na barra e selecione o ícone para abrir o painel lateral. O botão **Testar conexão** envia a requisição sintética ao host `org.moodle_agent.transport_probe` e aguarda até cinco segundos. Em um perfil sem esse host, o painel deve informar que o teste falhou. Desinstale a extensão pela mesma página ao encerrar o teste.

O pacote solicita somente `nativeMessaging` e `sidePanel`. O teste automatizado do painel simula a API do navegador para verificar resposta válida, versão incompatível, desconexão e liberação dos ouvintes.

## Lançador Windows

Após `npm run build`, execute `./scripts/build-windows-probe.ps1` com o SDK .NET 10 e Node.js 24. O pacote usa o runtime .NET 10 da máquina e inclui uma cópia local do Node.js. O executável em `dist/windows-probe` encaminha os bytes para a prova TypeScript em `dist/local-engine`. Preserve essa disposição dos diretórios.

Para configurar o Chrome, execute `./scripts/register-windows-probe.ps1 -Action Install -Browser Chrome -ExtensionId ID`, usando o ID da extensão de laboratório mostrado no navegador. O registro fica no usuário atual e a origem autorizada é exata. Remova o registro com `./scripts/register-windows-probe.ps1 -Action Remove -Browser Chrome`. O script recusa substituir ou remover um registro que aponte para outro manifesto. Remova o registro antes de mover o diretório. O seletor `Edge` usa a chave correspondente do Edge e ainda requer verificação.

O Chrome for Testing 159.0.8154.6 em Windows iniciou o host registrado e o documento do painel mostrou a resposta. Após remover o registro e reiniciar o navegador com o mesmo perfil de teste, o painel informou falha. O teste abre o documento da extensão diretamente e verifica seu botão e texto de status. A abertura do painel pelo ícone da barra, o Edge e políticas institucionais ainda precisam de validação.

Para reproduzir a integração, com a extensão e o lançador já compilados, use PowerShell 7:

```powershell
$lab = Join-Path (Get-Location) 'build/transport-browser-test'
npm.cmd install --prefix $lab --ignore-scripts playwright@1.65.2
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $lab 'browsers'
node (Join-Path $lab 'node_modules/playwright/cli.js') install chromium --no-shell
node scripts/verify-windows-browser-probe.mjs (Join-Path $lab 'node_modules/playwright/index.mjs')
```

O teste requer que a chave Chrome do host de laboratório esteja livre. Ele cria um perfil descartável e remove a chave temporária e o perfil no encerramento.

Acrescente `--edge` ao comando Node para testar o Microsoft Edge instalado. As chaves de laboratório de Edge e Chrome precisam estar livres para que o teste possa verificar a ausência do host após a remoção sem recorrer ao registro do Chrome. O Edge 158 passou na conexão, na validação do envelope sintético, na rejeição de repetição do desafio, na desconexão e na revisão de propostas no documento do painel. A abertura pela barra do navegador permanece pendente.

Com `--edge --moodle` e `MOODLE_LAB_SECTIONS=1`, Edge 158.0.4370.45 também passou em Moodle 4.5.16 e 5.1.9. O cenário confirmou a submissão de observações de curso e seção, a rejeição de seções duplicadas e a preservação do estado degradado pelo host. O acesso à aba Moodle continuou mediado pelo Playwright.

## Evidência de curso no laboratório Moodle

O verificador autenticado do laboratório repassa a observação compilada ao subprocesso `course-evidence-probe` com o mesmo enquadramento binário. O envelope v1 `lab.course-evidence` contém `sourceUrl` e `observation`. Aceita apenas a rota exata de curso nas portas 18045 e 18051 do loopback. O ID observado deve corresponder ao ID da URL. Estados desconhecido, degradado e indisponível aceitam somente o campo de status. A resposta confirma apenas o status aceito. Campos extras e tipos de comando desconhecidos recebem rejeição sem eco do conteúdo.

O verificador do Moodle lança diretamente o subprocesso de evidência. O host registrado do Chromium também aceita o mesmo envelope, pela mesma função de validação. O teste de Native Messaging enviou um envelope sintético a partir do documento da extensão, confirmou o status recebido e verificou que o host rejeitou a rota com um parâmetro adicional. O host valida a forma, o escopo sintético e a consistência interna do envelope. A identidade da conta, a autorização da aba e a vigência da sessão continuam dependendo da ponte e do supervisor protegidos.

Com as duas instalações e fixtures do [laboratório Moodle](../laboratory/moodle/README.md) já prontas, acrescente `--moodle` ao comando do verificador Windows. A opção executa o mesmo cenário autenticado nas portas 18045 e 18051 com a extensão carregada no perfil descartável. O Playwright medeia a transferência da observação da aba Moodle para o documento da extensão, que chama o host registrado por Native Messaging. A extensão continua sem acesso às abas Moodle pelo manifesto.

Com `MOODLE_LAB_SECTIONS=1`, o verificador envia também `lab.course-sections` v1. O motor limita a lista a 100 seções, confirma o ID do curso contra a URL de laboratório, exige identificadores e números únicos e devolve somente a contagem aceita. Moodle 4.5.16 e 5.1.9 passaram no cenário integrado via Native Messaging. O mesmo teste enviou uma entrada duplicada e confirmou a rejeição nas duas versões. O aceite comprova a validação do envelope, com a captura ainda mediada pelo Playwright.

O estado `forbidden` é aceito também no envelope v1 de observação de curso. O observador reconhece o aviso visível de curso oculto no Boost em inglês, na URL exata esperada e sem seções na página. A mensagem contém somente o status e a referência da rota sintética solicitada. Idiomas e apresentações diferentes exigem evidência própria.

## Pacote local de diagnóstico

O ZIP `203806eb` passou na conferência do SHA-256 externo e dos hashes do inventário extraído. O ensaio com `--bundle` registrou o host a partir do próprio diretório extraído e confirmou conexão e desconexão após remoção, em Edge 158.0.4370.45 e Chrome for Testing 159.0.8154.6.

O ensaio de recuperação também passou com o pacote `655dbc22` como candidato e `0950c8f4` como versão anterior. O painel confirmou a conexão no candidato íntegro, sinalizou a falha após a retirada do módulo de transporte na cópia descartável e voltou a confirmar a conexão com a versão anterior. Após cada remoção do registro de teste, o painel sinalizou a ausência do host.

Em um checkout limpo no Windows, execute `npm ci --ignore-scripts`, `npm run build`, `./scripts/build-windows-probe.ps1` e `./scripts/package-windows-lab.ps1`. O empacotador gera em `artifacts/` um ZIP com a extensão, o host Windows, seu runtime Node local e o guia de instalação e remoção. Usa uma lista explícita de entradas e exclui manifestações de registro geradas, perfis, dados de laboratório e logs. O manifesto interno registra o commit e os hashes dos arquivos, e o arquivo externo registra o hash do ZIP. Esse pacote é para uso local de laboratório. Distribuição a terceiros segue P09.

O ensaio `scripts/verify-windows-lab-rollback.ps1` recebe `-PlaywrightPath`, `-PreviousZip` e `-CandidateZip`. Verifica o SHA-256 dos ZIPs, extrai em diretórios descartáveis e testa o candidato em Chromium. Depois de simular a ausência do módulo de transporte na cópia descartável, confirma a falha no painel e restaura a conexão pelo pacote anterior. As revisões verificadas foram `0950c8f4` e `3bc14aed`, com Chromium 159.0.8154.6. Cada etapa verificou também a desconexão após remover o registro temporário. A prova cobre o pacote de diagnóstico e não restaura estado de ferramentas ou do supervisor.
