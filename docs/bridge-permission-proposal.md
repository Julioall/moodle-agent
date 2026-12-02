# Proposta de leitura direta da aba Moodle

**Estado:** proposta técnica para revisão. **Base:** `6b4a31f`, extensão Chromium de laboratório 0.1.0. Requisitos afetados: C01, C03, C06, RF-01, RF-02 e RF-12. Evidência relacionada: AC-01, AC-05 e AC-14.

O teste em Moodle 4.5.16 e 5.1.9 observou o curso e enviou a evidência pelo host registrado. O Playwright fez a transferência entre a aba Moodle e o painel. Para validar o caminho nativo do produto, a extensão precisa ler diretamente a aba selecionada pelo professor de laboratório.

## Alteração proposta

O candidato deve usar a concessão temporária de `activeTab` após clique explícito na ação da extensão e `scripting` para executar um observador empacotado no frame principal. A abertura do painel pode usar a mesma ação, mas a captura só deve prosseguir quando a aba e o contexto tiverem sido confirmados. A autorização do navegador cobre a origem da aba invocada. O broker ainda deve restringir origem, rota, documento e tarefa. [Permissão activeTab](https://developer.chrome.com/docs/extensions/develop/concepts/activeTab) · [API scripting](https://developer.chrome.com/docs/extensions/reference/api/scripting).

Proposta de diff de permissões para o manifesto de laboratório:

```diff
-  "permissions": ["nativeMessaging", "sidePanel"],
+  "permissions": ["nativeMessaging", "sidePanel", "activeTab", "scripting"],
```

O experimento se limita a `http://127.0.0.1:18045` e `http://127.0.0.1:18051`, na rota de curso já reconhecida pelo contrato. O conjunto de permissões propostas não inclui concessões persistentes de host. A chamada usa arquivo empacotado no mundo isolado, captura apenas ID do curso, título, idioma e status, e envia a evidência pelo host de laboratório.

## Fronteiras a verificar

- Autorizar uma tentativa por ação explícita na aba. Vincular a solicitação à origem, ao ID da aba e ao documento da operação. Revalidar a URL e o documento antes de encaminhar a resposta. Descartar o resultado se houver navegação, encerramento ou troca da aba.
- Revalidar a conta de laboratório com um identificador observado no próprio contexto, confirmado antes e depois da captura. O título do curso ou um indicador genérico de login não comprova identidade. Se não houver evidência suficiente da conta, retornar estado desconhecido e encerrar.
- Manter o script empacotado sem clique, submissão, navegação, requisição de rede ou leitura de cookie. Tratar texto e atributos do DOM como dados, sem executar conteúdo vindo da página, do modelo ou de uma proposta.
- Manter o host com o contrato v1 de laboratório. O aceite de envelope pelo host comprova forma e consistência interna. As autorizações efetivas e validação de identidade dependem dos gates da ponte e do supervisor.

O risco principal é que `activeTab` concede acesso temporário à origem selecionada, inclusive a uma página que a operação não deveria ler. A checagem de origem e rota precisa acontecer antes da coleta, e o observador precisa revalidar o documento em que executa. Erros de contexto devem encerrar a tentativa. Uma permissão persistente de host simplificaria a instrumentação, mas duraria além da tarefa. Manter Playwright preserva o laboratório já verificado, mas não demonstra a captura pela extensão.

## Evidência exigida antes de habilitar

| Cenário | Resultado esperado |
|---|---|
| Conta sintética esperada, curso permitido, ação explícita nas duas versões | Host confirma a observação da aba real. ID, título e idioma coincidem com a referência. |
| Aba fora do loopback, porta distinta ou query adicional | Nenhum observador executado na origem ou rota recusada e nenhuma evidência enviada. |
| Troca de documento ou aba durante a tentativa | Evidência descartada, inclusive se a nova página estiver na mesma origem. |
| Sessão ausente, trocada ou identidade indeterminada | Estado correspondente sinalizado sem dados de curso. |
| Título ausente, oculto ou ambíguo | Degradação sinalizada, sem título incorreto. |
| Clique repetido, encerramento ou revogação | Nenhuma repetição ou continuação em segundo plano. |
| Teste de reversão | Reinstalação do pacote de diagnóstico, remoção da concessão temporária ao encerrar a aba, conexão de diagnóstico preservada. |

O candidato deve ser distribuído como pacote experimental, com o diff completo, hash do pacote e do manifesto, resultados e instruções de reversão. A proposta acima descreve a alteração de política e o diff previsto do manifesto. A decisão humana de habilitação deve referenciar o candidato exato conforme C06. O checkout atual mantém o pacote de diagnóstico validado. O experimento não autoriza origens institucionais nem altera os critérios de certificação.

## Validação do sinal de conta

A hipótese inicial era obter o ID do link oficial de perfil no menu da conta. O teste no Boost mostrou que o menu padrão oferece um link para o próprio perfil sem parâmetro de ID. O adaptador registra `unknown` quando o DOM não permite observar uma identidade estável. A descoberta desse limite impede que a mera presença do link seja usada como autorização. Um vínculo de conta para o candidato ainda precisa de uma estratégia com evidência própria e custo de navegação explícito, dentro do escopo aprovado.

O laboratório confirmou uma alternativa em Moodle 4.5.16 e 5.1.9. Ao visitar a página de próprio perfil na rota exata `/user/profile.php`, o observador encontrou o identificador em um marcador oficial do perfil. O teste só leu o atributo do link e nunca visitou a rota de edição. O Playwright verificou a conta antes e depois da leitura, comparando o ID com uma referência da fixture obtida separadamente. No desenho original, o observador só visitaria a rota do curso. Incluir a página de perfil exige revisar o escopo do candidato e aprovar explicitamente essa leitura adicional ou encontrar um sinal equivalente na aba original.

O teste de troca de conta deve usar duas contas sintéticas com acesso ao mesmo curso. Isso exercita a distinção entre a autorização da conta e a disponibilidade da página. Uma observação do curso com a conta alternativa precisa ser descartada mesmo que o título e o ID do curso ainda coincidam.

O laboratório separa a checagem de perfil em uma aba temporária no mesmo contexto autenticado, de modo que a aba do curso conserve seu documento durante a coleta. O verificador lê a identidade do frame principal e da carga por CDP, antes e depois da observação. Uma recarga na mesma URL permite testar a troca de documento sem mudança de origem, URL ou frame. Essa instrumentação pertence ao Playwright. O candidato da extensão precisa demonstrar um mecanismo equivalente e definir a autorização da aba de perfil, pois a concessão temporária da aba do curso não se transfere para uma nova aba. [Protocolo DevTools, Page.getFrameTree](https://chromedevtools.github.io/devtools-protocol/tot/Page/#method-getFrameTree).

## Decisões para a revisão de segurança

O [ensaio completo de laboratório](../laboratory/moodle/README.md) confirmou as negativas após troca de conta ou recarga do documento, em ambas as versões. O host também rejeitou a reutilização de um desafio em outra conexão. Cada teste cobre uma camada diferente. O desafio comprova continuidade do canal local durante a troca de mensagens. O perfil e a identidade do documento foram verificados pelo Playwright.

1. **Escopo da autorização.** Revisar primeiro a concessão temporária para a aba de curso no loopback. A leitura do perfil em outra aba exige decisão separada sobre a rota, a concessão dessa aba e a associação entre os dois contextos. A captura de curso deve permanecer indisponível se a identidade da conta não puder ser demonstrada dentro do escopo autorizado.
2. **Continuidade do documento.** Exigir evidência de que o broker compara a identidade retornada pelo navegador com o documento da operação, inclusive em recarga na mesma URL. Incluir revogação durante a coleta e atraso da resposta do host. O candidato deve descartar o resultado após qualquer invalidação da tentativa.
3. **Evidência de ausência de coleta.** Nos cenários recusados, verificar separadamente se houve execução do observador e se houve envio ao host. Uma mensagem de falha no painel, sozinha, é insuficiente para demonstrar ambas as propriedades.
4. **Habilitação e reversão.** Registrar a revisão exata do manifesto, os hashes do candidato e do pacote anterior, os testes executados e a decisão humana vinculada ao candidato. Repetir o ensaio de conexão e remoção de registro após a reversão.
