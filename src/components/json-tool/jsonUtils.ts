export const INDENT = {
  two: "2 spaces",
  four: "4 spaces",
  tab: "Tab",
  minify: "Minify",
} as const;

export type IndentOption = (typeof INDENT)[keyof typeof INDENT];

export interface JsonError {
  message: string;
  line: number | null;
  column: number | null;
}

export type JsonResult =
  | { ok: true; output: string }
  | { ok: false; error: JsonError };

const indentValue = (indent: IndentOption) => {
  switch (indent) {
    case INDENT.two:
      return 2;
    case INDENT.four:
      return 4;
    case INDENT.tab:
      return "\t";
    case INDENT.minify:
      return undefined;
  }
};

const positionToLineColumn = (text: string, position: number) => {
  const before = text.slice(0, position).split("\n");
  return { line: before.length, column: before[before.length - 1].length + 1 };
};

// Returns the offset of the first character that makes `text` invalid JSON,
// or null when the scan finds nothing wrong. Needed because engines often
// omit the location from their error message (Safari always, V8 for
// unexpected tokens).
const findErrorPosition = (text: string): number | null => {
  let i = 0;
  const fail = (at = i): never => {
    throw at;
  };
  const skipWhitespace = () => {
    while (/[ \t\n\r]/.test(text[i] ?? "")) i++;
  };
  const string = () => {
    i++;
    for (; ; i++) {
      const ch = text[i];
      if (ch === undefined || ch < " ") fail();
      if (ch === '"') break;
      if (ch !== "\\") continue;
      i++;
      if (text[i] === "u") {
        if (!/^[0-9a-fA-F]{4}$/.test(text.slice(i + 1, i + 5))) fail();
        i += 4;
      } else if (!'"\\/bfnrt'.includes(text[i] ?? "x")) fail();
    }
    i++;
  };
  const value = () => {
    skipWhitespace();
    const ch = text[i];
    if (ch === "{" || ch === "[") {
      const close = ch === "{" ? "}" : "]";
      i++;
      skipWhitespace();
      if (text[i] === close) return void i++;
      for (;;) {
        if (ch === "{") {
          skipWhitespace();
          if (text[i] !== '"') fail();
          string();
          skipWhitespace();
          if (text[i] !== ":") fail();
          i++;
        }
        value();
        skipWhitespace();
        if (text[i] === close) return void i++;
        if (text[i] !== ",") fail();
        i++;
      }
    }
    if (ch === '"') return string();
    const literal = /^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(
      text.slice(i, i + 400),
    );
    if (!literal) fail();
    i += literal![0].length;
  };

  try {
    value();
    skipWhitespace();
    if (i < text.length) fail();
    return null;
  } catch (at) {
    if (typeof at !== "number") throw at;
    return Math.min(at, text.length);
  }
};

const parseError = (text: string, err: unknown): JsonError => {
  const message = err instanceof Error ? err.message : String(err);
  const position = findErrorPosition(text);
  if (position === null) return { message, line: null, column: null };
  return { message, ...positionToLineColumn(text, position) };
};

export const transformJson = (
  text: string,
  indent: IndentOption,
  sortKeys = false,
): JsonResult => {
  try {
    const parsed = JSON.parse(text);
    return {
      ok: true,
      output: JSON.stringify(
        sortKeys ? sortObjectKeys(parsed) : parsed,
        null,
        indentValue(indent),
      ),
    };
  } catch (err) {
    return { ok: false, error: parseError(text, err) };
  }
};

const sortObjectKeys = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(sortObjectKeys);
  if (value === null || typeof value !== "object") return value;
  const source = value as Record<string, unknown>;
  // null prototype so a "__proto__" key stays an own property
  const sorted: Record<string, unknown> = Object.create(null);
  for (const key of Object.keys(source).sort()) {
    sorted[key] = sortObjectKeys(source[key]);
  }
  return sorted;
};

export const copyToClipboard = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    document.execCommand("copy");
    document.body.removeChild(textArea);
  }
  return true;
};
