/**
 * Data-fetching layer.
 * All functions are safe to call from Server Components (RSC).
 *
 * Every table is read whole through one cached reader (see `cachedTable`);
 * the exported functions only filter that list. Seed data is used when Supabase
 * is not configured, and as a last resort when the database is down and no good
 * copy is left — never written to the cache.
 */

import { unstable_cache } from 'next/cache';
import { createServerClient } from './supabase-server';
import { CACHE_TAGS, type CacheTag } from './cache-tags';
import { notifyServerError } from './notify';
import type { Project, Service, DesignProject, MaintenanceProject, WorkType, Testimonial, Partner } from './types';
import { SQL_PROJECTS } from './sql-projects';
import { SQL_MAINTENANCE } from './sql-maintenance';

// ── Seed data (used as fallback / initial content) ─────────────
// Real projects sourced from supabase_migration_projects.sql.
// After the maintenance migration, 21 projects move to maintenance_projects
// (ids 3,4,5,6,9,10,11,13,14,17,19,20,24,25,27,28,29,30,33,34,36 in the original
// projects table). Until sql-projects.ts is regenerated post-migration, we
// filter them out from the dev seed so the СМР page stays consistent.
const MAINTENANCE_LEGACY_IDS = new Set([3, 4, 5, 6, 9, 10, 11, 13, 14, 17, 19, 20, 24, 25, 27, 28, 29, 30, 33, 34, 36]);
const SEED_PROJECTS: Project[] = SQL_PROJECTS.filter(p => !MAINTENANCE_LEGACY_IDS.has(p.id));

const SEED_SERVICES: Service[] = [
  {
    id: 1, direction: 'design', order_index: 1, icon: '📐',
    title: 'Инженерно-геодезические изыскания',
    description: 'Топографическая съёмка, разбивочные работы, мониторинг деформаций, создание геодезических сетей.',
    created_at: '',
  },
  {
    id: 2, direction: 'design', order_index: 2, icon: '🗺️',
    title: 'Инженерно-геологические изыскания',
    description: 'Бурение скважин, лабораторные испытания грунтов, оценка сейсмичности, гидрогеологические отчёты.',
    created_at: '',
  },
  {
    id: 3, direction: 'design', order_index: 3, icon: '📋',
    title: 'Проектные работы полного цикла',
    description: 'Разработка ПСД и рабочей документации, сопровождение прохождения государственной экспертизы, авторский надзор.',
    created_at: '',
  },
  {
    id: 9, direction: 'design', order_index: 4, icon: '🧭',
    title: 'Комплексные инженерные изыскания',
    description: 'Разработка геодезических, геологических, экологических, гидрологических и археологических изысканий для обоснования проектных решений.',
    created_at: '',
  },
  {
    id: 10, direction: 'design', order_index: 5, icon: '🏭',
    title: 'Проектирование производственных объектов',
    description: 'Технологическое проектирование объектов производственного назначения: заводы, комбинаты, промышленные комплексы.',
    created_at: '',
  },
  {
    id: 11, direction: 'design', order_index: 6, icon: '🏛️',
    title: 'Проектирование жилых и гражданских объектов',
    description: 'Технологическое проектирование зданий и сооружений жилищно-гражданского назначения с учётом действующих норм и стандартов.',
    created_at: '',
  },
  {
    id: 12, direction: 'design', order_index: 7, icon: '🚆',
    title: 'Проектирование транспортной инфраструктуры',
    description: 'Технологическое проектирование объектов инфраструктуры транспорта, связи и коммуникаций, включая железнодорожные и автодорожные объекты.',
    created_at: '',
  },
  {
    id: 13, direction: 'design', order_index: 8, icon: '⚡',
    title: 'Проектирование инженерных систем и сетей',
    description: 'Разработка проектной документации для инженерных систем: электроснабжение, водоснабжение, теплоснабжение, слаботочные сети.',
    created_at: '',
  },
  {
    id: 14, direction: 'design', order_index: 9, icon: '🔩',
    title: 'Проектирование реконструкции и усиления',
    description: 'Строительное проектирование реконструкции зданий и сооружений, а также усиление несущих конструкций для каждого из направлений деятельности.',
    created_at: '',
  },
  {
    id: 4, direction: 'construction', order_index: 1, icon: '🛤️',
    title: 'Строительство ж/д инфраструктуры',
    description: 'Путевые работы, балластировка, укладка рельсошпальной решётки, строительство станций и разъездов.',
    created_at: '',
  },
  {
    id: 5, direction: 'construction', order_index: 2, icon: '🏗️',
    title: 'Инженерные коммуникации',
    description: 'Водоснабжение, канализация, теплоснабжение, газопроводы, электроснабжение.',
    created_at: '',
  },
  {
    id: 6, direction: 'construction', order_index: 3, icon: '🏢',
    title: 'Промышленное строительство',
    description: 'Производственные здания, склады, депо, технологические сооружения «под ключ».',
    created_at: '',
  },
  {
    id: 7, direction: 'control', order_index: 1, icon: '🔬',
    title: 'Строительный контроль и надзор',
    description: 'Технический надзор заказчика, авторский надзор, входной и операционный контроль качества.',
    created_at: '',
  },
  {
    id: 8, direction: 'control', order_index: 2, icon: '🚚',
    title: 'Поставка материалов и техники',
    description: 'Поставка строительных материалов, специализированной техники и путевого оборудования.',
    created_at: '',
  },
];

