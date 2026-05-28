export type CalcContext = Record<string, number>;

const ALLOWED_VARS = new Set([
  "baseSalary",
  "activityRate",
  "seniorityYears",
  "grossSalary",
  "ssCeiling",
  "hoursWorked",
  "overtimeHours",
  "taxableNet",
  "netPay",
  "totalDeductions",
  "totalEmployer",
  "taxWithheld",
  "SMIC",
]);

type Token =
  | { type: "number"; value: number }
  | { type: "ident"; name: string }
  | { type: "op"; value: string }
  | { type: "paren"; value: "(" | ")" }
  | { type: "comma" };

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const s = input.replace(/\s+/g, "");

  while (i < s.length) {
    const ch = s[i]!;
    if (/[0-9.]/.test(ch)) {
      let num = ch;
      i++;
      while (i < s.length && /[0-9.]/.test(s[i]!)) {
        num += s[i];
        i++;
      }
      tokens.push({ type: "number", value: parseFloat(num) });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let name = ch;
      i++;
      while (i < s.length && /[a-zA-Z0-9_]/.test(s[i]!)) {
        name += s[i];
        i++;
      }
      tokens.push({ type: "ident", name });
      continue;
    }
    if (ch === "(" || ch === ")") {
      tokens.push({ type: "paren", value: ch });
      i++;
      continue;
    }
    if (ch === ",") {
      tokens.push({ type: "comma" });
      i++;
      continue;
    }
    const two = s.slice(i, i + 2);
    if ([">=", "<=", "==", "!=", "&&", "||"].includes(two)) {
      tokens.push({ type: "op", value: two });
      i += 2;
      continue;
    }
    if (["+", "-", "*", "/", ">", "<"].includes(ch)) {
      tokens.push({ type: "op", value: ch });
      i++;
      continue;
    }
    throw new Error(`Invalid character in expression: ${ch}`);
  }
  return tokens;
}

class Parser {
  private pos = 0;

  constructor(
    private readonly tokens: Token[],
    private readonly ctx: CalcContext,
  ) {}

  parseExpression(): number {
    return this.parseAddSub();
  }

  parseCondition(): boolean {
    return this.parseOr();
  }

  private parseOr(): boolean {
    let left = this.parseAnd();
    while (this.peekOp("||")) {
      this.pos++;
      const right = this.parseAnd();
      left = left || right;
    }
    return left;
  }

  private parseAnd(): boolean {
    let left = this.parseComparison();
    while (this.peekOp("&&")) {
      this.pos++;
      const right = this.parseComparison();
      left = left && right;
    }
    return left;
  }

  private parseComparison(): boolean {
    const left = this.parseAddSub();
    const op = this.peekOpValue();
    if (op && [">", "<", ">=", "<=", "==", "!="].includes(op)) {
      this.pos++;
      const right = this.parseAddSub();
      switch (op) {
        case ">":
          return left > right;
        case "<":
          return left < right;
        case ">=":
          return left >= right;
        case "<=":
          return left <= right;
        case "==":
          return left === right;
        case "!=":
          return left !== right;
      }
    }
    return left !== 0;
  }

  private parseAddSub(): number {
    let left = this.parseMulDiv();
    while (true) {
      const op = this.peekOpValue();
      if (op !== "+" && op !== "-") break;
      this.pos++;
      const right = this.parseMulDiv();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }

  private parseMulDiv(): number {
    let left = this.parseUnary();
    while (true) {
      const op = this.peekOpValue();
      if (op !== "*" && op !== "/") break;
      this.pos++;
      const right = this.parseUnary();
      if (op === "/") {
        if (right === 0) {
          throw new Error("Division by zero in formula");
        }
        left = left / right;
      } else {
        left = left * right;
      }
    }
    return left;
  }

  private parseUnary(): number {
    const op = this.peekOpValue();
    if (op === "-") {
      this.pos++;
      return -this.parseUnary();
    }
    return this.parsePrimary();
  }

  private parsePrimary(): number {
    const tok = this.tokens[this.pos];
    if (!tok) throw new Error("Unexpected end of expression");

    if (tok.type === "number") {
      this.pos++;
      return tok.value;
    }

    if (tok.type === "ident") {
      const name = tok.name;
      this.pos++;
      if (this.peekParen("(")) {
        return this.parseFunction(name);
      }
      if (!ALLOWED_VARS.has(name)) {
        throw new Error(`Unknown variable: ${name}`);
      }
      const val = this.ctx[name];
      if (val === undefined) throw new Error(`Variable not set: ${name}`);
      return val;
    }

    if (tok.type === "paren" && tok.value === "(") {
      this.pos++;
      const val = this.parseAddSub();
      this.expectParen(")");
      return val;
    }

    throw new Error(`Unexpected token: ${JSON.stringify(tok)}`);
  }

  private parseFunction(name: string): number {
    this.expectParen("(");
    const args: number[] = [];
    if (!this.peekParen(")")) {
      args.push(this.parseAddSub());
      while (this.tokens[this.pos]?.type === "comma") {
        this.pos++;
        args.push(this.parseAddSub());
      }
    }
    this.expectParen(")");

    switch (name) {
      case "min":
        if (args.length < 2) throw new Error("min() requires 2 arguments");
        return Math.min(...args);
      case "max":
        if (args.length < 2) throw new Error("max() requires 2 arguments");
        return Math.max(...args);
      case "round":
        return Math.round(args[0] ?? 0);
      default:
        throw new Error(`Unknown function: ${name}`);
    }
  }

  private peekOp(op: string): boolean {
    const t = this.tokens[this.pos];
    return t?.type === "op" && t.value === op;
  }

  private peekOpValue(): string | undefined {
    const t = this.tokens[this.pos];
    return t?.type === "op" ? t.value : undefined;
  }

  private peekParen(v: "(" | ")"): boolean {
    const t = this.tokens[this.pos];
    return t?.type === "paren" && t.value === v;
  }

  private expectParen(v: "(" | ")"): void {
    const t = this.tokens[this.pos];
    if (t?.type !== "paren" || t.value !== v) {
      throw new Error(`Expected '${v}'`);
    }
    this.pos++;
  }
}

export function evaluateFormula(formula: string, ctx: CalcContext): number {
  const tokens = tokenize(formula);
  const parser = new Parser(tokens, ctx);
  const result = parser.parseExpression();
  if (Number.isNaN(result) || !Number.isFinite(result)) {
    throw new Error("Formula produced invalid number");
  }
  return Math.round(result * 100) / 100;
}

export function evaluateCondition(condition: string, ctx: CalcContext): boolean {
  const tokens = tokenize(condition);
  const parser = new Parser(tokens, ctx);
  return parser.parseCondition();
}
