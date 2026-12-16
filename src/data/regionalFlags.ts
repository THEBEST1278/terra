import type { Lang } from "../i18n/core";

/**
 * Flags below the country level: states, provinces and regions of a few big
 * countries, plus territories and dependencies around the world. Used by the
 * Regional Flags mode only; they don't count toward country mastery.
 *
 * Images live in assets/regional-flags (index: ./regionalFlagImages.ts,
 * sources and licences: assets/regional-flags/SOURCES.md).
 *
 * Left out on purpose: flags whose source file is out of date (Minnesota and
 * Utah changed theirs in 2024), Northern Ireland (it has no official flag of
 * its own), places that show their country's flag unchanged (Guadeloupe,
 * Réunion, Saint Pierre and Miquelon), and contested states.
 */

/** Which pack a flag belongs to. "uk" and "ar" are too small for a pack of their own, so they only appear in "All". */
export type RegionalGroup = "us" | "ca" | "au" | "de" | "es" | "br" | "uk" | "ar" | "territories";

export interface RegionalFlag {
  /** ISO 3166-2 code (e.g. "US-TX"), or ISO 3166-1 alpha-2 for territories ("GI"). Also the image file name. */
  id: string;
  group: RegionalGroup;
  /** cca2 of the country it belongs to (or, for the Cook Islands, Niue and Tokelau, is associated with). */
  country: string;
  /** English name, then any other languages where the name differs. */
  name: string;
  names?: Partial<Record<Exclude<Lang, "en">, string>>;
}

/** Packs offered on the setup screen, in display order. */
export const REGIONAL_PACKS: RegionalGroup[] = ["us", "ca", "au", "de", "es", "br", "territories"];

// Compact rows: [id, English, es, fr, de, pt]; an empty or missing entry means "same as English".
type Row = [string, string, string?, string?, string?, string?];

const US: Row[] = [
  ["US-AL", "Alabama"],
  ["US-AK", "Alaska"],
  ["US-AZ", "Arizona"],
  ["US-AR", "Arkansas"],
  ["US-CA", "California", "", "Californie", "Kalifornien", "Califórnia"],
  ["US-CO", "Colorado"],
  ["US-CT", "Connecticut"],
  ["US-DE", "Delaware"],
  ["US-DC", "Washington, D.C.", "Washington D. C.", "Washington D.C.", "Washington, D.C.", "Washington, D.C."],
  ["US-FL", "Florida", "", "Floride", "", "Flórida"],
  ["US-GA", "Georgia", "", "Géorgie", "", "Geórgia"],
  ["US-HI", "Hawaii", "Hawái", "Hawaï", "", "Havaí"],
  ["US-ID", "Idaho"],
  ["US-IL", "Illinois"],
  ["US-IN", "Indiana"],
  ["US-IA", "Iowa"],
  ["US-KS", "Kansas"],
  ["US-KY", "Kentucky"],
  ["US-LA", "Louisiana", "Luisiana", "Louisiane", "", "Luisiana"],
  ["US-ME", "Maine"],
  ["US-MD", "Maryland"],
  ["US-MA", "Massachusetts"],
  ["US-MI", "Michigan"],
  ["US-MS", "Mississippi", "Misisipi"],
  ["US-MO", "Missouri"],
  ["US-MT", "Montana"],
  ["US-NE", "Nebraska"],
  ["US-NV", "Nevada"],
  ["US-NH", "New Hampshire", "Nuevo Hampshire", "", "", "Nova Hampshire"],
  ["US-NJ", "New Jersey", "Nueva Jersey", "", "", "Nova Jérsei"],
  ["US-NM", "New Mexico", "Nuevo México", "Nouveau-Mexique", "", "Novo México"],
  ["US-NY", "New York", "Nueva York", "État de New York", "", "Nova Iorque"],
  ["US-NC", "North Carolina", "Carolina del Norte", "Caroline du Nord", "", "Carolina do Norte"],
  ["US-ND", "North Dakota", "Dakota del Norte", "Dakota du Nord", "", "Dakota do Norte"],
  ["US-OH", "Ohio"],
  ["US-OK", "Oklahoma"],
  ["US-OR", "Oregon", "Oregón"],
  ["US-PA", "Pennsylvania", "Pensilvania", "Pennsylvanie", "", "Pensilvânia"],
  ["US-RI", "Rhode Island"],
  ["US-SC", "South Carolina", "Carolina del Sur", "Caroline du Sud", "", "Carolina do Sul"],
  ["US-SD", "South Dakota", "Dakota del Sur", "Dakota du Sud", "", "Dakota do Sul"],
  ["US-TN", "Tennessee"],
  ["US-TX", "Texas"],
  ["US-VT", "Vermont"],
  ["US-VA", "Virginia", "", "Virginie", "", "Virgínia"],
  ["US-WA", "Washington", "", "État de Washington"],
  ["US-WV", "West Virginia", "Virginia Occidental", "Virginie-Occidentale", "", "Virgínia Ocidental"],
  ["US-WI", "Wisconsin"],
  ["US-WY", "Wyoming"],
];

