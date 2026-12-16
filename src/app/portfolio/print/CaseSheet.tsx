import styles from './print.module.css';
import d from './case.module.css';
import type { AnnexFigure, DesignProjectSheet } from './design/content/types';
import type { LayoutCopy } from './copy';
import { aspectOf } from './imageInfo';
import type { CSSProperties, ReactNode } from 'react';

type CaseAnnex = NonNullable<DesignProjectSheet['annex']>;

/* ─────────────────────────────────────────────────────────────────
   Project case sheet (+ optional annex page):
   · drawings are toned to the page (./img/route.ts) and sit on it without
     a frame, taking whatever height is left — a sheet never overflows or
     leaves a hole;
   · long sheets take the full width with the caption below; compact ones
     stand at the left margin with the caption beside them — the caption
     uses the width such a sheet can't fill, the drawing gets its height;
   · the status sits as a seal in the header;
   · the index is the display number from PrintBrochure (cases are
     renumbered in reading order), not the one stored in content.
   ───────────────────────────────────────────────────────────────── */

/* Drawing URL toned for the page: blueprint on dark, paper on light. */
const toned = (src: string, dark: boolean) =>
  `/portfolio/print/img?src=${encodeURIComponent(src)}&tone=${dark ? 'blueprint' : 'paper'}`;

/* Document ciphers («16/08-2021-2-АС», «ES-0193/25») never break at their
   hyphens. A span rather than U+2011, which the print fonts don't have. */
