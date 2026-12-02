# Referências técnicas

Consultadas ou identificadas como fontes oficiais de referência em 2026-12-01. A implementação deve fixar versão/tag e confirmar condições atuais antes de depender de APIs. Não são prova de compatibilidade do Moodle Agent.

- [Moodle Developer Resources](https://moodledev.io/) e [releases](https://moodledev.io/general/releases): versões, práticas e calendário.
- [Código-fonte Moodle](https://github.com/moodle/moodle), [5.1](https://github.com/moodle/moodle/tree/MOODLE_501_STABLE) e [4.5](https://github.com/moodle/moodle/tree/MOODLE_405_STABLE): padrões reais e diferenças, não licença automática para reutilização indiscriminada.
- [Behat](https://moodledev.io/general/development/tools/behat) e [escrita de testes](https://moodledev.io/general/development/tools/behat/writing): cenários e seletores; temas podem alterar seletores.
- [Chrome Native Messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging): comunicação com aplicações locais, permissões, manifests e limites.
- [Chrome segurança Manifest V3](https://developer.chrome.com/docs/extensions/develop/migrate/improve-security): restrições de execução dinâmica e código remoto.
- [MDN Native Messaging](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/Native_messaging): diferenças entre navegadores.
- [Microsoft Edge Native Messaging](https://learn.microsoft.com/en-us/microsoft-edge/extensions/developer-guide/native-messaging): integração com host.
- [Node.js VM](https://nodejs.org/api/vm.html): o módulo não é mecanismo de segurança; exige isolamento independente.
- [LGPD, texto oficial](https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm): referência legal a avaliar institucionalmente; não certifica conformidade.

Referências conceituais internas à discussão: projeto anterior Julioall/moodle (descoberta por capacidades, sem dependência) e extensão SENAI (menu orbital). Não incluir arquivos, segredos ou código proprietário desses projetos neste repositório sem autorização.
