import type { DesignProjectSheet } from '../design/content/types';
import { typographEn } from './typography';

/* English case sheets for the MAIN portfolio — structural twin of
   cases-ru.tsx (same order, same drawings, same metrics). Translated, not
   transliterated: company names use their Latin/registered forms, units are
   anglicised (km/m, mln ₸), decimal commas become points. Keep the two files
   in sync: any case added or reworked in cases-ru.tsx must be mirrored here. */

const QAZCEMENT_RAIL_CASES_EN: DesignProjectSheet[] = [
  /* 02.1 · External access track (cat. III-p, 6,733 m) + power annex */
  {
    index: '02.1',
    status: 'DELIVERED',
    category: 'QAZCEMENT INDUSTRIES CEMENT PLANT · EXTERNAL TRACK',
    title: '6.7 km access track to a cement plant cleared State Expertise',
    client: 'QazCement Industries LLP · junction at Kenzhaly station, KTZ',
    location: 'Aktobe region, Baiganin district, Koltabansky rural district',
    stage: 'Detail design 2-30/06-2025 · positive State Expertise conclusion No. 01-1085/26 of 2 July 2026',
    lead: (
      <>
        Detail design of a category III-p access railway from Kenzhaly station to the cement plant
        site: R65 rails, four culverts, subgrade drainage and crossings of fibre-optic and detector
        cables. The junction was chosen from several options. State Expertise recommended a cost
        estimate of 1,902.7 mln ₸ for approval against the 2,288.7 mln ₸ submitted. The plant’s
        24 MW external power supply was designed as a separate project.
      </>
    ),
    metrics: [
      { value: '6,733', unit: 'm', label: 'Track length · category III-p' },
      { value: '1,902.7', unit: 'mln ₸', label: 'Cost estimate recommended by State Expertise' },
      { value: '4', unit: 'culverts', label: 'Drainage structures along the route' },
    ],
    scope: [
      'R65 track on crushed-stone ballast · earthworks and drainage',
      'Four concrete culverts: two 4×2.5 m box and two twin-barrel Ø1.5 m',
      'Protection of Transtelecom fibre-optic and detector cables · line relocation',
      'Schedules of coordinates, crossings and land allotment',
    ],
    drawing: '/portfolio/design/drawing-qc-access.png',
    drawingCaption: 'Railway track plan, 1:1000 · schedules of coordinates, crossings and culvert structures',
    drawingKind: 'Railway track · 2-30/06-2025',
    extraDrawing: {
      drawing: '/portfolio/design/drawing-qc-access-profile.png',
      caption: 'Longitudinal track profile with geotechnical elements and design elevations',
      kind: 'Longitudinal profile · 2-30/06-2025',
    },
    annex: {
      eyebrow: '02.1 · QAZCEMENT INDUSTRIES PLANT · EXTERNAL POWER SUPPLY',
      title: 'External power supply of the plant — 24 MW',
      figures: [
        {
          drawing: '/portfolio/design/drawing-power24.png',
          caption: 'Location plan of the external power supply · 110 kV overhead line connected to the regional grid (Temir — Shubarkuduk)',
          kind: 'Power supply scheme · Appendix 3',
        },
        {
          drawing: '/portfolio/design/drawing-qazcement.png',
          caption: '110/10 kV substation setting-out plan, 1:500 · 16 buildings and structures, 5,046 m² site, outdoor switchgear on a TDN-25000/110 transformer',
          kind: 'Substation general plan · detail design',
        },
      ],
      metricsLabel: 'POWER SUPPLY FIGURES',
      metrics: [
        { value: '24', unit: 'MW', label: 'Connected plant capacity' },
        { value: '110/10', unit: 'kV', label: 'Step-down substation · 110 kV line' },
        { value: '25,000', unit: 'kVA', label: 'TDN-25000/110 transformer' },
      ],
    },
  },

  /* 02.2 · On-site trackwork (3,119 m) */
  {
    index: '02.2',
    status: 'DELIVERED',
    category: 'QAZCEMENT INDUSTRIES CEMENT PLANT · PLANT SITE',
    title: '3.1 km of plant tracks for loading, unloading and weighing wagons',
    client: 'QazCement Industries LLP · cement plant',
    location: 'Aktobe region, Baiganin district · Kenzhaly station',
    stage: 'Detail design 10/09-2025 · positive State Expertise conclusion No. 01-0106/26 of 1 April 2026',
    lead: (
      <>
        Detail design of the plant’s own track layout: receiving and departure, loading and connecting
        tracks around the clinker store, an elevated track for unloading bulk materials, in-motion and
        static wagon scales, and track lighting. The layout was developed to replace the one initially
        proposed by the client.
      </>
    ),
    metrics: [
      { value: '3,119', unit: 'm', label: 'Access and on-site tracks' },
      { value: 'R65', label: 'Rail type · 1/9 turnouts' },
      { value: '2', unit: 'types', label: 'Wagon scales · static and dynamic' },
    ],
    scope: [
      'New track layout replacing the client’s initial proposal',
      'R65 tracks · R65 1/9 turnouts',
      'Reinforced-concrete elevated track for unloading bulk materials',
      'Wagon scales: in-motion at the entrance, static under the cement loader',
      'Track lighting · subgrade',
    ],
    drawing: '/portfolio/design/drawing-qc-internal.png',
    drawingCaption: 'Plant railway plan, 1:1000 · schedules of tracks, buildings and turnouts',
    drawingKind: 'Railway track · 10/09-2025',
    extraDrawing: {
      drawing: '/portfolio/design/drawing-qc-internal-upor.png',
      caption: 'Buffer stop: plan, sections and parts list',
      kind: 'Details · 10/09-2025',
    },
  },

  /* 02.3 · Kenzhaly station tracks (1,434 m) + signalling */
  {
    index: '02.3',
    status: 'DELIVERED',
    category: 'QAZCEMENT INDUSTRIES CEMENT PLANT · KENZHALY STATION',
    title: 'Kenzhaly station: tracks and interlocking for cement plant trains',
    client: 'Kenzhaly station · land of the national railway KTZ',
    location: 'Aktobe region, Baiganin district',
    stage: 'Detail design 1-30/06-2025 · positive State Expertise conclusion No. 01-1040/26 of 29 May 2026',
    lead: (
      <>
        Detail design for developing Kenzhaly station to receive the cement plant’s trains: category IV
        tracks on concrete sleepers, with a layout planned for shunting. The design replaces the existing
        interlocking with the upgraded UETs-M system and adds a modular interlocking building with a backup
        power source and category I supply reliability, plus extra station lighting.
      </>
    ),
    metrics: [
      { value: '1,434', unit: 'm', label: 'Station tracks · category IV' },
      { value: '10', unit: 'turnouts', label: 'In the UETs-M interlocking · 14 signals' },
      { value: 'I', unit: 'category', label: 'Power supply reliability of the interlocking building' },
    ],
    scope: [
      'R65 track on concrete sleepers · crushed stone and sand-gravel ballast',
      'UETs-M interlocking · 10 turnouts, 14 signals, 18 track circuits',
      'Modular interlocking building · backup power source',
      'Category I power supply · 10/0.4 kV package substation · station lighting',
      'General plan · approved by KTZ services',
    ],
    drawing: '/portfolio/design/drawing-qc-station.png',
    drawingCaption: 'Kenzhaly station track development plan, 1:1000 · track and turnout schedules, approval sheet',
    drawingKind: 'Track development · 1-30/06-2025',
    extraDrawing: {
      drawing: '/portfolio/design/drawing-kenzhaly-signal.png',
      caption: 'Station throat with signalling · modular interlocking building, junction of the QazCement Industries track',
      kind: 'Interlocking · 1-30/06-2025',
    },
  },
];