// ── Helpers ────────────────────────────────────────────────────

export function isSupabaseConfigured(): boolean {
  return (
    !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_URL !== 'your_supabase_project_url'
  );
}

type Supabase = ReturnType<typeof createServerClient>;

/**
 * Safety net for edits made past the admin panel (direct SQL, migrations).
 * Admin writes don't wait for it: they expire the table's tag right away
 * (src/lib/revalidate.ts).
 */
const CACHE_SECONDS = 300;

interface TableRead<T> {
  rows: T[];
  /** Set when `rows` is the stale seed standing in for an unreachable database. */
  failure: unknown;
}

/**
 * Cached reader of one table.
 *
 * The query throws inside `unstable_cache`, so a failure is never stored as
 * data: while an entry exists, Next keeps serving the last good one. The seed is
 * substituted outside the cache, only when there is neither an entry nor a good
 * copy in this process.
 *
 * The live site and a production build never publish the stale seed: they fail,
 * and Next keeps the last good page (ALLOW_SEED=1 overrides, as in
 * build-pdf.mjs). The seed is for work without a database: dev and CI.
 *
 * A table with no rows counts as a failure too: a dropped read policy answers
 * 200 with an empty list, and the whole registry would vanish from the site.
 */
function cachedTable<T>(
  tag: CacheTag,
  seed: T[],
  query: (supabase: Supabase) => PromiseLike<{ data: unknown; error: unknown }>,
  { mayBeEmpty = false } = {},
): () => Promise<TableRead<T>> {
  const read = unstable_cache(
    async (): Promise<T[]> => {
      try {
        const { data, error } = await query(createServerClient());
        if (error) throw error;
        const rows = (data as T[] | null) ?? [];
        if (rows.length === 0 && !mayBeEmpty) throw new Error('пришёл пустой список: проверьте права на чтение');
        return rows;
      } catch (e) {
        // Reported from here: for a stale entry Next swallows this error and
        // nothing outside the cache ever sees it.
        await notifyServerError(`база: ${tag}`, e);
        throw e;
      }
    },
    [`table:${tag}`],
    { tags: [tag], revalidate: CACHE_SECONDS },
  );

  let lastGood: T[] | null = null;

  return async () => {
    if (!isSupabaseConfigured()) return { rows: seed, failure: null };
    try {
      lastGood = await read();
      return { rows: lastGood, failure: null };
    } catch (e) {
      if (lastGood) {
        console.error(`[data] ${tag}: database failed, serving the last good copy:`, e);
        return { rows: lastGood, failure: null };
      }
      if (process.env.NODE_ENV === 'production' && process.env.ALLOW_SEED !== '1') throw e;
      console.error(`[data] ${tag}: database failed, serving seed:`, e);
      return { rows: seed, failure: e };
    }
  };
}

