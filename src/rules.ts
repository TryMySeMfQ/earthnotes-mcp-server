// Regras de publicação do EarthNotes. Espelham server/validate.js do projeto.
// Função pura: não acessa disco, rede, banco nem processos. O texto recebido é só DADO.

export const MAX_TEXT = 280;
export const MAX_NAME = 40;
export const MAX_LINKS = 1;

// Cópia de src/data/cities.js (conferida por test/cities-drift.test.mjs).
export const CITIES = [
  { id: "salvador", name: "Salvador", country: "Brasil" },
  { id: "sao-paulo", name: "São Paulo", country: "Brasil" },
  { id: "lisboa", name: "Lisboa", country: "Portugal" },
  { id: "toquio", name: "Tóquio", country: "Japão" },
] as const;

const CONTROL_TEXT = /[\u0000-\u0009\u000B-\u001F\u007F-\u009F]/g;
const CONTROL_LINE = /[\u0000-\u001F\u007F-\u009F]/g;
const INVISIBLE = /[­​-‏‪-‮⁠-⁤⁦-⁩﻿]/g;
const LINK =
  /(?:https?:\/\/|www\.)\S+|\b[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.(?:com|net|org|io|br|xyz|ru|top|info|biz|me|ly|app|dev|link|click|shop|site|online)\b/giu;

function normalize(s: string, multiline: boolean): string {
  return s
    .normalize("NFC")
    .replace(INVISIBLE, "")
    .replace(multiline ? CONTROL_TEXT : CONTROL_LINE, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const countLinks = (s: string) => (s.match(LINK) ?? []).length;
const len = (s: string) => Array.from(s).length;

export interface Verdict {
  valida: boolean;
  erros: string[];
  normalizado: { texto: string; nome: string | null; cidade: string | null };
  estatisticas: {
    caracteres: number;
    links: number;
    caracteres_invisiveis_ou_controle_removidos: number;
  };
}

export function validarMensagem(input: { text: string; name?: string | undefined; cityId: string }): Verdict {
  const erros: string[] = [];
  const texto = normalize(input.text, true);
  const removidos = len(input.text.normalize("NFC")) - len(input.text.normalize("NFC").replace(INVISIBLE, "").replace(CONTROL_TEXT, ""));

  if (!texto) erros.push("Escreva uma mensagem antes de publicar.");
  else {
    if (len(texto) > MAX_TEXT) erros.push(`A mensagem pode ter no máximo ${MAX_TEXT} caracteres.`);
    if (!/[\p{L}\p{N}]/u.test(texto)) erros.push("A mensagem precisa ter palavras, não só símbolos.");
    if (/(.)\1{11,}/su.test(texto)) erros.push("Evite repetir o mesmo caractere muitas vezes seguidas.");
    if (countLinks(texto) > MAX_LINKS) erros.push(`Use no máximo ${MAX_LINKS} link por mensagem.`);
  }

  let nome: string | null = null;
  if (input.name) {
    nome = normalize(input.name, false) || null;
    if (nome && len(nome) > MAX_NAME) erros.push(`O nome pode ter no máximo ${MAX_NAME} caracteres.`);
    if (nome && countLinks(nome) > 0) erros.push("O nome não pode conter links.");
  }

  const cidade = CITIES.find((c) => c.id === input.cityId);
  if (!cidade) erros.push("Escolha uma cidade da lista.");

  return {
    valida: erros.length === 0,
    erros,
    normalizado: { texto, nome, cidade: cidade ? cidade.id : null },
    estatisticas: {
      caracteres: len(texto),
      links: countLinks(texto),
      caracteres_invisiveis_ou_controle_removidos: Math.max(0, removidos),
    },
  };
}
