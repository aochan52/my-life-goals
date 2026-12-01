const STORAGE_KEY = "tabi-fund-goals-v1";
const PHOTO_DATABASE = "tabi-fund-photo-albums";
const PHOTO_STORE = "photos";
const PHOTO_MAX_BYTES = 15 * 1024 * 1024;
const PHOTO_MAX_SIDE = 1100;

const elements = {
  form: document.querySelector("#goal-form"),
  skyTimeLabel: document.querySelector("#sky-time-label"),
  destination: document.querySelector("#destination"),
  targetAmount: document.querySelector("#target-amount"),
  initialSavedAmount: document.querySelector("#initial-saved-amount"),
  goalCategory: document.querySelector("#goal-category"),
  deadline: document.querySelector("#deadline"),
  goalsList: document.querySelector("#goals-list"),
  emptyState: document.querySelector("#empty-state"),
  totalSaved: document.querySelector("#total-saved"),
  totalRemaining: document.querySelector("#total-remaining"),
  monthlyTotal: document.querySelector("#monthly-total"),
  goalCount: document.querySelector("#goal-count"),
  resetData: document.querySelector("#reset-data"),
  stampCount: document.querySelector("#stamp-count"),
  stampCollection: document.querySelector("#stamp-collection"),
  notice: document.querySelector("#notice"),
  celebration: document.querySelector("#celebration"),
  journeyProgressCopy: document.querySelector("#journey-progress-copy"),
  journeyProgressPercent: document.querySelector("#journey-progress-percent"),
  journeyProgressTrack: document.querySelector(".journey-track"),
  journeyProgressFill: document.querySelector("#journey-progress-fill"),
  flightRoute: document.querySelector("#flight-route"),
  flightProgress: document.querySelector("#flight-progress"),
  flightPlane: document.querySelector("#flight-plane"),
};

let goals = [];
let stamps = [];
let miles = 0;
let mileageRemainder = 0;
let storageAvailable = true;
let startupStampIds = [];
let photoDatabase = null;
let photoStorageReady = false;
let photoStorageAvailable = true;
let tripPhotos = [];
const photoUrls = new Map();
let flightProgressRatio = 0;
let flightAnimationFrame = null;
let flightPositionInitialized = false;

const stampMilestones = [
  { value: 25, labels: { travel: "Trip planned", item: "Picked", experience: "Planned", other: "Started" } },
  { value: 50, labels: { travel: "Getting closer", item: "Saving", experience: "Booked", other: "Halfway" } },
  { value: 75, labels: { travel: "Almost there", item: "Almost yours", experience: "Coming up", other: "Almost there" } },
  { value: 100, labels: { travel: "Takeoff!", item: "Got it!", experience: "Done!", other: "Done!" } },
];

const goalCategories = {
  travel: { label: "Travel", icon: "✈" },
  item: { label: "Wishlist", icon: "◇" },
  experience: { label: "Experience", icon: "✦" },
  other: { label: "Other", icon: "✧" },
};

const DEFAULT_STAMP_ILLUSTRATION = "mountain";
const stampIllustrationIds = new Set([
  "mountain",
  "city",
  "ocean",
  "temple",
  "camp",
  "camera",
  "concert",
  "gift",
  "fuji",
  "eiffel",
  "colosseum",
  "liberty",
  "bigben",
  "opera",
  "seoul",
  "taipei",
  "great-wall",
  "pyramid",
  "taj",
  "sagrada",
  "apple",
  "pine",
  "mask",
  "cherry",
  "castle",
  "flower",
  "onsen",
  "tower",
  "dinosaur",
  "cabin",
  "tea",
  "deer",
  "waterfall",
  "dune",
  "peach",
  "torii",
  "bridge",
  "festival",
  "udon",
  "orange",
  "street-food",
  "balloon",
  "volcano",
  "shisa",
  "skydiving",
]);

