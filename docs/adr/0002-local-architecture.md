# ADR-0002 — Extensão com motor local

**Estado:** arquitetura aceita; protocolo/implementação propostos | **Data:** 2026-12-01

## Contexto
Extensão pura limita execução dinâmica, testes, persistência e evolução. Usuário escolheu painel lateral, menu orbital, armazenamento exclusivamente local e motor auxiliar.

## Decisão
Extensão apresenta UI e executa primitivas empacotadas na sessão Moodle; motor local coordena IA, memória, ferramentas, laboratório, scheduler e evolução. Supervisor separado medeia ações. Native Messaging é candidato, com handshake, mensagens tipadas, limites e adaptadores por navegador. Modelos locais e externos são configuráveis.

## Alternativas
Extensão pura: menor instalação, maior restrição. Backend central: contraria persistência local e aumenta superfície. Motor local: instalação adicional, testes por SO e manutenção, mas preserva fronteiras.

## Consequências/gate
Não expor shell ou código arbitrário à ponte. Host/identidade e isolamento precisam de PoC. Extensão pode exigir atualização manual/reload. Firefox é direção futura. Ver [arquitetura](../architecture.md).
