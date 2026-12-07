import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const ROYAL_BASE_URL = "https://prod.api-fortnite.com/api/v1/shop";
const FORTNITE_API_BASE_URL = "https://fortnite-api.com/v2/shop";
const LIVE_MIRROR_URL =
  "https://raw.githubusercontent.com/Fortnite-Datamining/Fortnite-Datamining/main/data/shop/current.json";

const CITO_SHOP_URL = "https://api.citoapi.com/api/v1/fortnite/shop";

function toArray(value) {
  return Array.isArray(value) ? value : [];
}

function asText(value) {
  if (value == null) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "number") return String(value);

  if (typeof value === "object") {
    return String(
      value.displayValue ||
        value.value ||
        value.backendValue ||
        value.text ||
        value.name ||
        value.title ||
        ""
    ).trim();
  }

  return "";
}

function uniqueStrings(values) {
  const result = [];
  const seen = new Set();

  for (const raw of values || []) {
    const value = asText(raw);
    if (!value || seen.has(value)) continue;
    seen.add(value);
    result.push(value);
  }

  return result;
}

function uniqueObjects(items, getKey) {
  const result = [];
  const seen = new Set();

  for (const item of items || []) {
    const key = getKey(item);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }

  return result;
}

function firstNumber(values, fallback = 0) {
  for (const value of values) {
    if (value == null || value === "") continue;

    if (typeof value === "object") {
      const nested = firstNumber(
        [
          value.finalPrice,
          value.regularPrice,
          value.price,
          value.amount,
          value.value,
          value.vbucks,
        ],
        NaN
      );

      if (Number.isFinite(nested)) return nested;
      continue;
    }

    const number = Number(value);
    if (Number.isFinite(number)) return number;
  }

  return fallback;
}

function isPlausibleVbucksPrice(value) {
  const number = Number(value);

  return (
    Number.isFinite(number) &&
    Number.isInteger(number) &&
    number >= 50 &&
    number <= 100000
  );
}

function firstPositiveNumber(values, fallback = 0) {
  for (const value of values) {
    if (value == null || value === "") continue;

    if (typeof value === "object") {
      const nested = firstPositiveNumber(
        [
          value.finalPrice,
          value.dynamicFinalPrice,
          value.regularPrice,
          value.dynamicRegularPrice,
          value.basePrice,
          value.offerPrice,
          value.discountedPrice,
          value.vbucksPrice,
          value.price,
          value.amount,
          value.vbucks,
          value.vBucks,
        ],
        NaN
      );

      if (isPlausibleVbucksPrice(nested)) return Number(nested);
      continue;
    }

    const number = Number(String(value).replace(/,/g, ""));
    if (isPlausibleVbucksPrice(number)) return number;
  }

  return fallback;
}


function parseMtxPriceFromText(...values) {
  for (const raw of values) {
    const text = asText(raw);
    if (!text) continue;

    const patterns = [
      /for\s+([\d,]+)\s*MtxCurrency/i,
      /([\d,]+)\s*MtxCurrency/i,
      /MtxCurrency\s*[:=-]?\s*([\d,]+)/i,
      /([\d,]+)\s*V-?Bucks?/i,
    ];

    for (const pattern of patterns) {
      const match = text.match(pattern);
      if (!match?.[1]) continue;

      const value = Number(match[1].replace(/,/g, ""));
      if (isPlausibleVbucksPrice(value)) return value;
    }
  }

  return 0;
}

function findPositivePriceDeep(
  value,
  depth = 0,
  seen = new Set(),
  parentKey = ""
) {
  if (value == null || depth > 7) return 0;

  const priceKeyPattern =
    /(price|cost|amount|vbucks?|mtxcurrency|currencyvalue)/i;

  if (typeof value === "number") {
    return priceKeyPattern.test(parentKey) && isPlausibleVbucksPrice(value)
      ? Number(value)
      : 0;
  }

  if (typeof value === "string") {
    const fromText = parseMtxPriceFromText(value);
    if (fromText > 0) return fromText;

    if (priceKeyPattern.test(parentKey)) {
      const numeric = Number(value.replace(/,/g, ""));
      return isPlausibleVbucksPrice(numeric) ? numeric : 0;
    }

    return 0;
  }

  if (typeof value !== "object") return 0;
  if (seen.has(value)) return 0;
  seen.add(value);

  if (Array.isArray(value)) {
    for (const entry of value) {
      const found = findPositivePriceDeep(
        entry,
        depth + 1,
        seen,
        parentKey
      );
      if (found > 0) return found;
    }
    return 0;
  }

  const priorityKeys = [
    "finalPrice",
    "dynamicFinalPrice",
    "offerPrice",
    "discountedPrice",
    "regularPrice",
    "dynamicRegularPrice",
    "basePrice",
    "vbucksPrice",
    "vBucksPrice",
    "price",
    "cost",
    "amount",
    "vbucks",
    "vBucks",
  ];

  for (const key of priorityKeys) {
    if (!(key in value)) continue;

    const found = findPositivePriceDeep(
      value[key],
      depth + 1,
      seen,
      key
    );

    if (found > 0) return found;
  }

  for (const [key, nestedValue] of Object.entries(value)) {
    if (
      (typeof nestedValue !== "object" || nestedValue == null) &&
      !priceKeyPattern.test(key)
    ) {
      continue;
    }

    const found = findPositivePriceDeep(
      nestedValue,
      depth + 1,
      seen,
      key
    );

    if (found > 0) return found;
  }

  return 0;
}

