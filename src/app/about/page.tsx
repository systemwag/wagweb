import type { Metadata } from 'next';
import Link                from 'next/link';
import { Construction, TrainTrack, Truck, Ruler } from 'lucide-react';
import Footer              from '@/components/Footer/Footer';
import Fold                from '@/components/ui/Fold';
import DrawingHero         from '@/components/ui/DrawingHero';
import PageCta             from '@/components/ui/PageCta';
import { getProjects, getMaintenanceProjects, getDesignProjects } from '@/lib/data';
import { yearsOnMarket, BIN, LICENSES } from '@/lib/company-facts';
import { REQUEST_HREF }    from '@/components/Header/nav-links';
import styles              from './about.module.css';
import teamStyles          from './Team.module.css';

export const metadata: Metadata = {
  title: 'О компании',
  description:
    'West Arlan Group — инжиниринговая компания полного цикла из Актобе: проектирование, строительство и обслуживание инженерной инфраструктуры по всему Казахстану. Команда, миссия, цифры.',
};

/** `gold` — substring within `title` that gets the gold gradient on render. */
const values = [
  { title: 'Профессионализм и саморазвитие',          gold: 'Профессионализм',         desc: 'Бесспорный профессионализм и постоянное стремление к саморазвитию. Мы непрерывно совершенствуем свои знания и навыки, внедряя лучшие мировые практики в нашу работу.' },
  { title: 'Компетентная самостоятельность',          gold: 'Компетентная',            desc: 'Мы стремимся принимать обоснованные решения в рамках своих полномочий и несём ответственность за каждый шаг.' },
  { title: 'Уважение к\u00A0каждому клиенту',              gold: 'Уважение',                desc: 'Мы ценим доверие наших клиентов и обеспечиваем индивидуальный подход к\u00A0каждому.' },
  { title: 'Командный дух',                           gold: 'Командный дух',           desc: 'Мы ценим командную работу, создаём комфортные условия внутри коллектива и поддерживаем тёплые, дружеские отношения.' },
  { title: 'Порядок и чистота во всём',               gold: 'Порядок',                 desc: 'На площадке и в документации: аккуратность исполнения — часть производственной культуры компании.' },
  { title: 'Экология',                                gold: 'Экология',                desc: 'Мы бережно относимся к природе и не оставляем после себя негативного следа. Работы в области охраны окружающей среды лицензированы.' },
];

/* Юридические лица группы — состав по печатной брошюре (content/ru.tsx,
   блок about.legalCards). У первых трёх реквизиты подтверждены сканами
   в public/licenses/; у West Altyn Kyran и West Logistics документов в
   репозитории нет, поэтому их карточки идут без юридических реквизитов —
   только роль в группе. */
const groupCompanies: { badge: string; name: string; role: string; meta?: string }[] = [
  {
    badge: 'Головная компания',
    name: 'West Arlan Group',
    role: 'Головная компания группы: лицензии I\u00A0категории на\u00A0СМР и проектирование, аккредитации на технадзор, обследование зданий и управление проектами.',
    meta: `ТОО · БИН ${BIN} · Актобе`,
  },
  {
    badge: 'Проектирование',
    name: 'Global Construction Project',
    role: 'Проектная деятельность в составе группы. Аккредитация на технический надзор I\u00A0уровня ответственности №\u00A0KZ02VWC00283702.',
    meta: 'ТОО · Актобе',
  },
  {
    badge: 'Строительство',
    name: 'West Capital Construction',
    role: 'Строительно-монтажные работы в составе группы. Компания, которой адресованы благодарственные письма заказчиков.',
    meta: 'LLP · Актобе',
  },
  {
    badge: 'Поставка и обслуживание',
    name: 'West Altyn Kyran',
    role: 'Поставка материалов, оборудования и обслуживание в составе группы.',
  },
  {
    badge: 'Логистика',
    name: 'West Logistics',
    role: 'Логистика группы: перевозка материалов, техники и путевого оборудования на объекты.',
  },
];