const ASTEKLO_INFRA_CASES_EN: DesignProjectSheet[] = [
  {
    index: '03',
    status: 'DELIVERED',
    category: 'AKTOBE STEKLO GLASS PLANT · AKTOBE',
    title: 'Five infrastructure facilities for the Aktobe Steklo glass plant',
    client: 'Aktobe Steklo LLP · glass container plant',
    location: 'Aktobe city, Almaty district, 41st siding',
    stage: 'Detail designs · 2025 expertise conclusions: rail 01-0505/25 · road ES-0194/25 · gas 04-0267/25 · sewerage ES-0193/25',
    lead: (
      <>
        For a new glass container plant we designed a 110/10 kV step-down substation with a double-circuit
        110 kV line from the Gorodskaya substation, an access road, a gas supply pipeline, external
        sewerage and a railway access track from Alzhan siding. Four of the projects cleared expertise
        in 2025. The siding layout was chosen from several options by train operation and construction cost.
      </>
    ),
    metrics: [
      { value: '110/10', unit: 'kV', label: 'Step-down substation + double-circuit 110 kV line' },
      { value: '12.6', unit: 'MVA', label: 'Substation capacity · 2×6.3 MVA' },
      { value: '5.8', unit: 'km', label: 'Tracks, roads and utilities in total' },
    ],
    scope: [
      '110/10 kV substation and double-circuit 110 kV line from Gorodskaya',
      'Category IV access road, 1,156 m · category V railway track, 1,442 m',
      'Alzhan siding track development · shunting lead within the KTZ land plot',
      'Modular building for signalling technicians · replacement of interlocking equipment',
      'Gas supply pipeline: 1,419 m medium-pressure (PE 100) and 14.5 m high-pressure',
      'Sewerage, 1,755 m, crossing under the main line · drainage structures',
    ],
    drawing: '/portfolio/design/drawing-asteklo-power.png',
    drawingCaption: 'Power network plan, 1:1000 · double-circuit 110 kV line from the Gorodskaya substation',
    drawingKind: 'Power supply · 5-10/04-2025',
    extraDrawing: {
      drawing: '/portfolio/design/drawing-asteklo-rail.png',
      caption: 'External railway access track plan · junction at the Alzhan siding, KTZ',
      kind: 'Railway track · 2-1-10/04-2025',
    },
    annex: {
      eyebrow: '03 · AKTOBE STEKLO PLANT · PROJECT DRAWINGS',
      title: 'Gas supply, sewerage and the access road',
      figures: [
        {
          drawing: '/portfolio/design/drawing-gas.jpg',
          caption: 'General plan of the gas supply pipeline on a satellite image, 1:2000 · category I high pressure + PE 100 medium pressure (1,419 m)',
          kind: 'Gas supply · No. 04-0267/25 · detail design',
        },
        {
          drawing: '/portfolio/design/drawing-sewage.png',
          caption: 'External sewerage plan, 1:1000 · 1,755 m, crossing under the main line',
          kind: 'Sewerage · No. ES-0193/25 · detail design',
        },
        {
          drawing: '/portfolio/design/drawing-asteklo-road.png',
          caption: 'Category IV access road plan · curve radii 3,000–5,000 m, 1,156 m',
          kind: 'Road · No. ES-0194/25 · Volume 3',
          band: true,
        },
      ],
    },
  },
];