function extractImageUrl(value, depth = 0) {
  if (value == null || depth > 4) return "";

  if (typeof value === "string") {
    const text = value.trim();
    if (/^https?:\/\//i.test(text)) return text;
    return "";
  }

  if (Array.isArray(value)) {
    for (const entry of value) {
      const found = extractImageUrl(entry, depth + 1);
      if (found) return found;
    }
    return "";
  }

  if (typeof value === "object") {
    const preferredKeys = [
      "url",
      "image",
      "imageUrl",
      "imageURL",
      "src",
      "largeIcon",
      "featured",
      "icon",
      "smallIcon",
      "background",
      "full_background",
      "OfferImage",
    ];

    for (const key of preferredKeys) {
      if (!(key in value)) continue;
      const found = extractImageUrl(value[key], depth + 1);
      if (found) return found;
    }

    for (const nested of Object.values(value)) {
      const found = extractImageUrl(nested, depth + 1);
      if (found) return found;
    }
  }

  return "";
}

function mapRoyalType(rawType, templateId = "") {
  const value = `${asText(rawType)} ${asText(templateId)}`.toLowerCase();

  if (/athenacharacter|outfit|character|skin/.test(value)) return "Outfit";
  if (/athenabackpack|backpack|back bling|backbling/.test(value)) return "Back Bling";
  if (/athenapickaxe|pickaxe|harvesting/.test(value)) return "Pickaxe";
  if (/athenadance|emote|dance|gesture/.test(value)) return "Emote";
  if (/athenaglider|glider/.test(value)) return "Glider";
  if (/athenaitemwrap|itemwrap|wrap/.test(value)) return "Wrap";
  if (/petcarrier|pet carrier|pet/.test(value)) return "Pet";
  if (/contrail/.test(value)) return "Contrail";
  if (/loadingscreen|loading screen/.test(value)) return "Loading Screen";
  if (/spray/.test(value)) return "Spray";
  if (/emoji|emoticon/.test(value)) return "Emoji";
  if (/musicpack|music pack/.test(value)) return "Music";
  if (/sparksdrum|sparksguitar|sparksbass|sparkskeyboard|sparksmicrophone|instrument/.test(value)) return "Instrument";
  if (/jamtrack|jam track|song/.test(value)) return "Jam Track";
  if (/shoe|shoes/.test(value)) return "Shoes";
  if (/vehicle|car/.test(value)) return "Vehicle";
  if (/lego/.test(value)) return "LEGO";
  if (/banner/.test(value)) return "Banner";

  return asText(rawType) || "Objeto";
}

function getStructuredKey(entry, index) {
  return (
    asText(entry?.offerId) ||
    asText(entry?.offerIdDisplay) ||
    asText(entry?.id) ||
    asText(entry?.devName) ||
    `shop-${index}`
  );
}

function getPools(entry) {
  return {
    brItems: toArray(entry?.brItems),
    instruments: toArray(entry?.instruments),
    cars: toArray(entry?.cars),
    tracks: toArray(entry?.tracks),
    legoKits: toArray(entry?.legoKits),
  };
}

function getAllCosmetics(entry) {
  const pools = getPools(entry);

  return [
    ...pools.brItems,
    ...pools.instruments,
    ...pools.cars,
    ...pools.tracks,
    ...pools.legoKits,
  ];
}

function getPrimaryCosmetic(entry) {
  const pools = getPools(entry);

  return (
    pools.brItems[0] ||
    pools.instruments[0] ||
    pools.cars[0] ||
    pools.tracks[0] ||
    pools.legoKits[0] ||
    {}
  );
}

function getStructuredName(entry) {
  const pools = getPools(entry);

  return (
    asText(entry?.bundle?.name) ||
    asText(pools.brItems[0]?.name) ||
    asText(pools.instruments[0]?.name) ||
    asText(pools.cars[0]?.name) ||
    asText(pools.tracks[0]?.title) ||
    asText(pools.tracks[0]?.name) ||
    asText(pools.legoKits[0]?.name) ||
    asText(entry?.displayName) ||
    asText(entry?.name) ||
    asText(entry?.devName) ||
    "Objeto Fortnite"
  );
}

function getStructuredType(entry, forceBundle = false) {
  if (forceBundle) return "Bundle";

  const pools = getPools(entry);

  if (pools.tracks.length) return "Jam Track";

  if (pools.cars.length) {
    return (
      asText(pools.cars[0]?.type?.displayValue) ||
      asText(pools.cars[0]?.type?.value) ||
      asText(pools.cars[0]?.type) ||
      "Vehicle"
    );
  }

  if (pools.instruments.length) {
    return (
      asText(pools.instruments[0]?.type?.displayValue) ||
      asText(pools.instruments[0]?.type?.value) ||
      asText(pools.instruments[0]?.type) ||
      "Instrument"
    );
  }

  if (pools.legoKits.length) {
    return (
      asText(pools.legoKits[0]?.type?.displayValue) ||
      asText(pools.legoKits[0]?.type?.value) ||
      asText(pools.legoKits[0]?.type) ||
      "LEGO Kit"
    );
  }

  const first = pools.brItems[0];

  return (
    asText(first?.type?.displayValue) ||
    asText(first?.type?.value) ||
    asText(first?.type?.backendValue) ||
    asText(first?.type) ||
    asText(first?.backendType) ||
    "Objeto"
  );
}

function getStructuredSection(entry) {
  return (
    asText(entry?.layout?.name) ||
    asText(entry?.section?.name) ||
    asText(entry?.section) ||
    asText(entry?.sectionId) ||
    asText(entry?.__sourceSection) ||
    "Shop"
  );
}

function getStructuredImage(entry) {
  const pools = getPools(entry);
  const renderImages = toArray(entry?.newDisplayAsset?.renderImages);

  return (
    asText(renderImages[0]?.image) ||
    asText(entry?.newDisplayAsset?.materialInstances?.[0]?.images?.OfferImage) ||
    asText(entry?.bundle?.image) ||
    asText(entry?.image) ||
    asText(pools.brItems[0]?.images?.featured) ||
    asText(pools.brItems[0]?.images?.large) ||
    asText(pools.brItems[0]?.images?.icon) ||
    asText(pools.instruments[0]?.images?.large) ||
    asText(pools.instruments[0]?.images?.featured) ||
    asText(pools.instruments[0]?.images?.icon) ||
    asText(pools.cars[0]?.images?.large) ||
    asText(pools.cars[0]?.images?.featured) ||
    asText(pools.cars[0]?.images?.icon) ||
    asText(pools.tracks[0]?.albumArt) ||
    asText(pools.legoKits[0]?.images?.large) ||
    asText(pools.legoKits[0]?.images?.featured) ||
    asText(pools.legoKits[0]?.images?.icon) ||
    ""
  );
}

function collectStructuredGallery(entry) {
  const images = [];
  const pools = getPools(entry);

  const push = (value) => {
    const image = asText(value);
    if (image) images.push(image);
  };

  toArray(entry?.newDisplayAsset?.renderImages).forEach((render) => {
    push(render?.image);
  });

  toArray(entry?.newDisplayAsset?.materialInstances).forEach((instance) => {
    if (!instance?.images || typeof instance.images !== "object") return;
    Object.values(instance.images).forEach(push);
  });

  toArray(entry?.displayAssets).forEach((asset) => {
    push(asset?.url);
    push(asset?.image);
    push(asset?.background);
    push(asset?.full_background);
  });

  pools.brItems.forEach((item) => {
    push(item?.images?.featured);
    push(item?.images?.large);
    push(item?.images?.icon);
    push(item?.images?.smallIcon);
  });

  pools.instruments.forEach((item) => {
    push(item?.images?.featured);
    push(item?.images?.large);
    push(item?.images?.icon);
  });

  pools.cars.forEach((item) => {
    push(item?.images?.featured);
    push(item?.images?.large);
    push(item?.images?.small);
    push(item?.images?.icon);
  });

  pools.tracks.forEach((item) => {
    push(item?.albumArt);
  });

  pools.legoKits.forEach((item) => {
    push(item?.images?.featured);
    push(item?.images?.large);
    push(item?.images?.icon);
  });

  push(entry?.bundle?.image);
  push(getStructuredImage(entry));

  return uniqueStrings(images).slice(0, 24);
}

function getStructuredDescription(entry) {
  const first = getPrimaryCosmetic(entry);

  return (
    asText(first?.description) ||
    asText(entry?.description) ||
    asText(entry?.bundle?.info) ||
    ""
  );
}

function getStructuredRarity(entry) {
  const first = getPrimaryCosmetic(entry);

  return (
    asText(first?.rarity?.displayValue) ||
    asText(first?.rarity?.value) ||
    asText(first?.rarity) ||
    asText(first?.series?.value) ||
    asText(first?.series?.displayValue) ||
    ""
  );
}

function getStructuredSet(entry) {
  const first = getPrimaryCosmetic(entry);

  return (
    asText(first?.set?.text) ||
    asText(first?.set?.value) ||
    asText(first?.set) ||
    ""
  );
}

function getStructuredAddedDate(entry) {
  const first = getPrimaryCosmetic(entry);

  return asText(first?.added) || asText(entry?.added) || asText(entry?.inDate) || "";
}

function getStructuredHistory(entry) {
  const all = getAllCosmetics(entry);

  for (const item of all) {
    if (Array.isArray(item?.shopHistory)) return item.shopHistory;
  }

  return Array.isArray(entry?.shopHistory) ? entry.shopHistory : [];
}

function normalizeStructuredIncluded(entry) {
  return getAllCosmetics(entry).map((item, index) => {
    const name =
      asText(item?.name) ||
      asText(item?.title) ||
      `Objeto ${index + 1}`;

    const images = uniqueStrings([
      item?.images?.featured,
      item?.images?.large,
      item?.images?.small,
      item?.images?.icon,
      item?.images?.smallIcon,
      item?.albumArt,
    ]);

    let type =
      asText(item?.type?.displayValue) ||
      asText(item?.type?.value) ||
      asText(item?.type?.backendValue) ||
      asText(item?.type) ||
      asText(item?.backendType);

    if (!type && item?.albumArt) type = "Jam Track";

    return {
      id: asText(item?.id) || asText(item?.offerId) || `${name}-${index}`,
      name,
      nameLocalized: name,
      type,
      typeLocalized: type,
      image: images[0] || "",
      images,
      description: asText(item?.description),
      rarity:
        asText(item?.rarity?.displayValue) ||
        asText(item?.rarity?.value) ||
        asText(item?.rarity) ||
        asText(item?.series?.value) ||
        "",
      setText:
        asText(item?.set?.text) ||
        asText(item?.set?.value) ||
        asText(item?.set) ||
        "",
      addedDate: asText(item?.added) || null,
      shopHistory: Array.isArray(item?.shopHistory) ? item.shopHistory : [],
    };
  });
}

function normalizeStructuredEntry(entry, index, sourceName) {
  const includedItems = normalizeStructuredIncluded(entry);
  const name = getStructuredName(entry);
  const devName = asText(entry?.devName);

  const uniqueIncludedNames = [
    ...new Set(
      includedItems
        .map((item) => asText(item?.nameLocalized || item?.name))
        .filter(Boolean)
    ),
  ];

  const isBundle =
    /\bbundle\b|\blote\b|\bpack\b/i.test(name) ||
    /\bbundle\b|\blote\b|\bpack\b/i.test(devName) ||
    (
      uniqueIncludedNames.length > 1 &&
      /(?:\s[+&]\s|\+\s|\s\+)/.test(name)
    );

  const type = getStructuredType(entry, isBundle);
  const section = getStructuredSection(entry);

  return {
    id: getStructuredKey(entry, index),
    offerId: asText(entry?.offerId),
    nameEnglish: name,
    nameLocalized: name,
    image: getStructuredImage(entry),
    galleryImages: collectStructuredGallery(entry),
    price:
      firstPositiveNumber(
        [
          entry?.finalPrice,
          entry?.price?.finalPrice,
          entry?.regularPrice,
          entry?.price?.regularPrice,
          entry?.price?.dynamicRegularPrice,
          entry?.price?.basePrice,
        ],
        0
      ) ||
      parseMtxPriceFromText(entry?.devName, entry?.displayName, entry?.name) ||
      findPositivePriceDeep(entry?.price) ||
      0,
    sectionEnglish: section,
    sectionLocalized: section,
    typeEnglish: type,
    typeLocalized: type,
    devName: asText(entry?.devName),
    outDate: asText(entry?.outDate) || null,
    inDate: asText(entry?.inDate) || null,
    addedDate: getStructuredAddedDate(entry) || null,
    descriptionEnglish: getStructuredDescription(entry),
    descriptionLocalized: getStructuredDescription(entry),
    rarityEnglish: getStructuredRarity(entry),
    rarityLocalized: getStructuredRarity(entry),
    setTextEnglish: getStructuredSet(entry),
    setTextLocalized: getStructuredSet(entry),
    includedItems,
    shopHistory: getStructuredHistory(entry),
    isBundle,
    source: sourceName,
  };
}

/*
 * api-fortnite.com devuelve ShopResponseDto con storefronts.
 * Este extractor también tolera variantes con entries/items/offers/catalogEntries.
 */
function extractRoyalArenaEntries(payload) {
  const root = payload?.data ?? payload;
  const entries = [];

  const pushArray = (value, section = "") => {
    for (const raw of toArray(value)) {
      if (!raw || typeof raw !== "object") continue;
      entries.push(section ? { ...raw, __sourceSection: section } : raw);
    }
  };

  const walkStorefront = (storefront) => {
    const section =
      asText(storefront?.displayName) ||
      asText(storefront?.name) ||
      asText(storefront?.id) ||
      "Shop";

    pushArray(storefront?.entries, section);
    pushArray(storefront?.items, section);
    pushArray(storefront?.offers, section);
    pushArray(storefront?.catalogEntries, section);
    pushArray(storefront?.catalog_entries, section);
    pushArray(storefront?.products, section);
  };

  if (Array.isArray(root)) pushArray(root);

  if (Array.isArray(root?.storefronts)) {
    root.storefronts.forEach(walkStorefront);
  }

  pushArray(root?.entries);
  pushArray(root?.items);
  pushArray(root?.offers);
  pushArray(root?.catalogEntries);
  pushArray(root?.catalog_entries);
  pushArray(root?.products);

  if (root?.shop && typeof root.shop === "object") {
    if (Array.isArray(root.shop)) pushArray(root.shop);
    if (Array.isArray(root.shop?.storefronts)) {
      root.shop.storefronts.forEach(walkStorefront);
    }
    pushArray(root.shop?.entries);
    pushArray(root.shop?.items);
    pushArray(root.shop?.offers);
  }

  return uniqueObjects(entries, (entry) => {
    return (
      asText(entry?.offerId) ||
      asText(entry?.id) ||
      asText(entry?.devName) ||
      `${asText(entry?.name)}|${firstNumber([entry?.finalPrice, entry?.price], -1)}|${asText(entry?.__sourceSection)}`
    );
  });
}


const OFFICIAL_PRICE_CACHE_TTL_MS = 10 * 60 * 1000;
const officialPriceCache = new Map();

function getMetaInfoValue(entry, wantedKey) {
  const wanted = String(wantedKey || "").toLowerCase();

  for (const meta of toArray(entry?.metaInfo)) {
    const key = asText(meta?.key).toLowerCase();
    if (key === wanted) return asText(meta?.value);
  }

  return "";
}

function getOfficialOfferPath(entry) {
  const value = getMetaInfoValue(entry, "webURL");
  if (!value) return "";

  if (value.startsWith("/item-shop/offers/")) return value;

  try {
    const parsed = new URL(value);
    if (
      parsed.hostname.endsWith("fortnite.com") &&
      parsed.pathname.startsWith("/item-shop/offers/")
    ) {
      return `${parsed.pathname}${parsed.search || ""}`;
    }
  } catch {}

  return "";
}

function decodeBasicHtmlEntities(value = "") {
  return String(value)
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">");
}

