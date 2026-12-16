/**
 * Serializes structured data for `<script type="application/ld+json">`.
 * JSON.stringify leaves `<` untouched, so a DB string containing `</script>`
 * would close the tag and let the rest run as HTML. `<` is the same
 * character to a JSON parser.
 */
export function jsonLdHtml(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
