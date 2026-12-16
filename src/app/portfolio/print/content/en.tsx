import { EMAIL, LICENSES, PHONE } from '@/lib/company-facts';
import styles from './accents.module.css';
import { typographEn } from './typography';
import type { PrintContent, PrintTestimonial } from './types';

/* ─────────────────────────────────────────────────────────────────
   English brochure copy — mirrors ru.tsx. British spelling, dates
   spelled out (05.09.2025 reads as May in the US). Rebuild
   public/portfolio/portfolio-en.pdf after an edit (npm run build:pdf:en).
   ───────────────────────────────────────────────────────────────── */

/* «05.09.2025» → «5 September 2025» — company-facts keeps the licence format. */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];
function enDate(ddmmyyyy: string): string {
  const [d, m, y] = ddmmyyyy.split('.').map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

// Translations of the letters quoted in ru.tsx (checked against the scans on
// 16.12.2026); omissions are marked «…». The letters are addressed to West
// Capital Construction LLP, a group company — do NOT rename it.
const PRINT_TESTIMONIALS: PrintTestimonial[] = [
  { client: 'UKIZ Aktobe LLP', signatory: 'A. N. Tulebayev', role: 'Director', date: 'contract of 5 January 2020', category: 'Maintenance · 4.5 km',
    quote: 'All defects found during inspections and walk-overs of the tracks are put right properly and on time. … The responsibility and professionalism of the staff of West Capital Construction LLP allow us to be confident that our access railway tracks are safe to operate.' },
  { client: 'Aktobe Copper Company LLP', signatory: 'N. S. Bondarenko', role: 'General Director', category: 'Track panel sorting · 63 km',
    quote: 'For our part, we wish to note the highly qualified personnel, who took a responsible approach to the task and completed the work to a high standard within the contract deadlines. West Capital Construction LLP has all the machinery and equipment needed for both dismantling and construction works…' },
  { client: 'Aktobe Copper Company LLP', signatory: 'N. S. Bondarenko', role: 'General Director', category: 'Maintenance · 7.2 + 20 km',
    quote: 'Servicing and maintaining a track layout of this kind demands great responsibility and professional attention. For this reason a contract was signed … with West Capital Construction LLP, as their specialists have proved to be professional and conscientious workers.' },
  { client: 'Aktobe Copper Company LLP', signatory: 'N. S. Bondarenko', role: 'General Director', date: 'contract of 21 September 2018', category: 'Reconstruction · Rudnaya station',
    quote: 'The company’s staff dealt promptly and competently with the many issues that arose during construction… The professionalism, integrity and advanced experience of the staff of West Capital Construction LLP allow us to recommend them as a reliable team for construction projects of any complexity.' },
  { client: 'Zerde-Keramika Aktobe LLP', signatory: 'E. R. Tleukabylov', role: 'Director', date: 'under maintenance since September 2021', category: 'Construction · 481 m',
    quote: 'Given the integrity and responsibility of the staff of West Capital Construction LLP and their serious approach to the work, we are confident that the railway track is safe to operate and look forward to further cooperation.' },
  { client: 'Zerde-Keramika Aktobe LLP', signatory: 'E. R. Tleukabylov', role: 'Director', category: 'Dismantling · 6.7 km',
    quote: 'Your specialists completed the work to a high standard and, importantly, on schedule, which confirms your responsibility and competence. As your company has worked with us on the construction of our facilities, on track maintenance and now on dismantling, we are ready for even more productive work and continued mutual trust.' },
  { client: 'Faeton Company LLP', signatory: 'V. Yu. Rusmanova', role: 'Director', date: 'under maintenance since 20 October 2018', category: 'Maintenance · 70 m ramp',
    quote: 'Walk-overs, inspections and defect repairs on the access track are carried out properly and on time. The responsibility, integrity and professionalism of the staff of West Capital Construction LLP give us confidence that our access railway track is safe to operate.' },
  { client: 'AltynNuran LLP', signatory: 'Zh. N. Murzabekov', role: 'Director', date: 'under maintenance since September 2019', category: 'Maintenance · 115 m',
    quote: 'Throughout the service period, all maintenance of the railway track and structures has been performed by highly qualified specialists of West Capital Construction LLP. … We are confident that the railway track is safe to operate and look forward to further cooperation.' },
  { client: 'Sintez Ural LLP', signatory: 'S. A. Morozov', role: 'Director', date: 'under maintenance since November 2024', category: 'Construction · 500 m',
    quote: 'We would like to note the professionalism and responsibility of the staff of West Capital Construction LLP and how promptly they resolved the issues that arose during construction. A high level of organisation made it possible to commission the facility to a high standard and on time.' },
  { client: 'Portal KZ LLP', signatory: 'M. M. Nyshanov', role: 'Director', category: 'Construction · Nikeltau station',
    quote: 'Construction was carried out in strict compliance with all terms of the contract: the work was completed on time, in line with the terms of reference and the technical requirements. … While the detail design was being prepared, our organisations built up a good practice of working together quickly to agree technical solutions and proposals.' },
  { client: 'B. S. Zhanazhanov, sole trader', signatory: 'B. S. Zhanazhanov', role: 'Sole trader', category: 'Construction · 200 m',
    quote: 'Thanks to the professional approach of the staff of West Capital Construction LLP, our private railway track was completed ahead of schedule, while the quality and reliability of the finished facility deserve the highest marks.' },
  { client: 'Neftestroyservis LTD LLP', signatory: 'R. K. Otarov', role: 'Director', date: 'letter of 1 November 2022', category: 'Construction · Tendyk station',
    quote: 'The work was performed in accordance with the applicable building codes and regulations, the terms of reference and the contract, to the proper quality and on schedule. … West Capital Construction LLP has proved to be a highly professional company with qualified personnel that completes its tasks promptly and to a high standard.' },
  { client: 'K. A. Ni', signatory: 'K. A. Ni', role: 'Private client', category: 'Construction · Siding 41',
    quote: 'In the course of the work the company has proved to be a diligent contractor that meets its contractual obligations with excellent quality and within the agreed deadlines.' },
  { client: 'Sine Midas Stroy JV LLP', signatory: 'B. T. Imankulova', role: 'Executive Director', category: 'Dismantling · 850 m',
    quote: 'We must note the high professionalism of the staff of West Capital Construction LLP and the utmost responsibility with which they carried out their tasks. … As the work was completed on schedule and its quality is beyond doubt, we look forward to even closer cooperation…' },
  { client: 'PGS-Tamdy LLP', signatory: 'A. K. Ispanov', role: 'Director', category: 'Construction · Tamdy station',
    quote: 'Thanks to the professional and responsible approach of the staff of West Capital Construction LLP, our private railway track was built ahead of schedule, while the quality and reliability of the finished facility are beyond doubt. … All approvals and negotiations with KTZ were handled by the specialists of West Capital Construction LLP…' },
];

const EN_CONTENT: PrintContent = {
  cover: {
    eyebrow: 'CORPORATE PROFILE · 2026',
    issue: 'AKTOBE · SINCE 2010',
    badges: [
      { level: 'Category I', area: 'Construction' },
      { level: 'Category I', area: 'Design' },
      { level: 'Accreditation', area: 'Structural surveys of buildings' },
      { level: 'Class 1', area: 'Environmental design and impact assessment' },
    ],
    tagline: [
      { main: 'Surveys' },
      { main: 'Design' },
      { main: 'Construction' },
    ],
    binLabel: 'BIN',
  },

  about: {
    eyebrow: 'ABOUT THE COMPANY',
    title: (
      <>
        We build<br />
        <span className={styles.titleAccent}>the nation&rsquo;s infrastructure</span>
      </>
    ),
    statSmrLabel: 'projects',
    statPdLabel: 'design projects',
    statSectorsLabel: 'sectors',
    statRegionsLabel: 'years in business',
    lead: (
      <>
        <span className={styles.aboutColLede}>The full cycle</span> — from surveys and design to construction and turnkey handover.
        Industrial, energy, oil and gas, and transport infrastructure in Kazakhstan and Russia.
        In business since 2010, with valid Category I state licences for both design and construction.
      </>
    ),
    industriesLabel: 'SECTORS',
    industryChips: [
      // Icons are tied to this order — INDUSTRY_ICONS in PrintBrochure.tsx.
      'Industrial facilities',
      'Pipelines',
      'Power lines and low-voltage systems',
      'Roads and railways',
      <>Utility networks<span className={styles.industryCardSub}>gas · water · sewerage · power · heating</span></>,
    ],
    missionLabel: 'OUR MISSION',
    mission: (
      <>
        <span className={styles.aboutColLede}>To build reliable infrastructure for the future of Kazakhstan.</span>{' '}
        Operational safety, durability and on-time delivery are commitments
        we write into every contract.
      </>
    ),
    approachLabel: 'OUR APPROACH',
    approach: (
      <>
        <span className={styles.aboutColLede}>One contract, one accountable party.</span>{' '}
        The group covers the whole cycle in-house: surveys, design and working documentation, clearance through
        State Expertise (the mandatory state design review), construction and commissioning. State licences
        and accreditation certificates confirm our right to do this work.
      </>
    ),
    legalLabel: ' GROUP COMPANIES',
    hqRole: 'Parent company · group coordination',
    hqMeta: 'LLP · BIN 100340009758 · Aktobe',
    legalCards: [
      { badge: 'CON', name: 'West Capital Construction LLP', role: 'Construction and installation' },
      { badge: 'DES', name: 'Global Construction Project', role: 'Design' },
      { badge: 'S&M', name: 'West Altyn Kyran', role: 'Supply and maintenance' },
      { badge: 'LOG', name: 'West Logistics', role: 'Logistics' },
    ],
    legalNote: (
      <>
        The group companies share one management and one quality policy, from design to handover.
        Licences, accreditations and project examples are on the following pages.
      </>
    ),
  },

  scale: {
    eyebrow: 'SCALE AND GEOGRAPHY',
    title: (
      <>
        At work <span className={styles.titleAccentGold}>since 2010</span><br />
        in Kazakhstan and Russia
      </>
    ),
    lead: (
      <>
        We design, build and maintain facilities for industrial plants, oil and gas companies, industrial zones
        and the national railway KTZ. The map shows construction and maintenance projects, plus the design
        projects whose drawings are published in our online registry.
      </>
    ),
    statBuildLabel: 'Construction',
    statMaintenanceLabel: <>Maintenance<br />and repair</>,
    statPdLabel: <>Design<br />projects</>,
    statRegionsLabel: <>Years in<br />business</>,
    statCountriesLabel: 'Countries',
    peopleTitle: (
      <>
        <span className={styles.titleAccentGold}>The people</span> who build
      </>
    ),
    // Team composition — mirrors the «People who build» block on the website.
    people: [
      { num: '4+',  label: 'Management',           desc: 'General Director and senior management' },
      { num: '15+', label: 'Design department',    desc: 'Design engineers, chief project engineers, cost estimators' },
      { num: '10+', label: 'Survey department',    desc: 'Land surveyors, geologists' },
      { num: '50+', label: 'Construction crews',   desc: 'Site managers, signalling and track engineers, track and general construction foremen' },
    ],
  },

  iso: {
    // ⚠️ ISO page removed from the brochure 2026-07-16: the certificates (ST RK ISO
    // 9001/14001/45001) were issued to Global Construction Project LLP and expired
    // 19.06.2023. The block below is not rendered (PrintBrochure) — kept for the
    // PrintContent type; restore the page after recertification.
    eyebrow: 'CERTIFICATES · ISO',
    title: (
      <>
        International<br />
        <span className={styles.titleAccent}>quality standards</span>
      </>
    ),
    badgeLabel: <>ISO<br />CERTIFICATES</>,
    lead: (
      <>
        The group is certified to international standards of quality and environmental management.
        Process audits are conducted regularly — securing a{' '}
        <span className={styles.aboutColLede}>single standard of work</span> across all three
        group legal entities.
      </>
    ),
    cards: [
      { name: 'ISO 9001 · Quality Management', detail: 'Quality management system' },
      { name: 'ISO 9001 · KZ', detail: 'Quality certificate of the Republic of Kazakhstan' },
      { name: 'ISO 14001 · Environmental', detail: 'Environmental management' },
      { name: 'ISO 9001:2016', detail: 'Process audit · recertification' },
    ],
  },

  licNumberPrefix: 'No. ',
  licenses: [
    {
      eyebrow: 'LICENCE · CONSTRUCTION',
      number: LICENSES.smr.number,
      date: enDate(LICENSES.smr.issued),
      titleAccent: 'Construction',
      titleMain: 'and installation works',
      badgeNum: 'I',
      badgeLabel: <>Category<br />Construction</>,
      scan: '/licenses/license-smr.jpg',
      meta: [
        { label: 'ISSUING AUTHORITY', value: 'State Construction Control, Aktobe region' },
        { label: 'FIRST ISSUED', value: enDate(LICENSES.smr.firstIssued) },
        { label: 'VALIDITY', value: 'No expiry date · class 1' },
        { label: 'SCOPE', value: 'All Category I construction and installation works' },
      ],
    },
    {
      eyebrow: 'LICENCE · DESIGN',
      number: LICENSES.pd.number,
      date: enDate(LICENSES.pd.issued),
      titleAccent: 'Design',
      titleMain: 'activities',
      badgeNum: 'I',
      badgeLabel: <>Category<br />Design</>,
      scan: '/portfolio/page7_img3.jpeg',
      meta: [
        { label: 'ISSUING AUTHORITY', value: 'State Construction Control, Aktobe region' },
        { label: 'FIRST ISSUED', value: enDate(LICENSES.pd.firstIssued) },
        { label: 'VALIDITY', value: 'No expiry date · class 1' },
        { label: 'SCOPE', value: 'Complete design and cost documentation' },
      ],
    },
    {
      eyebrow: 'LICENCE · ENVIRONMENT',
      number: '02962R',
      date: enDate(LICENSES.eco.issued),
      titleAccent: 'Environmental',
      titleMain: 'protection',
      badgeNum: '1',
      badgeLabel: <>Class<br />Environment</>,
      scan: '/portfolio/page7_img1.jpeg',
      meta: [
        { label: 'ISSUING AUTHORITY', value: 'Ministry of Ecology and Natural Resources of Kazakhstan' },
        { label: 'PLACE OF ISSUE', value: 'Astana' },
        { label: 'SPECIAL TERMS', value: 'Non-transferable' },
        { label: 'SCOPE', value: 'EIA sections of design documentation and sanitary protection zone (SPZ) projects' },
      ],
    },
  ],

  accreditations: {
    eyebrow: 'ACCREDITATION CERTIFICATES · 2026',
    title: (
      <>
        <span className={styles.titleAccent}>Accreditations</span><br />
        of the group
      </>
    ),
    badgeLabel: <>CERTIFICATES<br />UNTIL 2028</>,
    lead: (
      <>
        In 2026 the group renewed and{' '}
        <span className={styles.aboutColLede}>expanded its accreditations</span>{' '}
        — structural surveys, construction supervision and project management on technically
        and technologically complex facilities of responsibility levels I and II.
        All certificates are valid until 26 June 2028.
      </>
    ),
    cards: [
      {
        number: 'No. KZ83VWC00283699',
        scope: 'Expert surveys of the structural reliability and stability of buildings and structures',
        level: 'Responsibility levels I and II',
        holder: 'West Arlan Group',
        validUntil: 'until 26 June 2028',
        scan: '/licenses/accr-tech-survey.jpg',
      },
      {
        number: 'No. KZ56VWC00283700',
        scope: 'Construction supervision services on technically and technologically complex facilities',
        level: 'Responsibility level I',
        holder: 'West Arlan Group',
        validUntil: 'until 26 June 2028',
        scan: '/licenses/accr-supervision-wag.jpg',
      },
      {
        number: 'No. KZ29VWC00283701',
        scope: 'Project management in architecture, urban planning and construction',
        level: 'State Construction Control, Aktobe region',
        holder: 'West Arlan Group',
        validUntil: 'until 26 June 2028',
        scan: '/licenses/accr-project-mgmt.jpg',
      },
      {
        number: 'No. KZ02VWC00283702',
        scope: 'Construction supervision services on technically and technologically complex facilities',
        level: 'Responsibility level I',
        holder: 'Global Construction Project',
        validUntil: 'until 26 June 2028',
        scan: '/licenses/accr-supervision-gcp.jpg',
      },
    ],
  },

  dirDesign: {
    eyebrow: 'DIVISION 01 · DESIGN',
    title: (
      <>
        <span className={styles.titleAccentGold}>Design</span><br />
        and engineering surveys
      </>
    ),
    badgeTop: 'CAT. I',
    badgeBottom: enDate(LICENSES.pd.issued),
    lead: (
      <>
        <span className={styles.aboutColLede}>Category I licence</span>{' '}
        No. {LICENSES.pd.number} of {enDate(LICENSES.pd.issued)}; first issued on {enDate(LICENSES.pd.firstIssued)}. We prepare complete
        design packages for State Expertise approval: industrial facilities, utility networks, power lines, trunk
        pipelines, roads and railways.
      </>
    ),
    svcs: [
      { num: '01', title: 'Engineering surveys', desc: 'Topography, geology, environment, hydrology and archaeology — the input data for design.' },
      { num: '02', title: 'Industrial facilities',             desc: 'Process design of plants, factories and industrial complexes.' },
      { num: '03', title: 'Residential and public buildings',  desc: 'Design of residential and public buildings to current codes.' },
      { num: '04', title: 'Transport infrastructure',          desc: 'Design of roads, railways, communications and utility lines.' },
      { num: '05', title: 'Utility systems and networks',      desc: 'Power, gas, water and heat supply, sewerage and low-voltage networks.' },
      { num: '06', title: 'Reconstruction and strengthening',  desc: 'Reconstruction projects and strengthening of load-bearing structures.' },
    ],
    processLabel: 'DESIGN STAGES',
    process: [
      { roman: 'I',  title: 'Surveys',         meta: 'Topography · geology · hydrology' },
      { roman: 'II', title: 'Design',          meta: 'Design, cost estimate and working drawings' },
      { roman: 'III',title: 'State Expertise', meta: 'Positive conclusion of the state review' },
      { roman: 'IV', title: 'Designer’s supervision', meta: 'Checking that the works follow the design' },
    ],
    footerLabel: 'DESIGN PROJECTS IN THE REGISTRY',
  },

  dirBuild: {
    eyebrow: 'DIVISION 02 · CONSTRUCTION',
    title: (
      <>
        <span className={styles.titleAccentTeal}>Construction</span><br />
        and installation works
      </>
    ),
    badgeTop: 'CAT. I',
    badgeBottom: enDate(LICENSES.smr.issued),
    lead: (
      <>
        <span className={styles.aboutColLedeTeal}>Category I licence</span>{' '}
        No. {LICENSES.smr.number} of {enDate(LICENSES.smr.issued)}. We build, rebuild and repair facilities in five sectors:
        industrial plants, utility networks, power lines, trunk pipelines, roads and railways.
      </>
    ),
    svcs: [
      { num: '01', title: 'Construction, major repairs and reconstruction', desc: 'The full range of works at production and industrial facilities.' },
      { num: '02', title: 'Cost estimation',                   desc: 'Cost documentation and pricing of construction works to current standards.' },
      { num: '03', title: 'Construction planning',             desc: 'Method statements, work schedules and construction management plans.' },
      { num: '04', title: 'Construction management',          desc: 'Contractor coordination, schedule and quality control at industrial sites.' },
      { num: '05', title: 'Technical documentation', desc: 'Keeping the complete set of technical records for the construction project.' },
      { num: '06', title: 'Handover and commissioning',        desc: 'Organising handover and commissioning and liaising with the supervisory authorities.' },
    ],
    processLabel: 'CONSTRUCTION STAGES',
    process: [
      { roman: 'I',  title: 'Preparation',     meta: 'Mobilisation · temporary utilities' },
      { roman: 'II', title: 'Earthworks',      meta: 'Excavation · embankment · subgrade preparation' },
      { roman: 'III',title: 'Main works',      meta: 'Installation · pavement · track superstructure' },
      { roman: 'IV', title: 'Handover',        meta: 'Commissioning · acceptance certificate' },
    ],
    footerLabel: 'CONSTRUCTION PROJECTS IN THE REGISTRY',
  },

  qr: {
    eyebrow: 'FULL REGISTRY · ONLINE',
    title: (
      <>
        <span className={styles.titleAccent}>Portfolio</span><br />
        and project registry
      </>
    ),
    badgeLabel: <>RECORDS<br />IN THE REGISTRY</>,
    lead: (
      <>
        The full list of projects with scope, clients, dates and status is on our website.
        We update it as projects are handed over and clear State Expertise.
      </>
    ),
    cards: [
      { title: 'Construction', countLabel: <>construction projects<br />2016–2026</>, hint: 'Scan with your phone camera' },
      { title: 'Maintenance', countLabel: <>maintenance<br />and repair projects</>, hint: 'Scan with your phone camera' },
      { title: 'Design', countLabel: <>design projects<br />and feasibility studies</>, hint: 'Scan with your phone camera' },
    ],
    infoLabel: ' WHAT YOU’LL FIND IN THE REGISTRY',
    infoChips: [
      { title: ' Scope of work', desc: 'Quantities, dates and status of each project' },
      { title: ' Clients', desc: 'Industrial plants, industrial zones, KTZ' },
      { title: ' Geography', desc: 'Project map by region' },
    ],
    remark: <>Next — selected design and construction projects</>,
    remarkTag: 'PROJECT SHOWCASE',
  },

  testimonials: {
    eyebrow: 'CLIENT TESTIMONIALS',
    title: (
      <>
        <span className={styles.titleAccent}>What our</span><br />
        clients say
      </>
    ),
    lead: (
      <>
        The letters are addressed to <span className={styles.aboutColLede}>West Capital Construction LLP</span> —
        a West Arlan Group company that carries out construction and installation works. Quotes are translated
        from the Russian originals; omissions are marked with an ellipsis.
      </>
    ),
    quoteOpen: '“',
    quoteClose: '”',
    items: PRINT_TESTIMONIALS,
  },

  partners: {
    eyebrow: 'FROM OUR CLIENT REGISTRY',
    title: (
      <>
        <span className={styles.titleAccent}>Clients and partners</span><br />
        in Kazakhstan and Russia
      </>
    ),
    categories: [
      'State corporations',
      'Oil & gas',
      'Industrial zones',
    ],
    lead: (
      <>
        Our clients include{' '}
        <span className={styles.aboutColLede}>metals and oil and gas companies</span>,
        industrial plants, industrial zones, the regional development corporation SPK Aktobe
        and the national railway KTZ.
      </>
    ),
    items: [
      { file: '9.png',          name: 'Kazakhstan Temir Zholy (KTZ)' },
      { file: '1.png',          name: 'Russian Copper Company' },
      { file: '5554453.png',    name: 'Ural Sintez' },
      { file: '645b7c47-e4a5-4c84-b1ef-17bd24e7e09d.jpg', name: 'Sintez Group' },
      { file: '4.png',          name: 'Shubarkol Premium' },
      { file: '7.png',          name: 'Altynex' },
      { file: 'metprom-logo-rus-Photoroom.png',           name: 'Metprom' },
      { file: '1637e7d5-4f7c-42f8-a84d-5aeef15cf0a6.jpg', name: 'Tengizchevroil' },
      { file: '20bd4962-9777-4243-9b6d-e953b080c142.jpg', name: 'Khorgos Gateway' },
      { file: 'QB_-01_1__.png', name: 'Qazaq Bitum' },
      { file: '5.png',          name: 'NSS' },
      { file: '3.png',          name: 'Sine Midas Stroy' },
      { file: '6.png',          name: 'Aktobe Steklo' },
      { file: 'Снимок экрана 2025-06-21 162017-Photoroom.png', name: 'SPK Aktobe' },
      { file: '7a29c2e4-bc43-4817-8212-f7e985ee9929.jpg', name: 'SPS Energo' },
      { file: '2.png',          name: 'Zerde Keramika' },
      { file: 'cinkler.png',    name: 'Tsinkler' },
      { file: 'adala-group.png', name: 'Adala Group' },
    ],
    repeatLabel: 'CLIENTS WITH REPEAT CONTRACTS',
    registryLabel: 'FULL CLIENT REGISTRY · www.westarlangroup.kz',
  },

  contacts: {
    eyebrow: 'CONTACTS · AKTOBE OFFICE',
    title: (
      <>
        <span className={styles.titleAccentGold}>Let&rsquo;s discuss</span><br />your project
      </>
    ),
    badgeTopSmall: 'RESPONSE TIME',
    badgeNumBig: <>1<span>day</span></>,
    badgeBottom: 'MON–FRI',
    lead: (
      <>
        <span className={styles.aboutColLede}>Send us a project description or terms of reference</span>{' '}
        — for surveys, design, construction or the whole cycle — and receive a commercial proposal.
      </>
    ),
    rows: [
      { label: 'OFFICE PHONE', value: PHONE },
      { label: 'EMAIL', value: EMAIL },
      { label: 'OFFICE ADDRESS', value: <>Office 34, 57V Kazangap St.,<br />Aktobe, Kazakhstan</> },
      { label: 'WORKING HOURS', value: 'Mon–Fri · 09:00–18:00 (GMT+5)' },
    ],
    teamLabel: 'MANAGEMENT CONTACTS',
    team: [
      { num: '01', role: 'General Director',          name: 'Ayan Aronov' },
      { num: '02', role: 'Director, Design Group', name: 'Aleksey Valeyev',    phone: '+7 (775) 645-90-51' },
      { num: '03', role: 'Production Director',       name: 'Albert Pruss',      phone: '+7 (747) 135-14-92' },
      { num: '04', role: 'Chief Project Engineer',    name: 'Aleksandr Martynyuk', phone: '+7 (701) 566-24-54' },
    ],
    legalLabel: 'LEGAL ENTITY',
    legalValue: 'West Arlan Group LLP · BIN 100340009758',
    licensesLabel: 'LICENCES',
    licensesValue: `Construction No. ${LICENSES.smr.number} · Design No. ${LICENSES.pd.number} · Environment No. 02962R`,
    siteLabel: 'COMPANY WEBSITE',
  },

  closing: {
    eyebrow: 'WEST ARLAN GROUP · SINCE 2010',
    quote: (
      <>
        Every project is a <span className={styles.titleAccentGold}>commitment</span> for decades to come.
      </>
    ),
    byline: (
      <>
        We design as if we had to build it, and build as if we had to maintain it.
        That is why clients come back: for the design, for the construction
        and for the upkeep of what has been built.
      </>
    ),
  },
};

export default typographEn(EN_CONTENT);