const URAL_STEEL_CASES_EN: DesignProjectSheet[] = [
  {
    index: '04',
    status: 'DELIVERED',
    category: 'KOLESOPROKATNAYA STATION · URAL STEEL JSC',
    title: 'A 68-turnout station and its utilities for a wheel-rolling plant',
    client: 'Ural Steel JSC · plant rated at 360,000 railway wheels a year',
    location: 'Novotroitsk, Orenburg region, Russian Federation',
    stage: 'Working documentation · signalling ref. MP180428 · utilities, design stage',
    lead: (
      <>
        Design of the new Kolesoprokatnaya station, replacing Marten station and its relay-based
        interlocking: computer-based interlocking for 68 turnouts (1/7), pneumatic snow blowing of the
        turnouts and a two-storey modular interlocking building. The same project covers the station
        utilities — 0.4 kV power supply, outdoor lighting (61 masts, 2,217 m of cable), water supply
        and sewerage.
      </>
    ),
    metrics: [
      { value: '68', unit: 'turnouts', label: '1/7 type · computer-based interlocking' },
      { value: '360,000', unit: 'wheels', label: 'Annual capacity of the plant' },
      { value: '0.4', unit: 'kV', label: 'Station power networks and outdoor lighting' },
    ],
    scope: [
      'Demolition of Marten station and its relay interlocking · construction of Kolesoprokatnaya station',
      'Computer-based interlocking · 68 turnouts of the 1/7 type',
      'Combined interlocking building · two storeys, modular · category I power supply',
      'Interlocking building: CCTV, fire safety and staff welfare rooms',
      'Pneumatic snow-blowing system for turnouts',
      '0.4 kV networks, outdoor lighting, water supply and sewerage',
    ],
    drawing: '/portfolio/design/drawing-ural-station.png',
    drawingCaption: 'Kolesoprokatnaya station setting-out plan, 1:1000 · track development and turnouts',
    drawingKind: 'Setting-out plan · ref. MP180428',
    extraDrawing: {
      drawing: '/portfolio/design/drawing-ural-lighting.png',
      caption: 'Station outdoor lighting plan, 1:1000 · 61 masts, 2,217 m of cable lines',
      kind: 'Lighting · design stage',
    },
    annex: {
      eyebrow: '04 · URAL STEEL · PROJECT DRAWINGS',
      title: '0.4 kV networks and the interlocking building',
      figures: [
        {
          drawing: '/portfolio/design/drawing-ural-04kv.png',
          caption: '0.4 kV network plan, 1:1000 · switchboards, bills of quantities and trench sections',
          kind: 'Power supply · design stage',
        },
        {
          drawing: '/portfolio/design/drawing-ural-post.png',
          caption: 'Combined interlocking building · elevations, two storeys, modular design',
          kind: 'Interlocking building · concept design · ref. MP180428',
        },
      ],
    },
  },
];