/**
 * One row of a table, or null (→ 404) when it doesn't exist. A row missing from
 * the seed during an outage proves nothing, so that case throws: an error page
 * isn't cached, a 404 would be.
 */
function findRow<T>({ rows, failure }: TableRead<T>, match: (row: T) => boolean): T | null {
  const row = rows.find(match);
  if (!row && failure) throw failure;
  return row ?? null;
}

// ── Projects ───────────────────────────────────────────────────

const readProjects = cachedTable<Project>(CACHE_TAGS.projects, SEED_PROJECTS, (supabase) =>
  supabase.from('projects').select('*').order('year', { ascending: false }),
);

export async function getProjects(category?: string): Promise<Project[]> {
  const { rows } = await readProjects();
  return category ? rows.filter((p) => p.category === category) : rows;
}

export async function getProjectBySlug(slug: string): Promise<Project | null> {
  return findRow(await readProjects(), (p) => p.slug === slug);
}

export async function getProjectSlugs(): Promise<string[]> {
  return (await getProjects()).map((p) => p.slug);
}

// ── Maintenance Projects ───────────────────────────────────────

const SEED_MAINTENANCE: MaintenanceProject[] = SQL_MAINTENANCE;

const readMaintenance = cachedTable<MaintenanceProject>(CACHE_TAGS.maintenance, SEED_MAINTENANCE, (supabase) =>
  supabase.from('maintenance_projects').select('*').order('created_at', { ascending: false }),
);

export async function getMaintenanceProjects(
  workType?: WorkType
): Promise<MaintenanceProject[]> {
  const { rows } = await readMaintenance();
  return workType ? rows.filter((p) => p.work_type === workType) : rows;
}

export async function getMaintenanceProjectBySlug(
  slug: string
): Promise<MaintenanceProject | null> {
  return findRow(await readMaintenance(), (p) => p.slug === slug);
}

export async function getMaintenanceSlugs(): Promise<string[]> {
  return (await getMaintenanceProjects()).map((p) => p.slug);
}

// ── Services ───────────────────────────────────────────────────

const readServices = cachedTable<Service>(CACHE_TAGS.services, SEED_SERVICES, (supabase) =>
  supabase.from('services').select('*').order('order_index', { ascending: true }),
);

export async function getServices(
  direction?: Service['direction']
): Promise<Service[]> {
  const { rows } = await readServices();
  return direction ? rows.filter((s) => s.direction === direction) : rows;
}

// ── Featured projects (for homepage) ──────────────────────────

export async function getFeaturedProjects(): Promise<Project[]> {
  const all = await getProjects();
  return all.filter((p) => p.featured).slice(0, 6);
}

// ── Map projects (have coordinates) ───────────────────────────

export async function getMapProjects(): Promise<Project[]> {
  const all = await getProjects();
  return all.filter((p) => p.x_map !== null && p.y_map !== null);
}

// ── Project categories (for filter UI) ────────────────────────

export function getProjectCategories(): string[] {
  return [...new Set(SEED_PROJECTS.map((p) => p.category))];
}

// ── Design Projects ────────────────────────────────────────────