const prefectureStampThemes = [
  { theme: "Hokkaido", illustration: "mountain", keywords: ["hokkaido", "sapporo", "hakodate", "otaru", "asahikawa", "furano", "北海道", "札幌", "函館", "小樽", "旭川", "富良野", "ニセコ"] },
  { theme: "Aomori", illustration: "apple", keywords: ["aomori", "hirosaki", "towada", "青森", "弘前", "十和田", "ねぶた"] },
  { theme: "Iwate", illustration: "temple", keywords: ["iwate", "morioka", "hiraizumi", "岩手", "盛岡", "平泉", "中尊寺"] },
  { theme: "Miyagi", illustration: "pine", keywords: ["miyagi", "sendai", "matsushima", "宮城", "仙台", "松島"] },
  { theme: "Akita", illustration: "mask", keywords: ["akita", "yokote", "kakunodate", "秋田", "横手", "角館", "なまはげ"] },
  { theme: "Yamagata", illustration: "cherry", keywords: ["yamagata", "zao", "銀山温泉", "山形", "蔵王", "銀山", "さくらんぼ"] },
  { theme: "Fukushima", illustration: "castle", keywords: ["fukushima", "aizuwakamatsu", "bandai", "福島", "会津", "磐梯", "猪苗代"] },
  { theme: "Ibaraki", illustration: "flower", keywords: ["ibaraki", "mito", "hitachi", "茨城", "水戸", "ひたち海浜公園", "ネモフィラ"] },
  { theme: "Tochigi", illustration: "temple", keywords: ["tochigi", "nikko", "utsunomiya", "栃木", "日光", "宇都宮", "東照宮"] },
  { theme: "Gunma", illustration: "onsen", keywords: ["gunma", "kusatsu", "ikaho", "群馬", "草津", "伊香保"] },
  { theme: "Saitama", illustration: "city", keywords: ["saitama", "kawagoe", "chichibu", "埼玉", "川越", "秩父"] },
  { theme: "Chiba", illustration: "ocean", keywords: ["chiba", "narita", "kamogawa", "千葉", "成田", "鴨川", "房総"] },
  { theme: "Tokyo", illustration: "tower", keywords: ["tokyo", "shinjuku", "shibuya", "asakusa", "東京", "新宿", "渋谷", "浅草", "東京タワー", "スカイツリー"] },
  { theme: "Kanagawa", illustration: "city", keywords: ["kanagawa", "yokohama", "kamakura", "hakone", "神奈川", "横浜", "鎌倉", "箱根", "江ノ島", "江の島"] },
  { theme: "Niigata", illustration: "mountain", keywords: ["niigata", "sado", "echigo", "新潟", "佐渡", "越後湯沢"] },
  { theme: "Toyama", illustration: "mountain", keywords: ["toyama", "tateyama", "kurobe", "富山", "立山", "黒部"] },
  { theme: "Ishikawa", illustration: "flower", keywords: ["ishikawa", "kanazawa", "加賀", "石川", "金沢", "兼六園", "ひがし茶屋街"] },
  { theme: "Fukui", illustration: "dinosaur", keywords: ["fukui", "勝山", "東尋坊", "福井", "恐竜"] },
  { theme: "Yamanashi", illustration: "fuji", keywords: ["yamanashi", "kofu", "kawaguchiko", "fuji", "mt fuji", "山梨", "甲府", "河口湖", "富士山", "富士五湖"] },
  { theme: "Nagano", illustration: "mountain", keywords: ["nagano", "matsumoto", "karuizawa", "長野", "松本", "軽井沢", "上高地"] },
  { theme: "Gifu", illustration: "cabin", keywords: ["gifu", "shirakawago", "takayama", "岐阜", "白川郷", "高山", "飛騨"] },
  { theme: "Shizuoka", illustration: "tea", keywords: ["shizuoka", "izu", "atami", "静岡", "伊豆", "熱海", "茶畑"] },
  { theme: "Aichi", illustration: "castle", keywords: ["aichi", "nagoya", "犬山", "愛知", "名古屋", "犬山城"] },
  { theme: "Mie", illustration: "temple", keywords: ["mie", "ise", "toba", "三重", "伊勢", "伊勢神宮", "鳥羽"] },
  { theme: "Shiga", illustration: "ocean", keywords: ["shiga", "biwa", "hikone", "滋賀", "琵琶湖", "彦根", "近江"] },
  { theme: "Kyoto", illustration: "temple", keywords: ["kyoto", "京都", "嵐山", "清水寺", "金閣寺", "伏見稲荷"] },
  { theme: "Osaka", illustration: "castle", keywords: ["osaka", "大阪", "道頓堀", "通天閣", "大阪城"] },
  { theme: "Hyogo", illustration: "castle", keywords: ["hyogo", "himeji", "kobe", "兵庫", "姫路", "神戸", "有馬温泉"] },
  { theme: "Nara", illustration: "deer", keywords: ["nara", "奈良", "奈良公園", "東大寺"] },
  { theme: "Wakayama", illustration: "waterfall", keywords: ["wakayama", "nachikatsuura", "和歌山", "那智", "高野山", "白浜"] },
  { theme: "Tottori", illustration: "dune", keywords: ["tottori", "鳥取", "砂丘", "大山", "境港"] },
  { theme: "Shimane", illustration: "temple", keywords: ["shimane", "matsue", "出雲", "島根", "松江", "出雲大社"] },
  { theme: "Okayama", illustration: "peach", keywords: ["okayama", "kurashiki", "岡山", "倉敷", "後楽園", "桃太郎"] },
  { theme: "Hiroshima", illustration: "torii", keywords: ["hiroshima", "miyajima", "広島", "宮島", "厳島", "原爆ドーム"] },
  { theme: "Yamaguchi", illustration: "bridge", keywords: ["yamaguchi", "shimonoseki", "iwakuni", "山口", "下関", "岩国", "錦帯橋"] },
  { theme: "Tokushima", illustration: "festival", keywords: ["tokushima", "徳島", "阿波踊り", "鳴門"] },
  { theme: "Kagawa", illustration: "udon", keywords: ["kagawa", "takamatsu", "香川", "高松", "讃岐", "うどん"] },
  { theme: "Ehime", illustration: "orange", keywords: ["ehime", "matsuyama", "愛媛", "松山", "道後温泉", "みかん"] },
  { theme: "Kochi", illustration: "ocean", keywords: ["kochi", "高知", "桂浜", "四万十", "よさこい"] },
  { theme: "Fukuoka", illustration: "street-food", keywords: ["fukuoka", "hakata", "dazaifu", "福岡", "博多", "太宰府", "中洲"] },
  { theme: "Saga", illustration: "balloon", keywords: ["saga", "karatsu", "yoshinogari", "佐賀", "唐津", "吉野ヶ里", "バルーン"] },
  { theme: "Nagasaki", illustration: "city", keywords: ["nagasaki", "goto", "長崎", "五島", "軍艦島", "ハウステンボス"] },
  { theme: "Kumamoto", illustration: "castle", keywords: ["kumamoto", "aso", "熊本", "阿蘇", "熊本城", "黒川温泉"] },
  { theme: "Oita", illustration: "onsen", keywords: ["oita", "beppu", "yufuin", "大分", "別府", "由布院", "湯布院"] },
  { theme: "Miyazaki", illustration: "ocean", keywords: ["miyazaki", "takachiho", "aoshima", "宮崎", "高千穂", "青島", "日南"] },
  { theme: "Kagoshima", illustration: "volcano", keywords: ["kagoshima", "桜島", "屋久島", "鹿児島", "種子島"] },
  { theme: "Okinawa", illustration: "shisa", keywords: ["okinawa", "naha", "ishigaki", "miyakojima", "沖縄", "那覇", "石垣", "宮古島", "首里城", "シーサー"] },
];

const destinationStampThemes = [
  {
    theme: "Japan",
    illustration: "fuji",
    keywords: ["japan", "tokyo", "kyoto", "osaka", "hokkaido", "okinawa", "nara", "fuji", "日本", "東京", "京都", "大阪", "北海道", "沖縄", "奈良", "富士山"],
  },
  {
    theme: "France",
    illustration: "eiffel",
    keywords: ["france", "paris", "lyon", "nice", "bordeaux", "フランス", "パリ", "リヨン"],
  },
  {
    theme: "Italy",
    illustration: "colosseum",
    keywords: ["italy", "rome", "venice", "florence", "イタリア", "ローマ", "ベネチア", "フィレンツェ"],
  },
  {
    theme: "United States",
    illustration: "liberty",
    keywords: ["united states", "usa", "america", "new york", "los angeles", "san francisco", "hawaii", "route 66", "chicago", "las vegas", "アメリカ", "ニューヨーク", "ロサンゼルス", "サンフランシスコ", "ハワイ", "シカゴ", "ラスベガス"],
  },
  {
    theme: "United Kingdom",
    illustration: "bigben",
    keywords: ["united kingdom", "britain", "england", "london", "scotland", "uk", "イギリス", "ロンドン", "スコットランド"],
  },
  {
    theme: "Australia",
    illustration: "opera",
    keywords: ["australia", "sydney", "melbourne", "オーストラリア", "シドニー", "メルボルン"],
  },
  {
    theme: "South Korea",
    illustration: "seoul",
    keywords: ["south korea", "korea", "seoul", "busan", "韓国", "ソウル", "釜山"],
  },
  {
    theme: "Taiwan",
    illustration: "taipei",
    keywords: ["taiwan", "taipei", "台湾", "台北"],
  },
  {
    theme: "China",
    illustration: "great-wall",
    keywords: ["china", "beijing", "shanghai", "great wall", "中国", "北京", "上海", "万里の長城"],
  },
  {
    theme: "Egypt",
    illustration: "pyramid",
    keywords: ["egypt", "cairo", "giza", "エジプト", "カイロ", "ギザ"],
  },
  {
    theme: "India",
    illustration: "taj",
    keywords: ["india", "agra", "taj mahal", "インド", "アグラ", "タージマハル"],
  },
  {
    theme: "Spain",
    illustration: "sagrada",
    keywords: ["spain", "barcelona", "madrid", "sagrada familia", "スペイン", "バルセロナ", "マドリード"],
  },
];

