// Copyright (c) 2026 wahidyankf
// Tell the code of a JavaScript, TypeScript, Go, Dart, or Elixir source apart from its comments, strings, and regex
// literals, so that a reader of test titles does not take data for a test. It reads tokens, not grammar, and judges a
// slash by the code before it. A mistake that hides code loses a title, so its proof fails in plain sight.

/**
 * @typedef {"js" | "go" | "dart" | "elixir"} Language
 * @typedef {object} Literal
 * @property {number} open - the width of the opening delimiter
 * @property {string} close - the closing delimiter
 * @property {boolean} multiline - whether the literal may span lines
 * @property {boolean} escapes - whether a backslash escapes the character after it
 * @property {string | null} interpolation - the text that opens code inside the literal
 * @typedef {object} Scan
 * @property {string} source - the text, with every CRLF read as LF
 * @property {Language} language
 * @property {string[]} code - the source with comments blanked
 * @property {string[]} bare - the code with the insides of strings and regex literals blanked as well
 * @property {string[]} lineComments - the line comments that open their line, from the comment marker on
 * @property {number} last - the offset of the last character of code that is not space or comment
 * @property {number} regexEnd - the offset of the closing slash of the last regex literal, or -1
 * @typedef {(scan: Scan, start: number, interpolated: boolean) => number} ReadCode
 */

// The words after which a slash opens a regex literal, and after any other word divides.
const BEFORE_REGEX =
  /(?<![\w$.])(?:await|case|default|delete|do|else|in|instanceof|new|of|return|throw|typeof|void|yield)$/u;
