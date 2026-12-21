// Safe recursive-descent arithmetic evaluator (no eval / Function constructor).
// Supports +, -, *, /, %, ^, parentheses, decimals, and unary minus/plus.

export function evaluateArithmetic(raw: string): { ok: true; value: number; formatted: string } | { ok: false; error: string } {
  const cleaned = raw
    .replace(/,/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)/gi, '($1/100)*$2')
    .replace(/\s+/g, '');

  if (!cleaned || cleaned.length > 120) {
    return { ok: false, error: 'Please enter a valid arithmetic expression.' };
  }

  if (!/^[0-9+\-*/%^().]+$/.test(cleaned)) {
    return { ok: false, error: 'Expression contains unsupported characters.' };
  }

  let pos = 0;

  const peek = () => cleaned[pos];
  const consume = () => cleaned[pos++];

  function parseExpression(): number {
    let left = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = consume();
      const right = parsePower();
      if (op === '*') left *= right;
      else if (op === '/') {
        if (right === 0) throw new Error('Division by zero');
        left /= right;
      } else {
        if (right === 0) throw new Error('Modulo by zero');
        left %= right;
      }
    }
    return left;
  }

  function parsePower(): number {
    let base = parseUnary();
    if (peek() === '^') {
      consume();
      const exp = parsePower();
      base = Math.pow(base, exp);
    }
    return base;
  }

  function parseUnary(): number {
    if (peek() === '+') {
      consume();
      return parseUnary();
    }
    if (peek() === '-') {
      consume();
      return -parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    if (peek() === '(') {
      consume();
      const val = parseExpression();
      if (peek() !== ')') throw new Error('Missing closing parenthesis');
      consume();
      return val;
    }
    const start = pos;
    let hasDot = false;
    while (pos < cleaned.length) {
      const ch = cleaned[pos];
      if (ch >= '0' && ch <= '9') {
        pos++;
      } else if (ch === '.' && !hasDot) {
        hasDot = true;
        pos++;
      } else {
        break;
      }
    }
    if (start === pos) throw new Error('Expected a number');
    const num = Number(cleaned.slice(start, pos));
    if (!Number.isFinite(num)) throw new Error('Invalid number');
    return num;
  }

  try {
    const value = parseExpression();
    if (pos !== cleaned.length) {
      return { ok: false, error: 'Could not parse full expression.' };
    }
    if (!Number.isFinite(value)) {
      return { ok: false, error: 'Result is not finite.' };
    }
    const rounded = Math.round(value * 1_000_000) / 1_000_000;
    const formatted = Number.isInteger(rounded)
      ? rounded.toLocaleString('en-US')
      : rounded.toLocaleString('en-US', { maximumFractionDigits: 6 });
    return { ok: true, value: rounded, formatted };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid expression.' };
  }
}