const activityStampThemes = [
  {
    theme: "Photography",
    illustration: "camera",
    keywords: ["camera", "photography", "photo", "写真", "カメラ"],
  },
  {
    theme: "Skydiving",
    illustration: "skydiving",
    keywords: ["skydiving", "sky dive", "skydive", "parachuting", "parachute", "スカイダイビング", "スカイダイブ", "パラシュート"],
  },
  {
    theme: "Live music",
    illustration: "concert",
    keywords: ["concert", "music", "live show", "festival", "コンサート", "ライブ", "音楽", "フェス"],
  },
  {
    theme: "Outdoor adventure",
    illustration: "camp",
    keywords: ["camp", "hiking", "trekking", "登山", "キャンプ", "ハイキング"],
  },
  {
    theme: "Ocean adventure",
    illustration: "ocean",
    keywords: ["beach", "diving", "surfing", "snorkeling", "海", "ビーチ", "ダイビング", "サーフィン"],
  },
  {
    theme: "Shopping",
    illustration: "gift",
    keywords: ["shopping", "buy", "new bag", "new watch", "買い物", "バッグ", "時計"],
  },
];

const fallbackStampIllustrations = {
  travel: ["mountain", "city", "ocean", "temple", "camp"],
  item: ["camera", "gift", "city"],
  experience: ["concert", "camp", "ocean", "temple"],
  other: ["mountain", "city", "ocean", "camp", "gift"],
};

function matchesStampKeyword(destination, keyword) {
  const normalizedDestination = destination.toLocaleLowerCase();
  const normalizedKeyword = keyword.toLocaleLowerCase();
  if (/^[a-z0-9 ]+$/.test(normalizedKeyword)) {
    const words = normalizedDestination.replace(/[^a-z0-9]+/g, " ");
    const phrase = normalizedKeyword.replace(/[^a-z0-9]+/g, " ").trim();
    return ` ${words} `.includes(` ${phrase} `);
  }
  return normalizedDestination.includes(normalizedKeyword);
}

function stampThemeFor(destination, category, fallbackIllustration) {
  const prefectureTheme = prefectureStampThemes.find((theme) =>
    theme.keywords.some((keyword) => matchesStampKeyword(destination, keyword)),
  );
  if (prefectureTheme) {
    return { theme: prefectureTheme.theme, illustration: prefectureTheme.illustration };
  }

  const destinationTheme = destinationStampThemes.find((theme) =>
    theme.keywords.some((keyword) => matchesStampKeyword(destination, keyword)),
  );
  if (destinationTheme) {
    return { theme: destinationTheme.theme, illustration: destinationTheme.illustration };
  }

  const activityTheme = activityStampThemes.find((theme) =>
    theme.keywords.some((keyword) => matchesStampKeyword(destination, keyword)),
  );
  if (activityTheme) {
    return { theme: activityTheme.theme, illustration: activityTheme.illustration };
  }

  const fallbackOptions = fallbackStampIllustrations[categoryKeyFor({ category })];
  const illustration = stampIllustrationIds.has(fallbackIllustration)
    ? fallbackIllustration
    : fallbackOptions[Math.floor(Math.random() * fallbackOptions.length)];
  return { theme: categoryFor({ category }).label, illustration };
}

function milestonesFor(category) {
  return stampMilestones.map((milestone) => ({
    value: milestone.value,
    label: milestone.labels[category] || milestone.labels.other,
  }));
}

function categoryFor(goal) {
  return goalCategories[goal.category] || goalCategories.travel;
}

function categoryKeyFor(goal) {
  return goalCategories[goal.category] ? goal.category : "travel";
}

function makeGoalStamp(goal) {
  const { theme, illustration } = stampThemeFor(goal.destination, goal.category);
  return {
    id: crypto.randomUUID(),
    goalId: goal.id,
    destination: goal.destination,
    category: categoryKeyFor(goal),
    theme,
    illustration,
    collectedAt: Date.now(),
  };
}

function awardStampsForCompletedGoals() {
  const awarded = [];
  const stampedGoalIds = new Set(stamps.map((stamp) => stamp.goalId));
  for (const goal of goals) {
    if (goal.savedAmount < goal.targetAmount || stampedGoalIds.has(goal.id)) continue;
    const stamp = makeGoalStamp(goal);
    stamps.unshift(stamp);
    stampedGoalIds.add(goal.id);
    awarded.push(stamp.id);
  }
  return awarded;
}

function updateSkyForLocalTime(now = new Date()) {
  const hour = now.getHours();
  const period = hour >= 5 && hour < 10
    ? "morning"
    : hour >= 10 && hour < 16
      ? "day"
      : hour >= 16 && hour < 19
        ? "evening"
        : "night";
  const labels = {
    morning: "Morning sky",
    day: "Day sky",
    evening: "Evening sky",
    night: "Night sky",
  };

  if (document.body.dataset.skyPeriod === period) return;

  document.body.dataset.skyPeriod = period;
  elements.skyTimeLabel.textContent = labels[period];
}

const STORAGE_VERSION = 7;

const yen = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "JPY",
  maximumFractionDigits: 0,
});

function showNotice(message) {
  elements.notice.textContent = message;
  elements.notice.hidden = false;
}

function clearNotice() {
  elements.notice.textContent = "";
  elements.notice.hidden = true;
}

function isValidGoal(value) {
  return value !== null
    && typeof value === "object"
    && typeof value.id === "string"
    && typeof value.destination === "string"
    && Number.isSafeInteger(value.targetAmount)
    && value.targetAmount > 0
    && Number.isSafeInteger(value.savedAmount)
    && value.savedAmount >= 0
    && (value.category === undefined || Object.hasOwn(goalCategories, value.category))
    && (value.stampIllustration === undefined || stampIllustrationIds.has(value.stampIllustration))
    && typeof value.deadline === "string"
    && !Number.isNaN(Date.parse(`${value.deadline}T00:00:00`));
}

function isValidStamp(value) {
  return value !== null
    && typeof value === "object"
    && typeof value.id === "string"
    && typeof value.goalId === "string"
    && typeof value.destination === "string"
    && Object.hasOwn(goalCategories, value.category)
    && stampIllustrationIds.has(value.illustration)
    && Number.isSafeInteger(value.collectedAt);
}

