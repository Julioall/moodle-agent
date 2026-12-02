# Moodle local para testes

Esta composição executa um Moodle descartável por projeto Docker, com banco PostgreSQL em rede privada e porta web vinculada a 127.0.0.1. Use apenas dados e contas sintéticos. Os volumes persistem entre reinícios. As imagens estão fixadas por digest.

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

Após os dois instaladores concluírem, prepare a conta de professor e o curso sintéticos. O script de preparação atua apenas no laboratório e a atividade de escrita pertence à preparação dos dados de teste.

```powershell
foreach ($series in '45', '51') {
    $container = "moodle-agent-lab$series-web-1"
    docker cp laboratory/moodle/seed-course.php "${container}:/tmp/seed-course.php"
    if ($LASTEXITCODE -ne 0) { throw "Falha ao copiar a fixture para $container" }
    docker exec $container php /tmp/seed-course.php
    if ($LASTEXITCODE -ne 0) { throw "Falha ao preparar a fixture em $container" }
}
npm.cmd run build
node scripts/verify-moodle-lab-dom.mjs (Join-Path $lab 'node_modules/playwright/index.mjs') 18045 18051 --teacher
```

Na variante `--teacher`, o verificador espera redirecionamento de **Meus cursos** para o login em um contexto sem sessão. Depois de autenticar a conta sintética, espera que o curso apareça e que sua página exiba o título esperado. A prova aplica o observador compilado ao DOM e compara identificador, título e idioma com a referência do cenário. A certificação de AC-05 requer também executar a capacidade de leitura pela ponte autorizada do produto nas duas versões.

Configuração inspirada no [ambiente Moodle Docker](https://github.com/moodlehq/moodle-docker). As versões de aplicação seguem o [catálogo de releases do Moodle](https://moodledev.io/general/releases).