const CA: Row[] = [
  ["CA-AB", "Alberta"],
  ["CA-BC", "British Columbia", "Columbia Británica", "Colombie-Britannique", "", "Colúmbia Britânica"],
  ["CA-MB", "Manitoba"],
  ["CA-NB", "New Brunswick", "Nuevo Brunswick", "Nouveau-Brunswick", "", "Nova Brunswick"],
  ["CA-NL", "Newfoundland and Labrador", "Terranova y Labrador", "Terre-Neuve-et-Labrador", "Neufundland und Labrador", "Terra Nova e Labrador"],
  ["CA-NS", "Nova Scotia", "Nueva Escocia", "Nouvelle-Écosse", "", "Nova Escócia"],
  ["CA-NT", "Northwest Territories", "Territorios del Noroeste", "Territoires du Nord-Ouest", "Nordwest-Territorien", "Territórios do Noroeste"],
  ["CA-NU", "Nunavut"],
  ["CA-ON", "Ontario"],
  ["CA-PE", "Prince Edward Island", "Isla del Príncipe Eduardo", "Île-du-Prince-Édouard", "", "Ilha do Príncipe Eduardo"],
  ["CA-QC", "Quebec", "", "Québec", "Québec"],
  ["CA-SK", "Saskatchewan"],
  ["CA-YT", "Yukon"],
];

const AU: Row[] = [
  ["AU-ACT", "Australian Capital Territory", "Territorio de la Capital Australiana", "Territoire de la capitale australienne", "", "Território da Capital Australiana"],
  ["AU-NSW", "New South Wales", "Nueva Gales del Sur", "Nouvelle-Galles du Sud", "", "Nova Gales do Sul"],
  ["AU-NT", "Northern Territory", "Territorio del Norte", "Territoire du Nord", "", "Território do Norte"],
  ["AU-QLD", "Queensland"],
  ["AU-SA", "South Australia", "Australia Meridional", "Australie-Méridionale", "", "Austrália Meridional"],
  ["AU-TAS", "Tasmania", "", "Tasmanie", "Tasmanien", "Tasmânia"],
  ["AU-VIC", "Victoria", "", "", "", "Vitória"],
  ["AU-WA", "Western Australia", "Australia Occidental", "Australie-Occidentale", "", "Austrália Ocidental"],
];