function hasValidStamps(value, allowLegacyTheme = false) {
  return Array.isArray(value)
    && value.every((stamp) => isValidStamp(stamp) && (allowLegacyTheme || typeof stamp.theme === "string"))
    && new Set(value.map((stamp) => stamp.id)).size === value.length
    && new Set(value.map((stamp) => stamp.goalId)).size === value.length;
}

function normalizeGoal(goal) {
  const normalized = {
    ...goal,
    category: goal.category || "travel",
  };
  delete normalized.stampIllustration;
  return normalized;
}

function normalizeStamp(stamp) {
  const { theme, illustration } = stampThemeFor(stamp.destination, stamp.category, stamp.illustration);
  return { ...stamp, theme, illustration };
}

function loadGoals() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === null) return [];

    const parsed = JSON.parse(stored);
    if (Array.isArray(parsed) && parsed.every(isValidGoal)) {
      goals = parsed.map(normalizeGoal);
      stamps = [];
      const historicSavings = goals
        .filter((goal) => goal.category === "travel")
        .reduce((sum, goal) => sum + goal.savedAmount, 0);
      if (!Number.isSafeInteger(historicSavings)) {
        storageAvailable = false;
        showNotice("Savings total is too large to calculate miles.");
        return goals;
      }
      miles = Math.floor(historicSavings / 100);
      mileageRemainder = historicSavings % 100;
      startupStampIds = awardStampsForCompletedGoals();
      persistGoals();
      return goals;
    }

    if (
      parsed === null
      || typeof parsed !== "object"
      || (parsed.version !== 2 && parsed.version !== 3 && parsed.version !== 4 && parsed.version !== 5 && parsed.version !== 6 && parsed.version !== STORAGE_VERSION)
      || !Array.isArray(parsed.goals)
      || !parsed.goals.every(isValidGoal)
      || (parsed.version === 4 && !hasValidStamps(parsed.stamps, true))
      || (parsed.version === 5 && !hasValidStamps(parsed.stamps))
      || (parsed.version === 6 && !hasValidStamps(parsed.stamps))
      || (parsed.version === STORAGE_VERSION && !hasValidStamps(parsed.stamps))
      || !Number.isSafeInteger(parsed.miles)
      || parsed.miles < 0
      || !Number.isSafeInteger(parsed.mileageRemainder)
      || parsed.mileageRemainder < 0
      || parsed.mileageRemainder >= 100
    ) {
      storageAvailable = false;
      showNotice("Saved data is invalid. Changes won't be saved.");
      return [];
    }
    goals = parsed.goals.map(normalizeGoal);
    stamps = parsed.version === STORAGE_VERSION
      ? parsed.stamps
      : parsed.version === 4 || parsed.version === 5 || parsed.version === 6
        ? parsed.stamps.map(normalizeStamp)
        : [];
    miles = parsed.miles;
    mileageRemainder = parsed.mileageRemainder;
    startupStampIds = awardStampsForCompletedGoals();
    if (
      parsed.version !== STORAGE_VERSION
      || parsed.goals.some((goal) => goal.category === undefined || goal.stampIllustration !== undefined)
      || startupStampIds.length > 0
    ) {
      persistGoals();
    }
    return goals;
  } catch (error) {
    storageAvailable = false;
    showNotice("Couldn't load saved data. Check browser storage.");
    console.error("Could not read My Life Goals data.", error);
    return [];
  }
}

function persistGoals() {
  if (!storageAvailable) return false;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      version: STORAGE_VERSION,
      goals,
      stamps,
      miles,
      mileageRemainder,
    }));
    return true;
  } catch (error) {
    showNotice("Couldn't save. Check storage space or privacy settings.");
    console.error("Could not save My Life Goals data.", error);
    return false;
  }
}

function openPhotoDatabase() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error("This browser does not support local photo storage."));
      return;
    }

    const request = window.indexedDB.open(PHOTO_DATABASE, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(PHOTO_STORE)) {
        const store = database.createObjectStore(PHOTO_STORE, { keyPath: "id" });
        store.createIndex("goalId", "goalId", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not open photo storage."));
    request.onblocked = () => reject(new Error("Photo storage is blocked by another tab."));
  });
}

function readAllPhotos() {
  return new Promise((resolve, reject) => {
    const transaction = photoDatabase.transaction(PHOTO_STORE, "readonly");
    const request = transaction.objectStore(PHOTO_STORE).getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Could not load photos."));
    transaction.onabort = () => reject(transaction.error || new Error("Photo loading was interrupted."));
  });
}

function savePhotoRecord(photo) {
  return new Promise((resolve, reject) => {
    const transaction = photoDatabase.transaction(PHOTO_STORE, "readwrite");
    transaction.objectStore(PHOTO_STORE).add(photo);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error("Could not save this photo."));
    transaction.onabort = () => reject(transaction.error || new Error("Photo saving was interrupted."));
  });
}

function deletePhotoRecord(id) {
  return new Promise((resolve, reject) => {
    const transaction = photoDatabase.transaction(PHOTO_STORE, "readwrite");
    transaction.objectStore(PHOTO_STORE).delete(id);
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error("Could not delete this photo."));
    transaction.onabort = () => reject(transaction.error || new Error("Photo deletion was interrupted."));
  });
}

function deletePhotoRecords(ids) {
  if (ids.length === 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const transaction = photoDatabase.transaction(PHOTO_STORE, "readwrite");
    const store = transaction.objectStore(PHOTO_STORE);
    ids.forEach((id) => store.delete(id));
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error("Could not clean up photos."));
    transaction.onabort = () => reject(transaction.error || new Error("Photo cleanup was interrupted."));
  });
}

function clearPhotoRecords() {
  return new Promise((resolve, reject) => {
    const transaction = photoDatabase.transaction(PHOTO_STORE, "readwrite");
    transaction.objectStore(PHOTO_STORE).clear();
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error("Could not clear photos."));
    transaction.onabort = () => reject(transaction.error || new Error("Photo reset was interrupted."));
  });
}

function deletePhotosForGoal(goalId) {
  return new Promise((resolve, reject) => {
    const transaction = photoDatabase.transaction(PHOTO_STORE, "readwrite");
    const request = transaction.objectStore(PHOTO_STORE).index("goalId").openCursor(goalId);
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;
      cursor.delete();
      cursor.continue();
    };
    request.onerror = () => reject(request.error || new Error("Could not find trip photos."));
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error || new Error("Could not delete trip photos."));
    transaction.onabort = () => reject(transaction.error || new Error("Trip photo deletion was interrupted."));
  });
}

function isValidPhoto(photo) {
  return photo !== null
    && typeof photo === "object"
    && typeof photo.id === "string"
    && typeof photo.goalId === "string"
    && typeof photo.name === "string"
    && photo.blob instanceof Blob
    && Number.isFinite(photo.createdAt);
}