function parseOfficialFortnitePrice(html) {
  if (!html) return 0;

  /*
   * Quitamos tags para que los patrones funcionen aunque Epic meta
   * spans/divs entre la etiqueta y el número.
   */
  const text = decodeBasicHtmlEntities(html)
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const patterns = [
    /Discounted\s+V-?Bucks\s+Price[^0-9]{0,120}([0-9][0-9,\s.]*)/i,
    /V-?Bucks\s+Price[^0-9]{0,120}([0-9][0-9,\s.]*)/i,
    /Precio\s+de\s+monedas\s+V[^0-9]{0,120}([0-9][0-9,\s.]*)/i,
    /Precio\s+(?:en|de)\s+V-?Bucks[^0-9]{0,120}([0-9][0-9,\s.]*)/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (!match?.[1]) continue;

    /*
     * Fortnite usa coma como separador de miles en estas páginas.
     * También toleramos espacios/puntos para otras localizaciones.
     */
    const normalized = match[1]
      .trim()
      .replace(/\s/g, "")
      .replace(/,/g, "")
      .replace(/\.(?=\d{3}(?:\D|$))/g, "");

    const price = Number(normalized);

    if (isPlausibleVbucksPrice(price)) return price;
  }

  /*
   * Respaldo contra JSON/metadata embebida en la página.
   */
  const jsonPatterns = [
    /"discountedPrice"\s*:\s*"?([0-9]{2,6})"?/i,
    /"finalPrice"\s*:\s*"?([0-9]{2,6})"?/i,
    /"vbucksPrice"\s*:\s*"?([0-9]{2,6})"?/i,
  ];

  for (const pattern of jsonPatterns) {
    const match = html.match(pattern);
    if (!match?.[1]) continue;

    const price = Number(match[1]);
    if (isPlausibleVbucksPrice(price)) return price;
  }

  return 0;
}

