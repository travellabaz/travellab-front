// Visa hubs (/viza/vizasiz-olkeler...): the SEO team's page of a visa theme. Its H1, intro and table are
// here (the CRM text has no table); the sections after the table and the FAQ are the CRM's ("SEO mətnləri"),
// under the page. A table link is shown only when its page exists in this build (see VizaHubPage).
// Source of the visa-free list: the Ministry of Foreign Affairs of Azerbaijan, ordinary passport
// (https://mfa.gov.az/en/category/viza/vizasiz-gedis-gelis-rejimi-tetbiq-olunan-olkeler), checked 2026-12-14;
// to be checked against it at least twice a year.
const tours = (az, ru, to) => ({ label: { az, ru }, to });
const ticket = (az, ru, to) => ({ label: { az, ru }, to });

export const VIZA_HUBS = [
  {
    slug: 'vizasiz-olkeler',
    h1: { az: 'Azərbaycan vətəndaşları üçün vizasız ölkələr', ru: 'Безвизовые страны для граждан Азербайджана' },
    title: { az: 'Vizasız Ölkələr 2026 — Azərbaycan Pasportu ilə | Travellab', ru: 'Безвизовые страны для Азербайджана 2026 | Travellab' },
    intro: {
      az: 'Azərbaycan pasportu ilə bir çox ölkəyə viza almadan səyahət etmək olar. Aşağıda Xarici İşlər Nazirliyinin rəsmi məlumatına əsasən adi pasport sahibləri üçün vizasız ölkələrin siyahısı və hər ölkədə vizasız qalma müddəti verilib. Bu ölkələrin çoxuna Travellab-ın hazır turları və aviabiletləri var.',
      ru: 'С паспортом Азербайджана во многие страны можно ехать без визы. Ниже — список безвизовых стран для владельцев общегражданского паспорта и сроки пребывания без визы по официальным данным МИД Азербайджана. В большинство этих стран у Travellab есть готовые туры и авиабилеты.',
    },
    tableTitle: { az: 'Vizasız ölkələrin siyahısı (adi pasport)', ru: 'Список безвизовых стран (общегражданский паспорт)' },
    columns: { az: ['Ölkə', 'Vizasız qalma müddəti', 'Travellab-da'], ru: ['Страна', 'Срок без визы', 'В Travellab'] },
    source: {
      az: 'Mənbə: Azərbaycan Respublikası Xarici İşlər Nazirliyi. Giriş qaydaları dəyişə bilər — səfərdən əvvəl menecerimiz son vəziyyəti dəqiqləşdirir.',
      ru: 'Источник: МИД Азербайджанской Республики. Правила въезда могут меняться — перед поездкой менеджер уточнит актуальную информацию.',
    },
    // the blog article on the same theme, linked under the page (and linking here from its top)
    article: { slug: 'azerbaycan-vetendaslari-ucun-vizasiz-olkeler-tam-beledci', label: { az: 'Bloqda: vizasız ölkələrə səyahət bələdçisi', ru: 'В блоге: путеводитель по безвизовым странам' } },
    rows: [
      { country: { az: 'Gürcüstan', ru: 'Грузия' }, stay: { az: '90 gün', ru: '90 дней' }, links: [tours('Gürcüstan turları', 'Туры в Грузию', '/tours/search/gurcustan'), ticket('Bakı–Tbilisi bilet', 'билеты Баку–Тбилиси', '/ucuslar/baki-tbilisi')] },
      { country: { az: 'Türkiyə', ru: 'Турция' }, stay: { az: '90 gün', ru: '90 дней' }, links: [tours('Türkiyə turları', 'Туры в Турцию', '/tours/search/turkiye'), ticket('Bakı–İstanbul bilet', 'билеты Баку–Стамбул', '/ucuslar/baki-istanbul')] },
      { country: { az: 'Birləşmiş Ərəb Əmirlikləri', ru: 'ОАЭ' }, stay: { az: '90 gün', ru: '90 дней' }, links: [tours('BƏƏ turları', 'Туры в ОАЭ', '/tours/search/birlesmis-ereb-emirlikleri'), ticket('Bakı–Dubay bilet', 'билеты Баку–Дубай', '/ucuslar/baki-dubay')] },
      { country: { az: 'Qətər', ru: 'Катар' }, stay: { az: '30 gün', ru: '30 дней' }, links: [tours('Doha turu', 'Тур в Доху', '/tours/doha-turu'), ticket('Bakı–Doha bilet', 'билеты Баку–Доха', '/ucuslar/baki-doha')] },
      { country: { az: 'Çin', ru: 'Китай' }, stay: { az: 'hər girişdə 30 gün, 180 gün ərzində cəmi 90 gündən çox olmamaqla', ru: '30 дней за въезд, не более 90 дней за 180 дней' }, links: [tours('Çin turları', 'Туры в Китай', '/tours/search/cin'), ticket('Bakı–Pekin bilet', 'билеты Баку–Пекин', '/ucuslar/baki-pekin')] },
      { country: { az: 'Maldiv adaları', ru: 'Мальдивы' }, stay: { az: '90 gün', ru: '90 дней' }, links: [tours('Maldiv turları', 'Туры на Мальдивы', '/tours/search/maldiv-adalari'), ticket('Bakı–Maldiv bilet', 'билеты Баку–Мале', '/ucuslar/baki-maldiv-adalari')] },
      { country: { az: 'Malayziya', ru: 'Малайзия' }, stay: { az: '30 gün', ru: '30 дней' }, links: [tours('Malayziya turları', 'Туры в Малайзию', '/tours/search/malayziya'), ticket('Bakı–Kuala-Lumpur bilet', 'билеты Баку–Куала-Лумпур', '/ucuslar/baki-kuala-lumpur')] },
      { country: { az: 'Özbəkistan', ru: 'Узбекистан' }, stay: { az: '90 gün', ru: '90 дней' }, links: [tours('Özbəkistan turları', 'Туры в Узбекистан', '/tours/search/ozbekistan'), ticket('Bakı–Daşkənd bilet', 'билеты Баку–Ташкент', '/ucuslar/baki-daskend')] },
      { country: { az: 'Qazaxıstan', ru: 'Казахстан' }, stay: { az: '90 gün', ru: '90 дней' }, links: [tours('Qazaxıstan turları', 'Туры в Казахстан', '/tours/search/qazaxistan'), ticket('Bakı–Almatı bilet', 'билеты Баку–Алматы', '/ucuslar/baki-almati')] },
      { country: { az: 'Rusiya', ru: 'Россия' }, stay: { az: 'təqvim ili ərzində 90 gün', ru: '90 дней в календарный год' }, links: [tours('Rusiya turları', 'Туры в Россию', '/tours/moskva-turu'), ticket('Bakı–Moskva bilet', 'билеты Баку–Москва', '/ucuslar/baki-moskva')] },
      { country: { az: 'Serbiya', ru: 'Сербия' }, stay: { az: '90 gün', ru: '90 дней' }, links: [tours('Belqrad turu', 'Тур в Белград', '/tours/belqrad-turu')] },
      { country: { az: 'Albaniya', ru: 'Албания' }, stay: { az: '90 gün', ru: '90 дней' }, links: [tours('Tirana–Ksamil turu', 'Тур Тирана–Ксамиль', '/tours/tirana-ksamil-turu')] },
      { country: { az: 'Bosniya və Herseqovina', ru: 'Босния и Герцеговина' }, stay: { az: '90 gün', ru: '90 дней' }, links: [tours('Sarayevo turu', 'Тур в Сараево', '/tours/sarayevo-turu')] },
      { country: { az: 'Belarus', ru: 'Беларусь' }, stay: { az: '90 gün', ru: '90 дней' }, links: [] },
      { country: { az: 'Moldova', ru: 'Молдова' }, stay: { az: '90 gün', ru: '90 дней' }, links: [] },
      { country: { az: 'Qırğızıstan', ru: 'Кыргызстан' }, stay: { az: '90 gün', ru: '90 дней' }, links: [] },
      { country: { az: 'Tacikistan', ru: 'Таджикистан' }, stay: { az: '90 gün', ru: '90 дней' }, links: [] },
      { country: { az: 'Ukrayna', ru: 'Украина' }, stay: { az: '90 gün', ru: '90 дней' }, links: [] },
      { country: { az: 'Mərakeş', ru: 'Марокко' }, stay: { az: '90 gün', ru: '90 дней' }, links: [] },
      { country: { az: 'İran', ru: 'Иран' }, stay: { az: '15 gün', ru: '15 дней' }, links: [] },
    ],
    // a country that left the list: said under the table, with its visa page (SEO 2026-12-27)
    notes: [
      {
        az: 'Monteneqro artıq vizasız deyil: viza tələb olunur (15.01.2026-dan).',
        ru: 'Черногория больше не безвизовая: требуется виза (с 15.01.2026).',
        link: { to: '/viza/monteneqro', label: { az: 'Monteneqro vizası', ru: 'Виза в Черногорию' } },
      },
    ],
  },
  {
    slug: 'sengen',
    h1: { az: 'Şengen vizası 2026: viza dəstəyi, sənədlər və rüsum', ru: 'Шенгенская виза 2026: визовая поддержка, документы и сбор' },
    // the page's Service schema (SEO 2026-12-28); the visa-free countries' page has none
    service: { az: 'Şengen viza dəstəyi', ru: 'Визовая поддержка: шенгенская виза' },
    title: { az: 'Şengen Vizası 2026 — Sənədlər, Rüsum, Müddət | Travellab', ru: 'Шенгенская виза 2026 — документы, сбор, сроки | Travellab' },
    intro: {
      az: 'Şengen vizası (C tipli qısamüddətli viza) ilə 29 Avropa ölkəsinə səyahət etmək olar: istənilən 180 gün ərzində cəmi 90 günə qədər. Azərbaycan vətəndaşları üçün konsul rüsumu 35 avrodur — bu, Aİ ilə Azərbaycan arasında vizaların sadələşdirilməsi sazişi ilə müəyyən edilib. Travellab Şengen vizası üzrə viza xidməti göstərir: hansı ölkəyə müraciət etmək lazım olduğunu müəyyən edirik, sənədləri hazırlayırıq, görüş vaxtını təşkil edirik və müraciət prosesini izləyirik.',
      ru: 'Шенгенская виза (краткосрочная виза категории C) позволяет посетить 29 стран Европы — до 90 дней в любой период 180 дней. Для граждан Азербайджана консульский сбор составляет 35 евро: это закреплено соглашением об упрощении визового режима между ЕС и Азербайджаном. Travellab оказывает визовые услуги по шенгену: определяем, в какое консульство подавать, готовим документы, организуем запись и сопровождаем заявку до решения.',
    },
    // the Schengen area in 2026 (European Commission): 25 EU members + Iceland, Liechtenstein, Norway, Switzerland
    countryList: {
      title: { az: 'Şengen ölkələri (2026)', ru: 'Страны Шенгена (2026)' },
      names: {
        az: 'Avstriya, Belçika, Bolqarıstan, Çexiya, Danimarka, Estoniya, Finlandiya, Fransa, Almaniya, Yunanıstan, Macarıstan, İslandiya, İtaliya, Latviya, Lixtenşteyn, Litva, Lüksemburq, Malta, Niderland, Norveç, Polşa, Portuqaliya, Rumıniya, Slovakiya, Sloveniya, İspaniya, İsveç, İsveçrə, Xorvatiya.',
        ru: 'Австрия, Бельгия, Болгария, Венгрия, Германия, Греция, Дания, Исландия, Испания, Италия, Латвия, Литва, Лихтенштейн, Люксембург, Мальта, Нидерланды, Норвегия, Польша, Португалия, Румыния, Словакия, Словения, Финляндия, Франция, Хорватия, Чехия, Швейцария, Швеция, Эстония.',
      },
      linksTitle: { az: 'Ölkələr üzrə ətraflı:', ru: 'Подробно по странам:' },
      // our visa country pages (src/data/vizaCountries.js), by their AZ slug; the RU page uses its own slug
      links: [
        { slug: 'almaniya', label: { az: 'Almaniya vizası', ru: 'виза в Германию' } },
        { slug: 'fransa', label: { az: 'Fransa vizası', ru: 'во Францию' } },
        { slug: 'italiya', label: { az: 'İtaliya vizası', ru: 'в Италию' } },
        { slug: 'ispaniya', label: { az: 'İspaniya vizası', ru: 'в Испанию' } },
        { slug: 'avstriya', label: { az: 'Avstriya vizası', ru: 'в Австрию' } },
        { slug: 'niderland', label: { az: 'Niderland vizası', ru: 'в Нидерланды' } },
        { slug: 'yunanistan', label: { az: 'Yunanıstan vizası', ru: 'в Грецию' } },
        { slug: 'cexiya', label: { az: 'Çexiya vizası', ru: 'в Чехию' } },
        { slug: 'polsa', label: { az: 'Polşa vizası', ru: 'в Польшу' } },
        { slug: 'macaristan', label: { az: 'Macarıstan vizası', ru: 'в Венгрию' } },
        { slug: 'portuqaliya', label: { az: 'Portuqaliya vizası', ru: 'в Португалию' } },
        { slug: 'isvecre', label: { az: 'İsveçrə vizası', ru: 'в Швейцарию' } },
      ],
    },
  },
  {
    slug: 'e-viza-olkeleri',
    h1: { az: 'Azərbaycan vətəndaşları üçün e-viza ölkələri', ru: 'Страны с электронной визой для граждан Азербайджана' },
    service: { az: 'E-viza dəstəyi', ru: 'Визовая поддержка: электронная виза' },
    title: { az: 'E-viza Ölkələri 2026 — Azərbaycan Pasportu ilə | Travellab', ru: 'Электронная виза 2026 — список стран | Travellab' },
    intro: {
      az: 'Bir çox ölkəyə viza almaq üçün səfirliyə getmək lazım deyil: vizanı onlayn, elektron formada (e-viza) almaq olar. Müraciət internet üzərindən verilir, təsdiq e-poçtla gəlir, sərhəddə isə çap olunmuş e-vizanı və pasportu təqdim edirsiniz. Aşağıda Azərbaycan vətəndaşlarına (adi pasport) e-viza və ya elektron icazə verən populyar turistik ölkələr toplanıb. Travellab bu ölkələr üzrə viza xidməti göstərir: müraciəti düzgün doldururuq, sənədləri yoxlayırıq və nəticəni izləyirik.',
      ru: 'Во многие страны не нужно идти в посольство: визу можно оформить онлайн, в электронном виде (e-visa). Заявка подаётся через интернет, подтверждение приходит на e-mail, а на границе вы показываете распечатанную электронную визу и паспорт. Ниже — популярные туристические страны, которые выдают гражданам Азербайджана (обычный паспорт) электронную визу или электронное разрешение. Travellab оказывает визовые услуги по этим странам: правильно заполняем заявку, проверяем документы и следим за результатом.',
    },
    tableTitle: { az: 'E-viza ölkələri (adi pasport)', ru: 'Страны с электронной визой (обычный паспорт)' },
    columns: { az: ['Ölkə', 'Format', 'Qalma müddəti', 'Travellab-da'], ru: ['Страна', 'Формат', 'Срок пребывания', 'В Travellab'] },
    source: {
      az: 'Qaydalar və rüsumlar dəyişə bilər — səfərdən əvvəl menecerimiz son vəziyyəti dəqiqləşdirir.',
      ru: 'Правила и сборы могут меняться — перед поездкой менеджер уточнит актуальные условия.',
    },
    // Source: "Visa requirements for Azerbaijani citizens" (Wikipedia, citing 2026 sources), ordinary passport, checked
    // by the SEO team 2026-12-15; a secondary source: every country to be checked on its official portal twice a year
    rows: [
      { country: { az: 'Misir', ru: 'Египет' }, format: { az: 'e-viza və ya gəlişdə viza', ru: 'e-visa или виза по прилёте' }, stay: { az: '30 gün', ru: '30 дней' }, links: [tours('Misir turları', 'туры в Египет', '/tours/search/misir'), ticket('Bakı–Şarm-əl-Şeyx bilet', 'билеты Баку–Шарм-эш-Шейх', '/ucuslar/baki-serm-el-seyx')] },
      { country: { az: 'Hindistan', ru: 'Индия' }, format: { az: 'e-viza', ru: 'e-visa' }, stay: { az: '30 gün', ru: '30 дней' }, links: [tours('Hindistan turları', 'туры в Индию', '/tours/search/hindistan'), ticket('Hindistan vizası', 'виза в Индию', '/viza/hindistan')] },
      { country: { az: 'Tayland', ru: 'Таиланд' }, format: { az: 'e-viza', ru: 'e-visa' }, stay: { az: '60 gün və ya gəlişdə viza, 15 gün', ru: '60 дней или виза по прилёте, 15 дней' }, links: [tours('Tayland turları', 'туры в Таиланд', '/tours/search/tailand'), ticket('Tayland vizası', 'виза в Таиланд', '/viza/tailand')] },
      { country: { az: 'Vyetnam', ru: 'Вьетнам' }, format: { az: 'e-viza', ru: 'e-visa' }, stay: { az: 'menecerimiz dəqiqləşdirir', ru: 'уточнит менеджер' }, links: [ticket('Vyetnam vizası', 'виза во Вьетнам', '/viza/vyetnam')] },
      { country: { az: 'Səudiyyə Ərəbistanı', ru: 'Саудовская Аравия' }, format: { az: 'e-viza və ya gəlişdə viza', ru: 'e-visa или виза по прилёте' }, stay: { az: '90 gün', ru: '90 дней' }, links: [] },
      { country: { az: 'Bəhreyn', ru: 'Бахрейн' }, format: { az: 'e-viza və ya gəlişdə viza', ru: 'e-visa или виза по прилёте' }, stay: { az: '14 gün', ru: '14 дней' }, links: [] },
      { country: { az: 'Tanzaniya (Zanzibar)', ru: 'Танзания (Занзибар)' }, format: { az: 'e-viza və ya gəlişdə viza', ru: 'e-visa или виза по прилёте' }, stay: { az: '90 gün', ru: '90 дней' }, links: [tours('Zanzibar turları', 'туры на Занзибар', '/tours/search/zanzibar-tanzaniya'), ticket('Bakı–Zanzibar bilet', 'билеты Баку–Занзибар', '/ucuslar/baki-zanzibar')] },
      { country: { az: 'Keniya', ru: 'Кения' }, format: { az: 'elektron icazə (ETA)', ru: 'электронное разрешение (ETA)' }, stay: { az: '90 gün', ru: '90 дней' }, links: [tours('Keniya turları', 'туры в Кению', '/tours/search/keniya')] },
      { country: { az: 'Şri-Lanka', ru: 'Шри-Ланка' }, format: { az: 'elektron icazə (ETA) və ya gəlişdə viza', ru: 'ETA или виза по прилёте' }, stay: { az: '30 gün', ru: '30 дней' }, links: [tours('Şri-Lanka turları', 'туры на Шри-Ланку', '/tours/search/sri-lanka')] },
      { country: { az: 'İndoneziya (Bali)', ru: 'Индонезия (Бали)' }, format: { az: 'elektron gəliş vizası (e-VOA)', ru: 'электронная виза по прилёте (e-VOA)' }, stay: { az: 'menecerimiz dəqiqləşdirir', ru: 'уточнит менеджер' }, links: [tours('İndoneziya turları', 'туры в Индонезию', '/tours/search/indoneziya'), ticket('Bakı–Bali bilet', 'билеты Баку–Бали', '/ucuslar/baki-bali')] },
      { country: { az: 'Kamboca', ru: 'Камбоджа' }, format: { az: 'e-viza və ya gəlişdə viza', ru: 'e-visa или виза по прилёте' }, stay: { az: '30 gün', ru: '30 дней' }, links: [] },
      { country: { az: 'Laos', ru: 'Лаос' }, format: { az: 'e-viza və ya gəlişdə viza', ru: 'e-visa или виза по прилёте' }, stay: { az: '30 gün', ru: '30 дней' }, links: [] },
    ],
  },
];

export function getVizaHub(slug) {
  return VIZA_HUBS.find((hub) => hub.slug === slug) || null;
}