function decodePhoto(file) {
  if (typeof createImageBitmap === "function") return createImageBitmap(file);
  return new Promise((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("The selected file is not a supported image."));
    };
    image.src = url;
  });
}

async function compressPhoto(file) {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
  if (file.size > PHOTO_MAX_BYTES) throw new Error("Each photo must be smaller than 15 MB.");

  const image = await decodePhoto(file);
  const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not prepare this image.");

  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  if (typeof image.close === "function") image.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Could not compress this image."));
      },
      "image/jpeg",
      0.8,
    );
  });
}

async function initializePhotoStorage() {
  photoDatabase = await openPhotoDatabase();
  const records = await readAllPhotos();
  const validPhotos = records.filter(isValidPhoto);
  const activeGoals = new Set(goals.map((goal) => goal.id));
  const activePhotos = validPhotos.filter((photo) => activeGoals.has(photo.goalId));
  const orphanIds = validPhotos
    .filter((photo) => !activeGoals.has(photo.goalId))
    .map((photo) => photo.id);
  await deletePhotoRecords(orphanIds);

  tripPhotos = activePhotos.sort((first, second) => first.createdAt - second.createdAt);
  tripPhotos.forEach((photo) => photoUrls.set(photo.id, URL.createObjectURL(photo.blob)));
  if (validPhotos.length !== records.length) {
    showNotice("Some photos couldn't be loaded.");
  }
  photoStorageReady = true;
  render();
}

function monthsUntil(deadline) {
  const today = new Date();
  const end = new Date(`${deadline}T00:00:00`);
  const currentMonth = today.getFullYear() * 12 + today.getMonth();
  const deadlineMonth = end.getFullYear() * 12 + end.getMonth();
  return Math.max(1, deadlineMonth - currentMonth);
}

function monthlyAmount(goal) {
  const remaining = Math.max(0, goal.targetAmount - goal.savedAmount);
  if (remaining === 0) return 0;
  return Math.ceil(remaining / monthsUntil(goal.deadline));
}

function renderPhotoAlbum(goal) {
  const album = document.createElement("section");
  album.className = "photo-album";
  album.setAttribute("aria-label", `${goal.destination} photo album`);

  const heading = document.createElement("div");
  heading.className = "photo-album-heading";
  const title = document.createElement("h4");
  title.textContent = "Scrapbook";
  const photos = tripPhotos.filter((photo) => photo.goalId === goal.id);
  const count = document.createElement("span");
  count.className = "photo-count";
  count.textContent = `${photos.length} photos`;
  heading.append(title, count);
  album.append(heading);

  if (!photoStorageReady) {
    const loading = document.createElement("p");
    loading.className = "photo-empty";
    loading.textContent = "Loading photos...";
    album.append(loading);
    return album;
  }
  if (!photoStorageAvailable) {
    const unavailable = document.createElement("p");
    unavailable.className = "photo-empty";
    unavailable.textContent = "Photo albums unavailable.";
    album.append(unavailable);
    return album;
  }

  const gallery = document.createElement("div");
  gallery.className = "photo-gallery";
  for (const photo of photos) {
    const tile = document.createElement("figure");
    tile.className = "photo-tile";
    const image = document.createElement("img");
    image.alt = photo.name;
    image.loading = "lazy";
    image.decoding = "async";
    const url = photoUrls.get(photo.id);
    if (url) image.src = url;

    const remove = document.createElement("button");
    remove.className = "photo-remove";
    remove.type = "button";
    remove.dataset.photoId = photo.id;
    remove.setAttribute("aria-label", `Remove ${photo.name}`);
    remove.textContent = "×";

    const caption = document.createElement("figcaption");
    caption.textContent = photo.name;
    tile.append(image, remove, caption);
    gallery.append(tile);
  }
  album.append(gallery);

  if (photos.length === 0) {
    const empty = document.createElement("p");
    empty.className = "photo-empty";
    empty.textContent = "No photos yet.";
    album.append(empty);
  }

  const addPhoto = document.createElement("label");
  addPhoto.className = "photo-add";
  const addIcon = document.createElement("span");
  addIcon.className = "photo-add-icon";
  addIcon.setAttribute("aria-hidden", "true");
  addIcon.textContent = "＋";
  const addText = document.createElement("span");
  addText.textContent = "Add photos";
  const input = document.createElement("input");
  input.className = "photo-file-input visually-hidden";
  input.type = "file";
  input.accept = "image/*";
  input.multiple = true;
  input.dataset.goalId = goal.id;
  input.setAttribute("aria-label", `Add photos to ${goal.destination}`);
  addPhoto.append(addIcon, addText, input);
  album.append(addPhoto);

  return album;
}

function setFlightPosition(progressRatio, routeLength) {
  const routeDistance = routeLength * progressRatio;
  const position = elements.flightRoute.getPointAtLength(routeDistance);

  elements.flightProgress.style.strokeDasharray = `${routeDistance} ${routeLength}`;
  elements.flightPlane.setAttribute(
    "transform",
    `translate(${position.x} ${position.y}) rotate(170)`,
  );
}

function animateFlightTo(progressRatio) {
  const routeLength = elements.flightRoute.getTotalLength();
  if (!flightPositionInitialized || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    flightProgressRatio = progressRatio;
    flightPositionInitialized = true;
    setFlightPosition(progressRatio, routeLength);
    return;
  }

  if (flightAnimationFrame !== null) {
    window.cancelAnimationFrame(flightAnimationFrame);
  }
  const startRatio = flightProgressRatio;
  const startTime = performance.now();
  const duration = 1200;

  function animateFrame(now) {
    const elapsed = Math.min(1, (now - startTime) / duration);
    const eased = 1 - (1 - elapsed) ** 3;
    flightProgressRatio = startRatio + (progressRatio - startRatio) * eased;
    setFlightPosition(flightProgressRatio, routeLength);

    if (elapsed < 1) {
      flightAnimationFrame = window.requestAnimationFrame(animateFrame);
    } else {
      flightAnimationFrame = null;
    }
  }

  flightAnimationFrame = window.requestAnimationFrame(animateFrame);
}

function animateFlightTakeoff() {
  const planeModel = elements.flightPlane.querySelector(".plane-model");
  planeModel.classList.remove("is-taking-off");
  void planeModel.getBoundingClientRect();
  planeModel.classList.add("is-taking-off");
}

