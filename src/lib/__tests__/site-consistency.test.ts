import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { EMAIL } from '@/lib/company-facts';

/**
 * Guards against two mistakes that already reached the live site: different
 * spellings of the company email on different pages, and links to files that are
 * not in public/.
 */
const ROOT = process.cwd();
const SOURCES = readdirSync(path.join(ROOT, 'src'), { recursive: true, encoding: 'utf8' })
  .filter((file) => /\.(tsx?|css)$/.test(file) && !file.includes('__tests__'))
  .map((file) => ({
    file: file.replaceAll('\\', '/'),
    text: readFileSync(path.join(ROOT, 'src', file), 'utf8'),
  }));

describe('company email', () => {
  it('is spelled the same everywhere', () => {
    const wrong = SOURCES.flatMap(({ file, text }) =>
      [...text.matchAll(/[\w.-]*arlan[\w.-]*@[\w.-]+\w/gi)]
        .filter(([email]) => email !== EMAIL)
        .map(([email]) => `${file}: ${email}`),
    );
    expect(wrong).toEqual([]);
  });
});

/** An example shown in an admin form field, not a link. */
const PLACEHOLDERS = ['/partners/logo.png'];

describe('files in public/', () => {
  it('exist for every literal link in the code', () => {
    // Comments may mention files that are gone; template strings are skipped.
    const link = /(["'`(])(\/[^"'`()\s${}]+\.(?:pdf|webp|png|jpe?g|avif|svg|ico|ttf|otf|woff2?|mp4|webm|glb|json))\1?/gi;
    const missing = SOURCES.flatMap(({ file, text }) =>
      [...text.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(link)]
        .map(([, , url]) => url)
        .filter((url) => !PLACEHOLDERS.includes(url))
        .filter((url) => !existsSync(path.join(ROOT, 'public', decodeURIComponent(url))))
        .map((url) => `${file}: ${url}`),
    );
    expect([...new Set(missing)]).toEqual([]);
  });
});
