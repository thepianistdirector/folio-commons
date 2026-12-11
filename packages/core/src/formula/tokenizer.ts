export interface Token {
  kind: "number" | "string" | "address" | "word" | "symbol" | "end";
  text: string;
  offset: number;
}

export class InvalidFormula extends Error {
  constructor(readonly offset: number) { super("Invalid formula"); }
}

// Sticky tokens must begin exactly at the cursor. A function such as LOG10
// takes precedence over the same letters and digits used as an address.
export function tokenize(raw: string): Token[] {
  if (!raw.startsWith("=")) throw new InvalidFormula(0);
  const tokens: Token[] = [];
  const patterns: [Token["kind"], RegExp][] = [
    ["word", /[A-Za-z_][A-Za-z_0-9.]*(?=\s*\()/y],
    ["address", /(?:(?:'(?:[^']|'')+'|[A-Za-z_][A-Za-z0-9_.]*)!)?\$?[a-zA-Z]+\$?\d+(?![\w.])/y],
    ["number", /(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?/y],
    ["string", /"(?:[^"]|"")*"/y],
    ["word", /[A-Za-z_][A-Za-z0-9_.]*/y],
    ["symbol", /<>|<=|>=|[-+*/^&=<>(),:]/y],
  ];
  let offset = 1;
  while (offset < raw.length) {
    if (/\s/.test(raw[offset]!)) { offset++; continue; }
    if (tokens.length >= 1024) throw new InvalidFormula(offset);
    const start = offset;
    for (const [kind, pattern] of patterns) {
      pattern.lastIndex = offset;
      const match = pattern.exec(raw);
      if (!match) continue;
      tokens.push({ kind, text: match[0], offset });
      offset = pattern.lastIndex;
      break;
    }
    if (start === offset) throw new InvalidFormula(offset);
  }
  tokens.push({ kind: "end", text: "", offset });
  return tokens;
}