async function getOfficialFortnitePrice(entry, language = "en") {
  const offerPath = getOfficialOfferPath(entry);
  if (!offerPath) return 0;

  const lang = language === "es-419" ? "es-MX" : "en";
  const separator = offerPath.includes("?") ? "&" : "?";
  const url = `https://www.fortnite.com${offerPath}${separator}lang=${encodeURIComponent(lang)}`;

  const cached = officialPriceCache.get(url);
  if (
    cached &&
    Date.now() - cached.createdAt < OFFICIAL_PRICE_CACHE_TTL_MS
  ) {
    return cached.price;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "User-Agent": "GankerGames-Shop/1.0",
      },
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) return 0;

    const html = await response.text();
    const price = parseOfficialFortnitePrice(html);

    officialPriceCache.set(url, {
      price,
      createdAt: Date.now(),
    });

    return price;
  } catch {
    return 0;
  } finally {
    clearTimeout(timeout);
  }
}


function normalizeMatchValue(value = "") {
  return asText(value)
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9áéíóúüñ' ]+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeCosmeticId(value = "") {
  return asText(value)
    .replace(/^[^:]+:/, "")
    .toLowerCase()
    .trim();
}

function uniqueNormalized(values) {
  return [
    ...new Set(
      (values || [])
        .map((value) => normalizeMatchValue(value))
        .filter(Boolean)
    ),
  ].sort();
}

function getRoyalUniqueNames(entry) {
  return uniqueNormalized(
    getRoyalGrants(entry).flatMap((grant) => [
      grant?.cosmetic?.displayName,
      grant?.cosmetic?.name,
    ])
  );
}

function getRoyalUniqueIds(entry) {
  return [
    ...new Set(
      getRoyalGrants(entry)
        .flatMap((grant) => [
          grant?.cosmetic?.id,
          grant?.templateId,
        ])
        .map(normalizeCosmeticId)
        .filter(Boolean)
    ),
  ].sort();
}

function flattenCitoShop(payload) {
  const data = payload?.data ?? payload;
  const sections = data?.sections;
  const rows = [];

  const pushEntries = (sectionName, entries) => {
    toArray(entries).forEach((entry, index) => {
      if (!entry || typeof entry !== "object") return;

      rows.push({
        ...entry,
        __citoSection: asText(sectionName) || "Shop",
        __citoIndex: index,
      });
    });
  };

  if (sections && typeof sections === "object" && !Array.isArray(sections)) {
    for (const [sectionName, entries] of Object.entries(sections)) {
      pushEntries(sectionName, entries);
    }
  } else if (Array.isArray(sections)) {
    for (const section of sections) {
      const sectionName =
        asText(section?.name) ||
        asText(section?.displayName) ||
        asText(section?.id) ||
        "Shop";

      pushEntries(
        sectionName,
        section?.entries ||
          section?.items ||
          section?.offers ||
          []
      );
    }
  }

  /*
   * Tolerancia por si Cito cambia la envoltura manteniendo el mismo
   * contenido de entrada.
   */
  if (rows.length === 0) {
    pushEntries("Shop", data?.entries);
    pushEntries("Shop", data?.items);
    pushEntries("Shop", data?.offers);
  }

  return rows;
}

function normalizeCitoEntry(entry, index) {
  const rawItems = toArray(entry?.items);

  const items = rawItems.map((item, itemIndex) => {
    const name =
      asText(item?.name) ||
      asText(item?.displayName) ||
      asText(item?.title) ||
      `Objeto ${itemIndex + 1}`;

    return {
      id:
        asText(item?.id) ||
        asText(item?.templateId) ||
        `${name}-${itemIndex}`,
      normalizedId:
        normalizeCosmeticId(item?.id) ||
        normalizeCosmeticId(item?.templateId),
      name,
      nameKey: normalizeMatchValue(name),
      type:
        asText(item?.type?.displayValue) ||
        asText(item?.type?.value) ||
        asText(item?.type) ||
        "",
      rarity:
        asText(item?.rarity?.displayValue) ||
        asText(item?.rarity?.value) ||
        asText(item?.rarity) ||
        "",
      image:
        extractImageUrl(item?.images) ||
        extractImageUrl(item?.image) ||
        "",
    };
  });

  const names = [...new Set(items.map((item) => item.nameKey).filter(Boolean))].sort();
  const ids = [
    ...new Set(items.map((item) => item.normalizedId).filter(Boolean)),
  ].sort();

  const first = items[0] || {};

  return {
    id:
      asText(entry?.offerId) ||
      asText(entry?.id) ||
      `cito-${asText(entry?.__citoSection)}-${index}`,

    offerId: asText(entry?.offerId),

    section: asText(entry?.__citoSection) || "Shop",

    finalPrice: firstPositiveNumber(
      [
        entry?.finalPrice,
        entry?.price?.finalPrice,
        entry?.price,
      ],
      0
    ),

    regularPrice: firstPositiveNumber(
      [
        entry?.regularPrice,
        entry?.price?.regularPrice,
      ],
      0
    ),

    discount:
      Number(entry?.discount || entry?.price?.discount || 0) || 0,

    items,
    names,
    ids,

    primaryName: first?.name || "",
    primaryNameKey: first?.nameKey || "",

    type:
      asText(entry?.type) ||
      first?.type ||
      "",

    image:
      extractImageUrl(entry?.image) ||
      extractImageUrl(entry?.images) ||
      first?.image ||
      "",

    raw: entry,
  };
}

async function fetchCitoShop(apiKey) {
  if (!apiKey) {
    return {
      ok: false,
      status: 0,
      json: null,
      rawEntries: [],
      items: [],
      error: "CITO_API_KEY no configurada",
    };
  }

  /*
   * La tienda cambia una vez al día. Para cuidar la cuota de Cito,
   * dejamos que Next/Vercel cachee esta petición durante dos horas.
   * Cerca del cambio de tienda puedes reiniciar/redeployar o esperar
   * la siguiente revalidación.
   */
  try {
    const response = await fetch(CITO_SHOP_URL, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "x-api-key": apiKey,
      },
      next: {
        revalidate: 7200,
      },
    });

    const rawText = await response.text();

    let json = null;

    try {
      json = rawText ? JSON.parse(rawText) : null;
    } catch {}

    if (!response.ok) {
      return {
        ok: false,
        status: response.status,
        json,
        rawEntries: [],
        items: [],
        error:
          asText(json?.error) ||
          asText(json?.message) ||
          `HTTP ${response.status}`,
      };
    }

    if (json?.success === false) {
      return {
        ok: false,
        status: response.status,
        json,
        rawEntries: [],
        items: [],
        error:
          asText(json?.error) ||
          asText(json?.message) ||
          "Cito API respondió con success=false",
      };
    }

    const rawEntries = flattenCitoShop(json);
    const items = rawEntries.map(normalizeCitoEntry);

    return {
      ok: true,
      status: response.status,
      json,
      rawEntries,
      items,
      error: "",
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      json: null,
      rawEntries: [],
      items: [],
      error:
        error instanceof Error
          ? error.message
          : "No se pudo consultar Cito API",
    };
  }
}

