import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

// React appends `px` to bare numbers in inline styles, so `padding: 24` is 24
// real pixels at every window size instead of 24 design pixels. Lengths are
// rem strings (see useUiScale). Zero needs no unit, and real viewport
// coordinates are computed, never literals.
const COMPONENTS = join(__dirname, 'components');

const LENGTH =
  '(?:padding|margin)(?:Top|Right|Bottom|Left)?|(?:row|column)?[gG]ap|(?:min|max)?(?:[wW]idth|[hH]eight)|top|right|bottom|left|fontSize|borderRadius';
const NUMBER = '-?\\d+(?:\\.\\d+)?';
// `width: 24,` or `width: open ? 0 : 24,`
const BARE_LENGTH = new RegExp(
  `(?:^|[\\s{,])(?:${LENGTH}): (?:[^'"\`{},:]+ \\? (${NUMBER}) : )?(${NUMBER})(?=[,\\s}])`
);

const nonZero = (n: string | undefined) => n !== undefined && Number(n) !== 0;

function isBareLength(line: string): boolean {
  const match = BARE_LENGTH.exec(line);
  return match !== null && (nonZero(match[1]) || nonZero(match[2]));
}

it('recognizes bare pixel lengths', () => {
  expect(isBareLength('  paddingTop: fill ? 0 : 24,')).toBe(true);
  expect(isBareLength('  marginRight: showEq ? -12 : 0,')).toBe(true);
  expect(isBareLength('  style={{ width: 24 }}')).toBe(true);
  expect(isBareLength("  paddingTop: fill ? 0 : '24rem',")).toBe(false);
  expect(isBareLength('  minWidth: 0, flex: 1')).toBe(false);
});

it('authors every inline length in rem', () => {
  const hits = readdirSync(COMPONENTS)
    .filter((name) => name.endsWith('.tsx'))
    .flatMap((name) =>
      readFileSync(join(COMPONENTS, name), 'utf8')
        .split('\n')
        .flatMap((line, i) => (isBareLength(line) ? [`${name}:${i + 1}: ${line.trim()}`] : []))
    );
  expect(hits).toEqual([]);
});