const ZHINISHKE_CASES_EN: DesignProjectSheet[] = [
  {
    index: '05',
    status: 'DELIVERED',
    category: 'AKTOBE INDUSTRIAL ZONE · ZHINISHKE STATION',
    title: 'Access tracks for four companies in the Aktobe industrial zone',
    client: 'Companies in the Aktobe industrial zone · junctions at Zhinishke station',
    location: 'Aktobe city, industrial zone · Zhinishke station',
    stage: 'Four detail designs · refs 1-1-PZh2, 10-1-PZh, 1-1-PZh, 05/06-2021-PZh',
    lead: (
      <>
        Four designs, all joining the network at one station — Zhinishke: the SPK Aktobe track layout,
        the access and elevated tracks of the Zerde Keramika plant, the track to the Faeton logistics
        centre and two tracks of the Svetotekhnika-W plant.
      </>
    ),
    metrics: [
      { value: '4', unit: 'clients', label: 'Access tracks to Zhinishke station' },
      { value: '5.2', unit: 'km', label: 'Total track length' },
      { value: '7', unit: 'turnouts', label: 'R65 · 1/7, 1/9 and 1/11' },
    ],
    scope: [
      'SPK Aktobe · 3.1 km of track, three R65 1/11 turnouts',
      'Zerde Keramika LLP · 481 m access track with an elevated concrete-block section',
      'Faeton Company LLP · 869 m track to the logistics centre, Ø1 m culvert',
      'Svetotekhnika-W plant LLP · two category III-p tracks, 1/7 and 1/9 turnouts',
    ],
    drawing: '/portfolio/design/drawing-spk-rail.png',
    drawingCaption: 'SPK Aktobe track development · plan 1:1000, three tracks and three turnouts',
    drawingKind: 'SPK Aktobe · 1-1',
    extraDrawing: {
      drawing: '/portfolio/design/drawing-svet-rail.png',
      caption: 'Svetotekhnika-W plant access track · plan 1:1000, junction at Zhinishke station',
      kind: 'Svetotekhnika-W · 05/06-2021',
    },
    annex: {
      eyebrow: '05 · AKTOBE INDUSTRIAL ZONE · PROJECT DRAWINGS',
      title: 'Zerde Keramika and Faeton access tracks',
      figures: [
        {
          drawing: '/portfolio/design/drawing-zerde-plan.png',
          caption: 'Zerde Keramika access and elevated track · plan 1:1000, elevated unloading track',
          kind: 'Zerde Keramika · 10-1',
        },
        {
          drawing: '/portfolio/design/drawing-faeton-rail-1.png',
          caption: 'Access track to the Faeton logistics centre · plan 1:1000, culvert',
          kind: 'Faeton Company · 1-1',
        },
      ],
    },
  },
];

const HORGOS_CASES_EN: DesignProjectSheet[] = [
  {
    index: '06',
    status: 'DELIVERED',
    category: 'KHORGOS — EASTERN GATES DRY PORT',
    title: 'Ten tracks and a wagon repair base for the Khorgos dry port',
    client: 'KTZ national railway · Khorgos — Eastern Gates dry port',
    location: 'Khorgos — Eastern Gates SEZ, Zhetisu region · border with China',
    stage: 'Detail design · KTZ technical conditions No. 3334-i of 3 December 2020 · ref. 16/08-2021',
    lead: (
      <>
        Detail design of ten sorting tracks and a running-repair base for wagons at the dry port on the
        border between Kazakhstan and China: 7,981 m of category II-p track on R65S rails with 1/9 turnouts.
        The project also covers a ramp for unloading self-propelled machinery, the relocation of crossed
        utilities and 10/0.4 kV networks, and a yard public-address system.
      </>
    ),
    metrics: [
      { value: '10', unit: 'tracks', label: 'Sorting tracks of the dry port' },
      { value: 'WRB', unit: '', label: 'Wagon repair base' },
      { value: '7,981', unit: 'm', label: 'Total track length' },
    ],
    scope: [
      'Ten sorting tracks · R65S rails, R65 1/9 turnouts, category II-p',
      'Repair base: 296 m track, unloading ramp, modular staff building and spare-parts warehouse',
      'Protection of water, sewerage and storm mains: steel casings Ø426–1,020 mm',
      '10/0.4 kV networks in concrete troughs · 23 m lighting masts · base power supply',
      'Crushed-stone ballast with Tensar geogrid',
      'On-site water supply and drainage networks · yard public-address system',
    ],
    drawing: '/portfolio/design/drawing-horgos-rail-1.png',
    drawingCaption: 'Track development plan, 1:1000 · turnout throats and sorting tracks',
    drawingKind: 'Railway track · 16/08-2021',
    extraDrawing: {
      drawing: '/portfolio/design/drawing-horgos-rail-2.png',
      caption: 'Track development plan, continued · sorting tracks and buffer stops',
      kind: 'Railway track · 16/08-2021',
    },
    annex: {
      eyebrow: '06 · KHORGOS DRY PORT · REPAIR BASE',
      title: 'Wagon repair base',
      figures: [
        {
          drawing: '/portfolio/design/drawing-horgos-tor-site.png',
          caption: 'Repair base site plan, 80×30 m · 5 t gantry crane with a 16 m span, crane runways, wheelset storage tracks · 21 types of cast-in-place foundations',
          kind: 'Repair base site · 16/08-2021-2-AS',
        },
        {
          drawing: '/portfolio/design/drawing-horgos-apparel.png',
          caption: 'Unloading ramp for self-propelled machinery, 32.2 m long · concrete block layout, details and specification, cast-in-place slab with steel channel edging',
          kind: 'Ramp · 16/08-2021-1-AS',
        },
        {
          drawing: '/portfolio/design/drawing-horgos-04kv.png',
          caption: '0.4 kV and outdoor lighting relocation plan, 1:1000 · cable lines in concrete troughs, 23 m lighting mast relocation',
          kind: 'Power supply · 16/08-2021-0-ES',
          side: true,
        },
      ],
    },
  },
];