function scoreCitoMatch(royalEntry, citoEntry) {
  if (!royalEntry || !citoEntry) return 0;

  let score = 0;

  const royalOfferId = asText(royalEntry?.offerId);
  if (
    royalOfferId &&
    citoEntry.offerId &&
    royalOfferId === citoEntry.offerId
  ) {
    score += 1000;
  }

  const royalNames = getRoyalUniqueNames(royalEntry);
  const royalIds = getRoyalUniqueIds(royalEntry);

  if (
    royalIds.length &&
    citoEntry.ids.length &&
    royalIds.join("|") === citoEntry.ids.join("|")
  ) {
    score += 500;
  }

  if (
    royalNames.length &&
    citoEntry.names.length &&
    royalNames.join("|") === citoEntry.names.join("|")
  ) {
    score += 450;
  }

  const primary = getRoyalPrimaryCosmetic(royalEntry);
  const royalPrimaryName = normalizeMatchValue(
    primary?.displayName || primary?.name
  );

  if (
    royalPrimaryName &&
    citoEntry.primaryNameKey === royalPrimaryName
  ) {
    score += 180;
  }

  if (
    royalPrimaryName &&
    citoEntry.names.includes(royalPrimaryName)
  ) {
    score += 100;
  }

  const royalSection = normalizeMatchValue(
    royalEntry?.sectionDisplayName ||
      royalEntry?.sectionId
  );

  const citoSection = normalizeMatchValue(citoEntry.section);

  if (
    royalSection &&
    citoSection &&
    royalSection === citoSection
  ) {
    score += 60;
  }

  /*
   * Penaliza coincidencias por nombre principal si el número de
   * cosméticos es muy diferente. Evita confundir un skin individual
   * con un mega bundle que también contiene ese skin.
   */
  if (
    royalNames.length &&
    citoEntry.names.length &&
    Math.abs(royalNames.length - citoEntry.names.length) >= 3
  ) {
    score -= 100;
  }

  return score;
}

