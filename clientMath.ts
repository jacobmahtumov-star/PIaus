// Instant client-side safe arithmetic evaluator (mirrors server math engine).

export function evalMathLocal(
  raw: string
): { ok: true; value: number; formatted: string } | { ok: false; error: string } {
  const cleaned = raw
    .replace(/,/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/(\d+(?:\.\d+)?)\s*%\s*of\s*(\d+(?:\.\d+)?)/gi, '($1/100)*$2')
    .replace(/\s+/g, '');

  if (!cleaned || !/^[0-9+\-*/%^().]+$/.test(cleaned)) {
    return { ok: false, error: 'Enter numbers and + - * / ^ ( ) %' };
  }

  let pos = 0;
  const peek = () => cleaned[pos];
  const take = () => cleaned[pos++];

  function expr(): number {
    let left = term();
    while (peek() === '+' || peek() === '-') {
      const op = take();
      const right = term();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function term(): number {
    let left = power();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = take();
      const right = power();
      if ((op === '/' || op === '%') && right === 0) throw new Error('Division by zero');
      left = op === '*' ? left * right : op === '/' ? left / right : left % right;
    }
    return left;
  }

  function power(): number {
    let base = unary();
    if (peek() === '^') {
      take();
      base = Math.pow(base, power());
    }
    return base;
  }

  function unary(): number {
    if (peek() === '+') {
      take();
      return unary();
    }
    if (peek() === '-') {
      take();
      return -unary();
    }
    return primary();
  }

  function primary(): number {
    if (peek() === '(') {
      take();
      const v = expr();
      if (peek() !== ')') throw new Error('Missing )');
      take();
      return v;
    }
    const start = pos;
    let dot = false;
    while (pos < cleaned.length) {
      const c = cleaned[pos];
      if (c >= '0' && c <= '9') pos++;
      else if (c === '.' && !dot) {
        dot = true;
        pos++;
      } else break;
    }
    if (start === pos) throw new Error('Expected a number');
    const n = Number(cleaned.slice(start, pos));
    if (!Number.isFinite(n)) throw new Error('Invalid number');
    return n;
  }

  try {
    const value = expr();
    if (pos !== cleaned.length || !Number.isFinite(value)) {
      return { ok: false, error: 'Check your formula' };
    }
    const rounded = Math.round(value * 1_000_000) / 1_000_000;
    const formatted = Number.isInteger(rounded)
      ? rounded.toLocaleString('en-US')
      : rounded.toLocaleString('en-US', { maximumFractionDigits: 6 });
    return { ok: true, value: rounded, formatted };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid formula' };
  }
}