const AMK_CASES_EN: DesignProjectSheet[] = [
  {
    index: '07',
    status: 'DELIVERED',
    category: 'AKTOBE COPPER COMPANY · RUDNAYA STATION',
    title: '8.9 km of track: wagon stabling and reconstruction of Rudnaya station',
    client: 'Aktobe Copper Company LLP · Kyzyl-Kain — Rudnaya section',
    location: 'Koktau village, Khromtau district, Aktobe region · junction at Kempirsai station',
    stage: 'Detail design · ref. 5-1-PZh2 · April 2018',
    lead: (
      <>
        Detail design of wagon stabling tracks on the connecting section between the industrial stations
        of Kyzyl-Kain and Rudnaya, with reconstruction of the Rudnaya station tracks. The tracks join
        the national network at Kempirsai station.
      </>
    ),
    metrics: [
      { value: '8.9', unit: 'km', label: 'New and reconstructed tracks' },
      { value: '9', unit: 'turnouts', label: 'R65 turnouts, 1/9 type' },
      { value: '2', unit: 'stations', label: 'Kyzyl-Kain and Rudnaya · Kempirsai junction' },
    ],
    scope: [
      'New access, connecting and elevated tracks · 4.2 km, R65',
      'Wagon stabling tracks and rebuilt connecting track · 4.8 km',
      'Reconstruction of Rudnaya station tracks',
      'Nine R65 1/9 turnouts · junction at Kempirsai station',
    ],
    drawing: '/portfolio/design/drawing-amk-rail-2.png',
    drawingCaption: 'General track development plan, 1:2000 · stabling tracks, elevated tracks, track and turnout schedules',
    drawingKind: 'Railway track · 5-1',
    extraDrawing: {
      drawing: '/portfolio/design/drawing-amk-rail-1.png',
      caption: 'Left part of the general track development plan · approach and connecting tracks',
      kind: 'Railway track · 5-1',
    },
  },
];

const NSS_CASES_EN: DesignProjectSheet[] = [
  {
    index: '08',
    status: 'DELIVERED',
    category: 'NEFTESTROYSERVIS ACCESS TRACK · TENDYK STATION',
    title: '181 m unloading track on a site with aggressive groundwater',
    client: 'Neftestroyservis LTD LLP · junction at Tendyk station, KTZ',
    location: 'Atyrau region, Atyrau city, Novokirpichny aul · KTZ Atyrau mainline division',
    stage: 'Detail design · refs 13/04-2022-PZh and 13/04-2022-KZh · May 2022',
    lead: (
      <>
        Detail design of an access track at Tendyk station: an unloading track on R65S rails tied in
        40 m from the existing turnout, and a 2.2 m high elevated track of concrete blocks on
        a cast-in-place slab. The rail head lies at −22.13 m; groundwater with 27 g/l of dissolved salts
        attacks concrete and steel, so W8 concrete and bituminous protection are specified.
      </>
    ),
    metrics: [
      { value: '181', unit: 'm', label: 'Unloading track · R65S rails' },
      { value: '2.2', unit: 'm', label: 'Elevated track height · concrete blocks' },
      { value: 'W8', unit: '', label: 'Concrete watertightness grade' },
    ],
    scope: [
      '181 m unloading track · R65S · R65 1/9 turnout and derailer',
      '2.2 m elevated track: concrete blocks on a cast-in-place slab · C16/20 W8 F200 concrete',
      'Concrete unloading apron, 6 m wide',
      'Tie-in next to live gas and power lines',
    ],
    drawing: '/portfolio/design/drawing-nss-rail-plan.png',
    drawingCaption: 'Railway track plan, 1:1000 · track and turnout schedules, tie-in to the Tendyk station throat',
    drawingKind: 'Railway track · 13/04-2022',
    extraDrawing: {
      drawing: '/portfolio/design/drawing-nss-elevated-track.png',
      caption: 'Elevated track block layout, sections and specification · concrete blocks, cast-in-place slabs Pm1–Pm3',
      kind: 'Elevated track · 13/04-2022',
    },
  },
];

