/**
 * A small CSS reader for the checks: nested rules with their declarations and line numbers. lightningcss would resolve
 * and rewrite the source, and the checks are about what a person wrote.
 */

export interface CssDeclaration {
  property: string;
  value: string;
  line: number;
}

export interface CssRule {
  /** The text before `{`: a selector list, or an at-rule such as `@layer components`. */
  prelude: string;
  line: number;
  declarations: CssDeclaration[];
  rules: CssRule[];
}

export interface CssFile {
  rules: CssRule[];
  /** At-rules without a block, such as `@import './button.css'`. */
  statements: { text: string; line: number }[];
  comments: { text: string; line: number }[];
}

export class CssSyntaxError extends Error {}

export function parseCss(source: string): CssFile {
  const file: CssFile = { rules: [], statements: [], comments: [] };
  const top: CssRule = { prelude: '', line: 1, declarations: [], rules: file.rules };
  const stack = [top];
  let line = 1;
  let text = '';
  let textLine = 1;
  let depth = 0;

  const add = (character: string): void => {
    if (text.trim() === '') textLine = line;
    text += character;
  };
  const endStatement = (): void => {
    const statement = text.trim();
    text = '';
    if (!statement) return;
    const rule = stack.at(-1)!;
    if (statement.startsWith('@') || rule === top) {
      file.statements.push({ text: statement, line: textLine });
      return;
    }
    const colon = statement.indexOf(':');
    if (colon === -1) throw new CssSyntaxError(`line ${textLine}: "${statement}" is not a declaration`);
    rule.declarations.push({
      property: statement.slice(0, colon).trim(),
      value: statement
        .slice(colon + 1)
        .trim()
        .replaceAll(/\s+/g, ' '),
      line: textLine,
    });
  };

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index]!;
    if (character === '/' && source[index + 1] === '*') {
      const end = source.indexOf('*/', index + 2);
      if (end === -1) throw new CssSyntaxError(`line ${line}: the comment has no end`);
      const comment = source.slice(index + 2, end);
      file.comments.push({ text: comment.trim(), line });
      line += comment.split('\n').length - 1;
      index = end + 1;
    } else if (character === '"' || character === "'") {
      let end = index + 1;
      while (end < source.length && source[end] !== character) end += source[end] === '\\' ? 2 : 1;
      add(source.slice(index, end + 1));
      index = end;
    } else if (character === '{') {
      const rule: CssRule = {
        prelude: text.trim().replaceAll(/\s+/g, ' '),
        line: textLine,
        declarations: [],
        rules: [],
      };
      text = '';
      stack.at(-1)!.rules.push(rule);
      stack.push(rule);
    } else if (character === '}') {
      endStatement();
      if (stack.length === 1) throw new CssSyntaxError(`line ${line}: "}" without "{"`);
      stack.pop();
    } else if (character === ';' && depth === 0) {
      endStatement();
    } else {
      if (character === '(') depth += 1;
      if (character === ')') depth -= 1;
      if (character === '\n') line += 1;
      add(character);
    }
  }
  if (stack.length > 1) throw new CssSyntaxError(`line ${stack.at(-1)!.line}: "{" without "}"`);
  endStatement();
  return file;
}

/** Splits at commas that are not inside brackets. */
export function splitList(text: string): string[] {
  const parts: string[] = [''];
  let depth = 0;
  for (const character of text) {
    if ('(['.includes(character)) depth += 1;
    if (')]'.includes(character)) depth -= 1;
    if (character === ',' && depth === 0) parts.push('');
    else parts[parts.length - 1] += character;
  }
  return parts.map((part) => part.trim());
}

export interface FlatRule {
  /** Every selector with the selectors around it filled in. */
  selectors: readonly string[];
  /** At-rules around it, outermost first. */
  atRules: readonly string[];
  declarations: readonly CssDeclaration[];
  line: number;
}

/** All rules of a file with nesting resolved. Enough to ask what a selector is about, not to match elements. */
export function flatten(rules: readonly CssRule[], parents = [''], atRules: readonly string[] = []): FlatRule[] {
  return rules.flatMap((rule) => {
    if (rule.prelude.startsWith('@')) {
      const inside = [...atRules, rule.prelude];
      const own = { selectors: parents, atRules: inside, declarations: rule.declarations, line: rule.line };
      return [...(rule.declarations.length > 0 ? [own] : []), ...flatten(rule.rules, parents, inside)];
    }
    const selectors = parents.flatMap((parent) =>
      splitList(rule.prelude).map((selector) => {
        if (selector.includes('&')) return selector.replaceAll('&', parent);
        return parent ? `${parent} ${selector}` : selector;
      }),
    );
    return [
      { selectors, atRules, declarations: rule.declarations, line: rule.line },
      ...flatten(rule.rules, selectors, atRules),
    ];
  });
}