const SEED_DESIGN_PROJECTS: DesignProject[] = [
  {
    id: 1, number: 12, client: 'ТОО «КазГеоруд»',
    works: ['Инженерно-геодезические и инженерно-геологические изыскания', 'Разработка трассы двух ж.д. путей для отстоя вагонов', 'Проектирование постоянных снегозащитных заборов', 'Разработка проектно-сметной документации', 'Разработка проекта организации строительства', 'Защита проектных решений при прохождении гос. экспертизы'],
    category: 'full-cycle', location: 'Актюбинская область', year: null, status: 'completed',
    slug: 'design-1', description: 'Полный цикл проектирования двух железнодорожных путей для отстоя вагонов с изысканиями, ПСД и экспертизой.', images: [], featured: true, created_at: '',
  },
  {
    id: 2, number: 51, client: 'ТОО «KTZH-Khorgos Gateway»',
    works: ['Изготовление рабочего проекта', 'Проведение инженерно-геодезических и инженерно-геологических изысканий', 'Разработка проекта организации строительства', 'Сопровождение при прохождении экспертизы в РГП «ГОСЭКСПЕРТИЗА»'],
    category: 'full-cycle', location: null, year: null, status: 'completed',
    slug: 'design-2', description: 'Рабочий проект ж.д. подъездного пути с полным циклом изысканий и прохождением государственной экспертизы.', images: [], featured: true, created_at: '',
  },
  {
    id: 3, number: 87, client: 'АО «Уральская сталь»',
    works: ['Проектирование железнодорожных путей общего пользования для комплекса по производству цельнокатаных ж.д. колёс мощностью 360 тыс. шт. в год на территории металлургического комбината АО «Уральская Сталь»'],
    category: 'design', location: 'Новотроицк', year: null, status: 'completed',
    slug: 'design-3', description: 'Проектирование железнодорожных путей для крупнейшего в СНГ комплекса по производству ж.д. колёс.', images: [], featured: true, created_at: '',
  },
  {
    id: 4, number: 62, client: 'Актюбинский сталеплавильный завод',
    works: ['Разработка ТЭО путевого железнодорожного развития на территории Актюбинского сталеплавильного завода'],
    category: 'feasibility', location: 'Актобе', year: null, status: 'completed',
    slug: 'design-4', description: 'Технико-экономическое обоснование развития путевого хозяйства для крупного металлургического предприятия.', images: [], featured: true, created_at: '',
  },
  {
    id: 5, number: 4, client: 'ИП «Жанажанов Б.С.»',
    works: ['Изготовление рабочего проекта', 'Проведение инженерно-геодезических изысканий', 'Разработка технической возможности примыкания', 'Разработка проектно-сметной документации', 'Сопровождение при прохождении ведомственных экспертиз'],
    category: 'full-cycle', location: null, year: null, status: 'completed',
    slug: 'design-5', description: 'Рабочий проект ж.д. подъездного пути с полным пакетом ПСД и экспертным сопровождением.', images: [], featured: false, created_at: '',
  },
];

// ── Testimonials (client letters) ──────────────────────────────
// Real letters addressed to West Capital Construction LLP (the group's
// contracting entity) — text is verbatim, do not rename the company.

