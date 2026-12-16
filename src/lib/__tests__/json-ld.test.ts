import { describe, it, expect } from 'vitest';
import { jsonLdHtml } from '@/lib/json-ld';

describe('jsonLdHtml', () => {
  it('cannot close the surrounding <script> tag', () => {
    const html = jsonLdHtml({ name: '</script><script>alert(1)</script>' });
    expect(html).not.toContain('<');
  });

  it('round-trips through JSON.parse unchanged', () => {
    const data = { name: 'ТОО «West Arlan Group» <test>', items: [1, 'a<b'] };
    expect(JSON.parse(jsonLdHtml(data))).toEqual(data);
  });
});
