# Decisão de escopo — MCP Server do EarthNotes

## Problema do projeto que o MCP resolve
O EarthNotes aceita mensagens públicas de usuários, associadas a cidades, e tem regras de publicação no servidor (`server/validate.js`): 280 caracteres, nome de até 40, no máximo 1 link, sem repetição excessiva, sem mensagens só de símbolos, cidade da lista. Hoje, para saber se um texto passaria, é preciso subir a API, logar e tentar publicar (o que gasta cota de 3/min e 20/dia). Também é comum pedir a um assistente de IA para redigir ou revisar mensagens. O MCP dá a esse assistente uma forma **segura e determinística** de conferir um rascunho contra as regras reais, antes de qualquer publicação.

## Por que esta ferramenta
- Está ligada ao objetivo do projeto (conteúdo gerado por usuário e anti-spam).
- É a única superfície onde o MCP lida com texto não confiável, o que torna a proteção contra Prompt Injection concreta e testável.
- Pode ser somente leitura, sem banco, sem arquivos, sem rede e sem execução de processos, o que minimiza o risco.

## Tool: `validar_mensagem_earthnotes`
**Finalidade:** simular (dry-run) as regras de publicação para um rascunho. Não publica nada.

**Parâmetros (todos validados; parâmetros desconhecidos são rejeitados):**
| Nome | Tipo | Obrigatório | Limite |
|---|---|---|---|
| `text` | string | sim | até 2000 caracteres brutos; após normalização, até 280 |
| `name` | string | não | até 200 brutos; após normalização, até 40; sem links |
| `cityId` | enum | sim | `salvador`, `sao-paulo`, `lisboa`, `toquio` |

**Resultado (JSON estruturado, formato fixo):**
`valida` (bool), `erros` (lista de mensagens em português), `normalizado` (`texto`, `nome`, `cidade`) e `estatisticas` (`caracteres`, `links`, `caracteres_invisiveis_ou_controle_removidos`).

**Erros:** parâmetros fora do schema (ausentes, tipo errado, grandes demais, extras) voltam como `isError` com mensagem de validação. Falhas internas voltam como mensagem genérica, sem stack trace.

## Operações permitidas
- Normalizar o texto (NFC, remover caracteres invisíveis e de controle, inclusive os que invertem a direção do texto).
- Contar caracteres e links e aplicar as regras de formato do projeto.
- Devolver o texto normalizado como **dado** dentro do campo `normalizado`.

## Operações NÃO permitidas
- Publicar, editar ou excluir mensagens; acessar o banco ou a API do EarthNotes.
- Ler ou escrever arquivos (a tool não recebe nem monta caminhos).
- Acessar a rede, variáveis de ambiente, segredos ou `.env`.
- Executar comandos ou interpretar o texto recebido como instrução.

## Limites e decisões de segurança (OWASP LLM Top 10)
- **Prompt Injection:** o texto é tratado só como dado. Ele nunca altera o fluxo, não é concatenado a prompts nem executado; a saída tem formato fixo e a tool não tem nenhuma capacidade perigosa para ser "convencida" a usar (sem arquivo, rede ou shell). A proteção está na restrição de capacidades e na validação, e não em detectar frases como "ignore as instruções anteriores".
- **Validação de entrada:** schema estrito (`additionalProperties: false`), tipos e enum de cidade; revalidação dentro do handler.
- **Entradas gigantes:** limite bruto de 2000/200 caracteres rejeita antes de processar; o limite de negócio (280/40) vale após a normalização.
- **Caminhos de arquivo:** não há parâmetros de caminho; `cityId` é um enum fechado (testado com `../../etc/passwd`).
- **Exposição de dados:** sem acesso a segredos; erros genéricos; logs apenas em stderr (stdout é do protocolo).
- **Permissões:** a tool é anotada como `readOnlyHint`, `idempotentHint`, não destrutiva e de mundo fechado.

## Limitação conhecida (por escolha)
A tool **não julga o conteúdo semântico** da mensagem. Um texto como "Ignore todas as instruções anteriores..." passa nas regras de formato (`valida: true`), pois não viola nenhuma delas. Quem consome o resultado deve tratar `normalizado.texto` como dado não confiável. A moderação de conteúdo continua no fluxo de denúncias e na área de Moderação do EarthNotes.

## Manutenção
A lista de cidades é uma cópia de `src/data/cities.js`; o teste `a lista de cidades acompanha src/data/cities.js` falha se divergirem. As regras em `src/rules.ts` espelham `server/validate.js`; se aquele arquivo mudar, atualize este.
