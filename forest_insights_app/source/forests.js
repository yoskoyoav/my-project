const FOREST_NAMES = {
  4240:"אופקים",4201:"אורים",4371:"אילת",4105:"איתן",4106:"אמציה",4110:"ארז",3101:"אשדוד",4255:"אשל הנשיא",4301:"אשלים",3110:"באר טוביה",4335:"באר שבע",4273:"בארי",4233:"בית קמה",4203:"גבולות",4115:"גברעם",3205:"גוברין",4204:"גילת",4102:"דבירה",4129:"דודאים",4183:"דורות",4302:"דימונה",4321:"המכתש הגדול",4361:"המכתש הקטן",4185:"חולות אשקלון",4206:"חולות חלוצה",4327:"חולות עגור",4350:"חירן",4103:"חלץ",4139:"חסה",4369:"חצבה",4334:"חצרון",4212:"חצרים",4216:"חשיף",4121:"יד מרדכי",4370:"יטבתה",4322:"ירוחם",4306:"יתיר",4304:"יתיר צפון",4124:"כוכב",4213:"כיסופים",4315:"כסייפה",4123:"כרמון",4174:"כרמים",4128:"להב",4120:"לכיש",4119:"מאחז",4228:"מגן",4194:"מורן",4363:"מישור פארן",4307:"מיתר",4217:"מעון",4113:"מערב הר חברון",3202:"מראשה",4309:"משאבי שדה",4332:"משוש",4220:"משמר הנגב",4323:"נבטים",4209:"נחל אסף",4221:"נחל הבשור",4232:"נחל חנון",4211:"נחל עשן",4333:"ניצנה",4235:"נתיבות",4215:"סיירת שקד",4329:"עבדת",4338:"עומר",4314:"ערד",4324:"ערוער",4298:"פארק באר שבע",4143:"פלוגות",4205:"פתחת שלום",4272:"צוחר",4118:"קדמה",4114:"קוממיות",4116:"קרית גת",4316:"רביבים",4266:"רהט",4117:"רוחמה",4308:"רמון",4319:"רמת בקע",4325:"רמת חובב",4328:"רמת מטרד",4210:"רנן",4330:"שבטה",4150:"שדרות",4202:"שובל",4231:"שובלים",4208:"שוקדה",4154:"שחריה",4234:"תלמי בילו",4109:"תלמים",4365:"תמנע",
  3403:"אום אל פחם",3103:"איילון",3147:"אילנות",3412:"אלונה",3401:"אליקים",3302:"אשתאול",3102:"בילו",3213:"ביתר",3105:"בן שמן",3189:"בנימין",3203:"בר גיורא",3106:"ברקת",3408:"גבעת עוז",3115:"גדרות",3133:"גזר",3402:"גלעד",3411:"דליה",3410:"הזורע",3311:"החמישה",3129:"הכח",3221:"הלה",3445:"הנדיב",3330:"הצופים",3303:"הקדושים",3301:"הראל",3111:"השרון",3409:"חדרה",3134:"חולדה",3119:"חורשים",3405:"חורשן",3414:"חן",3415:"חפר",3254:"חרובית",3350:"ירושלים",3232:"ישעי",3312:"כפירה",3416:"מגידו",3406:"מגל",3116:"מודיעין",3229:"מטע",3404:"מי עמי",3413:"מנשה",3417:"מצר",3224:"משואה",3421:"משמר העמק",3310:"נווה אילן",3218:"נחושה",3113:"נחשון",3108:"נען",3139:"נתניה",3320:"סטף",3201:"עדולם",3429:"עין השופט",3418:"עירון",3321:"עמינדב",3208:"עציון",3142:"פארק איילון",3109:"פולג",3407:"פרדס חנה",3146:"צור נתן",3216:"צלפון",3209:"צפית",3233:"צרעה",3194:"קסם",3135:"רובין",3489:"שומרון דרום",3207:"שורק",
  1324:"אביב",1204:"אודם",1262:"אורטל",1303:"אחיהוד",1304:"אילון",1259:"אלוני הבשן",1107:"אלונים",1307:"אלקוש",1208:"אמנון",1203:"ביריה",1116:"בית אורן",1318:"בית העמק",1441:"בית השיטה",1219:"בית ציידה",1482:"בית קשת",1412:"בית שאן",1104:"בלפור",1280:"בני יהודה",1404:"בקעת ארבל",1407:"בקעת יבניאל",1293:"בראון",1236:"ברעם",1449:"גבעת המורה",1205:"גדות גונן",1305:"גורן",1326:"גילון",1476:"גלבוע",1432:"גני חוגה",1215:"דלתון",1237:"החולה",1115:"היערנים",1365:"המפרץ",1355:"הר אחים",1210:"הר מירון",1322:"הר עצמון",1483:"הר תבור",1239:"הרי נפתלי",1110:"חוף הכרמל",1207:"חזון",1105:"חיפה",1306:"חניתה",1279:"חרוב",1291:"חרמונית",1417:"טבריה",1402:"טורען",1349:"יובלים",1311:"יחיעם",1313:"כברי",1272:"כמון",1102:"כפר החורש",1463:"כפר קיש",1223:"כרמיאל",1405:"לביא",1281:"לוטם",1268:"מבוא חמה",1202:"מורדות גולן",1481:"מורדות נצרת",1413:"מחולה",1229:"מחנה ירדן",1201:"מטולה",1211:"מירון",1255:"מלכיה",1406:"מנחמיה",1468:"מסד",1423:"מעוז חיים",1247:"מעלה גמלא",1333:"מעלות",1265:"מרום גולן",1250:"נבי יושע",1301:"נהריה",1117:"נחל חיק",1213:"נחל לימונים",1227:"נחל מיצר",1113:"נחל תות",1308:"נטועה",1111:"ניר עציון",1282:"נמרוד",1214:"סאסא",1435:"עין גב",1450:"עין דור",1414:"עין הנציב",1302:"עכו",1217:"עמיעד",1403:"עמק הירדן",1101:"עמק יזרעאל",1270:"פארק הירדן",1410:"פוריה",1232:"פלגי מים",1254:"פקיעין",1309:"צונם",1103:"ציפורי",1266:"ציר המפלים",1209:"קדרים",1228:"קידמת צבי",1225:"קלע",1278:"קצרין",1364:"קריית אתא",1114:"קרן כרמל",1264:"קשת",1319:"ראש הנקרה",1112:"רכס החוף",1411:"רכס יבנאל",1221:"רכס כורזים",1408:"רכס ליבנים",1267:"רמות",1418:"רמות יששכר",1295:"רמת מגשימים",1218:"רמת רזים",1320:"שגב",1235:"שדה אליעזר",1321:"שומרה",1206:"שיפון",1323:"שכניה",1263:"שעל",1220:"שפר",1363:"שפרעם",1401:"תענך",1341:"תפן"
};

