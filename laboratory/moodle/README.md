# Moodle local para testes

Esta composição executa um Moodle descartável por projeto Docker, com banco PostgreSQL em rede privada e porta web vinculada a 127.0.0.1. Use apenas dados e contas sintéticos. Os volumes persistem entre reinícios. As imagens estão fixadas por digest.

A porta do PHP dentro do contêiner deve coincidir com a porta publicada e com a de `wwwroot`. O Moodle compara a porta configurada com `SERVER_PORT`; portas distintas causaram redirecionamento repetido para o login no Moodle 5.1.9. Para aplicar a configuração corrigida a um laboratório já instalado, execute novamente `up -d --wait` com as mesmas variáveis e o mesmo nome de projeto. Isso recria o contêiner web quando necessário e preserva os volumes.

| Série | Tag Moodle | Commit | Projeto | Porta | Raiz HTTP |
|---|---|---|---|---|---|
| 4.5 | v4.5.16 | `69ef83ad2948db19595106671f03a1429679c870` | moodle-agent-lab45 | 18045 | `.` |
| 5.1 | v5.1.9 | `939b25ee6be4117f01a0d02e280a3cfa8270a1d9` | moodle-agent-lab51 | 18051 | `public` |

Do diretório do repositório, no PowerShell, selecione uma linha da tabela e ajuste os valores abaixo. Use um caminho curto para evitar nomes longos no checkout Windows. Aguarde o clone terminar com sucesso antes de iniciar os contêineres.

```powershell
$moodleLabTag = 'v4.5.16'
$moodleLabProject = 'moodle-agent-lab45'
$env:MOODLE_LAB_PORT = '18045'
$env:MOODLE_LAB_DOCROOT = '.'
$env:MOODLE_LAB_SOURCE = Join-Path $env:LOCALAPPDATA "Temp/$moodleLabProject"
git -c core.longpaths=true clone --depth 1 --branch $moodleLabTag https://github.com/moodle/moodle.git $env:MOODLE_LAB_SOURCE
# Continue somente após o clone terminar com código 0.
$composeLab = @('compose', '-f', 'laboratory/moodle/compose.yaml', '-p', $moodleLabProject)
docker @composeLab up -d --wait
docker @composeLab exec -T -u root web chown www-data:www-data /var/moodledata
docker @composeLab exec -T web php -d max_input_vars=5000 admin/cli/install.php --non-interactive --agree-license "--wwwroot=http://127.0.0.1:$env:MOODLE_LAB_PORT" --dataroot=/var/moodledata --dbtype=pgsql --dbhost=db --dbname=moodle --dbuser=moodle --dbpass=synthetic-lab-db '--fullname=Moodle Agent Laboratory' --shortname=Lab --adminpass='SyntheticLab!2026' --adminemail=admin@example.invalid
```

Instale uma vez por projeto e use `docker @composeLab stop` para parar os serviços preservando os volumes. Use `docker @composeLab down` para remover os contêineres e a rede do projeto, preservando os volumes. Uma nova instalação exige um checkout e banco novos.

Com o Playwright preparado conforme a [prova de transporte](../../docs/transport-probe.md), execute `node scripts/verify-moodle-lab-dom.mjs (Join-Path $lab 'node_modules/playwright/index.mjs') 18045 18051`. O navegador verifica a página de login e seu DOM em cada porta informada. A coleta de laboratório limita as requisições ao loopback e usa apenas estrutura, idioma e marcadores de página. Os resultados descrevem o DOM público de login, com coleta autenticada e AC-05 ainda pendentes.

### Cenário autenticado

O script a seguir aguarda os processos de instalação existentes, verifica se o Moodle ainda requer atualização, prepara o curso e duas contas de professor sintéticas e executa o verificador. A escrita pertence à preparação dos dados de teste no laboratório.

```powershell
npm.cmd run build
./scripts/verify-moodle-lab.ps1 -PlaywrightPath (Join-Path $lab 'node_modules/playwright/index.mjs')
```

Na variante `--teacher`, o verificador espera redirecionamento de **Meus cursos** para o login em um contexto sem sessão. Depois de autenticar a conta sintética, espera que o curso apareça e que sua página exiba o título esperado. A prova aplica o observador compilado ao DOM e compara identificador, título e idioma com a referência do cenário. Em seguida, oculta o título somente no DOM da aba descartável e espera degradação. Limpa os cookies desse contexto, revisita a página autorizada e verifica que o redirecionamento ao login sinaliza sessão indisponível. A certificação de AC-05 também requer executar a capacidade de leitura pela ponte autorizada do produto nas duas versões.