function renderGoal(goal) {
  const categoryKey = categoryKeyFor(goal);
  const category = categoryFor(goal);
  const remaining = Math.max(0, goal.targetAmount - goal.savedAmount);
  const progress = Math.min(100, Math.round((goal.savedAmount / goal.targetAmount) * 100));
  const deadline = new Date(`${goal.deadline}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const card = document.createElement("article");
  card.className = `goal-card goal-${categoryKey}`;

  const top = document.createElement("div");
  top.className = "goal-topline";
  const details = document.createElement("div");
  const categoryBadge = document.createElement("span");
  categoryBadge.className = "goal-category-badge";
  const categoryIcon = document.createElement("span");
  categoryIcon.setAttribute("aria-hidden", "true");
  categoryIcon.textContent = category.icon;
  const categoryLabel = document.createElement("span");
  categoryLabel.textContent = category.label;
  categoryBadge.append(categoryIcon, categoryLabel);
  const name = document.createElement("h3");
  name.className = "goal-name";
  name.textContent = goal.destination;
  const date = document.createElement("p");
  date.className = "goal-deadline";
  date.textContent = `${categoryKey === "travel" ? "Depart" : "Due"} ${deadline}`;
  details.append(categoryBadge, name, date);

  const remove = document.createElement("button");
  remove.className = "delete-button";
  remove.type = "button";
  remove.dataset.action = "delete";
  remove.dataset.id = goal.id;
  remove.textContent = "Delete";
  remove.setAttribute("aria-label", `Delete ${goal.destination} goal`);
  top.append(details, remove);

  const amounts = document.createElement("div");
  amounts.className = "goal-amounts";
  const saved = document.createElement("strong");
  saved.className = "goal-saved";
  saved.textContent = yen.format(goal.savedAmount);
  const target = document.createElement("span");
  target.className = "goal-target";
  target.textContent = `Target ${yen.format(goal.targetAmount)}`;
  amounts.append(saved, target);

  const track = document.createElement("div");
  track.className = "progress-track";
  track.setAttribute("role", "progressbar");
  track.setAttribute("aria-label", `${goal.destination} savings progress`);
  track.setAttribute("aria-valuemin", "0");
  track.setAttribute("aria-valuemax", "100");
  track.setAttribute("aria-valuenow", String(progress));
  const fill = document.createElement("div");
  fill.className = "progress-fill";
  fill.style.width = `${progress}%`;
  track.append(fill);

  const stamps = document.createElement("div");
  stamps.className = "passport-stamps";
  stamps.setAttribute("aria-label", "Goal milestones");
  const milestones = milestonesFor(categoryKey);
  for (const milestone of milestones) {
    const stamp = document.createElement("div");
    stamp.className = "passport-stamp";
    if (progress >= milestone.value) stamp.classList.add("is-unlocked");
    if (milestone.value === 100) stamp.classList.add("is-final");
    const mark = document.createElement("span");
    mark.className = "stamp-mark";
    mark.textContent = milestone.value === 100
      ? { travel: "GO!", item: "GOT!", experience: "DONE", other: "YES!" }[categoryKey]
      : `${milestone.value}%`;
    const label = document.createElement("span");
    label.className = "stamp-label";
    label.textContent = milestone.label;
    stamp.append(mark, label);
    stamps.append(stamp);
  }

  const stampHint = document.createElement("p");
  stampHint.className = "stamp-next";
  const nextMilestone = milestones.find((milestone) => progress < milestone.value);
  if (nextMilestone) {
    const stampAmount = Math.ceil((goal.targetAmount * nextMilestone.value) / 100);
    const amountToGo = Math.max(0, stampAmount - goal.savedAmount);
    stampHint.textContent = `${yen.format(amountToGo)} to unlock `;
    const stampName = document.createElement("strong");
    stampName.textContent = `${nextMilestone.label} stamp`;
    stampHint.append(stampName);
  } else {
    stampHint.textContent = categoryKey === "travel"
      ? "Passport complete. Next stop: your trip."
      : `Goal reached. ${milestones[milestones.length - 1].label} unlocked.`;
  }

  const footer = document.createElement("div");
  footer.className = "goal-footer";
  const progressLabel = document.createElement("p");
  progressLabel.className = "goal-progress-label";
  progressLabel.innerHTML = `<strong>${progress}%</strong> complete · ${yen.format(remaining)} left`;
  const monthly = document.createElement("p");
  monthly.className = "monthly-tip";
  monthly.innerHTML = `Monthly <strong>${yen.format(monthlyAmount(goal))}</strong> suggested`;
  footer.append(progressLabel, monthly);

  const depositForm = document.createElement("form");
  depositForm.className = "deposit-form";
  depositForm.dataset.id = goal.id;
  const depositLabel = document.createElement("label");
  depositLabel.className = "deposit-label";
  depositLabel.htmlFor = `deposit-${goal.id}`;
  depositLabel.textContent = "Amount to add";
  const depositAmount = document.createElement("span");
  depositAmount.className = "deposit-input-wrap";
  const depositCurrency = document.createElement("span");
  depositCurrency.className = "deposit-currency";
  depositCurrency.setAttribute("aria-hidden", "true");
  depositCurrency.textContent = "¥";
  const deposit = document.createElement("input");
  deposit.className = "deposit-input";
  deposit.id = `deposit-${goal.id}`;
  deposit.name = "amount";
  deposit.type = "number";
  deposit.min = "1";
  deposit.max = "100000000";
  deposit.step = "1";
  deposit.placeholder = "e.g. 5,000";
  deposit.inputMode = "numeric";
  deposit.required = true;
  deposit.setAttribute("aria-label", `Amount to add to ${goal.destination}`);
  depositAmount.append(depositCurrency, deposit);
  const addButton = document.createElement("button");
  addButton.className = "button button-small";
  addButton.type = "submit";
  addButton.textContent = "Add savings";
  depositForm.append(depositLabel, depositAmount, addButton);

  const photoAlbum = renderPhotoAlbum(goal);
  card.append(top, amounts, track, stamps, stampHint, photoAlbum, footer, depositForm);
  return card;
}

function renderStampIllustration(illustration) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.classList.add("collected-stamp-art");
  svg.setAttribute("viewBox", "0 0 96 64");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  const safeIllustration = stampIllustrationIds.has(illustration)
    ? illustration
    : DEFAULT_STAMP_ILLUSTRATION;
  use.setAttribute("href", `#stamp-art-${safeIllustration}`);
  svg.append(use);
  return svg;
}

function renderStampCollection(newStampIds = []) {
  const newlyCollected = new Set(newStampIds);
  elements.stampCount.textContent = `${stamps.length} ${stamps.length === 1 ? "stamp" : "stamps"}`;
  if (stamps.length === 0) {
    const empty = document.createElement("p");
    empty.className = "stamp-collection-empty";
    empty.textContent = "Reach your goal to reveal a destination-inspired stamp.";
    elements.stampCollection.replaceChildren(empty);
    return;
  }

  const cards = [...stamps]
    .sort((first, second) => second.collectedAt - first.collectedAt)
    .map((stamp) => {
      const card = document.createElement("article");
      card.className = "collected-stamp";
      if (newlyCollected.has(stamp.id)) card.classList.add("is-new");
      card.dataset.stampId = stamp.id;
      card.setAttribute(
        "aria-label",
        `${stamp.destination}, ${stamp.theme || categoryFor(stamp).label} stamp collected`,
      );

      const category = document.createElement("p");
      category.className = "collected-stamp-category";
      category.textContent = stamp.theme || categoryFor(stamp).label;
      const title = document.createElement("h3");
      title.className = "collected-stamp-title";
      title.textContent = stamp.destination;
      const date = document.createElement("p");
      date.className = "collected-stamp-date";
      date.textContent = new Date(stamp.collectedAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });

      card.append(
        renderStampIllustration(stamp.illustration),
        category,
        title,
        date,
      );
      return card;
    });
  elements.stampCollection.replaceChildren(...cards);
}