/** Render a title with the `gold` substring wrapped in the gold-gradient span. */
function goldTitle(title: string, gold: string) {
  const idx = title.indexOf(gold);
  if (idx === -1) return title;
  return (
    <>
      {title.slice(0, idx)}
      <span className="text-gradient-gold">{gold}</span>
      {title.slice(idx + gold.length)}
    </>
  );
}

/* Состав отделов — по брошюре (content/ru.tsx, блок scale.people).
   Сметчики относятся к проектному отделу; раньше они дублировались
   и в изыскательском. */
const team = [
  { name: 'Генеральный директор и\u00A0руководство', role: 'Топ-менеджмент', count: 4 },
  { name: 'Инженеры-проектировщики, ГИП, сметчики', role: 'Проектный отдел', count: 15 },
  { name: 'Геодезисты, геологи', role: 'Изыскательский отдел', count: 10 },
  { name: 'Прорабы, мастера, инженеры СЦБ', role: 'Строительные бригады', count: 50 },
];

const leadership = [
  { name: 'Аронов Аян Садиржанович',         role: 'Генеральный директор' },
  { name: 'Ақдәулет Айдос Мейірханұлы',      role: 'Директор по развитию' },
  { name: 'Валеев Алексей Сергеевич',        role: 'Директор проектной группы' },
  { name: 'Прусс Альберт Русланович',        role: 'Директор по производству' },
  { name: 'Штурмилов Валентин Петрович',     role: 'Главный инженер проекта (ГИП)' },
  { name: 'Аргумбаев Болат Клбергенович',    role: 'Главный технолог по линейным сооружениям' },
  { name: 'Абакумов Владимир',               role: 'Главный инженер СЦБ' },
  { name: 'Николаева Ольга Юрьевна',         role: 'Руководитель сметного отдела' },
  { name: 'Айекешов Айбек Карлович',         role: 'Специалист по БиОТ' },
];

