/**
 * Language Lab: hello, goodbye and "how are you?" in the languages spoken in
 * each country, keyed by the language names used in countries.ts.
 *
 * Each phrase is [as written, how to say it]. The second part is given only
 * when the language isn't written in the Latin alphabet (a romanization, as a
 * pronunciation guide, since there's no audio). Greetings are the everyday
 * ones a visitor would use; many languages have more formal or more casual
 * versions too.
 *
 * Languages without an entry are listed on the country page as "also spoken"
 * rather than guessed at: sign languages (which aren't written), language
 * families (Khoisan), and a few languages we don't yet have reliable phrases for.
 */
export type Phrase = readonly [written: string, spoken?: string];

export interface Phrasebook {
  hello: Phrase;
  goodbye: Phrase;
  howAreYou: Phrase;
}

const latin = (hello: string, goodbye: string, howAreYou: string): Phrasebook => ({ hello: [hello], goodbye: [goodbye], howAreYou: [howAreYou] });
const script = (hello: Phrase, goodbye: Phrase, howAreYou: Phrase): Phrasebook => ({ hello, goodbye, howAreYou });

export const PHRASES: Record<string, Phrasebook> = {
  // Europe
  English: latin("Hello", "Goodbye", "How are you?"),
  French: latin("Bonjour", "Au revoir", "Comment ça va ?"),
  Spanish: latin("Hola", "Adiós", "¿Cómo estás?"),
  Portuguese: latin("Olá", "Adeus", "Como está?"),
  German: latin("Hallo", "Auf Wiedersehen", "Wie geht's?"),
  "Austro-Bavarian German": latin("Servus", "Pfiat di", "Wia geht's da?"),
  "Swiss German": latin("Grüezi", "Uf Widerluege", "Wie gaht's?"),
  Italian: latin("Ciao", "Arrivederci", "Come stai?"),
  Dutch: latin("Hallo", "Tot ziens", "Hoe gaat het?"),
  Luxembourgish: latin("Moien", "Äddi", "Wéi geet et?"),
  Romansh: latin("Allegra", "A revair", "Co vai?"),
  Catalan: latin("Hola", "Adéu", "Com estàs?"),
  Irish: latin("Dia duit", "Slán", "Conas atá tú?"),
  Maltese: latin("Merħba", "Saħħa", "Kif inti?"),
  Latin: latin("Salve", "Vale", "Quid agis?"),
  Swedish: latin("Hej", "Hej då", "Hur mår du?"),
  Danish: latin("Hej", "Farvel", "Hvordan har du det?"),
  "Norwegian Bokmål": latin("Hei", "Ha det bra", "Hvordan har du det?"),
  "Norwegian Nynorsk": latin("Hei", "Ha det bra", "Korleis har du det?"),
  Icelandic: latin("Halló", "Bless", "Hvað segirðu?"),
  Finnish: latin("Hei", "Näkemiin", "Mitä kuuluu?"),
  Estonian: latin("Tere", "Head aega", "Kuidas läheb?"),
  Latvian: latin("Sveiki", "Uz redzēšanos", "Kā tev iet?"),
  Lithuanian: latin("Labas", "Viso gero", "Kaip sekasi?"),
  Polish: latin("Cześć", "Do widzenia", "Jak się masz?"),
  Czech: latin("Ahoj", "Na shledanou", "Jak se máš?"),
  Slovak: latin("Ahoj", "Dovidenia", "Ako sa máš?"),
  Hungarian: latin("Szia", "Viszontlátásra", "Hogy vagy?"),
  Slovene: latin("Zdravo", "Nasvidenje", "Kako si?"),
  Croatian: latin("Bok", "Doviđenja", "Kako si?"),
  Bosnian: latin("Zdravo", "Doviđenja", "Kako si?"),
  Montenegrin: latin("Zdravo", "Doviđenja", "Kako si?"),
  Serbian: script(["Здраво", "Zdravo"], ["Довиђења", "Doviđenja"], ["Како си?", "Kako si?"]),
  Macedonian: script(["Здраво", "Zdravo"], ["Довидување", "Doviduvanje"], ["Како си?", "Kako si?"]),
  Bulgarian: script(["Здравей", "Zdravey"], ["Довиждане", "Dovizhdane"], ["Как си?", "Kak si?"]),
  Romanian: latin("Bună", "La revedere", "Ce mai faci?"),
  Moldavian: latin("Bună", "La revedere", "Ce mai faci?"),
  Albanian: latin("Përshëndetje", "Mirupafshim", "Si je?"),
  Greek: script(["Γεια σου", "Yia sou"], ["Αντίο", "Antío"], ["Τι κάνεις;", "Ti kánis?"]),
  Russian: script(["Привет", "Privet"], ["До свидания", "Do svidaniya"], ["Как дела?", "Kak dela?"]),
  Ukrainian: script(["Привіт", "Pryvit"], ["До побачення", "Do pobachennia"], ["Як справи?", "Yak spravy?"]),
  Belarusian: script(["Прывітанне", "Pryvitannie"], ["Да пабачэння", "Da pabachennia"], ["Як справы?", "Yak spravy?"]),

  // Caucasus, Central and West Asia
  Turkish: latin("Merhaba", "Hoşça kal", "Nasılsın?"),
  Azerbaijani: latin("Salam", "Sağ ol", "Necəsən?"),
  Armenian: script(["Բարեւ", "Barev"], ["Ցտեսություն", "Tstesutyun"], ["Ինչպե՞ս ես", "Inchpes es?"]),
  Georgian: script(["გამარჯობა", "Gamarjoba"], ["ნახვამდის", "Nakhvamdis"], ["როგორ ხარ?", "Rogor khar?"]),
  Kazakh: script(["Сәлем", "Sälem"], ["Сау бол", "Sau bol"], ["Қалайсың?", "Qalaysyñ?"]),
  Kyrgyz: script(["Салам", "Salam"], ["Жакшы кал", "Jakshy kal"], ["Кандайсың?", "Kandaysyng?"]),
  Uzbek: latin("Salom", "Xayr", "Qalaysiz?"),
  Turkmen: latin("Salam", "Hoş gal", "Ýagdaýlar nähili?"),
  Tajik: script(["Салом", "Salom"], ["Хайр", "Khayr"], ["Чӣ хел шумо?", "Chi khel shumo?"]),
  Mongolian: script(["Сайн уу", "Sain uu"], ["Баяртай", "Bayartai"], ["Сайн байна уу?", "Sain baina uu?"]),
  Arabic: script(["مرحبا", "Marhaban"], ["مع السلامة", "Ma'a as-salama"], ["كيف حالك؟", "Kayf halak?"]),
  Hebrew: script(["שלום", "Shalom"], ["להתראות", "Lehitra'ot"], ["מה שלומך?", "Ma shlomkha?"]),
  "Persian (Farsi)": script(["سلام", "Salâm"], ["خداحافظ", "Khodâhâfez"], ["حالت چطوره؟", "Hâlet chetore?"]),
  Dari: script(["سلام", "Salaam"], ["خدا حافظ", "Khuda hafiz"], ["چطور هستید؟", "Chetor hastid?"]),
  Pashto: script(["سلام", "Salaam"], ["په مخه دې ښه", "Pa makha de kha"], ["ته څنګه یې؟", "Ta tsanga ye?"]),
  Sorani: script(["سڵاو", "Slaw"], ["خوات لەگەڵ", "Xwat legeł"], ["چۆنی؟", "Choni?"]),

  // South Asia
  Hindi: script(["नमस्ते", "Namaste"], ["अलविदा", "Alvida"], ["आप कैसे हैं?", "Aap kaise hain?"]),
  "Fiji Hindi": latin("Namaste", "Phir milega", "Kaise hai?"),
  Urdu: script(["السلام علیکم", "Assalam-o-alaikum"], ["خدا حافظ", "Khuda hafiz"], ["آپ کیسے ہیں؟", "Aap kaise hain?"]),
  Bengali: script(["নমস্কার", "Nomoshkar"], ["বিদায়", "Biday"], ["কেমন আছেন?", "Kemon achhen?"]),
  Nepali: script(["नमस्ते", "Namaste"], ["फेरि भेटौँला", "Pheri bhetaunla"], ["तपाईंलाई कस्तो छ?", "Tapailai kasto chha?"]),
  Tamil: script(["வணக்கம்", "Vanakkam"], ["போய் வருகிறேன்", "Poi varugiren"], ["எப்படி இருக்கிறீர்கள்?", "Eppadi irukkireergal?"]),
  Sinhala: script(["ආයුබෝවන්", "Ayubowan"], ["ගිහින් එන්නම්", "Gihin ennam"], ["කොහොමද?", "Kohomada?"]),
  Dzongkha: latin("Kuzuzangpo la", "Lok jay gay", "Ga day bay zhu yoe?"),
  Maldivian: latin("Assalaamu alaikum", "Dhanee", "Haalu kihineh?"),

  // East and Southeast Asia
  Chinese: script(["你好", "Nǐ hǎo"], ["再见", "Zàijiàn"], ["你好吗？", "Nǐ hǎo ma?"]),
  Japanese: script(["こんにちは", "Konnichiwa"], ["さようなら", "Sayōnara"], ["お元気ですか？", "O-genki desu ka?"]),
  Korean: script(["안녕하세요", "Annyeonghaseyo"], ["안녕히 가세요", "Annyeonghi gaseyo"], ["잘 지내세요?", "Jal jinaeseyo?"]),
  Thai: script(["สวัสดี", "Sawatdee"], ["ลาก่อน", "Laa gòn"], ["สบายดีไหม", "Sabai dee mai?"]),
  Lao: script(["ສະບາຍດີ", "Sabaidee"], ["ລາກ່ອນ", "Laa kon"], ["ສະບາຍດີບໍ່?", "Sabaidee bor?"]),
  Khmer: script(["សួស្តី", "Suosdei"], ["លាហើយ", "Lea haey"], ["សុខសប្បាយទេ?", "Sok sabay te?"]),
  Burmese: script(["မင်္ဂလာပါ", "Mingalaba"], ["သွားပြီနော်", "Thwa bi naw"], ["နေကောင်းလား", "Nay kaung la?"]),
  Vietnamese: latin("Xin chào", "Tạm biệt", "Bạn khỏe không?"),
  Malay: latin("Hai", "Selamat tinggal", "Apa khabar?"),
  Indonesian: latin("Halo", "Selamat tinggal", "Apa kabar?"),
  Filipino: latin("Kumusta", "Paalam", "Kumusta ka?"),
  Tetum: latin("Olá", "Adeus", "Diak ka lae?"),

  // Africa
  Swahili: latin("Jambo", "Kwaheri", "Habari yako?"),
  Amharic: script(["ሰላም", "Selam"], ["ቻው", "Chaw"], ["እንዴት ነህ?", "Endet neh?"]),
  Tigrinya: script(["ሰላም", "Selam"], ["ደሓን ኩን", "Dehan kun"], ["ከመይ ኣለኻ?", "Kemey aleka?"]),
  Somali: latin("Iska warran", "Nabad gelyo", "Sidee tahay?"),
  Berber: latin("Azul", "Ar timlilit", "Manzakin?"),
  Malagasy: latin("Manao ahoana", "Veloma", "Manao ahoana ianao?"),
  Kinyarwanda: latin("Muraho", "Murabeho", "Amakuru?"),
  Kirundi: latin("Amahoro", "Murabeho", "Amakuru?"),
  Lingala: latin("Mbote", "Tikala malamu", "Ozali malamu?"),
  Chewa: latin("Moni", "Tsalani bwino", "Muli bwanji?"),
  Shona: latin("Mhoro", "Sara zvakanaka", "Makadii?"),
  "Northern Ndebele": latin("Salibonani", "Lisale kuhle", "Linjani?"),
  Zulu: latin("Sawubona", "Sala kahle", "Unjani?"),
  Xhosa: latin("Molo", "Sala kakuhle", "Unjani?"),
  Swazi: latin("Sawubona", "Sala kahle", "Unjani?"),
  Tswana: latin("Dumela", "Sala sentle", "O tsogile jang?"),
  Sotho: latin("Lumela", "Sala hantle", "O kae?"),
  "Southern Sotho": latin("Lumela", "Sala hantle", "O kae?"),
  "Northern Sotho": latin("Dumela", "Sala gabotse", "O kae?"),
  Afrikaans: latin("Hallo", "Totsiens", "Hoe gaan dit?"),
  "Mauritian Creole": latin("Bonzour", "Orevwar", "Ki manyer?"),
  "Seychellois Creole": latin("Bonzour", "Orevwar", "Konman sa va?"),

  // The Americas
  "Haitian Creole": latin("Bonjou", "Orevwa", "Kijan ou ye?"),
  "Jamaican Patois": latin("Wah gwaan", "Lickle more", "How yuh stay?"),
  "Belizean Creole": latin("Gud mawnin", "Lata", "How yu di du?"),
  Quechua: latin("Napaykullayki", "Tupananchiskama", "Imaynalla kachkanki?"),
  Aymara: latin("Kamisaraki", "Jikisiñkama", "Kunjamakisa?"),
  Guaraní: latin("Maitei", "Jajotopata", "Mba'éichapa?"),

  // Oceania
  Māori: latin("Kia ora", "Haere rā", "Kei te pēhea koe?"),
  Samoan: latin("Talofa", "Tōfā", "O ā mai oe?"),
  Tongan: latin("Mālō e lelei", "Nofo ā", "Fēfē hake?"),
  Fijian: latin("Bula", "Moce", "O vakacava tiko?"),
  "Tok Pisin": latin("Gude", "Lukim yu", "Yu stap olsem wanem?"),
  Bislama: latin("Halo", "Lukim yu", "Yu oraet?"),
  Gilbertese: latin("Mauri", "Ti a bo", "Ko uara?"),
  Palauan: latin("Alii", "Mechikung", "Ke ua ngerang?"),
};

export interface CountryPhrasebooks {
  /** Languages with phrases, in the country's own order. */
  books: { language: string; phrases: Phrasebook }[];
  /** Languages spoken there that the Language Lab doesn't cover. */
  others: string[];
}

export function phrasebooksFor(languages: readonly string[] | undefined): CountryPhrasebooks {
  const books: CountryPhrasebooks["books"] = [];
  const others: string[] = [];
  for (const language of languages ?? []) {
    const phrases = PHRASES[language];
    if (phrases) books.push({ language, phrases });
    else others.push(language);
  }
  return { books, others };
}