const SINTEZ_CASES_EN: DesignProjectSheet[] = [
  {
    index: '09',
    status: 'DELIVERED',
    category: 'SINTEZ URAL ACCESS TRACK · KARDON STATION',
    title: 'Access track and utilities for the new Sintez Ural blending plant',
    client: 'Sintez Ural LLP · blending plant, 20,000 t a year',
    location: 'West Kazakhstan region, Uralsk, Kardon · Kardon station',
    stage: 'Detail design · refs 03/08-2023 (track, culverts, power, winch) · October 2023',
    lead: (
      <>
        Detail design of the access railway to a new blending plant: 0.8 km of track on concrete sleepers,
        R65(S) rails with Vossloh fastenings, a Ø1.0 m culvert under the existing road, a level crossing
        and a shunting winch. The project includes the 0.4 kV power supply, track lighting and protection
        of the crossed gas main, water main and 10 kV cable.
      </>
    ),
    metrics: [
      { value: '0.8', unit: 'km', label: 'Track development · R65(S), concrete sleepers' },
      { value: 'Ø1.0', unit: 'm', label: 'Culvert under the existing road' },
      { value: '3', unit: 'utilities', label: 'Protected at crossings: gas, water, 10 kV' },
    ],
    scope: [
      '0.8 km track development · concrete sleepers · R65(S) with Vossloh fastenings',
      'Ø1.0 m culvert under the existing road · level crossing',
      'Protection and inspection of utilities: gas main, water main, 10 kV cable',
      '0.4 kV power supply and outdoor lighting · shunting winch',
    ],
    drawing: '/portfolio/design/drawing-sintez-plan.png',
    drawingCaption: 'Access track plan with 0.4 kV power and lighting, 1:1000 · casings at crossings, schedule of structures',
    drawingKind: 'Power supply and lighting · 03/08-2023',
    extraDrawing: {
      drawing: '/portfolio/design/drawing-sintez-culvert.png',
      caption: 'Ø1.0 m reinforced-concrete culvert — section along the road axis · ZKP pipe units, W10 cast-in-place concrete',
      kind: 'Culvert structures · 03/08-2023',
    },
  },
];

const MIDAS_CASES_EN: DesignProjectSheet[] = [
  {
    index: '12',
    status: 'DELIVERED',
    category: 'SINE MIDAS STROY ACCESS TRACK · ISATAY STATION',
    title: '441 m unloading track and longer station tracks at Isatay',
    client: 'Sine Midas Stroy JV LLP · junction at Isatay station, KTZ',
    location: 'Atyrau region, Isatay village · KTZ Atyrau mainline division',
    stage: 'Detail design · ref. 01/03-2022 · KTZ technical conditions No. 1009-I of 24 March 2022',
    lead: (
      <>
        Detail design of the access track for the Sine Midas Stroy joint venture at Isatay station:
        a 441 m unloading track on R65S rails with an elevated section for unloading bulk materials, and
        the extension of station tracks No. 10 and No. 11 by 275 m in total. The project also covers
        0.4 kV networks with lighting, communications and signalling, and protection of the existing
        communication line.
      </>
    ),
    metrics: [
      { value: '441', unit: 'm', label: 'Unloading track · R65S rails' },
      { value: '275', unit: 'm', label: 'Extension of station tracks No. 10 and No. 11' },
      { value: '0.4', unit: 'kV', label: 'Outdoor power and lighting networks' },
    ],
    scope: [
      '441 m unloading track · R65S · R65 1/9 turnout and derailer',
      'Elevated track for unloading bulk materials',
      'Extension of station tracks No. 10 and No. 11 · removal of old R50 and R43 track',
      '0.4 kV power and lighting networks · protection of the existing communication line',
    ],
    drawing: '/portfolio/design/drawing-midas-plan-1.png',
    drawingCaption: 'Railway track plan, 1:1000 · unloading track with an elevated track for bulk materials',
    drawingKind: 'Railway track · 01/03-2022',
    extraDrawing: {
      drawing: '/portfolio/design/drawing-midas-plan-2.png',
      caption: 'Plan, continued · Isatay station throat, extension of station tracks No. 10 and No. 11',
      kind: 'Railway track · 01/03-2022',
    },
  },
];