function findBestCitoMatch(royalEntry, citoItems) {
  let best = null;
  let bestScore = 0;

  for (const candidate of citoItems || []) {
    const score = scoreCitoMatch(royalEntry, candidate);

    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  /*
   * 180 = nombre principal exacto.
   * Para ofertas con varios cosméticos exigimos coincidencia más fuerte
   * de conjunto de nombres/IDs para evitar mezclar bundle e individual.
   */
  const royalNames = getRoyalUniqueNames(royalEntry);
  const minimumScore = royalNames.length > 1 ? 400 : 180;

  return bestScore >= minimumScore
    ? { match: best, score: bestScore }
    : { match: null, score: bestScore };
}

function enrichRoyalWithCito(item, rawEntry, citoEntry) {
  if (!item || !citoEntry) return item;

  if (
    !isPlausibleVbucksPrice(item.price) &&
    isPlausibleVbucksPrice(citoEntry.finalPrice)
  ) {
    item.price = Number(citoEntry.finalPrice);
    item.priceSource = "citoapi.com";
  }

  /*
   * Cito expone la sección ya agrupada. La usamos cuando existe,
   * porque evita casos donde el proveedor principal mete una oferta
   * bajo una sección incorrecta.
   */
  if (citoEntry.section && citoEntry.section !== "Shop") {
    item.sectionEnglish = citoEntry.section;
    item.sectionLocalized = citoEntry.section;
  }

  if (!item.image && citoEntry.image) {
    item.image = citoEntry.image;
    item.galleryImages = uniqueStrings([
      citoEntry.image,
      ...toArray(item.galleryImages),
    ]);
  }

  if (
    (!item.typeEnglish ||
      item.typeEnglish === "Objeto" ||
      item.typeEnglish === "Object") &&
    citoEntry.type
  ) {
    item.typeEnglish = citoEntry.type;
    item.typeLocalized = citoEntry.type;
  }

  return item;
}

function getRoyalGrants(entry) {
  return toArray(entry?.itemGrants);
}

function getRoyalCosmetics(entry) {
  return getRoyalGrants(entry)
    .map((grant) => grant?.cosmetic)
    .filter(Boolean);
}

function getRoyalPrimaryCosmetic(entry) {
  return getRoyalCosmetics(entry)[0] || {};
}

function getRoyalPrice(entry) {
  const prices = Array.isArray(entry?.prices)
    ? entry.prices
    : entry?.prices && typeof entry.prices === "object"
      ? Object.values(entry.prices)
      : [];

  const preferredPrices = [
    ...prices.filter((price) => {
      const currency = asText(price?.currencyType).toLowerCase();
      return (
        currency.includes("mtx") ||
        currency.includes("v-buck") ||
        currency.includes("vbucks") ||
        currency.includes("v_buck")
      );
    }),
    ...prices,
  ];

  const direct = firstPositiveNumber(
    [
      entry?.finalPrice,
      entry?.dynamicFinalPrice,
      entry?.offerPrice,
      entry?.discountedPrice,
      entry?.regularPrice,
      entry?.dynamicRegularPrice,
      entry?.basePrice,
      entry?.vbucksPrice,
      entry?.vBucksPrice,
      entry?.price,
      entry?.cost,

      entry?.bundle?.finalPrice,
      entry?.bundle?.dynamicFinalPrice,
      entry?.bundle?.offerPrice,
      entry?.bundle?.discountedPrice,
      entry?.bundle?.regularPrice,
      entry?.bundle?.dynamicRegularPrice,
      entry?.bundle?.basePrice,
      entry?.bundle?.vbucksPrice,
      entry?.bundle?.price,
      entry?.bundle?.cost,

      ...preferredPrices.map((price) => price?.finalPrice),
      ...preferredPrices.map((price) => price?.dynamicFinalPrice),
      ...preferredPrices.map((price) => price?.offerPrice),
      ...preferredPrices.map((price) => price?.discountedPrice),
      ...preferredPrices.map((price) => price?.regularPrice),
      ...preferredPrices.map((price) => price?.dynamicRegularPrice),
      ...preferredPrices.map((price) => price?.basePrice),
      ...preferredPrices.map((price) => price?.vbucksPrice),
      ...preferredPrices.map((price) => price?.price),
      ...preferredPrices.map((price) => price?.cost),
      ...preferredPrices.map((price) => price?.amount),
    ],
    0
  );

  if (direct > 0) return direct;

  const textPrice = parseMtxPriceFromText(
    entry?.devName,
    entry?.title,
    entry?.name,
    entry?.displayName,
    entry?.bundle?.name,
    entry?.bundle?.info
  );

  if (textPrice > 0) return textPrice;

  return (
    findPositivePriceDeep(entry?.prices, 0, new Set(), "prices") ||
    findPositivePriceDeep(entry?.bundle, 0, new Set(), "bundle") ||
    findPositivePriceDeep(entry, 0, new Set(), "entry") ||
    0
  );
}

function getRoyalImage(entry) {
  const first = getRoyalPrimaryCosmetic(entry);

  const candidates = [
    entry?.offerVisual,
    ...toArray(entry?.styleVisuals),
    entry?.junoVisual,
    entry?.displayAssets,
    entry?.newDisplayAsset,
    entry?.images,
    first?.images,
    first?.image,
  ];

  for (const candidate of candidates) {
    const found = extractImageUrl(candidate);
    if (found) return found;
  }

  return "";
}

function getRoyalGallery(entry) {
  const values = [];

  const push = (value) => {
    if (value == null) return;

    if (typeof value === "string") {
      const image = extractImageUrl(value);
      if (image) values.push(image);
      return;
    }

    if (Array.isArray(value)) {
      value.forEach(push);
      return;
    }

    if (typeof value === "object") {
      const image = extractImageUrl(value);
      if (image) values.push(image);

      for (const nested of Object.values(value)) {
        if (nested !== value) push(nested);
      }
    }
  };

  push(entry?.offerVisual);
  push(entry?.styleVisuals);
  push(entry?.junoVisual);
  push(entry?.displayAssets);
  push(entry?.newDisplayAsset);
  push(entry?.images);

  for (const cosmetic of getRoyalCosmetics(entry)) {
    push(cosmetic?.images);
    push(cosmetic?.image);
  }

  return uniqueStrings(values).slice(0, 24);
}

function normalizeRoyalIncluded(entry) {
  return getRoyalGrants(entry)
    .map((grant, index) => {
      const cosmetic = grant?.cosmetic || {};
      const name =
        asText(cosmetic?.displayName) ||
        asText(cosmetic?.name) ||
        asText(grant?.templateId) ||
        `Objeto ${index + 1}`;

      const images = uniqueStrings([
        extractImageUrl(cosmetic?.images),
        extractImageUrl(cosmetic?.image),
      ]);

      const type = mapRoyalType(cosmetic?.type, grant?.templateId);

      return {
        id:
          asText(grant?.templateId) ||
          asText(cosmetic?.id) ||
          `${name}-${index}`,
        name,
        nameLocalized: name,
        type,
        typeLocalized: type,
        quantity: Number(grant?.quantity || 1),
        image: images[0] || "",
        images,
        description:
          asText(cosmetic?.description) ||
          asText(cosmetic?.shortDescription),
        rarity: asText(cosmetic?.rarity),
        setText: asText(cosmetic?.set),
        addedDate: null,
        shopHistory: [],
      };
    })
    .filter((item) => item.name);
}

function normalizeRoyalArenaEntry(entry, index) {
  /*
   * api-fortnite.com /api/v1/shop usa ShopCatalogEntryDto:
   *
   * - title
   * - prices[]
   * - itemGrants[].cosmetic
   * - bundle.finalPrice / bundle.regularPrice
   * - sectionDisplayName
   * - offerVisual / styleVisuals / junoVisual
   *
   * También conservamos soporte por si el proveedor devuelve
   * alguna entrada con la estructura enriquecida de Fortnite-API.
   */
  if (
    toArray(entry?.brItems).length ||
    toArray(entry?.tracks).length ||
    toArray(entry?.cars).length ||
    toArray(entry?.instruments).length ||
    toArray(entry?.legoKits).length
  ) {
    return normalizeStructuredEntry(entry, index, "api-fortnite.com");
  }

  const first = getRoyalPrimaryCosmetic(entry);
  const includedItems = normalizeRoyalIncluded(entry);

  const name =
    asText(entry?.bundle?.name) ||
    asText(entry?.title) ||
    asText(first?.displayName) ||
    asText(first?.name) ||
    asText(entry?.devName) ||
    "Objeto Fortnite";

  const section =
    asText(entry?.sectionDisplayName) ||
    asText(entry?.__sourceSection) ||
    asText(entry?.sectionId) ||
    "Shop";

  const devName = asText(entry?.devName);
  const offerMainType = getMetaInfoValue(entry, "OfferMainType").toLowerCase();

  /*
   * Epic distingue de forma explícita:
   * - PackAndBonus: una oferta principal (ej. Skin) con bonus incluido.
   * - Bundle: lote real.
   *
   * Esto evita marcar Shadow + Doom's Eye o Dr. Eggman + mochila
   * como LOTE cuando realmente son Outfit/PackAndBonus.
   */
  let isBundle;

  if (offerMainType === "bundle") {
    isBundle = true;
  } else if (offerMainType === "packandbonus") {
    isBundle = false;
  } else {
    isBundle =
      /\bbundle\b|\blote\b|\bpack\b/i.test(name) ||
      /\bbundle\b|\blote\b|\bpack\b/i.test(devName);
  }

  const type =
    isBundle
      ? "Bundle"
      : mapRoyalType(first?.type, getRoyalGrants(entry)[0]?.templateId);

  const image = getRoyalImage(entry);
  const galleryImages = getRoyalGallery(entry);
  const price = getRoyalPrice(entry);

  const description =
    asText(first?.description) ||
    asText(first?.shortDescription) ||
    asText(entry?.bundle?.info);

  const rarity = asText(first?.rarity);
  const setText = asText(first?.set);

  return {
    id:
      asText(entry?.offerId) ||
      `${name}-${section}-${price}-${index}`,

    offerId: asText(entry?.offerId),

    nameEnglish: name,
    nameLocalized: name,

    image,
    galleryImages:
      galleryImages.length
        ? galleryImages
        : image
          ? [image]
          : [],

    price,

    sectionEnglish: section,
    sectionLocalized: section,

    typeEnglish: type,
    typeLocalized: type,

    devName: asText(entry?.devName),

    outDate: null,
    inDate: null,
    addedDate: null,

    descriptionEnglish: description,
    descriptionLocalized: description,

    rarityEnglish: rarity,
    rarityLocalized: rarity,

    setTextEnglish: setText,
    setTextLocalized: setText,

    includedItems,
    shopHistory: [],

    isBundle,

    source: "api-fortnite.com",

    apiFortnite: {
      sectionId: asText(entry?.sectionId),
      sectionDisplayName: asText(entry?.sectionDisplayName),
      sortPriority: Number(entry?.sortPriority || 0),
      sectionPriority: Number(entry?.sectionPriority || 0),
      tileSize: asText(entry?.tileSize),
      offerMainType: getMetaInfoValue(entry, "OfferMainType"),
      officialWebURL: getOfficialOfferPath(entry),
      discount: Number(entry?.bundle?.discount || 0),
      regularPrice: firstPositiveNumber([
        entry?.bundle?.regularPrice,
        ...(Array.isArray(entry?.prices) ? entry.prices : []).map(
          (price) => price?.regularPrice
        ),
      ]),
    },
  };
}

function extractStructuredEntries(payload) {
  if (Array.isArray(payload?.data?.entries)) return payload.data.entries;
  if (Array.isArray(payload?.entries)) return payload.entries;
  if (Array.isArray(payload?.data?.items)) return payload.data.items;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
}

function localizeFromMatchingItem(base, localized) {
  if (!localized) return base;

  return {
    ...base,
    nameLocalized: localized.nameLocalized || localized.nameEnglish || base.nameLocalized,
    sectionLocalized:
      localized.sectionLocalized || localized.sectionEnglish || base.sectionLocalized,
    typeLocalized: localized.typeLocalized || localized.typeEnglish || base.typeLocalized,
    descriptionLocalized:
      localized.descriptionLocalized ||
      localized.descriptionEnglish ||
      base.descriptionLocalized,
    rarityLocalized:
      localized.rarityLocalized || localized.rarityEnglish || base.rarityLocalized,
    setTextLocalized:
      localized.setTextLocalized ||
      localized.setTextEnglish ||
      base.setTextLocalized,
  };
}

function mergeIncluded(current = [], incoming = []) {
  return uniqueObjects(
    [...toArray(current), ...toArray(incoming)],
    (item) =>
      asText(item?.id) ||
      `${asText(item?.nameLocalized || item?.name)}|${asText(item?.typeLocalized || item?.type)}`
  );
}

function mergeCanonical(current, incoming) {
  if (!current) return incoming;
  if (!incoming) return current;

  return {
    ...incoming,
    ...current,

    image: current.image || incoming.image || "",
    galleryImages: uniqueStrings([
      ...toArray(current.galleryImages),
      ...toArray(incoming.galleryImages),
      current.image,
      incoming.image,
    ]),

    nameEnglish: current.nameEnglish || incoming.nameEnglish,
    nameLocalized: current.nameLocalized || incoming.nameLocalized,
    sectionEnglish: current.sectionEnglish || incoming.sectionEnglish,
    sectionLocalized: current.sectionLocalized || incoming.sectionLocalized,
    typeEnglish: current.typeEnglish || incoming.typeEnglish,
    typeLocalized: current.typeLocalized || incoming.typeLocalized,
    descriptionEnglish: current.descriptionEnglish || incoming.descriptionEnglish,
    descriptionLocalized:
      current.descriptionLocalized || incoming.descriptionLocalized,
    rarityEnglish: current.rarityEnglish || incoming.rarityEnglish,
    rarityLocalized: current.rarityLocalized || incoming.rarityLocalized,
    setTextEnglish: current.setTextEnglish || incoming.setTextEnglish,
    setTextLocalized: current.setTextLocalized || incoming.setTextLocalized,

    price:
      isPlausibleVbucksPrice(current.price)
        ? Number(current.price)
        : isPlausibleVbucksPrice(incoming.price)
          ? Number(incoming.price)
          : 0,

    includedItems: mergeIncluded(current.includedItems, incoming.includedItems),
    shopHistory:
      toArray(current.shopHistory).length
        ? current.shopHistory
        : toArray(incoming.shopHistory),

    isBundle:
      typeof current.isBundle === "boolean"
        ? current.isBundle
        : Boolean(incoming.isBundle),

    priceSource:
      current.priceSource ||
      incoming.priceSource ||
      "",

    source: current.source || incoming.source,
  };
}

function isInternalOrVirtualOffer(item) {
  const name = asText(item?.nameLocalized || item?.nameEnglish);
  const devName = asText(item?.devName);
  const section = asText(item?.sectionLocalized || item?.sectionEnglish);

  const text = `${name} ${devName} ${section}`;
  const hasImage =
    Boolean(item?.image) ||
    toArray(item?.galleryImages).some(Boolean);

  const hasIncludedCosmetics =
    toArray(item?.includedItems).length > 0;

  /*
   * IMPORTANTE:
   * Fortnite usa "[VIRTUAL]" en devName incluso para ofertas REALES
   * de la tienda (skins, canciones, etc.). Por eso NO se debe filtrar
   * simplemente por devName empezando con [VIRTUAL].
   */

  // Ofertas internas evidentes del Pase de Batalla / niveles.
  if (/^BR\.Season\d+.*(?:SingleLevel|SingleTier|BP\d+Levels|BattlePass|BattleBundle)/i.test(name)) {
    return true;
  }

  if (
    /^BRSeason\d+$/i.test(section) &&
    /(?:SingleLevel|SingleTier|BP\d+Levels|BattlePass|BattleBundle)/i.test(text)
  ) {
    return true;
  }

  /*
   * Quita solamente una oferta virtual "vacía":
   * - el nombre visible también es [VIRTUAL] / MtxCurrency
   * - no tiene imagen
   * - no tiene cosméticos incluidos
   *
   * Así no eliminamos ofertas normales cuyo devName interno contiene
   * [VIRTUAL] ... MtxCurrency.
   */
  const visibleLooksVirtual =
    /^\[VIRTUAL\]/i.test(name) ||
    (/MtxCurrency/i.test(name) && /for\s+\d+\s+MtxCurrency/i.test(name));

  if (visibleLooksVirtual && !hasImage && !hasIncludedCosmetics) {
    return true;
  }

  return false;
}

function addSourceItems(map, items) {
  for (const item of items || []) {
    if (!item?.id) continue;

    const existing = map.get(item.id);

    /*
     * Las fuentes se agregan en orden de prioridad.
     * Si ya existe, conservamos los datos de la fuente de mayor prioridad
     * y solo rellenamos huecos con la siguiente.
     */
    map.set(item.id, existing ? mergeCanonical(existing, item) : item);
  }
}

async function fetchJson(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs || 12000);

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        ...(options.headers || {}),
      },
      cache: "no-store",
      signal: controller.signal,
    });

    const text = await response.text();

    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }

    return {
      ok: response.ok,
      status: response.status,
      json,
      error: response.ok ? "" : `HTTP ${response.status}`,
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      json: null,
      error:
        error instanceof Error
          ? error.name === "AbortError"
            ? "Tiempo de espera agotado"
            : error.message
          : "Error desconocido",
    };
  } finally {
    clearTimeout(timeout);
  }
}