function withCiphers(text: string) {
  return text.split(/([^\s«»(),]*\d[^\s«»(),]*-[^\s«»(),]+|[A-ZА-Я]+-\d[^\s«»(),]*)/).map((part, i) =>
    i % 2 ? <span key={i} className={d.cipher}>{part}</span> : part,
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden className={d.sealIcon}>
      <path d="M2 6.4l2.6 2.5L10 3.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Chrome({ pageNum, total, stamp, dark }: { pageNum: number; total: number; stamp: string; dark: boolean }) {
  return (
    <>
      <span className={`${styles.cornerL} ${styles.cornerTL}`} aria-hidden />
      <span className={`${styles.cornerL} ${styles.cornerTR}`} aria-hidden />
      <span className={`${styles.cornerL} ${styles.cornerBL}`} aria-hidden />
      <span className={`${styles.cornerL} ${styles.cornerBR}`} aria-hidden />
      <div className={`${styles.pageNum} ${dark ? styles.pageNumDark : ''}`}>
        {String(pageNum).padStart(2, '0')} / {total}
      </div>
      <div className={`${styles.pageStamp} ${dark ? styles.pageStampDark : ''}`}>{stamp}</div>
    </>
  );
}

/* Where the captions go. `room` is the height (mm) the drawings usually get
   on this kind of page; if stacked at full width with captions below they
   would have to shrink under SIDE_BELOW of the width, captions move aside. */
const SHEET_W = 178;
const CAPTION_H = 9;
const FIG_GAP = 5;
const SIDE_BELOW = 0.76;

async function Figures({ figs, dark, room, annex = false }: { figs: AnnexFigure[]; dark: boolean; room: number; annex?: boolean }) {
  const aspects = await Promise.all(figs.map((f) => aspectOf(f.drawing)));
  const stack = aspects.reduce((sum, a) => sum + 1 / a, 0);   // total height at width 1
  const fill = (room - figs.length * CAPTION_H - (figs.length - 1) * FIG_GAP) / (SHEET_W * stack);
  const side = fill < SIDE_BELOW;
  return (
    <div
      className={`${d.figs} ${side ? d.figsSide : ''} ${annex ? d.figsAnnex : ''}`}
      style={{ '--stack': stack.toFixed(4), '--gaps': figs.length - 1 } as CSSProperties}
    >
      {figs.map((fig, i) => (
        <figure key={fig.drawing} className={d.fig} style={{ '--ar': aspects[i].toFixed(4) } as CSSProperties}>
          <div className={d.plate}>
            <img src={toned(fig.drawing, dark)} alt={fig.caption} className={d.plateImg} />
          </div>
          <figcaption className={d.figCap}>
            <span className={d.figCapText}>{fig.caption}</span>
            <span className={d.figKind}>{withCiphers(fig.kind)}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/* Header shared by the case sheets and the ПЗТМ page: the title has the full
   width, client and place stand on their own lines, the status seal closes
   the row on the right. */
export function CaseHead({
  eyebrow,
  title,
  client,
  location,
  status,
  dark,
}: {
  eyebrow: string;
  title: ReactNode;
  client: string;
  location: string;
  status: string;
  dark: boolean;
}) {
  return (
    <header className={d.caseHead}>
      <div className={`${styles.eyebrow} ${styles.eyebrowRow} ${dark ? styles.eyebrowDark : ''}`}>{eyebrow}</div>
      <h2 className={d.sheetTitle}>{title}</h2>
      <div className={d.caseHeadRow}>
        <div className={d.sheetMeta}>
          <span className={d.sheetMetaClient}>{client}</span>
          <span>{location}</span>
        </div>
        <div className={d.seal}><CheckIcon />{status}</div>
      </div>
    </header>
  );
}

/* Three key figures. Outfit has no Cyrillic, so a value like «Р65» would mix
   two typefaces — such values are set whole in the body font. */
export function Metrics({ items }: { items: { value: string; unit?: string; label: string }[] }) {
  return (
    <div className={d.metricRow}>
      {items.map((m) => (
        <div key={m.label} className={d.metric}>
          <div className={d.metricValueRow}>
            <span className={`${d.metricValue} ${/[А-Яа-яЁё]/.test(m.value) ? d.metricValueCyr : ''}`}>
              {m.value === 'I' ? <span className={styles.romanOne}>I</span> : m.value}
            </span>
            {m.unit && <span className={d.metricUnit}>{m.unit}</span>}
          </div>
          <div className={d.metricLabel}>{m.label}</div>
        </div>
      ))}
    </div>
  );
}

export default function CaseSheet({
  p,
  index,
  pageNum,
  total,
  stamp,
  dark,
  labels,
}: {
  p: DesignProjectSheet;
  index: string;
  pageNum: number;
  total: number;
  stamp: string;
  dark: boolean;
  labels: LayoutCopy['caseStamp'];
}) {
  return (
    <section className={`${styles.page} ${dark ? styles.pageDark : styles.pageLight}`}>
      <Chrome pageNum={pageNum} total={total} stamp={stamp} dark={dark} />

      <div className={`${styles.pageInner} ${dark ? d.sheetDark : ''}`}>
        <CaseHead eyebrow={`${index} · ${p.category}`} title={p.title} client={p.client} location={p.location} status={p.status} dark={dark} />

        <p className={d.sheetLead}>{p.lead}</p>

        <Metrics items={p.metrics} />

        <Figures
          figs={[{ drawing: p.drawing, caption: p.drawingCaption, kind: p.drawingKind }, ...(p.extraDrawing ? [p.extraDrawing] : [])]}
          dark={dark}
          room={110}
        />

        <div className={d.scopeWrap}>
          <div className={d.scopeLabel}>{labels.scope}</div>
          <div className={d.scopeGrid}>
            {p.scope.map((s) => (
              <div key={s} className={d.scopeItem}>{s}</div>
            ))}
          </div>
        </div>

        <div className={d.sheetStage}>{withCiphers(p.stage)}</div>
      </div>
    </section>
  );
}

/* Follow-up page of extra drawings; shares the sheet's tone and index. */
export function CaseAnnexPage({
  annex,
  index,
  pageNum,
  total,
  stamp,
  dark,
}: {
  annex: CaseAnnex;
  index: string;
  pageNum: number;
  total: number;
  stamp: string;
  dark: boolean;
}) {
  const eyebrow = annex.eyebrow.replace(/^\s*[\d.]+\s*·\s*/, `${index} · `);
  return (
    <section className={`${styles.page} ${dark ? styles.pageDark : styles.pageLight}`}>
      <Chrome pageNum={pageNum} total={total} stamp={stamp} dark={dark} />

      <div className={`${styles.pageInner} ${dark ? d.sheetDark : ''}`}>
        <div className={`${styles.eyebrow} ${dark ? styles.eyebrowDark : ''}`}>{eyebrow}</div>
        <h2 className={d.sheetTitle}>{annex.title}</h2>
        <Figures figs={annex.figures} dark={dark} room={annex.metrics ? 190 : 230} annex />
        {annex.metrics && (
          <div className={d.annexMetrics}>
            {annex.metricsLabel && <div className={d.scopeLabel}>{annex.metricsLabel}</div>}
            <Metrics items={annex.metrics} />
          </div>
        )}
      </div>
    </section>
  );
}
