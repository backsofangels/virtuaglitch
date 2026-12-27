// Where an effect picked from the list goes: at the end of a text(...) chain, never inside another statement.

/** Where the next (1) or previous (-1) `$:` block starts, wrapping around. As Alt+W and Alt+Q on strudel.cc. */
export function nextBlock(code: string, from: number, direction: 1 | -1): number | undefined {
  const starts = [...code.matchAll(/^[ \t]*\$:/gm)].map((m) => m.index);
  return direction > 0 ? (starts.find((s) => s > from) ?? starts[0]) : (starts.filter((s) => s < from).at(-1) ?? starts.at(-1));
}

/** Returns `code` with `call` added, and the position right after it. `line` is the cursor's line, from 0. */
export function insertCall(code: string, line: number, call: string): { code: string; end: number } {
  const lines = code.split('\n');
  const skippable = (l: string) => !l.trim() || l.trim().startsWith('//');
  const chained = (l: string) => l.trim().startsWith('.');
  const starts = (l: string) => !skippable(l) && /\btext\(/.test(l);

  let start = line;
  while (start > 0 && (skippable(lines[start]) || chained(lines[start]))) start--;
  if (!starts(lines[start] ?? '')) start = lines.reduce((last, l, i) => (starts(l) ? i : last), -1);

  // shortcut: a text( whose brackets span several lines is not followed, parse the code if people write that way
  let end = start;
  if (start < 0) {
    while (lines.length && !lines.at(-1)!.trim()) lines.pop();
    lines.push('text("hello")');
    end = lines.length - 1;
  } else {
    for (let next = end + 1; next < lines.length; next++) {
      if (chained(lines[next])) end = next;
      else if (!skippable(lines[next])) break;
    }
  }
  // a line of its own: a trailing // comment would swallow the call
  lines.splice(end + 1, 0, `  ${call}`);
  return { code: lines.join('\n'), end: lines.slice(0, end + 2).join('\n').length };
}