const ARBZ_CASES_EN: DesignProjectSheet[] = [
  {
    index: '13',
    status: 'DELIVERED',
    category: 'ARBZ RAIL-AND-BEAM MILL · AKTOBE',
    title: 'Track into a 30–35 thousand tonne rail warehouse for ARBZ',
    client: 'ARBZ LLP · Aktobe rail-and-beam mill',
    location: 'Aktobe city · ARBZ plant site',
    stage: 'Detail design · ref. 4-05/22 · October 2022',
    lead: (
      <>
        Detail design extending railway track No. 6 into a new unheated warehouse for finished rails
        25 to 120 m long. The track passes through the warehouse gates: inside, the rails lie on
        a foundation slab; at the transition from slab to subgrade there is a combined track panel with
        concrete sleepers, and the track is secured with rail anchors.
      </>
    ),
    metrics: [
      { value: '269', unit: 'm', label: 'Extension of track No. 6 · R65 rails' },
      { value: '25–120', unit: 'm', label: 'Length of rails stored in the warehouse' },
      { value: '30–35', unit: 'thousand t', label: 'Warehouse capacity' },
    ],
    scope: [
      'Extension of existing track No. 6 · 269 m, R65 rails, timber sleepers',
      'Track led into the warehouse through the gates · rails on a foundation slab',
      'Combined track panel with concrete sleepers at the slab-to-subgrade transition',
      'Rail anchors · buffer stop · drainage into concrete channels',
    ],
    drawing: '/portfolio/design/drawing-arbz-plan.png',
    drawingCaption: 'Railway track plan, 1:1000 · track led into the warehouse, rail anchor layouts',
    drawingKind: 'Railway track · 4-05/22',
  },
];

const KAZGEORUD_CASES_EN: DesignProjectSheet[] = [
  {
    index: '15',
    status: 'DELIVERED',
    category: 'KOKTAU — LIMANNOE ROAD · KAZGEORUD LLP',
    title: '102 km road to haul 1.4 million tonnes of ore a year',
    client: 'KazGeorud LLP · Limannoe deposit',
    location: 'Aktobe region, Khromtau district · Koktau village — Limannoe deposit',
    stage: 'Detail design · road, overpass, culverts, utility relocation · ref. 30/04-2021',
    lead: (
      <>
        Detail design of a category III road from Koktau village to the Limannoe deposit. It crosses the
        Samara — Shymkent national highway on an overpass of three 21 m spans designed for A14, NK-120 and
        NK-180 loads. The project includes culverts and the relocation of crossed power, communication
        and gas networks.
      </>
    ),
    metrics: [
      { value: '102', unit: 'km', label: 'Category III road' },
      { value: '1.4', unit: 'mln t', label: 'Of ore a year from the Limannoe deposit' },
      { value: '68.2', unit: 'm', label: 'Overpass across the Samara — Shymkent highway' },
    ],
    scope: [
      'Category III road · 102 km, designed for ore haulage',
      'Overpass across the Samara — Shymkent highway · piled supports',
      'Small drainage structures · culverts',
      'Relocation of power, communication and gas networks',
    ],
    drawing: '/portfolio/design/drawing-kazgeorud-road.png',
    drawingCaption: 'Longitudinal profile · design elevations, grades and geological section',
    drawingKind: 'Road · 30/04-2021',
    extraDrawing: {
      drawing: '/portfolio/design/drawing-kazgeorud-road-profile.png',
      caption: 'Route plan, 1:2000 · stations 534+00 to 544+00',
      kind: 'Road · route plan',
    },
    annex: {
      eyebrow: '15 · KAZGEORUD · OVERPASS ACROSS THE SAMARA — SHYMKENT HIGHWAY',
      title: 'Overpass across the national highway',
      figures: [
        {
          drawing: '/portfolio/design/drawing-kazgeorud-bridge.png',
          caption: 'Overpass erection scheme · piers 1–4, span installation above the national highway',
          kind: 'Overpass · piers and spans',
        },
        {
          drawing: '/portfolio/design/drawing-kazgeorud-bridge-pier.png',
          caption: 'Ø1,500 mm bored piles of the abutments · sections, reinforcement cages, parts list',
          kind: 'Overpass · abutment piles',
        },
      ],
    },
  },
];