const DE: Row[] = [
  ["DE-BW", "Baden-Württemberg", "Baden-Wurtemberg", "Bade-Wurtemberg"],
  ["DE-BY", "Bavaria", "Baviera", "Bavière", "Bayern", "Baviera"],
  ["DE-BE", "Berlin", "Berlín", "", "", "Berlim"],
  ["DE-BB", "Brandenburg", "Brandeburgo", "Brandebourg", "", "Brandemburgo"],
  ["DE-HB", "Bremen", "", "Brême"],
  ["DE-HH", "Hamburg", "Hamburgo", "Hambourg", "", "Hamburgo"],
  ["DE-HE", "Hesse", "", "", "Hessen"],
  ["DE-NI", "Lower Saxony", "Baja Sajonia", "Basse-Saxe", "Niedersachsen", "Baixa Saxônia"],
  ["DE-MV", "Mecklenburg-Western Pomerania", "Mecklemburgo-Pomerania Occidental", "Mecklembourg-Poméranie-Occidentale", "Mecklenburg-Vorpommern", "Meclemburgo-Pomerânia Ocidental"],
  ["DE-NW", "North Rhine-Westphalia", "Renania del Norte-Westfalia", "Rhénanie-du-Nord-Westphalie", "Nordrhein-Westfalen", "Renânia do Norte-Vestfália"],
  ["DE-RP", "Rhineland-Palatinate", "Renania-Palatinado", "Rhénanie-Palatinat", "Rheinland-Pfalz", "Renânia-Palatinado"],
  ["DE-SL", "Saarland", "Sarre", "Sarre", "", "Sarre"],
  ["DE-SN", "Saxony", "Sajonia", "Saxe", "Sachsen", "Saxônia"],
  ["DE-ST", "Saxony-Anhalt", "Sajonia-Anhalt", "Saxe-Anhalt", "Sachsen-Anhalt", "Saxônia-Anhalt"],
  ["DE-SH", "Schleswig-Holstein"],
  ["DE-TH", "Thuringia", "Turingia", "Thuringe", "Thüringen", "Turíngia"],
];

const ES: Row[] = [
  ["ES-AN", "Andalusia", "Andalucía", "Andalousie", "Andalusien", "Andaluzia"],
  ["ES-AR", "Aragon", "Aragón", "", "Aragonien", "Aragão"],
  ["ES-AS", "Asturias", "", "Asturies", "Asturien", "Astúrias"],
  ["ES-IB", "Balearic Islands", "Islas Baleares", "Îles Baléares", "Balearen", "Ilhas Baleares"],
  ["ES-PV", "Basque Country", "País Vasco", "Pays basque", "Baskenland", "País Basco"],
  ["ES-CN", "Canary Islands", "Canarias", "Îles Canaries", "Kanarische Inseln", "Canárias"],
  ["ES-CB", "Cantabria", "", "Cantabrie", "Kantabrien", "Cantábria"],
  ["ES-CL", "Castile and León", "Castilla y León", "Castille-et-León", "Kastilien und León", "Castela e Leão"],
  ["ES-CM", "Castilla–La Mancha", "Castilla-La Mancha", "Castille-La Manche", "Kastilien-La Mancha", "Castela-Mancha"],
  ["ES-CT", "Catalonia", "Cataluña", "Catalogne", "Katalonien", "Catalunha"],
  ["ES-CE", "Ceuta"],
  ["ES-EX", "Extremadura", "", "Estrémadure"],
  ["ES-GA", "Galicia", "", "Galice", "Galicien", "Galiza"],
  ["ES-RI", "La Rioja"],
  ["ES-MD", "Community of Madrid", "Comunidad de Madrid", "Communauté de Madrid", "Autonome Gemeinschaft Madrid", "Comunidade de Madrid"],
  ["ES-ML", "Melilla"],
  ["ES-MC", "Region of Murcia", "Región de Murcia", "Région de Murcie", "Region Murcia", "Região de Múrcia"],
  ["ES-NC", "Navarre", "Navarra", "Navarre", "Navarra", "Navarra"],
  ["ES-VC", "Valencian Community", "Comunidad Valenciana", "Communauté valencienne", "Valencianische Gemeinschaft", "Comunidade Valenciana"],
];