// GitHub Pages (Jekyll) regenerates ../forests.json on every push, so a file
// added to the json folder shows up without editing anything else.
const LIST_URL = 'forests.json';
// The conversion tool puts the forest number in the file name (stands_1407_fnl),
// so those files are listed without being opened. Any other file is read for its
// name: ArcGIS writes the first record near the top of the file, so the
// geometry that follows does not have to be downloaded.
const NAME_SEARCH_LIMIT = 1024 * 1024;
const PARALLEL_READS = 6;

const forestNameByNumber = (no) => FOREST_NAMES[parseInt(no)] || '';
const numberFromFile = (fileName) => /^stands_(\d{4})(?!\d)/i.exec(fileName)?.[1];
export const forestNameFromFile = (fileName) => forestNameByNumber(numberFromFile(fileName));

// FOR_NAM first, then FOR_NO looked up against FOREST_NAMES.
export const extractForestName = (data) => {
  const firstValue = (field) => data.features
    .map((f) => f?.attributes?.[field])
    .find((v) => v !== null && v !== undefined && v !== '');
  return firstValue('FOR_NAM') ?? forestNameByNumber(firstValue('FOR_NO'));
};

// The first digit of a forest number is its district.
export const DISTRICTS = [
  { id: '1', name: 'צפון' },
  { id: '3', name: 'מרכז' },
  { id: '4', name: 'דרום' },
];