const KSGK_CASES_EN: DesignProjectSheet[] = [
  {
    index: '16',
    status: 'DELIVERED',
    category: 'KOSPAN ROAD AND BIZHE RIVER BRIDGE · KSGK',
    title: '20.2 km road and a bridge over the Bizhe to the Koksai deposit',
    client: 'KSGK LLP (Consolidated Construction Mining Company)',
    location: 'Zhetisu region, Kerbulak district · Kospan village — Koksai deposit',
    stage: 'Detail design · ref. 26/01-2023-PSDAD · 2024',
    lead: (
      <>
        Detail design of a category III-k access road from Kospan village to the mining and processing
        plant at the Koksai deposit. The bridge over the Bizhe river has three 21 m spans on bored-pile
        piers and is designed for A14, NK-120 and NK-180 loads. The project includes culverts, road
        furniture and the relocation of crossed 10 and 35 kV overhead lines.
      </>
    ),
    metrics: [
      { value: '20.2', unit: 'km', label: 'Category III-k access road' },
      { value: '68.2', unit: 'm', label: 'Bizhe river bridge · 3×21 m spans' },
      { value: 'A14', unit: '', label: 'Bridge design load · NK-120 and NK-180' },
    ],
    scope: [
      'Category III-k access road · 20.2 km',
      'Bizhe river bridge · 3×21 m, 68.2 m overall, bored piles',
      'Small drainage structures · culverts · road furniture',
      'Relocation of crossed 10 and 35 kV lines · safety barriers',
    ],
    drawing: '/portfolio/design/drawing-ksgk-road.png',
    drawingCaption: 'Longitudinal profile · design elevations, grades and curves',
    drawingKind: 'Road · longitudinal profile',
    extraDrawing: {
      drawing: '/portfolio/design/drawing-ksgk-road-profile.png',
      caption: 'Typical cross-sections · six types of embankment and cutting',
      kind: 'Road · cross-sections',
    },
    annex: {
      eyebrow: '16 · KSGK · BIZHE RIVER BRIDGE (STATION 11+00)',
      title: 'Bizhe river bridge · 3×21 m spans',
      figures: [
        {
          drawing: '/portfolio/design/drawing-ksgk-bridge.png',
          caption: 'Longitudinal bridge profile · three 21 m spans, 68.2 m total, piled piers',
          kind: 'Bridge · longitudinal profile',
          band: true,
        },
        {
          drawing: '/portfolio/design/drawing-ksgk-bridge-pier.png',
          caption: 'Ø1,500 mm bored piles of the abutments · sections, reinforcement cages, parts list',
          kind: 'Bridge · abutment piles',
        },
      ],
    },
  },
];

const COLA_CASES_EN: DesignProjectSheet[] = [
  {
    index: '17',
    status: 'DELIVERED',
    category: 'COCA-COLA PLANT · AKTOBE',
    title: 'Connecting the Coca-Cola plant: one scheme chosen out of three',
    client: 'Coca-Cola · beverage production plant',
    location: 'Aktobe region · Ilek water intake area',
    stage: 'Pre-design study · utility and transport connection scheme',
    lead: (
      <>
        A pre-design study for the investor: we identified the nearest connection points for power, gas,
        water, sewerage, road and railway access, developed three connection schemes and selected the one
        that reduces construction cost and time.
      </>
    ),
    metrics: [
      { value: '3', unit: 'options', label: 'Connection schemes compared' },
      { value: '15', unit: 'ha', label: 'Coca-Cola plant site' },
      { value: '6', unit: 'connections', label: 'Power, gas, water, sewerage, road and rail' },
    ],
    scope: [
      'Connection points: 110/10 kV substation, AGRS-300, Ilek water intake, pumping station KNS-24',
      'Power 3.9 km · gas 0.62 km · water 8.4 km',
      'Sewerage 5.3 km · road 0.43 km · railway 1.81 km',
      'Three schemes compared by construction cost and time',
    ],
    drawing: '/portfolio/design/drawing-cola-ito.png',
    drawingCaption: 'Connection scheme · nearest connection points and distances on a satellite image',
    drawingKind: 'Utility scheme · pre-design study',
  },
];

/* All main-portfolio case sheets in brochure order. */
const PROJECT_CASES_EN: DesignProjectSheet[] = [
  ...QAZCEMENT_RAIL_CASES_EN,
  ...ASTEKLO_INFRA_CASES_EN,
  ...URAL_STEEL_CASES_EN,
  ...ZHINISHKE_CASES_EN,
  ...HORGOS_CASES_EN,
  ...AMK_CASES_EN,
  ...NSS_CASES_EN,
  ...SINTEZ_CASES_EN,
  ...MIDAS_CASES_EN,
  ...ARBZ_CASES_EN,
  ...KAZGEORUD_CASES_EN,
  ...KSGK_CASES_EN,
  ...COLA_CASES_EN,
];

export default typographEn(PROJECT_CASES_EN);
