# Moodle Agent de laboratório para Windows

Este pacote local oferece o painel de diagnóstico da extensão, a revisão de propostas sintéticas e o host Native Messaging. Use um perfil Chromium descartável. O cenário de leitura Moodle permanece um teste separado do repositório.

## Instalação

1. Verifique o SHA-256 do ZIP com `Get-FileHash -Algorithm SHA256` e compare com o arquivo de hash gerado ao lado dele.
2. Extraia o ZIP para um diretório local. Preserve a disposição de `dist` e `scripts`.
3. Use Windows com .NET Runtime 10 e Chrome. A cópia do Node.js dentro do pacote foi usada no build local.
4. Em `chrome://extensions`, habilite o modo de desenvolvedor e selecione **Carregar sem compactação**. Aponte para `dist/extension`. Copie o ID da extensão.
5. No PowerShell 7, na raiz extraída, execute o comando abaixo substituindo `ID_DA_EXTENSAO`.

```powershell
./scripts/register-windows-probe.ps1 -Action Install -Browser Chrome -ExtensionId ID_DA_EXTENSAO
```

6. Abra o painel da extensão e selecione **Testar conexão**. O resultado esperado é **O motor local respondeu ao teste.**

Se o teste falhar, registre a mensagem do painel, a versão do navegador e de `dotnet --list-runtimes`, e confira se o ID usado no registro corresponde ao da extensão carregada. A chave fica em `HKCU\Software\Google\Chrome\NativeMessagingHosts\org.moodle_agent.transport_probe`.

## Remoção

Na raiz extraída, remova primeiro o registro do host, depois remova a extensão em `chrome://extensions`. A seguir, remova o diretório extraído e encerre o perfil descartável.

```powershell
./scripts/register-windows-probe.ps1 -Action Remove -Browser Chrome
```

## Escopo

O pacote foi preparado para uso local de laboratório, com dados sintéticos. Validação institucional, distribuição a terceiros, leitura direta de abas Moodle e ativação de ferramentas exigem seus próprios gates.