function mapLanguageForRoyal(lang) {
  if (lang === "es-419") return "es";
  return lang;
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const requestedLanguage = searchParams.get("lang") || "es-419";
    const debug = searchParams.get("debug") === "1";

    const allowedLanguages = ["es-419", "en"];
    const language = allowedLanguages.includes(requestedLanguage)
      ? requestedLanguage
      : "es-419";

    const royalApiKey = process.env.FORTNITE_API_KEY || "";
    const royalLanguage = mapLanguageForRoyal(language);

    /*
     * FUENTES:
     *
     * 1) api-fortnite.com (prioridad principal cuando existe API key)
     * 2) Fortnite-Datamining live mirror (sin clave; ayuda cuando /v2/shop tarda)
     * 3) fortnite-api.com en inglés
     * 4) fortnite-api.com localizado
     *
     * Todas se consultan en servidor. La API key nunca se envía al navegador.
     */
    const citoApiKey = process.env.CITO_API_KEY || "";

    const [
      royalResult,
      citoResult,
      mirrorResult,
      englishResult,
      localizedResult,
    ] = await Promise.all([
      royalApiKey
        ? fetchJson(
            `${ROYAL_BASE_URL}?lang=${encodeURIComponent(royalLanguage)}`,
            {
              headers: {
                "x-api-key": royalApiKey,
              },
            }
          )
        : Promise.resolve({
            ok: false,
            status: 0,
            json: null,
            error: "FORTNITE_API_KEY no configurada",
          }),

      fetchCitoShop(citoApiKey),

      fetchJson(`${LIVE_MIRROR_URL}?t=${Date.now()}`),

      fetchJson(`${FORTNITE_API_BASE_URL}?language=en`),

      fetchJson(
        `${FORTNITE_API_BASE_URL}?language=${encodeURIComponent(language)}`
      ),
    ]);

    const royalRaw = royalResult.ok
      ? extractRoyalArenaEntries(royalResult.json)
      : [];

    const mirrorRaw = mirrorResult.ok
      ? extractStructuredEntries(mirrorResult.json)
      : [];

    const englishRaw = englishResult.ok
      ? extractStructuredEntries(englishResult.json)
      : [];

    const localizedRaw = localizedResult.ok
      ? extractStructuredEntries(localizedResult.json)
      : [];

    let citoMatches = 0;
    let citoPriceMatches = 0;
    let citoSectionMatches = 0;

    const royalItems = royalRaw
      .map((entry, index) => {
        const item = normalizeRoyalArenaEntry(entry, index);

        if (citoResult.ok && citoResult.items.length) {
          const { match, score } = findBestCitoMatch(
            entry,
            citoResult.items
          );

          if (match) {
            citoMatches += 1;

            const beforePrice = Number(item?.price || 0);
            const beforeSection =
              item?.sectionLocalized ||
              item?.sectionEnglish ||
              "";

            enrichRoyalWithCito(item, entry, match);

            if (
              !isPlausibleVbucksPrice(beforePrice) &&
              isPlausibleVbucksPrice(item?.price)
            ) {
              citoPriceMatches += 1;
            }

            const afterSection =
              item?.sectionLocalized ||
              item?.sectionEnglish ||
              "";

            if (
              beforeSection &&
              afterSection &&
              beforeSection !== afterSection
            ) {
              citoSectionMatches += 1;
            }

            if (debug) {
              item.citoMatch = {
                score,
                section: match.section,
                finalPrice: match.finalPrice,
                regularPrice: match.regularPrice,
                names: match.items.map((entry) => entry.name),
              };
            }
          }
        }

        return item;
      })
      .filter((item) => item?.id && item?.nameLocalized);

    const mirrorItems = mirrorRaw
      .map((entry, index) =>
        normalizeStructuredEntry(entry, index, "Fortnite-Datamining live mirror")
      )
      .filter((item) => item?.id && item?.nameLocalized);

    const englishItems = englishRaw
      .map((entry, index) =>
        normalizeStructuredEntry(entry, index, "fortnite-api.com")
      )
      .filter((item) => item?.id && item?.nameLocalized);

    const localizedItems = localizedRaw
      .map((entry, index) =>
        normalizeStructuredEntry(entry, index, "fortnite-api.com localized")
      )
      .filter((item) => item?.id && item?.nameLocalized);

    /*
     * Índice localizado: si una oferta nueva también existe en la respuesta
     * localizada, usamos sus textos en español sin perder los datos frescos.
     */
    const localizedMap = new Map(localizedItems.map((item) => [item.id, item]));

    const mirrorLocalized = mirrorItems.map((item) =>
      localizeFromMatchingItem(item, localizedMap.get(item.id))
    );

    const englishLocalized = englishItems.map((item) =>
      localizeFromMatchingItem(item, localizedMap.get(item.id))
    );

    const royalLocalized = royalItems.map((item) =>
      localizeFromMatchingItem(item, localizedMap.get(item.id))
    );

    const merged = new Map();

    /*
     * ORDEN DE PRIORIDAD:
     * api-fortnite.com > live mirror > fortnite-api.com > localized fallback.
     */
    addSourceItems(merged, royalLocalized);
    addSourceItems(merged, mirrorLocalized);
    addSourceItems(merged, englishLocalized);
    addSourceItems(merged, localizedItems);

    const mergedItems = [...merged.values()].filter((item) => {
      if (!item?.id) return false;
      if (!item?.nameLocalized && !item?.nameEnglish) return false;
      return true;
    });

    const cleanedItems = mergedItems.filter(
      (item) => !isInternalOrVirtualOffer(item)
    );

    /*
     * Protección GKG:
     * si una futura variación del API hace que la limpieza elimine
     * accidentalmente toda la tienda, devolvemos las ofertas válidas
     * sin filtrar antes que mostrar una tienda vacía.
     */
    const items =
      cleanedItems.length > 0
        ? cleanedItems
        : mergedItems;

    /*
     * La sección del proveedor principal puede venir sin algunos campos
     * visuales. Si coincide por offerId con otra fuente, ya quedó enriquecida
     * durante el merge.
     */

    const sonicTerms = /sonic|shadow|knuckles|eggman|chao/i;
    const sonicMatches = items
      .filter((item) => {
        const haystack = [
          item.nameEnglish,
          item.nameLocalized,
          item.devName,
          ...toArray(item.includedItems).flatMap((included) => [
            included?.name,
            included?.nameLocalized,
            included?.description,
          ]),
        ]
          .filter(Boolean)
          .join(" ");

        return sonicTerms.test(haystack);
      })
      .map((item) => ({
        id: item.id,
        name: item.nameLocalized || item.nameEnglish,
        price: item.price,
        section: item.sectionLocalized || item.sectionEnglish,
        source: item.source,
        priceSource: item.priceSource || item.source,
      }));

    const sources = {
      citoApi: {
        enabled: Boolean(citoApiKey),
        ok: citoResult.ok,
        status: citoResult.status,
        rawEntries: citoResult.rawEntries.length,
        normalizedItems: citoResult.items.length,
        matches: citoMatches,
        priceMatches: citoPriceMatches,
        sectionMatches: citoSectionMatches,
        totalEntries:
          Number(citoResult.json?.data?.totalEntries || 0) || 0,
        totalItems:
          Number(citoResult.json?.data?.totalItems || 0) || 0,
        error: citoResult.error || "",
      },

      apiFortniteCom: {
        enabled: Boolean(royalApiKey),
        ok: royalResult.ok,
        status: royalResult.status,
        rawEntries: royalRaw.length,
        normalizedItems: royalItems.length,
        error: royalResult.error || "",
      },
      liveMirror: {
        ok: mirrorResult.ok,
        status: mirrorResult.status,
        rawEntries: mirrorRaw.length,
        normalizedItems: mirrorItems.length,
        error: mirrorResult.error || "",
      },
      fortniteApiEnglish: {
        ok: englishResult.ok,
        status: englishResult.status,
        rawEntries: englishRaw.length,
        normalizedItems: englishItems.length,
        error: englishResult.error || "",
      },
      fortniteApiLocalized: {
        ok: localizedResult.ok,
        status: localizedResult.status,
        rawEntries: localizedRaw.length,
        normalizedItems: localizedItems.length,
        error: localizedResult.error || "",
      },
    };

    return NextResponse.json(
      {
        ok: true,
        language,
        total: items.length,
        sourceMode: royalApiKey
          ? "api-fortnite.com + Cito price fallback + live mirror + fortnite-api.com"
          : "live mirror + fortnite-api.com",
        sources,
        sonicMatches,
        items,
        ...(debug
          ? {
              debug: {
                royalPayloadKeys:
                  royalResult.json && typeof royalResult.json === "object"
                    ? Object.keys(royalResult.json)
                    : [],
                mirrorPayloadKeys:
                  mirrorResult.json && typeof mirrorResult.json === "object"
                    ? Object.keys(mirrorResult.json)
                    : [],
                citoPayloadKeys:
                  citoResult.json && typeof citoResult.json === "object"
                    ? Object.keys(citoResult.json)
                    : [],
                citoDataKeys:
                  citoResult.json?.data &&
                  typeof citoResult.json.data === "object"
                    ? Object.keys(citoResult.json.data)
                    : [],
              },
            }
          : {}),
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("Error GKG /api/shop multifuente:", error);

    return NextResponse.json(
      {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "No se pudo cargar la tienda.",
        items: [],
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  }
}
