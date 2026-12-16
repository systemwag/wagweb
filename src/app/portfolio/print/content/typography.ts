import { Children, createElement, isValidElement, type ReactNode } from 'react';

/* ─────────────────────────────────────────────────────────────────
   Non-breaking spaces for the brochure copy. The content files keep
   plain spaces; these passes glue what must not split at a line end:
   «2 288,7 млн ₸», «24 МВт», «№ 10», «ст. Кенжалы», the dash and the
   middle dot (they stay at the end of the line, never at its start).
   ───────────────────────────────────────────────────────────────── */

const NB = '\u00A0';

/* File names and image paths go through the same objects as the copy. */
const PATH_KEYS = new Set(['drawing', 'scan', 'file', 'index']);

type Rule = [RegExp, string];

const COMMON: Rule[] = [
  [/(\d) (?=\d{3}(?!\d))/g, `$1${NB}`],
  [/ (?=[—·])/g, NB],
];

const RU: Rule[] = [
  ...COMMON,
  [/(\d) (?=(?:тыс\.|млн|млрд|км|м|мм|м²|га|кВ|кВА|МВт|МВА|т|г\/л|лет|год|стрел|пут|опор|вариант|резидент|категори)(?![а-яё]*-))/gi, `$1${NB}`],
  [/(тыс\.|млн) (?=[а-яё₸])/gi, `$1${NB}`],
  [/№ (?=\S)/g, `№${NB}`],
  [/(?<=^|[\s«(])(в|во|с|со|к|о|об|у|и|а|на|по|от|до|из|за|не|ст\.|г\.|р\.|с\.|пос\.|ул\.|ТОО|АО|РГП|ИП|ПС|ВЛ|кат\.) (?=\S)/gi, `$1${NB}`],
  [/(I{1,3}|IV|V) (?=категори)/g, `$1${NB}`],
];

const EN: Rule[] = [
  ...COMMON,
  [/(\d) (?=(?:km|m|mm|m²|ha|kV|kVA|MW|MVA|t|g\/l|mln|thousand|tonnes|years|turnouts|tracks|masts)\b)/g, `$1${NB}`],
  [/(mln) (?=₸)/g, `$1${NB}`],
  [/\b(No\.|Nos\.|ref\.|refs|category|Category|track|Ø) (?=[\dIVX])/g, `$1${NB}`],
];

function glue(text: string, rules: Rule[]): string {
  return rules.reduce((s, [re, to]) => s.replace(re, to), text);
}

/* JSX splits «№ {number} от» into separate strings — join them back first. */
function mergeText(nodes: ReactNode[]): ReactNode[] {
  return nodes.reduce<ReactNode[]>((out, node) => {
    const prev = out.at(-1);
    const isText = (n: ReactNode) => typeof n === 'string' || typeof n === 'number';
    if (out.length && isText(prev) && isText(node)) out[out.length - 1] = `${prev}${node}`;
    else out.push(node);
    return out;
  }, []);
}

function walk(value: unknown, rules: Rule[]): unknown {
  if (typeof value === 'string') return glue(value, rules);
  if (isValidElement<{ children?: ReactNode }>(value)) {
    const { children, ...props } = value.props;
    if (children === undefined) return value;
    const next = mergeText(Children.toArray(children)).map((child) => walk(child, rules) as ReactNode);
    return createElement(value.type, { ...props, key: value.key }, ...next);
  }
  if (Array.isArray(value)) return value.map((v) => walk(v, rules));
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, PATH_KEYS.has(k) ? v : walk(v, rules)]),
    );
  }
  return value;
}

export const typographRu = <T,>(content: T): T => walk(content, RU) as T;
export const typographEn = <T,>(content: T): T => walk(content, EN) as T;
