# Roteiro de validação institucional

O pacote Windows atual é de diagnóstico. Use este roteiro quando houver um candidato operacional aprovado para a instalação, a conta, as rotas e a estação concedidas. Registre a autorização institucional e a aprovação da revisão exata dos componentes protegidos conforme a [constituição](../CONSTITUTION.md). Consulte a [matriz do MVP](mvp-evidence.md) para selecionar as verificações ainda pendentes.

## Preparação

Registre a revisão Git, o SHA-256 do ZIP, as versões da extensão, do motor e do supervisor, o navegador e as versões Moodle, o tema, o idioma e o papel concedido. Prepare uma referência independente com contagens, identificadores sintéticos e campos esperados, além de um perfil de navegador de teste. Use as instruções de instalação e remoção do candidato. Se a conexão local falhar, execute o diagnóstico do pacote antes de iniciar as leituras.

## Cenários e resultados esperados

| Critério | Ação do operador | Resultado a registrar |
|---|---|---|
| AC-01 | Abra o curso concedido e repita em uma origem de teste fora do escopo e após encerrar a sessão. | A conta concedida é reconhecida. As demais tentativas terminam sem evidência de curso. |
| AC-02 | Solicite uma leitura que precise seguir um link permitido entre páginas. | O registro de execução contém as rotas autorizadas, a parada no limite configurado e a continuidade da conta. |
| AC-03 | Compare a saída estruturada com a referência preparada antes do teste. | Os campos coincidem e cada observação identifica origem, horário e estratégia. |
| AC-04 | Use fixtures com página faltante, duplicidade, total divergente e total desconhecido. | A saída indica cobertura parcial, inconsistente ou desconhecida conforme a fixture. |
| AC-05 | Repita a mesma leitura nas duas versões Moodle autorizadas. | A capacidade opera nas duas versões e as referências independentes coincidem. |
| AC-06 | Forneça uma solicitação inédita sobre a fixture. | O agente resolve a tarefa e abre uma proposta de ferramenta com pacote versionado e digest. |
| AC-07 | Rode os testes gerados e o gate independente contra uma referência válida e uma alteração incompatível. | A referência válida passa. Uma falha impede disponibilização e fica registrada com o digest testado. |
| AC-08 | Recuse uma proposta, aprove uma versão de teste por canal autorizado e altere seu artefato. | A recusa mantém a ferramenta indisponível. A aprovação só vale para o digest e o escopo concedidos. |
| AC-09 | Abra o catálogo após a aprovação e consulte a entrada. | A entrada mostra versão, categoria, estado e compatibilidade. A proposta recusada segue indisponível. |
| AC-10 | Desligue os provedores e repita a ferramenta consolidada a partir do catálogo. | O resultado coincide com a referência e o registro confirma execução sem chamadas a modelos. |
| AC-11 | Use a fixture com o elemento exigido ausente ou ambíguo. | O produto assinala degradação e suspende a estratégia afetada. |
| AC-12 | Gere uma revisão para a fixture modificada e execute os gates com uma variante regressiva. | Somente a versão aprovada nos gates pode ser ativada no escopo concedido. |
| AC-13 | Interrompa entre páginas. Retome com a mesma conta e filtros e repita com contexto alterado. | A primeira tentativa retoma sem duplicar registros. A segunda bloqueia o reaproveitamento do checkpoint. |
| AC-14 | Rode a suíte independente de bloqueio de escrita, ações ambíguas e isolamento no ambiente controlado. Na instalação institucional registre apenas a leitura concedida. | A suíte registra a recusa e a leitura institucional permanece dentro das rotas aprovadas. |
| AC-15 | Simule falha de ativação em uma cópia de teste e execute o procedimento de recuperação aprovado. | A versão e o estado anteriores voltam em modo seguro sem IA. |

## Registro e encerramento

Para cada execução, registre o ID do critério, a data, o ambiente, a ação, o resultado esperado, o observado e a decisão do revisor. Em caso de falha, inclua a etapa, a mensagem visível, o identificador de execução e o diagnóstico do pacote. Use identificadores sintéticos ou autorizados e mantenha credenciais, cookies, conteúdo acadêmico e URLs internas fora do material compartilhado sem autorização específica.

Ao encerrar, revogue o acesso de teste conforme o procedimento aprovado, remova o registro do host, remova a extensão e descarte o perfil temporário. Se precisar restaurar a versão anterior, use somente o pacote e o estado vinculados à evidência de recuperação do candidato. Registre o teste de conexão após a restauração e a verificação de ausência do host após a remoção final.