// The statement whose closing parenthesis a statement, and so a regex literal, may follow.
const CONDITION = /(?<![\w$.])(?:if|while|for|for\s+await)\s*$/u;
// A closing parenthesis, bracket, quote, or angle bracket, a postfix step, and a non-null assertion end a value.
const VALUE_END = /[)\]"'`<]$|\+\+$|--$|[\w$)\]]!$/u;
const LONGEST_WORD = 12;
const WORD = /[\w$]/u;
const SIGIL = /~(?:[a-z]|[A-Z]+)(?<delimiter>"""|'''|[/|"'([{<])/uy;
const CLOSERS = new Map([
  ["(", ")"],
  ["[", "]"],
  ["{", "}"],
  ["<", ">"],
]);
// The width of an escape, and of a comment or interpolation opener.
const PAIR_WIDTH = 2;

/**
 * Blank a range in one view of the source. Line breaks survive, so line numbers and line patterns stay right.
 * @param {string[]} view
 * @param {number} start
 * @param {number} end
 */
function blank(view, start, end) {
  for (let index = start; index < Math.min(end, view.length); index += 1) {
    if (view[index] !== "\n") {
      view[index] = " ";
    }
  }
}

/**
 * The offset just past the block comment that opens at start. A Dart block comment may hold another.
 * @param {string} source
 * @param {number} start
 * @param {boolean} nests
 * @returns {number}
 */
function blockCommentEnd(source, start, nests) {
  const markers = /\/\*|\*\//gu;
  markers.lastIndex = start + PAIR_WIDTH;
  let depth = 1;
  for (let match = markers.exec(source); match !== null; match = markers.exec(source)) {
    if (match[0] === "*/") {
      depth -= 1;
      if (depth === 0) {
        return markers.lastIndex;
      }
    } else if (nests) {
      depth += 1;
    }
  }
  return source.length;
}

/**
 * The end of the comment that opens at start, after blanking it, or null when none opens there.
 * @param {Scan} scan
 * @param {number} start
 * @returns {number | null}
 */
function skipComment(scan, start) {
  const { source, language } = scan;
  const line = source.startsWith(language === "elixir" ? "#" : "//", start);
  if (!line && (language === "elixir" || !source.startsWith("/*", start))) {
    return null;
  }
  // A line comment ends before its line break.
  const newline = source.indexOf("\n", start);
  const lineStop = newline === -1 ? source.length : newline;
  const end = line ? lineStop : blockCommentEnd(source, start, language === "dart");
  if (line && source.slice(source.lastIndexOf("\n", start) + 1, start).trim() === "") {
    scan.lineComments.push(source.slice(start, end));
  }
  blank(scan.code, start, end);
  blank(scan.bare, start, end);
  return end;
}

/**
 * The Elixir sigil that opens at start, or null.
 * @param {string} source
 * @param {number} start
 * @returns {Literal | null}
 */
function sigilAt(source, start) {
  SIGIL.lastIndex = start;
  const match = SIGIL.exec(source);
  if (match === null) {
    return null;
  }
  const { delimiter = "" } = { ...match.groups };
  return {
    open: match[0].length,
    close: CLOSERS.get(delimiter) ?? delimiter,
    multiline: true,
    escapes: true,
    interpolation: /^~[a-z]/u.test(match[0]) ? "#{" : null,
  };
}

/**
 * The string literal that opens at start, or null.
 * @param {Scan} scan
 * @param {number} start
 * @returns {Literal | null}
 */
function literalAt(scan, start) {
  const { source, language } = scan;
  const quote = source.charAt(start);
  if (language === "elixir" && quote === "~") {
    return sigilAt(source, start);
  }
  if (quote === "`" && (language === "js" || language === "go")) {
    const template = language === "js";
    return { open: 1, close: quote, multiline: true, escapes: template, interpolation: template ? "${" : null };
  }
  if (quote !== '"' && quote !== "'") {
    return null;
  }
  const triple = quote.repeat("'''".length);
  const heredoc = (language === "elixir" || language === "dart") && source.startsWith(triple, start);
  const close = heredoc ? triple : quote;
  const raw = language === "dart" && /(?<![\w$])r$/u.test(source.slice(0, start));
  const interpolation = { elixir: "#{", dart: "${", js: null, go: null }[language];
  return {
    open: close.length,
    close,
    multiline: heredoc || language === "elixir",
    escapes: !raw,
    interpolation: raw ? null : interpolation,
  };
}

/**
 * The end of a string literal, after blanking its inside. A quoted string without a closing quote ends at its line.
 * Code inside an interpolation stays visible.
 * @param {Scan} scan
 * @param {number} start
 * @param {Literal} literal
 * @param {ReadCode} readCode - the reader of code, which the code of an interpolation goes back to
 * @returns {number}
 */
function skipLiteral(scan, start, literal, readCode) {
  const { source } = scan;
  let index = start + literal.open;
  while (index < source.length) {
    if (literal.escapes && source[index] === "\\") {
      blank(scan.bare, index, index + PAIR_WIDTH);
      index += PAIR_WIDTH;
    } else if (source.startsWith(literal.close, index)) {
      return index + literal.close.length;
    } else if (literal.interpolation !== null && source.startsWith(literal.interpolation, index)) {
      // The interpolation is code, which may hold further literals. Its opening brace lets a regex literal follow.
      scan.last = index + literal.interpolation.length - 1;
      index = readCode(scan, index + literal.interpolation.length, true);
    } else if (!literal.multiline && source[index] === "\n") {
      return index;
    } else {
      blank(scan.bare, index, index + 1);
      index += 1;
    }
  }
  return source.length;
}

/**
 * Whether the parenthesis at close ends the condition of an if, while, or for. Parentheses inside strings are blank in
 * the bare view, so counting them there finds the opening one.
 * @param {Scan} scan
 * @param {number} close
 * @returns {boolean}
 */
function closesCondition(scan, close) {
  let depth = 0;
  for (let index = close; index >= 0; index -= 1) {
    if (scan.bare[index] === ")") {
      depth += 1;
    } else if (scan.bare[index] === "(") {
      depth -= 1;
      if (depth === 0) {
        return CONDITION.test(scan.bare.slice(Math.max(0, index - LONGEST_WORD), index).join(""));
      }
    }
  }
  return false;
}

/**
 * Whether a slash at start can open a regex literal, judged by the code before it.
 * @param {Scan} scan
 * @param {number} start
 * @returns {boolean}
 */
function regexMayOpen(scan, start) {
  const { source, last } = scan;
  if (last < 0) {
    return true;
  }
  const previous = source.charAt(last);
  const before = source.slice(Math.max(0, last - LONGEST_WORD), last + 1);
  if (WORD.test(previous)) {
    return BEFORE_REGEX.test(before);
  }
  if (previous === ")") {
    return closesCondition(scan, last);
  }
  // A slash that closes a regex literal ends a value, so the slash after it divides. Any other slash opens a regex.
  if (previous === "/") {
    return last !== scan.regexEnd;
  }
  // A closing tag, a self-closing tag after a braced value, and a closed value all divide or end.
  const selfClosing = previous === "}" && source.charAt(start + 1) === ">";
  return !selfClosing && !VALUE_END.test(before);
}

/**
 * The end of the regex literal that opens at start, after blanking its inside, or null when the slash divides. A regex
 * literal closes on its own line.
 * @param {Scan} scan
 * @param {number} start
 * @returns {number | null}
 */
function skipRegex(scan, start) {
  const { source } = scan;
  if (scan.language !== "js" || source[start] !== "/" || !regexMayOpen(scan, start)) {
    return null;
  }
  let inClass = false;
  for (let index = start + 1; index < source.length && source[index] !== "\n"; index += 1) {
    const char = source[index];
    if (char === "\\") {
      index += 1;
    } else if (char === "/" && !inClass) {
      scan.regexEnd = index;
      blank(scan.bare, start + 1, index);
      return index + 1;
    } else {
      inClass = char === "[" || (inClass && char !== "]");
    }
  }
  return null;
}

/**
 * The end of the Elixir character literal that opens at start, such as ?" or ?#, or null when none opens there.
 * @param {Scan} scan
 * @param {number} start
 * @returns {number | null}
 */
function skipCharacter(scan, start) {
  const { source } = scan;
  if (scan.language !== "elixir" || source[start] !== "?" || /[\w?]/u.test(source.charAt(start - 1))) {
    return null;
  }
  const end = start + (source[start + 1] === "\\" ? PAIR_WIDTH : 1) + 1;
  blank(scan.bare, start + 1, end);
  return end;
}

/**
 * The end of the token that opens at start.
 * @param {Scan} scan
 * @param {number} start
 * @param {ReadCode} readCode
 * @returns {number}
 */
function skipToken(scan, start, readCode) {
  const comment = skipComment(scan, start);
  if (comment !== null) {
    return comment;
  }
  const literal = literalAt(scan, start);
  const end =
    literal === null
      ? (skipRegex(scan, start) ?? skipCharacter(scan, start) ?? start + 1)
      : skipLiteral(scan, start, literal, readCode);
  if (scan.source.charAt(start).trim() !== "") {
    scan.last = end - 1;
  }
  return end;
}

/**
 * Read code from start. Inside an interpolation, stop after the brace that closes it.
 * @param {Scan} scan
 * @param {number} start
 * @param {boolean} interpolated
 * @returns {number} the offset where reading stopped
 */
function scanCode(scan, start, interpolated) {
  let depth = 0;
  let index = start;
  while (index < scan.source.length) {
    const char = scan.source[index];
    if (interpolated && char === "}") {
      if (depth === 0) {
        scan.last = index;
        return index + 1;
      }
      depth -= 1;
    } else if (interpolated && char === "{") {
      depth += 1;
    }
    index = skipToken(scan, index, scanCode);
  }
  return index;
}

/**
 * Read one source file. The views it returns are as long as the text read, so an offset means the same in each.
 * @param {string} text
 * @param {Language} language
 * @returns {{ code: string, bare: string, lineComments: string[] }}
 */
export function scanSource(text, language) {
  const source = text.replaceAll("\r\n", "\n");
  // Split by code unit, as every offset above counts code units.
  const units = source.split("");
  /** @type {Scan} */
  const scan = { source, language, code: [...units], bare: [...units], lineComments: [], last: -1, regexEnd: -1 };
  scanCode(scan, 0, false);
  return { code: scan.code.join(""), bare: scan.bare.join(""), lineComments: scan.lineComments };
}