const BR: Row[] = [
  ["BR-AC", "Acre"],
  ["BR-AL", "Alagoas"],
  ["BR-AP", "Amapá"],
  ["BR-AM", "Amazonas"],
  ["BR-BA", "Bahia", "Bahía"],
  ["BR-CE", "Ceará"],
  ["BR-DF", "Federal District", "Distrito Federal", "District fédéral", "Bundesdistrikt", "Distrito Federal"],
  ["BR-ES", "Espírito Santo"],
  ["BR-GO", "Goiás"],
  ["BR-MA", "Maranhão"],
  ["BR-MT", "Mato Grosso"],
  ["BR-MS", "Mato Grosso do Sul"],
  ["BR-MG", "Minas Gerais"],
  ["BR-PA", "Pará"],
  ["BR-PB", "Paraíba"],
  ["BR-PR", "Paraná"],
  ["BR-PE", "Pernambuco"],
  ["BR-PI", "Piauí"],
  ["BR-RJ", "Rio de Janeiro", "Río de Janeiro"],
  ["BR-RN", "Rio Grande do Norte"],
  ["BR-RS", "Rio Grande do Sul"],
  ["BR-RO", "Rondônia"],
  ["BR-RR", "Roraima"],
  ["BR-SC", "Santa Catarina"],
  ["BR-SP", "São Paulo"],
  ["BR-SE", "Sergipe"],
  ["BR-TO", "Tocantins"],
];

const UK: Row[] = [
  ["GB-ENG", "England", "Inglaterra", "Angleterre", "", "Inglaterra"],
  ["GB-SCT", "Scotland", "Escocia", "Écosse", "Schottland", "Escócia"],
  ["GB-WLS", "Wales", "Gales", "Pays de Galles", "", "País de Gales"],
];

const AR: Row[] = [["AR-E", "Entre Ríos"]];

