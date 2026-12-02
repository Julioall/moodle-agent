# Estratégia de testes e qualidade

Decisão do responsável: começar com testes unitários e de integração. Laboratório evolutivo com simulações, HTML sanitizado e instalações Moodle multiversão também foi aprovado como direção; a certificação de leitura em duas versões exige teste operacional real em ambiente autorizado. Playwright/Docker e ferramentas equivalentes são propostas para essa evolução.

## Camadas

Os cenários exploratórios de professor e coordenação e seus resultados esperados estão na [validação da ideia](project-validation.md).

- Unitários: contratos, normalização, paginação, deduplicação, evidência, política, orçamento, resolução, versões e composição.
- Integração: extensão↔host↔supervisor↔runtime, persistência, falhas, sessão, cancelamento, validação de manifesto, importação, backup e rollback.
- Fixtures: páginas sintéticas/sanitizadas, variações de idioma/tema, carregamento tardio, tabela vazia, duplicação, ausência de total, filtro, login expirado, permissão negada, DOM mutável, arquivo malicioso.
- Operacionais: duas versões Moodle em ambiente de teste, papéis/permissões reais de teste, resultados comparados com referência. Nunca testar escrita em produção.
- Segurança: testes de [T01–T14](threat-model.md), especialmente escape, escrita, exfiltração, ataques por conteúdo, supervisor e revogação.
- Regressão e desempenho: baseline por estratégia/versão; latência, recursos, custo, concorrência e recuperação; metas numéricas após medições.

## Gates

G0: formato, links e consistência documental. G1: build e contratos. G2: unitários e integração. G3: política/isolamento e testes negativos independentes, dependências revisadas. G4: compatibilidade operacional e correção de dados. G5: aprovação quando exigida, artefato imutável, rollback testado e auditoria. Falha bloqueia ativação; não alterar teste para mascarar defeito. Testes independentes e política estão protegidos do componente candidato.

## Evidências

Cada execução registra commit, versões, ambiente, fixture, seed quando aplicável, comandos, resultados, contagem de aprovados/falhas/ignorados, métricas, hash e limitações. Não usar dados reais no Git. Não inventar aprovação por ausência de falha. Cobertura de linhas não comprova correção semântica.

## Perfil técnico da ferramenta

Precisão (contra referência), completude (quando total conhecido), confiabilidade (execuções válidas/total), velocidade (distribuição de latência), recursos (CPU/memória/rede), custo IA, compatibilidade (combinações testadas), manutenibilidade (dependências, complexidade, regressões), cobertura de testes e frequência de falhas. Registrar denominador e janela. Nenhum limiar numérico foi aprovado; estabelecer baseline e metas antes de certificação de desempenho.
