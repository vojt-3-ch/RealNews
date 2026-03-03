import Parser from "rss-parser";
import crypto from "crypto";

export type RssSource = {
  id: string;
  name: string;
  url: string;
};

export type NormalizedRssItem = {
  sourceId: string;
  sourceName: string;
  title: string;
  description?: string;
  link: string;
  pubDate?: Date;
  enclosureUrl?: string;
  guidOrLinkHash: string;
};

const parser = new Parser({
  customFields: {
    item: [["media:content", "mediaContent"], ["media:thumbnail", "mediaThumb"]]
  }
});

type ParsedItem = {
  title?: string;
  link?: string;
  guid?: string;
  id?: string;
  isoDate?: string;
  pubDate?: string;
  contentSnippet?: string;
  content?: string;
  summary?: string;
  enclosure?: { url?: string };
  mediaContent?: { $?: { url?: string } };
  mediaThumb?: { $?: { url?: string } };
};

export const RSS_SOURCES: RssSource[] = [
  { id: "idnes", name: "iDNES", url: "https://www.idnes.cz/rss" },
  { id: "seznamzpravy", name: "Seznam Zprávy", url: "https://www.seznamzpravy.cz/rss" },
  { id: "novinky", name: "Novinky.cz", url: "https://www.novinky.cz/rss" },
  { id: "cnn", name: "CNN", url: "https://edition.cnn.com/services/rss" },
  { id: "bbc", name: "BBC News", url: "https://feeds.bbci.co.uk/news/rss.xml" },
  {
    id: "reuters",
    name: "Reuters",
    url: "https://www.reuters.com/arc/outboundfeeds/newsroom/?outputType=xml"
  }
];

function sha256Hex(input: string) {
  return crypto.createHash("sha256").update(input).digest("hex");
}

function pickEnclosureUrl(item: ParsedItem): string | undefined {
  const enclosure = item.enclosure?.url;
  if (enclosure) return enclosure;

  // Some feeds put media content/thumbnail differently.
  const mediaContentUrl = item.mediaContent?.$?.url;
  if (mediaContentUrl) return mediaContentUrl;

  const mediaThumbUrl = item.mediaThumb?.$?.url;
  if (mediaThumbUrl) return mediaThumbUrl;

  return undefined;
}

export async function fetchAndParseRss(source: RssSource) {
  const res = await fetch(source.url, {
    headers: {
      "user-agent":
        "TheOnlyRealNewsBot/1.0 (+https://example.invalid; satirical app)"
    },
    cache: "no-store"
  });

  if (!res.ok) {
    throw new Error(`RSS fetch failed for ${source.id}: ${res.status}`);
  }

  const xml = await res.text();
  const feed = await parser.parseString(xml);

  const rawItems = (feed.items ?? []) as unknown[];

  const items: NormalizedRssItem[] = rawItems
    .map((it) => it as ParsedItem)
    .filter((it) => typeof it.link === "string" && it.link.length > 0)
    .map((it) => {
      const guidRaw =
        (typeof it.guid === "string" && it.guid) ||
        (typeof it.id === "string" && it.id) ||
        it.link!;
      const guidOrLinkHash = sha256Hex(`${source.id}:${guidRaw}`);

      const pubDate = it.isoDate
        ? new Date(it.isoDate)
        : it.pubDate
          ? new Date(it.pubDate)
          : undefined;

      return {
        sourceId: source.id,
        sourceName: source.name,
        title: it.title ?? "",
        description:
          it.contentSnippet ??
          it.content ??
          it.summary,
        link: it.link!,
        pubDate: pubDate && !Number.isNaN(pubDate.getTime()) ? pubDate : undefined,
        enclosureUrl: pickEnclosureUrl(it),
        guidOrLinkHash
      };
    })
    .filter((it) => it.title.trim().length > 0);

  return { title: feed.title ?? source.name, items };
}