const SEED_TESTIMONIALS: Testimonial[] = [
  {
    id: 1,
    client: 'ТОО «УКИЗ Актобе» · Aktobe Industrial Zone',
    signatory: 'Тулебаев А. Н.', role: 'Директор',
    date_label: 'договор от 5 января 2020 года',
    category: 'Содержание · 4,5 км',
    project:
      'Текущее содержание и обслуживание подъездного железнодорожного пути в Индустриальной Зоне Актобе. 6 стрелочных переводов, 4,5 км путей, повышенный путь 140 м, две рампы 140 м, сливо-наливная эстакада для СУГ, 5 водопропускных труб ⌀1 м, 7 переездов.',
    quote:
      'Качественно и своевременно устраняются все дефекты, которые выявляются при осмотре и обходе железнодорожных путей. … Ответственность и профессионализм работников West Capital Construction LLP позволяют нам быть уверенными в безопасной эксплуатации наших подъездных железнодорожных путей.',
    order_index: 0, published: true, created_at: '',
  },
  {
    id: 2,
    client: 'ТОО «Актюбинская медная компания»',
    signatory: 'Бондаренко Н. С.', role: 'Генеральный директор',
    date_label: null,
    category: 'Переборка · 63 км',
    project:
      'Переборка старогодней рельсошпальной решётки в объёме 63 км на базе АМК, п. Коктау, Хромтауский район.',
    quote:
      'Со своей стороны хотим отметить высококвалифицированный персонал, который ответственно подошёл к выполнению поставленной задачи, и качественно в установленные договором сроки выполнил данные работы. West Capital Construction LLP имеет всю необходимую технику и оборудование для выполнения как демонтажных, так и строительно-монтажных работ…',
    order_index: 1, published: true, created_at: '',
  },
  {
    id: 3,
    client: 'ТОО «Актюбинская медная компания»',
    signatory: 'Бондаренко Н. С.', role: 'Генеральный директор',
    date_label: null,
    category: 'Содержание · 7,2 км + 20 км',
    project:
      'Текущее содержание подъездных путей АМК в Коктау общей протяжённостью 7,2 км, 9 стрелочных переводов, 5 погрузочно-выгрузочных путей. Дочерняя ТОО «КазГеоруд» — соединительный участок ст. Жем — Терминал и 4 погрузочно-выгрузочных пути общей протяжённостью 20 км.',
    quote:
      'Техническое обслуживание и текущее содержание такого путевого развития требует большой ответственности и профессионального внимания. Исходя из этого был заключён договор … с West Capital Construction LLP, т. к. их специалисты зарекомендовали себя как профессиональные и добросовестные работники.',
    order_index: 2, published: true, created_at: '',
  },
  {
    id: 4,
    client: 'ТОО «Актюбинская медная компания»',
    signatory: 'Бондаренко Н. С.', role: 'Генеральный директор',
    date_label: 'договор от 21 сентября 2018 года',
    category: 'Реконструкция · ст. Рудная',
    project:
      'Строительство соединительных путей в рамках реконструкции внутриплощадочных путей по станции Рудная. Соединительный путь № 7, путь № 1С, повышенные пути № 12 и № 13, энергетическая часть.',
    quote:
      'Сотрудники компании оперативно и качественно решали многочисленные вопросы, возникающие в процессе строительства… Профессионализм и добросовестность, передовой опыт сотрудников West Capital Construction LLP позволяют нам порекомендовать их как надёжную команду для осуществления строительных проектов любой сложности.',
    order_index: 3, published: true, created_at: '',
  },
  {
    id: 5,
    client: 'ТОО «Зерде-Керамика Актобе»',
    signatory: 'Тлеукабылов Е. Р.', role: 'Директор',
    date_label: 'на содержании с сентября 2021 года',
    category: 'Строительство · 481 м',
    project:
      'Подъездной железнодорожный путь общей протяжённостью 481 м: повышенный путь 126 м, погрузочно-выгрузочная рампа 70 м, круглая ж/б водопропускная труба ⌀1 м, неохраняемый ж/д переезд.',
    quote:
      'Учитывая добросовестность и ответственность работников West Capital Construction LLP, а также серьёзный подход к выполняемой работе, мы уверены в безопасности эксплуатации железнодорожного пути и надеемся на дальнейшее сотрудничество.',
    order_index: 4, published: true, created_at: '',
  },
  {
    id: 6,
    client: 'ТОО «Зерде-Керамика Актобе»',
    signatory: 'Тлеукабылов Е. Р.', role: 'Директор',
    date_label: null,
    category: 'Демонтаж · 6,7 км',
    project:
      'Демонтажные работы на ст. Айтеке Би. Демонтировано 6,7 км пути и 7 стрелочных переводов, выполнена переборка и складирование материалов верхнего строения пути по группам годности.',
    quote:
      'Ваши специалисты справились с выполнением данных работ качественно и, что немаловажно, в установленные сроки, что подтверждает Вашу ответственность и подготовленность. Учитывая, что Ваша компания работала с нами при строительстве наших объектов, при обслуживании железнодорожных путей, а теперь и при выполнении демонтажных работ, мы выражаем готовность на ещё более плодотворную работу и дальнейшие доверительные отношения.',
    order_index: 5, published: true, created_at: '',
  },
  {
    id: 7,
    client: 'ТОО «Компания Фаэтон»',
    signatory: 'Русманова В. Ю.', role: 'Директор',
    date_label: 'на содержании с 20 октября 2018 года',
    category: 'Содержание · рампа 70 м',
    project:
      'Техническое обслуживание и текущее содержание подъездного железнодорожного пути. Погрузочно-выгрузочная рампа 70 м, круглая ж/б водопропускная труба ⌀1 м, два неохраняемых переезда с настилом из ж/б плит, кюветы для отвода талых вод.',
    quote:
      'Обход, осмотр и исправление дефектов подъездного пути осуществляется качественно и своевременно. Ответственность, добросовестность и профессионализм работников West Capital Construction LLP дают нам уверенность в безопасной эксплуатации нашего подъездного железнодорожного пути.',
    order_index: 6, published: true, created_at: '',
  },
  {
    id: 8,
    client: 'ТОО «АлтынНуран»',
    signatory: 'Мурзабеков Ж. Н.', role: 'Директор',
    date_label: 'на содержании с сентября 2019 года',
    category: 'Содержание · 115 м',
    project:
      'Текущее содержание и обслуживание подъездного железнодорожного пути общей протяжённостью 115 м с вагонными железнодорожными весами в г. Актобе.',
    quote:
      'В течение всего срока технического обслуживания все работы по текущему содержанию железнодорожного пути и сооружений выполнялись высококвалифицированными специалистами West Capital Construction LLP. … Мы уверены в безопасности эксплуатации железнодорожного пути и надеемся на дальнейшее сотрудничество.',
    order_index: 7, published: true, created_at: '',
  },
  {
    id: 9,
    client: 'ТОО «Синтез Урал»',
    signatory: 'Морозов С. А.', role: 'Директор',
    date_label: 'на содержании с ноября 2024 года',
    category: 'Строительство · 500 м',
    project:
      'Строительство подъездного железнодорожного пути ТОО «Синтез Урал» к объекту по производству смесевых продуктов мощностью 20 тыс. тонн в год. ЗКО, г. Уральск, с. Кардон, ст. Кардон, ст-е 1/1. Общая протяжённость 500 м, сливо-наливная эстакада для СУГ, вагонные весы, лебёдка.',
    quote:
      'Хочется отметить профессионализм и ответственность работников West Capital Construction LLP, а также оперативность решения вопросов, возникавших в ходе строительства. Высокий уровень организационной работы позволил качественно и в срок сдать объект в эксплуатацию.',
    order_index: 8, published: true, created_at: '',
  },
  {
    id: 10,
    client: 'ТОО «Portal KZ»',
    signatory: 'Нышанов М. М.', role: 'Директор',
    date_label: null,
    category: 'Строительство · ст. Никельтау',
    project:
      'Строительство железнодорожного подъездного пути по ст. Никельтау, Актюбинского отделения перевозок АО «НК «КТЖ» — «Грузовые перевозки».',
    quote:
      'Строительство выполнено с чётким выполнением всех условий договора: работа была выполнена в срок, в соответствии с техническим заданием, с соблюдением технических требований. … В процессе выполнения рабочей документации между нашими организациями сложилась хорошая практика оперативного взаимодействия в согласовании технических решений и предложений.',
    order_index: 9, published: true, created_at: '',
  },
  {
    id: 11,
    client: 'ИП «Жанажанов Б. С.»',
    signatory: 'Жанажанов Б. С.', role: 'Индивидуальный предприниматель',
    date_label: null,
    category: 'Строительство · 200 м',
    project:
      'Строительство железнодорожного подъездного пути на ст. Жинишке, филиал АО «НК «КТЖ» — Актюбинское отделение магистральной сети. Подъездной путь 200 м, вагонные весы, подкрановый путь с козловым краном.',
    quote:
      'Благодаря профессиональному подходу к выполнению своей работы сотрудниками West Capital Construction LLP строительство нашего железнодорожного пути необщего пользования было завершено раньше намеченного срока, при этом качество и надёжность построенного объекта достойны самых высоких оценок.',
    order_index: 10, published: true, created_at: '',
  },
  {
    id: 12,
    client: 'ТОО «Нефтестройсервис ЛТД» · NSS',
    signatory: 'Отаров Р. К.', role: 'Директор',
    date_label: '01 ноября 2022',
    category: 'Строительство · ст. Тендык',
    project:
      'Строительство железнодорожного подъездного пути на базе ТОО «Нефтестройсервис ЛТД» по ст. Тендык, филиала АО «НК «КТЖ» — Атырауское отделение магистральной сети. Атырауская область, Геологский а/о, аул Новокирпичный.',
    quote:
      'Работы были выполнены в соответствии с действующими строительными нормами и правилами, согласно техническому заданию и условиям контракта, с надлежащим качеством и в установленный срок. … Компания West Capital Construction LLP проявила себя как высокопрофессиональная компания с наличием квалифицированных кадров, оперативно и качественно решающая поставленные задачи.',
    order_index: 11, published: true, created_at: '',
  },
  {
    id: 13,
    client: 'ЧЛ «Ни К. А.»',
    signatory: 'Ни К. А.', role: 'Частный заказчик',
    date_label: null,
    category: 'Строительство · 41 разъезд',
    project:
      'Строительство подъездного железнодорожного пути по станции Актобе-II, филиала АО «НК «КТЖ» — Грузовые перевозки. г. Актобе, район Алматы, 41 разъезд, участок № 547.',
    quote:
      'За время работы компания показала себя как исполнительный подрядчик, выполняющий договорные обязательства с превосходным качеством работ и в установленные сроки.',
    order_index: 12, published: true, created_at: '',
  },
  {
    id: 14,
    client: 'ТОО «СП «Сине Мидас Строй»',
    signatory: 'Иманкулова Б. Т.', role: 'Исполнительный директор',
    date_label: null,
    category: 'Демонтаж · 850 м',
    project:
      'Демонтаж подъездного железнодорожного пути на станции Ногайты, филиал «КТЖ» — «Актюбинское отделение магистральной сети» протяжённостью 850 м и повышенного пути 288 м из бетонных блоков.',
    quote:
      'Не можем не отметить высокий профессионализм работников West Capital Construction LLP, а также максимальную ответственность при выполнении поставленных задач. … Учитывая то, что работы выполнены в установленные сроки и их качество не оставляет сомнений, надеемся на ещё более тесное сотрудничество…',
    order_index: 13, published: true, created_at: '',
  },
  {
    id: 15,
    client: 'ТОО «ПГС-Тамды»',
    signatory: 'Испанов А. К.', role: 'Директор',
    date_label: null,
    category: 'Строительство · ст. Тамды',
    project:
      'Строительство железнодорожного подъездного пути на базе «ПГС-Тамды» по ст. Тамды, Актюбинского отделения АО «НК «КТЖ». Актюбинская область, Алгинский район, с. Тамды.',
    quote:
      'Профессиональный и ответственный подход к выполнению своей работы сотрудниками West Capital Construction LLP обеспечил строительство нашего железнодорожного пути необщего пользования раньше намеченного срока, при этом качество и надёжность построенного объекта не вызывают сомнений. … Все согласования и переговоры с сотрудниками АО «НК «КТЖ» велись специалистами West Capital Construction LLP…',
    order_index: 14, published: true, created_at: '',
  },
];