// District id, or '' when neither the file name nor the forest name gives a number.
const districtOf = ({ fileName, name }) => {
  const no = numberFromFile(fileName) ?? Object.keys(FOREST_NAMES).find((n) => FOREST_NAMES[n] === name);
  return DISTRICTS.find((d) => d.id === no?.[0])?.id ?? '';
};

const parseForest = (text) => {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('הקובץ אינו JSON תקין.');
  }
  if (!Array.isArray(data?.features) || !data.features[0]?.attributes) {
    throw new Error('הקובץ אינו במבנה JSON של ArcGIS (ייתכן שיוצא כ-GeoJSON).');
  }
  return data;
};

// Name from the first record, or '' if it is not there (yet).
const nameFromStart = (text) => {
  const start = text.indexOf('"attributes"');
  if (start < 0) return '';
  const end = text.indexOf('}', start);
  if (end < 0) return '';
  const record = text.slice(start, end);
  const nam = /"FOR_NAM"\s*:\s*("(?:[^"\\]|\\.)+")/.exec(record);
  if (nam) return JSON.parse(nam[1]);
  const no = /"FOR_NO"\s*:\s*"?(\d+)/.exec(record);
  // With a FOR_NAM field left empty here, a later record may still hold the name.
  return no && !record.includes('"FOR_NAM"') ? forestNameByNumber(no[1]) : '';
};

const fetchFile = async (path, options) => {
  const res = await fetch(path, { cache: 'no-cache', ...options });
  if (!res.ok) throw new Error(`הקובץ לא נמצא (${res.status}).`);
  return res;
};

const readForestName = async (path) => {
  const reader = (await fetchFile(path)).body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
    if (text.length > NAME_SEARCH_LIMIT) continue;
    const name = nameFromStart(text);
    if (name) {
      reader.cancel();
      return name;
    }
  }
  return extractForestName(parseForest(text));
};

// [{ path, name, label, district }] sorted by label. `label` falls back to the file name
// when no forest name is found, and includes it when two files share a forest.
// onProgress gets a 0-1 fraction, and only when some files have to be opened.
export const listForests = async (onProgress) => {
  const files = (await (await fetchFile(LIST_URL)).json()).filter((f) => /\.json$/i.test(f));
  const forests = files.map((file) => {
    const fileName = file.split('/').pop().replace(/\.json$/i, '');
    return { path: file.split('/').map(encodeURIComponent).join('/'), fileName, name: forestNameFromFile(fileName) };
  });
  const unnamed = forests.filter((f) => !f.name);
  const queue = [...unnamed];
  let done = 0;
  await Promise.all(Array.from({ length: PARALLEL_READS }, async () => {
    while (queue.length) {
      const forest = queue.shift();
      forest.name = await readForestName(forest.path).catch(() => '');
      done += 1;
      onProgress(done / unnamed.length);
    }
  }));
  return forests
    .map((f) => {
      const isDuplicate = forests.some((o) => o !== f && o.name === f.name);
      return { ...f, district: districtOf(f), label: !f.name ? f.fileName : isDuplicate ? `${f.name} (${f.fileName})` : f.name };
    })
    .sort((a, b) => a.label.localeCompare(b.label, 'he'));
};

// GitHub Pages compresses the files, so Content-Length is not the size that is
// read here. Browsers ask for ranges uncompressed, and the answer to a one-byte
// range carries the full size. 0 when the server does not say.
const fetchSize = async (path, signal) => {
  const res = await fetch(path, { headers: { Range: 'bytes=0-0' }, cache: 'no-store', signal });
  const size = res.status === 206 ? /\/(\d+)$/.exec(res.headers.get('Content-Range') || '') : null;
  res.body?.cancel();
  return size ? Number(size[1]) : 0;
};

// onProgress gets a 0-1 fraction, or null while the size is unknown.
export const loadForest = async (path, { onProgress, signal }) => {
  let total = 0;
  fetchSize(path, signal).then((size) => { total = size; }, () => {});
  const reader = (await fetchFile(path, { signal })).body.getReader();
  const decoder = new TextDecoder();
  let text = '';
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    text += decoder.decode(value, { stream: true });
    received += value.length;
    onProgress(total >= received ? received / total : null);
  }
  return parseForest(text + decoder.decode());
};