function render(newStampIds = []) {
  elements.goalsList.replaceChildren(...goals.map(renderGoal));
  elements.emptyState.hidden = goals.length > 0;
  elements.resetData.hidden = goals.length === 0;
  elements.goalCount.textContent = `${goals.length} ${goals.length === 1 ? "goal" : "goals"}`;
  renderStampCollection(newStampIds);

  const saved = goals.reduce((sum, goal) => sum + goal.savedAmount, 0);
  const target = goals.reduce((sum, goal) => sum + goal.targetAmount, 0);
  const remaining = goals.reduce((sum, goal) => sum + Math.max(0, goal.targetAmount - goal.savedAmount), 0);
  const monthly = goals.reduce((sum, goal) => sum + monthlyAmount(goal), 0);
  const travelGoals = goals.filter((goal) => categoryKeyFor(goal) === "travel");
  const travelSaved = travelGoals.reduce((sum, goal) => sum + goal.savedAmount, 0);
  const travelTarget = travelGoals.reduce((sum, goal) => sum + goal.targetAmount, 0);
  const progressRatio = travelTarget > 0 ? Math.min(1, travelSaved / travelTarget) : 0;
  const overallProgress = Math.round(progressRatio * 100);
  elements.totalSaved.textContent = yen.format(saved);
  elements.totalRemaining.textContent = yen.format(remaining);
  elements.monthlyTotal.textContent = yen.format(monthly);
  elements.journeyProgressPercent.textContent = `${overallProgress}%`;
  elements.journeyProgressCopy.textContent = travelGoals.length === 0
    ? goals.length === 0
      ? "Add a trip goal to get started."
      : "Add a trip goal to move the plane."
    : overallProgress === 100
      ? "Trip goal reached. Next stop: takeoff!"
      : `${travelGoals.length} trip goal${travelGoals.length === 1 ? "" : "s"} · Savings move the plane`;
  elements.journeyProgressTrack.setAttribute("aria-valuenow", String(overallProgress));
  elements.journeyProgressFill.style.width = `${progressRatio * 100}%`;

  animateFlightTo(progressRatio);
}

elements.resetData.addEventListener("click", async () => {
  if (goals.length === 0) return;
  if (!photoStorageReady) {
    showNotice("Wait for photo storage to finish loading before resetting.");
    return;
  }
  if (!window.confirm("Reset all goals, amounts, stamps, miles, and photos on this browser? This cannot be undone.")) {
    return;
  }

  const previous = { goals, stamps, miles, mileageRemainder };
  goals = [];
  stamps = [];
  miles = 0;
  mileageRemainder = 0;
  if (!persistGoals()) {
    ({ goals, stamps, miles, mileageRemainder } = previous);
    render();
    return;
  }

  elements.form.reset();
  elements.celebration.hidden = true;
  clearNotice();

  try {
    if (!photoDatabase) throw new Error("Photo storage is unavailable.");
    await clearPhotoRecords();
    tripPhotos.forEach((photo) => {
      const url = photoUrls.get(photo.id);
      if (url) URL.revokeObjectURL(url);
    });
    photoUrls.clear();
    tripPhotos = [];
    showNotice("All goals, savings, stamps, miles, and photos were reset.");
  } catch (error) {
    showNotice("Goals and savings were reset, but some photos couldn't be deleted.");
    console.error("Could not reset trip photos.", error);
  }
  render();
});

elements.form.addEventListener("submit", (event) => {
  event.preventDefault();
  const destination = elements.destination.value.trim();
  const targetAmount = Number(elements.targetAmount.value);
  const initialSavedAmount = Number(elements.initialSavedAmount.value || 0);
  const category = elements.goalCategory.value;
  const deadline = elements.deadline.value;
  if (
    !destination
    || !Number.isSafeInteger(targetAmount)
    || targetAmount < 1
    || !deadline
    || !Object.hasOwn(goalCategories, category)
  ) {
    showNotice("Enter a name, category, target, and deadline.");
    return;
  }
  if (targetAmount > 100000000) {
    showNotice("Target must be ¥100,000,000 or less.");
    return;
  }
  if (!Number.isSafeInteger(initialSavedAmount) || initialSavedAmount < 0 || initialSavedAmount > 100000000) {
    showNotice("Saved amount must be a whole amount from ¥0 to ¥100,000,000.");
    return;
  }
  if (goals.length >= 50) {
    showNotice("You can add up to 50 goals.");
    return;
  }

  const previousMiles = miles;
  const previousRemainder = mileageRemainder;
  const isTravelGoal = category === "travel";
  const accumulatedYen = mileageRemainder + (isTravelGoal ? initialSavedAmount : 0);
  const milesEarned = isTravelGoal ? Math.floor(accumulatedYen / 100) : 0;
  if (!Number.isSafeInteger(miles + milesEarned)) {
    showNotice("You've reached the mile limit.");
    return;
  }

  clearNotice();
  miles += milesEarned;
  if (isTravelGoal) mileageRemainder = accumulatedYen % 100;
  const goal = {
    id: crypto.randomUUID(),
    destination,
    category,
    targetAmount,
    savedAmount: initialSavedAmount,
    deadline,
  };
  goals.unshift(goal);
  const earnedStamp = initialSavedAmount >= targetAmount ? makeGoalStamp(goal) : null;
  if (earnedStamp) stamps.unshift(earnedStamp);
  if (!persistGoals()) {
    goals.shift();
    if (earnedStamp) stamps.shift();
    miles = previousMiles;
    mileageRemainder = previousRemainder;
    return;
  }
  elements.celebration.hidden = true;
  elements.form.reset();
  render(earnedStamp ? [earnedStamp.id] : []);
  if (earnedStamp) {
    elements.celebration.textContent = `✦ ${destination}: illustrated stamp collected!`;
    elements.celebration.hidden = false;
  }
  if (initialSavedAmount > 0) animateFlightTakeoff();
  elements.destination.focus();
});