const readTestimonials = cachedTable<Testimonial>(CACHE_TAGS.testimonials, SEED_TESTIMONIALS, (supabase) =>
  supabase
    .from('testimonials')
    .select('*')
    .order('order_index', { ascending: true })
    .order('id', { ascending: true }),
  { mayBeEmpty: true },
);

export async function getTestimonials(): Promise<Testimonial[]> {
  // Published filter applied here so seed and DB behave the same.
  const { rows } = await readTestimonials();
  return rows.filter((t) => t.published);
}

// ── Partners (logo marquee) ────────────────────────────────────
// Logo files live in /public/partners; logo_url is the URL-encoded path.

const SEED_PARTNER_FILES: { file: string; name: string }[] = [
  { file: '9.png',          name: 'Қазақстан Темір Жолы' },
  { file: '1.png',          name: 'Русская Медная Компания' },
  { file: '5554453.png',    name: 'Урал Синтез' },
  { file: '645b7c47-e4a5-4c84-b1ef-17bd24e7e09d.jpg', name: 'Группа Синтез' },
  { file: '4.png',          name: 'Shubarkol Premium' },
  { file: '7.png',          name: 'Altynex' },
  { file: 'metprom-logo-rus-Photoroom.png',             name: 'Метпром' },
  { file: '1637e7d5-4f7c-42f8-a84d-5aeef15cf0a6.jpg',  name: 'Тенізшевройл' },
  { file: '20bd4962-9777-4243-9b6d-e953b080c142.jpg',  name: 'Khorgos Gateway' },
  { file: 'QB_-01_1__.png', name: 'Qazaq Bitum' },
  { file: '5.png',          name: 'NSS' },
  { file: '3.png',          name: 'Синe Мидас Строй' },
  { file: '6.png',          name: 'Актобе Стекло' },
  { file: 'Снимок экрана 2025-06-21 162017-Photoroom.png', name: 'СПК «Актобе»' },
  { file: '7a29c2e4-bc43-4817-8212-f7e985ee9929.jpg',  name: 'СПС Энерго' },
  { file: '2.png',          name: 'Зерде Керамика' },
  { file: 'cinkler.png',    name: 'Цинклер' },
  { file: 'adala-group.png', name: 'Adala Group' },
];

