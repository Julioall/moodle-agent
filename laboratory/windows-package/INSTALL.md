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

## Diagnóstico

Se o painel informar que o teste falhou, execute o bloco abaixo na raiz extraída. Ele informa a revisão, a presença do registro e se todos os arquivos listados no pacote correspondem aos hashes esperados.

```powershell
$inventory = Get-Content -LiteralPath FILE-SHA256.json -Raw | ConvertFrom-Json
$mismatches = @(
    foreach ($entry in $inventory.files) {
        if (!(Test-Path -LiteralPath $entry.path -PathType Leaf) -or
            (Get-FileHash -LiteralPath $entry.path -Algorithm SHA256).Hash -ne $entry.sha256) {
            $entry.path
        }
    }
)
[pscustomobject]@{
    Revision = $inventory.revision
    ExtensionVersion = $inventory.extensionVersion
    HostRegistered = Test-Path 'HKCU:\Software\Google\Chrome\NativeMessagingHosts\org.moodle_agent.transport_probe'
    PackageFilesMatch = $mismatches.Count -eq 0
}
```

O resultado esperado depois da instalação é `HostRegistered = True` e `PackageFilesMatch = True`. Confira também se o ID informado ao instalar corresponde ao exibido para a extensão em `chrome://extensions`. Para relatar uma falha, compartilhe a saída do bloco, a versão do Chrome, a saída de `dotnet --list-runtimes` com caminhos locais ocultados e a mensagem do painel. Use um perfil descartável e mantenha credenciais, URLs institucionais e capturas de páginas Moodle fora do relato.

## Remoção

Na raiz extraída, remova primeiro o registro do host, depois remova a extensão em `chrome://extensions`. A seguir, remova o diretório extraído e encerre o perfil descartável.

```powershell
./scripts/register-windows-probe.ps1 -Action Remove -Browser Chrome
```

## Escopo

O pacote foi preparado para uso local de laboratório, com dados sintéticos. Validação institucional, distribuição a terceiros, leitura direta de abas Moodle e ativação de ferramentas exigem seus próprios gates.