elements.goalsList.addEventListener("submit", (event) => {
  const form = event.target.closest(".deposit-form");
  if (!form) return;
  event.preventDefault();
  const amountInput = form.elements.amount;
  const amount = Number(amountInput.value);
  const goal = goals.find((item) => item.id === form.dataset.id);
  if (!goal || !Number.isSafeInteger(amount) || amount < 1 || amount > 100000000) {
    showNotice("Enter a whole amount from ¥1 to ¥100,000,000.");
    return;
  }
  if (!Number.isSafeInteger(goal.savedAmount + amount)) {
    showNotice("Savings total is too large. Check the amount.");
    return;
  }

  clearNotice();
  const previousProgress = Math.min(100, Math.round((goal.savedAmount / goal.targetAmount) * 100));
  const wasComplete = goal.savedAmount >= goal.targetAmount;
  const previousMiles = miles;
  const previousRemainder = mileageRemainder;
  const isTravelGoal = categoryKeyFor(goal) === "travel";
  const accumulatedYen = mileageRemainder + (isTravelGoal ? amount : 0);
  const milesEarned = isTravelGoal ? Math.floor(accumulatedYen / 100) : 0;
  if (!Number.isSafeInteger(miles + milesEarned)) {
    showNotice("You've reached the mile limit.");
    return;
  }
  goal.savedAmount += amount;
  miles += milesEarned;
  if (isTravelGoal) mileageRemainder = accumulatedYen % 100;
  const currentProgress = Math.min(100, Math.round((goal.savedAmount / goal.targetAmount) * 100));
  const unlocked = milestonesFor(categoryKeyFor(goal)).filter((milestone) => (
    previousProgress < milestone.value && currentProgress >= milestone.value
  ));
  const earnedStamp = !wasComplete
    && goal.savedAmount >= goal.targetAmount
    && !stamps.some((stamp) => stamp.goalId === goal.id)
    ? makeGoalStamp(goal)
    : null;
  if (earnedStamp) stamps.unshift(earnedStamp);
  if (!persistGoals()) {
    goal.savedAmount -= amount;
    if (earnedStamp) stamps = stamps.filter((stamp) => stamp.id !== earnedStamp.id);
    miles = previousMiles;
    mileageRemainder = previousRemainder;
    return;
  }
  render(earnedStamp ? [earnedStamp.id] : []);
  animateFlightTakeoff();
  const newStamp = unlocked[unlocked.length - 1];
  elements.celebration.textContent = earnedStamp
    ? `✦ ${goal.destination}: illustrated stamp collected!`
    : newStamp
      ? `✦ ${goal.destination}: ${newStamp.label} unlocked!`
      : `✦ ${goal.destination}: Progress saved.`;
  elements.celebration.hidden = false;
});

elements.goalsList.addEventListener("change", async (event) => {
  const input = event.target.closest(".photo-file-input");
  if (!input) return;

  const goal = goals.find((item) => item.id === input.dataset.goalId);
  const files = Array.from(input.files || []);
  input.value = "";
  if (!goal || files.length === 0) return;
  if (!photoStorageAvailable || !photoDatabase) {
    showNotice("Photo albums unavailable. Check browser storage settings.");
    return;
  }

  clearNotice();
  for (const file of files) {
    let url = null;
    try {
      const blob = await compressPhoto(file);
      const photo = {
        id: crypto.randomUUID(),
        goalId: goal.id,
        name: file.name.slice(0, 120) || "Trip photo",
        blob,
        createdAt: Date.now(),
      };
      url = URL.createObjectURL(blob);
      await savePhotoRecord(photo);
      if (!goals.some((item) => item.id === goal.id)) {
        await deletePhotoRecord(photo.id);
        URL.revokeObjectURL(url);
        continue;
      }
      tripPhotos.push(photo);
      photoUrls.set(photo.id, url);
    } catch (error) {
      if (url) URL.revokeObjectURL(url);
      const reason = error instanceof Error ? error.message : "Could not save photo.";
      showNotice(`${file.name}: ${reason}`);
      console.error("Could not add a trip photo.", error);
    }
  }
  render();
});

elements.goalsList.addEventListener("click", async (event) => {
  const photoButton = event.target.closest("[data-photo-id]");
  if (photoButton) {
    const photo = tripPhotos.find((item) => item.id === photoButton.dataset.photoId);
    if (!photo) return;
    try {
      await deletePhotoRecord(photo.id);
    } catch (error) {
      showNotice("Couldn't delete photo. Try again.");
      console.error("Could not delete a trip photo.", error);
      return;
    }
    const url = photoUrls.get(photo.id);
    if (url) URL.revokeObjectURL(url);
    photoUrls.delete(photo.id);
    tripPhotos = tripPhotos.filter((item) => item.id !== photo.id);
    clearNotice();
    render();
    return;
  }

  const button = event.target.closest('[data-action="delete"]');
  if (!button) return;
  const goal = goals.find((item) => item.id === button.dataset.id);
  if (!goal || !window.confirm(`Delete "${goal.destination}" and its photos? Savings will also be removed.`)) return;

  const removedPhotos = tripPhotos.filter((photo) => photo.goalId === goal.id);
  const previous = goals;
  goals = goals.filter((item) => item.id !== goal.id);
  if (!persistGoals()) {
    goals = previous;
    return;
  }
  clearNotice();
  elements.celebration.hidden = true;
  if (removedPhotos.length > 0 && photoDatabase) {
    try {
      await deletePhotosForGoal(goal.id);
    } catch (error) {
      showNotice("Goal deleted, but photo cleanup failed. Try again later.");
      console.error("Could not delete all photos for a trip.", error);
    }
    removedPhotos.forEach((photo) => {
      const url = photoUrls.get(photo.id);
      if (url) URL.revokeObjectURL(url);
      photoUrls.delete(photo.id);
    });
    tripPhotos = tripPhotos.filter((photo) => photo.goalId !== goal.id);
  }
  render();
});

document.querySelectorAll("[data-open-form]").forEach((button) => {
  button.addEventListener("click", () => {
    elements.destination.focus();
    document.querySelector("#form-section").scrollIntoView({ behavior: "smooth", block: "center" });
  });
});

const localToday = new Date();
updateSkyForLocalTime(localToday);
window.setInterval(updateSkyForLocalTime, 60_000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) updateSkyForLocalTime();
});
elements.deadline.min = [
  localToday.getFullYear(),
  String(localToday.getMonth() + 1).padStart(2, "0"),
  String(localToday.getDate()).padStart(2, "0"),
].join("-");
goals = loadGoals();
render(startupStampIds);
startupStampIds = [];
initializePhotoStorage().catch((error) => {
  photoStorageReady = true;
  photoStorageAvailable = false;
  for (const url of photoUrls.values()) URL.revokeObjectURL(url);
  photoUrls.clear();
  tripPhotos = [];
  showNotice("Couldn't set up photo albums. Photos can't be saved on this browser.");
  console.error("Could not initialize trip photo storage.", error);
  render();
});
