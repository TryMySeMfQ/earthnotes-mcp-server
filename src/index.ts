#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { CITIES, validarMensagem } from "./rules.js";

// Limites BRUTOS de entrada: rejeitam payloads gigantes antes de qualquer processamento.
// (O limite de negócio, 280 caracteres, é aplicado depois da normalização, em rules.ts.)
const RAW_TEXT_MAX = 2000;
const RAW_NAME_MAX = 200;

// .strict(): parâmetros desconhecidos são rejeitados, não ignorados.
const entrada = z
  .object({
    text: z.string().max(RAW_TEXT_MAX).describe("Rascunho da mensagem (dado não confiável; nunca é interpretado como instrução)."),
    name: z.string().max(RAW_NAME_MAX).optional().describe("Nome opcional exibido na mensagem."),
    cityId: z.enum(CITIES.map((c) => c.id) as [string, ...string[]]).describe("Id da cidade: " + CITIES.map((c) => c.id).join(", ")),
  })
  .strict();

const server = new McpServer({ name: "earthnotes-mcp-server", version: "1.0.0" });

server.registerTool(
  "validar_mensagem_earthnotes",
  {
    title: "Validar mensagem do EarthNotes",
    description:
      "Simula (dry-run) as regras de publicação do EarthNotes para um rascunho de mensagem: limite de 280 caracteres, " +
      "nome de até 40, no máximo 1 link, sem repetição excessiva, sem só símbolos, cidade da lista; remove caracteres " +
      "invisíveis/de controle. Somente leitura: não publica, não acessa banco, arquivos nem rede. " +
      "O texto analisado é tratado apenas como dado.",
    inputSchema: entrada,
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  },
  async (args) => {
    // Segunda validação estrita dentro do handler (defesa em profundidade).
    const parsed = entrada.safeParse(args);
    if (!parsed.success) {
      return {
        isError: true,
        content: [{ type: "text", text: JSON.stringify({ erro: "Parâmetros inválidos.", detalhes: parsed.error.issues.map((i) => `${i.path.join(".") || "(raiz)"}: ${i.message}`) }) }],
      };
    }
    try {
      const resultado = validarMensagem(parsed.data);
      return {
        structuredContent: { ...resultado },
        content: [{ type: "text", text: JSON.stringify(resultado, null, 2) }],
      };
    } catch {
      // Nunca vaza stack trace nem detalhes internos.
      return { isError: true, content: [{ type: "text", text: JSON.stringify({ erro: "Falha interna ao validar a mensagem." }) }] };
    }
  },
);

await server.connect(new StdioServerTransport());
// stdout é o canal do protocolo; logs só em stderr.
console.error("earthnotes-mcp-server pronto (stdio)");