Depois de preparar as fixtures completas, use as referências dos bancos sintéticos para executar o cenário integrado com troca de conta, curso oculto e navegação de seção.

```powershell
foreach ($series in '45', '51') {
    foreach ($reference in @(@('ACCOUNT','ma-lab-teacher'), @('ALTERNATE','ma-lab-alternate'))) {
        $kind, $username = $reference
        $id = docker exec "moodle-agent-lab$series-db-1" psql -U moodle -d moodle -Atc "select id from mdl_user where username='$username' and deleted=0"
        if ($LASTEXITCODE -ne 0 -or $id -notmatch '^[1-9][0-9]*$') { throw 'Referência sintética inválida' }
        Set-Item -Path "Env:MOODLE_LAB_${kind}_180$series" -Value $id
    }
    $denied = docker exec "moodle-agent-lab$series-db-1" psql -U moodle -d moodle -Atc "select id from mdl_course where shortname='MA-LAB-DENIED' and visible=0"
    if ($LASTEXITCODE -ne 0 -or $denied -isnot [string] -or $denied -notmatch '^[1-9][0-9]*$') {
        throw 'Referência sintética do curso oculto inválida'
    }
    Set-Item -Path "Env:MOODLE_LAB_DENIED_180$series" -Value $denied
}
$env:MOODLE_LAB_SECTIONS = '1'
$env:MOODLE_LAB_SECTION_NAVIGATION = '1'
node scripts/verify-windows-browser-probe.mjs (Join-Path $lab 'node_modules/playwright/index.mjs') --moodle
```

O cenário confirma que a segunda conta acessa o mesmo curso, mas seu ID diverge da referência original. O verificador encerra a tentativa da conta alternativa sem enviar evidência dessa conta ao host.

O cenário completo passou em Moodle 4.5.16 e 5.1.9 com Chromium 159.0.8154.6. Em ambas as versões, o verificador confirmou a troca de conta, a substituição do documento, a origem e o destino da navegação de seção, a negativa de acesso e a detecção de sessão ausente. O Playwright mediou o acesso ao DOM e o host recebeu os envelopes pela extensão via Native Messaging.

Com `MOODLE_LAB_SECTIONS=1`, o verificador também marca temporariamente a região principal da página autenticada com `aria-busy="true"`. Nas duas versões, o observador devolveu somente `degraded` durante essa alteração local. O cenário confirma a reação ao marcador em um DOM Moodle real. A presença desse marcador em fluxos assíncronos nativos depende de verificação própria.

O cenário também recarrega a página do curso na mesma URL e confirma que a identidade do documento mudou. A checagem de perfil, quando habilitada, abre uma aba temporária no mesmo contexto autenticado e fecha essa aba após a observação. O teste usa CDP somente no verificador Chromium.

Para incluir a negativa de acesso, obtenha no banco sintético o ID do curso oculto `MA-LAB-DENIED` criado pela fixture. Defina `MOODLE_LAB_DENIED_18045` e `MOODLE_LAB_DENIED_18051` com os IDs dos respectivos bancos e execute o verificador com `--teacher` ou o verificador Windows com `--moodle`. O teste espera o aviso de indisponibilidade do Moodle em inglês. A conta sintética carece de matrícula nesse curso. O observador retorna apenas `forbidden` e o host confirma esse estado sem receber título ou seções do curso recusado.

Para verificar a navegação entre páginas, prepare a fixture atualizada no formato de uma seção por página, defina `MOODLE_LAB_SECTION_NAVIGATION=1` e execute o cenário autenticado. O verificador identifica a seção 1 na página do curso, exige um único link visível para a rota exata dessa seção e confirma o título **Synthetic Workshop** no destino. Em seguida, retorna à URL original e registra `sectionNavigationVerified`. Links para outra origem ou outro ID, com parâmetros adicionais ou sem correspondência com a seção observada são recusados pelo resolvedor.

Configuração inspirada no [ambiente Moodle Docker](https://github.com/moodlehq/moodle-docker). As versões de aplicação seguem o [catálogo de releases do Moodle](https://moodledev.io/general/releases).