export default async function AboutPage() {
  const [projects, maintenance, design] = await Promise.all([
    getProjects(),
    getMaintenanceProjects(),
    getDesignProjects(),
  ]);
  const registryTotal = projects.length + maintenance.length + design.length;
  const years = yearsOnMarket();

  return (
    <>

      <main className={styles.main}>

        <DrawingHero scene="plant">
          <span className="section-label hero-reveal-1">О компании</span>
          <h1 className={`heading-1 ${styles.heroTitle} hero-reveal-2`}>
            Компания<br />
            <span className="text-gradient-gold">полного цикла</span>
          </h1>
          <p className={`${styles.heroDesc} hero-reveal-3`}>
            Проектируем, строим, обслуживаем инфраструктуру и проводим техническое
            обследование зданий и сооружений по&nbsp;всему Казахстану.
          </p>
        </DrawingHero>

        {/* ── Mission ── */}
        <section className={styles.section}>
          <div className="container">
            <div className={styles.missionGrid}>
              <div className={`reveal ${styles.missionText}`}>
                <span className="section-label">Наша миссия</span>
                <h2 className="heading-2 title-rule">
                  Создавать надёжную инфраструктуру для{' '}
                  <span className="text-gradient-gold">будущего&nbsp;Казахстана</span>
                </h2>
                <p className={styles.body}>
                  Безопасность эксплуатации, долговечность и точное соблюдение
                  сроков — обязательства, которые мы фиксируем в каждом договоре.
                  Техническая дисциплина и проектная точность — основа нашей репутации.
                </p>
                <p className={styles.body}>
                  Компания ведёт инженерно-изыскательскую деятельность, проектную деятельность
                  I&nbsp;категории и строительно-монтажные работы I&nbsp;категории. Мы выполняем полный цикл работ:
                  от геодезических изысканий до сдачи объектов под ключ.
                </p>
              </div>
              <div className={`reveal-group ${styles.missionStats}`}>
                {[
                  { value: '2010',                 label: 'Год основания' },
                  { value: String(years),          label: 'Лет на рынке' },
                  { value: String(registryTotal),  label: 'Объекты и\u00A0работы в\u00A0реестре' },
                  { value: '2',                    label: 'Страны: Казахстан и\u00A0Россия' },
                ].map((s) => (
                  <div key={s.label} className={`glass-card ${styles.miniStat}`}>
                    <span className={`text-gradient-gold ${styles.miniStatValue}`}>{s.value}</span>
                    <span className={styles.miniStatLabel}>{s.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ── Values ── */}
        <section className={styles.section}>
          <div className="container">
            <span className="section-label">Ценности</span>
            <h2 className={`heading-2 title-rule reveal ${styles.sectionTitle}`}>
              <span className="text-gradient-gold">Ценности</span> нашей компании
            </h2>
            <div className={`reveal-group ${styles.valuesGrid}`}>
              {values.map((v, i) => (
                <article key={v.title} className={`glass-card ${styles.valueCard}`}>
                  <div className={styles.valueIndex}>{i + 1}</div>
                  <h3 className={`heading-3 ${styles.valueTitle}`}>
                    {goldTitle(v.title, v.gold)}
                  </h3>
                  <p className={styles.valueDesc}>{v.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── Group structure ── */}
        <section className={styles.section}>
          <div className="container">
            <span className="section-label">Структура группы</span>
            <h2 className={`heading-2 title-rule reveal ${styles.sectionTitle}`}>
              <span className="text-gradient-gold">Компании</span> группы
            </h2>
            <div className={`reveal-group ${styles.groupGrid}`}>
              {groupCompanies.map((c) => (
                <div key={c.name} className={`glass-card ${styles.groupCard}`}>
                  <div className={styles.groupBadge}>{c.badge}</div>
                  <div className={styles.groupName}>{c.name}</div>
                  <p className={styles.groupRole}>{c.role}</p>
                  {c.meta && <div className={styles.groupMeta}>{c.meta}</div>}
                </div>
              ))}
            </div>
            <p className={styles.groupNote}>
              Подразделения работают под единым управлением и общей политикой качества.
              Лицензии: СМР №&nbsp;{LICENSES.smr.number} и проектирование №&nbsp;{LICENSES.pd.number} —
              I&nbsp;категория, охрана окружающей среды №&nbsp;{LICENSES.eco.number}.{' '}
              <Link href="/licenses" className={styles.groupNoteLink}>Скан-копии документов →</Link>
            </p>
          </div>
        </section>

        {/* ── Команда: сколько людей в отделах, ниже — кто руководит ── */}
        <section className={styles.section}>
          <div className="container">
            <span className="section-label">Команда</span>
            <h2 className={`heading-2 title-rule reveal ${styles.sectionTitle}`}>
              <span className="text-gradient-gold">Люди</span>, которые строят
            </h2>
            <ul className={`reveal-group ${teamStyles.staff}`}>
              {team.map((t) => (
                <li key={t.role} className={teamStyles.dept}>
                  <span className={`text-gradient-gold ${teamStyles.count}`}>{t.count}+</span>
                  <span className={teamStyles.deptRole}>{t.role}</span>
                  <span className={teamStyles.deptWho}>{t.name}</span>
                </li>
              ))}
            </ul>

            <h3 className={`heading-3 ${teamStyles.subtitle}`}>Руководство</h3>
            <ul className={`reveal-group ${teamStyles.grid}`}>
              {leadership.map((p, i) => {
                const [surname, ...given] = p.name.split(' ');
                return (
                  <li key={p.name} className={i === 0 ? `${teamStyles.card} ${teamStyles.lead}` : teamStyles.card}>
                    <span className={teamStyles.role}>{p.role}</span>
                    <span className={teamStyles.name}>
                      <span className={teamStyles.surname}>{surname}</span>{' '}
                      <span className={teamStyles.given}>{given.join(' ')}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* ── Equipment ── */}
        <section className={styles.section}>
          <div className="container">
            <span className="section-label">Техническое оснащение</span>
            <h2 className={`heading-2 title-rule reveal ${styles.sectionTitleClose}`}>
              <span className="text-gradient-gold">Парк техники</span> и оборудования
            </h2>
            <p className={styles.body}>
              Высококвалифицированные профессионалы выполнят строительно-монтажные работы
              качественно, надёжно и в срок. Компания располагает собственным парком техники
              и специализированным оборудованием.
            </p>
            {[
              {
                title: 'Спецтехника',
                Icon: Construction,
                items: [
                  { name: 'Автокран',                       count: '1 ед.'  },
                  { name: 'Автокран 25 т',                  count: '1 ед.'  },
                  { name: 'Кран-манипулятор',               count: '1 ед.'  },
                  { name: 'Экскаватор-погрузчик',           count: '1 ед.'  },
                  { name: 'Гидромолот на базе экскаватора', count: '1 ед.'  },
                  { name: 'Автогрейдер',                    count: '2 ед.'  },
                  { name: 'Виброкаток',                     count: '4 ед.'  },
                  { name: 'Автопогрузчик 5т',               count: '4 ед.'  },
                  { name: 'Трамбовки электрические',        count: '8 ед.'  },
                ],
              },
              {
                title: 'Путевое оборудование',
                Icon: TrainTrack,
                items: [
                  { name: 'Домкрат путевой гидравлический', count: '1 ед.'  },
                  { name: 'Разгонщик гидравлический',       count: '2 ед.'  },
                  { name: 'Рихтовщик гидравлический',       count: '10 ед.' },
                ],
              },
              {
                title: 'Транспорт',
                Icon: Truck,
                items: [
                  { name: 'Автосамосвал 10т',               count: '5 ед.'  },
                  { name: 'Автосамосвал 25т',               count: '6 ед.'  },
                  { name: 'Седельный тягач с\u00A0прицепом',     count: '1 ед.'  },
                  { name: 'Тралл',                          count: '1 ед.'  },
                  { name: 'Тоннар',                         count: '1 ед.'  },
                  { name: 'Легковой транспорт',             count: '7 ед.'  },
                  { name: 'Легковой прицеп',                count: '1 ед.'  },
                ],
              },
              {
                title: 'Приборы и инструменты',
                Icon: Ruler,
                items: [
                  { name: 'Нивелир',                        count: '3 ед.'  },
                  { name: 'GPS-приёмник (база\u00A0+\u00A0ровер)',    count: '2 ед.'  },
                  { name: 'Тахеометр',                      count: '3 ед.'  },
                  { name: 'Малая механизация (генераторы и инструмент)', count: '60 ед.' },
                ],
              },
            ].map(({ title, Icon, items }) => (
              <Fold
                key={title}
                className={`reveal ${styles.equipmentCategory}`}
                title={
                  <h3 className={styles.equipmentCategoryTitle}>
                    <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                    {title}
                  </h3>
                }
              >
                <div className={styles.equipmentGrid}>
                  {items.map((eq) => (
                    <div key={eq.name} className={`glass-card ${styles.equipmentCard}`}>
                      <span className={styles.equipmentName}>{eq.name}</span>
                      <span className={styles.equipmentCount}>{eq.count}</span>
                    </div>
                  ))}
                </div>
              </Fold>
            ))}
          </div>
        </section>

        <PageCta
          title={<>Готовы к <span className="text-gradient-gold">сотрудничеству</span>?</>}
          primary={{ label: 'Написать нам', href: REQUEST_HREF }}
          secondary={{ label: 'Лицензии', href: '/licenses' }}
        >
          Расскажите о проекте — ответим в течение одного рабочего дня.
        </PageCta>

      </main>

      <Footer />
    </>
  );
}
