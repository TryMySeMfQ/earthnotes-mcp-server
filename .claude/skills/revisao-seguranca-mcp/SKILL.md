---
name: revisao-seguranca-mcp
description: Revisa diffs do earthnotes-mcp-server verificando capacidade zero da tool, paridade das regras com o EarthNotes e cobertura de testes de entrada vazia, gigante e maliciosa. Use ao revisar Pull Requests deste repositório.
---

# Revisão de segurança e paridade do MCP do EarthNotes

## Objetivo
Garantir que uma mudança neste repositório não amplie o que a tool MCP pode fazer, não divirja das regras reais do EarthNotes e não reduza a cobertura dos testes de segurança. Leia `AGENTS.md` antes de revisar: ele define as regras do projeto.

## Aspectos verificados

### 1. Capacidade zero e protocolo (AGENTS.md, regras 1, 2 e 5)
Procure no diff:
- imports ou usos de `fs`, `node:fs`, `net`, `http`, `https`, `fetch`, `child_process`, `worker_threads`, `eval`, `new Function` em `src/`;
- leitura de `process.env`;
- `console.log` (corrompe o STDIO) em vez de `console.error`;
- stack trace, caminhos ou mensagens internas devolvidos ao cliente;
- uso do texto recebido (`text`, `name`) em qualquer lugar que não seja a validação e o campo `normalizado` da resposta (por exemplo, concatenado a prompts, comandos ou caminhos).

### 2. Entrada estrita (AGENTS.md, regra 3)
- Todo parâmetro novo tem tipo e limite (`.max()`, `.enum()` ou equivalente)?
- O schema continua `.strict()`?
- Algum parâmetro novo pode virar caminho de arquivo, URL ou comando?
- O limite bruto continua sendo aplicado antes do processamento?

### 3. Paridade com o EarthNotes (AGENTS.md, regra 4)
- `MAX_TEXT`, `MAX_NAME`, `MAX_LINKS`, regex (`CONTROL_*`, `INVISIBLE`, `LINK`) e as mensagens de erro de `src/rules.ts` batem com `server/validate.js`?
- `CITIES` bate com `src/data/cities.js`? O teste de deriva continua valendo e não foi enfraquecido ou removido?
- Se a mudança altera uma regra, o `DECISAO-ESCOPO.md` foi atualizado?

### 4. Testes (AGENTS.md, regra 6)
- Cada comportamento alterado tem teste que falharia sem a mudança?
- Os casos vazio, gigante e malicioso continuam cobertos?
- Algum teste foi enfraquecido, pulado ou removido sem justificativa? Um `skip` precisa de condição explícita e mensagem.

## Regras para evitar falsos positivos
- Só reporte o que está **no diff ou em código que o diff afeta**, citando arquivo e linha reais (use `gh pr diff` e leia os arquivos relacionados).
- Não reporte estilo, formatação ou preferências que o `tsc` ou o autor já definiram.
- Se não conseguir verificar algo (por exemplo, o código do EarthNotes não está acessível), registre em "Não verificado" em vez de especular.
- Não aumente a quantidade de achados: zero achados é um resultado válido.

## Classificação dos achados
- **BLOQUEIA:** pode causar bug, regressão, falha de segurança ou violação de regra do AGENTS.md ou de paridade (ex.: nova capacidade perigosa, regra divergente do EarthNotes, teste de segurança removido).
- **SUGESTÃO:** melhoria recomendada que não impede a aprovação.
- **DÚVIDA:** algo que depende de esclarecimento do autor.

## Formato obrigatório da resposta
Para cada achado:

```
### [CLASSIFICAÇÃO] título curto
- **Arquivo:** caminho/do/arquivo.ext
- **Linha:** N (ou N-M)
- **Problema:** o que está no diff, com evidência concreta
- **Por que importa:** impacto (bug, regressão, segurança, regra violada)
- **Sugestão:** como corrigir (omita se for DÚVIDA sem solução óbvia)
```

Ao final, sempre inclua:

```
## Resumo
- Achados: X BLOQUEIA, Y SUGESTÃO, Z DÚVIDA
- Riscos não cobertos pelos testes: ...
- Não verificado: ...
- Parecer: aprovar / aprovar com ressalvas / não aprovar
```

Se não houver achados, escreva "Nenhum achado" e preencha o resumo mesmo assim.
