# AGENTS.md — earthnotes-mcp-server

MCP server (STDIO, Node + TypeScript) que valida rascunhos de mensagens do EarthNotes. Detalhes de escopo em `DECISAO-ESCOPO.md`; testes de segurança em `LOG-INJECTION-TEMPLATE.md`.

## Arquitetura
- `src/index.ts`: registro da tool MCP, schema zod e tratamento de erros. Sem regra de negócio aqui.
- `src/rules.ts`: regras de publicação, funções puras. Espelha `server/validate.js` do EarthNotes.
- `test/`: testes com cliente MCP real via STDIO (`npm test` faz build e roda).

## Regras do projeto
1. **Capacidade zero:** `src/` não pode importar `fs`, `net`, `http(s)`, `child_process`, `worker_threads` nem ler `process.env`. A tool é somente leitura e o texto recebido é só dado.
2. **stdout é do protocolo:** nunca usar `console.log`; logs só em `console.error`.
3. **Entrada estrita:** todo parâmetro tem tipo e limite (`.max()` ou `enum`) e o schema é `.strict()`. Não existem parâmetros de caminho.
4. **Paridade com o EarthNotes:** constantes (`MAX_TEXT`, `MAX_NAME`, `MAX_LINKS`), regex e `CITIES` devem bater com `server/validate.js` e `src/data/cities.js`.
5. **Saída de formato fixo** em português; erros genéricos, sem stack trace nem caminhos.
6. Toda mudança de regra ou de schema vem com teste, incluindo os casos vazio, gigante e malicioso.
7. Nunca commitar `.env`, tokens ou `node_modules`/`build`.

## Agente revisor
Definição em `.agents/agents/revisor.md` e skill em `.agents/skills/revisao-seguranca-mcp/SKILL.md`. O Claude Code só carrega de `.claude/`, então existem **cópias idênticas** em `.claude/agents/` e `.claude/skills/`. Ao editar um lado, atualize o outro.

## Comandos
`npm install` · `npm run build` · `npm test`