/** Territories and dependencies, with the country each belongs to (or, for Cook Islands, Niue and Tokelau, is associated with). */
const T = (country: string, ...row: Row) => ({ row, country });
const TERRITORY_ROWS = [
  T("GB", "AC", "Ascension Island", "Isla Ascensión", "Île de l'Ascension", "Ascension", "Ilha de Ascensão"),
  T("GB", "AI", "Anguilla", "Anguila", "", "", "Anguila"),
  T("US", "AS", "American Samoa", "Samoa Americana", "Samoa américaines", "Amerikanisch-Samoa", "Samoa Americana"),
  T("NL", "AW", "Aruba"),
  T("FI", "AX", "Åland Islands", "Islas Åland", "Îles Åland", "Åland", "Ilhas Åland"),
  T("FR", "BL", "Saint Barthélemy", "San Bartolomé", "Saint-Barthélemy", "Saint-Barthélemy", "São Bartolomeu"),
  T("GB", "BM", "Bermuda", "Bermudas", "Bermudes", "", "Bermudas"),
  T("NL", "BQ-BO", "Bonaire"),
  T("NL", "BQ-SA", "Saba"),
  T("NL", "BQ-SE", "Sint Eustatius", "San Eustaquio", "Saint-Eustache", "", "Santo Eustáquio"),
  T("AU", "CC", "Cocos (Keeling) Islands", "Islas Cocos", "Îles Cocos", "Kokosinseln", "Ilhas Cocos"),
  T("NZ", "CK", "Cook Islands", "Islas Cook", "Îles Cook", "Cookinseln", "Ilhas Cook"),
  T("NL", "CW", "Curaçao", "Curazao"),
  T("AU", "CX", "Christmas Island", "Isla de Navidad", "Île Christmas", "Weihnachtsinsel", "Ilha do Natal"),
  T("GB", "FK", "Falkland Islands", "Islas Malvinas", "Îles Malouines", "Falklandinseln", "Ilhas Malvinas"),
  T("DK", "FO", "Faroe Islands", "Islas Feroe", "Îles Féroé", "Färöer", "Ilhas Feroé"),
  T("FR", "GF", "French Guiana", "Guayana Francesa", "Guyane", "Französisch-Guayana", "Guiana Francesa"),
  T("GB", "GG", "Guernsey", "", "Guernesey"),
  T("GB", "GI", "Gibraltar"),
  T("DK", "GL", "Greenland", "Groenlandia", "Groenland", "Grönland", "Groenlândia"),
  T("US", "GU", "Guam"),
  T("CN", "HK", "Hong Kong"),
  T("GB", "IM", "Isle of Man", "Isla de Man", "Île de Man", "", "Ilha de Man"),
  T("GB", "JE", "Jersey"),
  T("GB", "KY", "Cayman Islands", "Islas Caimán", "Îles Caïmans", "Kaimaninseln", "Ilhas Cayman"),
  T("FR", "MF", "Saint Martin", "San Martín", "Saint-Martin", "Saint-Martin", "São Martinho"),
  T("CN", "MO", "Macau", "Macao", "Macao"),
  T("US", "MP", "Northern Mariana Islands", "Islas Marianas del Norte", "Îles Mariannes du Nord", "Nördliche Marianen", "Ilhas Marianas do Norte"),
  T("FR", "MQ", "Martinique", "Martinica", "", "", "Martinica"),
  T("GB", "MS", "Montserrat"),
  T("FR", "NC", "New Caledonia", "Nueva Caledonia", "Nouvelle-Calédonie", "Neukaledonien", "Nova Caledônia"),
  T("AU", "NF", "Norfolk Island", "Isla Norfolk", "Île Norfolk", "Norfolkinsel", "Ilha Norfolk"),
  T("NZ", "NU", "Niue"),
  T("FR", "PF", "French Polynesia", "Polinesia Francesa", "Polynésie française", "Französisch-Polynesien", "Polinésia Francesa"),
  T("GB", "PN", "Pitcairn Islands", "Islas Pitcairn", "Îles Pitcairn", "Pitcairninseln", "Ilhas Pitcairn"),
  T("US", "PR", "Puerto Rico", "", "Porto Rico", "", "Porto Rico"),
  T("GB", "SH", "Saint Helena", "Santa Elena", "Sainte-Hélène", "St. Helena", "Santa Helena"),
  T("NL", "SX", "Sint Maarten"),
  T("GB", "TA", "Tristan da Cunha"),
  T("GB", "TC", "Turks and Caicos Islands", "Islas Turcas y Caicos", "Îles Turques-et-Caïques", "Turks- und Caicosinseln", "Ilhas Turcas e Caicos"),
  T("NZ", "TK", "Tokelau"),
  T("GB", "VG", "British Virgin Islands", "Islas Vírgenes Británicas", "Îles Vierges britanniques", "Britische Jungferninseln", "Ilhas Virgens Britânicas"),
  T("US", "VI", "U.S. Virgin Islands", "Islas Vírgenes de los Estados Unidos", "Îles Vierges des États-Unis", "Amerikanische Jungferninseln", "Ilhas Virgens Americanas"),
  T("FR", "WF", "Wallis and Futuna", "Wallis y Futuna", "Wallis-et-Futuna", "Wallis und Futuna", "Wallis e Futuna"),
  T("FR", "YT", "Mayotte", "", "", "", "Maiote"),
];

function fromRow([id, en, es, fr, de, pt]: Row, group: RegionalGroup, country: string): RegionalFlag {
  const names: RegionalFlag["names"] = {};
  if (es) names.es = es;
  if (fr) names.fr = fr;
  if (de) names.de = de;
  if (pt) names.pt = pt;
  return { id, group, country, name: en, ...(Object.keys(names).length ? { names } : {}) };
}

export const REGIONAL_FLAGS: RegionalFlag[] = [
  ...US.map((r) => fromRow(r, "us", "US")),
  ...CA.map((r) => fromRow(r, "ca", "CA")),
  ...AU.map((r) => fromRow(r, "au", "AU")),
  ...DE.map((r) => fromRow(r, "de", "DE")),
  ...ES.map((r) => fromRow(r, "es", "ES")),
  ...BR.map((r) => fromRow(r, "br", "BR")),
  ...UK.map((r) => fromRow(r, "uk", "GB")),
  ...AR.map((r) => fromRow(r, "ar", "AR")),
  ...TERRITORY_ROWS.map(({ row, country }) => fromRow(row, "territories", country)),
];

/** The flag's place name in a language. */
export function regionalFlagName(flag: RegionalFlag, lang: Lang): string {
  return lang === "en" ? flag.name : (flag.names?.[lang] ?? flag.name);
}