const SEED_PARTNERS: Partner[] = SEED_PARTNER_FILES.map((p, i) => ({
  id: i + 1,
  name: p.name,
  logo_url: `/partners/${p.file.split('/').map(encodeURIComponent).join('/')}`,
  order_index: i,
  published: true,
  created_at: '',
}));

const readPartners = cachedTable<Partner>(CACHE_TAGS.partners, SEED_PARTNERS, (supabase) =>
  supabase
    .from('partners')
    .select('*')
    .order('order_index', { ascending: true })
    .order('id', { ascending: true }),
  { mayBeEmpty: true },
);

export async function getPartners(): Promise<Partner[]> {
  // Published filter applied here so seed and DB behave the same.
  const { rows } = await readPartners();
  return rows.filter((p) => p.published);
}

// ── Design Projects (fetchers) ────────────────────────────────

const readDesign = cachedTable<DesignProject>(CACHE_TAGS.design, SEED_DESIGN_PROJECTS, (supabase) =>
  supabase.from('design_projects').select('*').order('id', { ascending: true }),
);

export async function getDesignProjects(category?: string): Promise<DesignProject[]> {
  const { rows } = await readDesign();
  return category ? rows.filter((p) => p.category === category) : rows;
}

export async function getDesignProjectById(id: number): Promise<DesignProject | null> {
  return findRow(await readDesign(), (p) => p.id === id);
}

export async function getDesignProjectBySlug(slug: string): Promise<DesignProject | null> {
  return findRow(await readDesign(), (p) => p.slug === slug);
}
