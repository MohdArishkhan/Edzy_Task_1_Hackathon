import axios from "axios";
import * as cheerio from "cheerio";
import { parseStringPromise } from "xml2js";
import { connectToDatabase } from "@/lib/mongodb";
import Page, { type ILink } from "@/lib/models/page";
import CrawlJob from "@/lib/models/crawl-job";

/**
 * Parses a sitemap XML and extracts all page URLs.
 */
export async function parseSitemap(sitemapUrl: string): Promise<string[]> {
  const response = await axios.get(sitemapUrl, {
    timeout: 30000,
    headers: {
      "User-Agent": "EdzyBot/1.0 (Sitemap Crawler)",
    },
  });

  const result = await parseStringPromise(response.data, {
    explicitArray: false,
    trim: true,
  });

  const urls: string[] = [];

  // Handle sitemap index (contains other sitemaps)
  if (result.sitemapindex?.sitemap) {
    const sitemaps = Array.isArray(result.sitemapindex.sitemap)
      ? result.sitemapindex.sitemap
      : [result.sitemapindex.sitemap];

    for (const sitemap of sitemaps) {
      const nestedUrls = await parseSitemap(sitemap.loc);
      urls.push(...nestedUrls);
    }
  }

  // Handle standard URL set
  if (result.urlset?.url) {
    const urlEntries = Array.isArray(result.urlset.url)
      ? result.urlset.url
      : [result.urlset.url];

    for (const entry of urlEntries) {
      if (entry.loc) {
        urls.push(entry.loc);
      }
    }
  }

  return urls;
}

/**
 * Extracts the domain from a URL.
 */
function getDomain(url: string): string {
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.hostname;
  } catch {
    return "";
  }
}

/**
 * Normalizes a URL by removing trailing slashes, fragments, etc.
 */
function normalizeUrl(url: string, baseUrl: string): string | null {
  try {
    const resolved = new URL(url, baseUrl);
    // Remove fragment
    resolved.hash = "";
    // Remove trailing slash for consistency (unless it's the root)
    let normalized = resolved.href;
    if (normalized.endsWith("/") && resolved.pathname !== "/") {
      normalized = normalized.slice(0, -1);
    }
    return normalized;
  } catch {
    return null;
  }
}

/**
 * Crawls a single page: fetches HTML, extracts hyperlinks, classifies them.
 */
export async function crawlPage(
  pageUrl: string,
  sitemapDomain: string
): Promise<{
  html: string;
  links: ILink[];
  statusCode: number;
}> {
  const response = await axios.get(pageUrl, {
    timeout: 30000,
    headers: {
      "User-Agent": "EdzyBot/1.0 (Sitemap Crawler)",
      Accept: "text/html,application/xhtml+xml",
    },
    maxRedirects: 5,
    validateStatus: (status) => status < 500,
  });

  const html: string = response.data;
  const statusCode: number = response.status;
  const $ = cheerio.load(html);
  const links: ILink[] = [];
  const seenUrls = new Set<string>();

  $("a[href]").each((_, element) => {
    const href = $(element).attr("href");
    if (!href) return;

    // Skip mailto, tel, javascript links
    if (
      href.startsWith("mailto:") ||
      href.startsWith("tel:") ||
      href.startsWith("javascript:")
    ) {
      return;
    }

    const normalizedUrl = normalizeUrl(href, pageUrl);
    if (!normalizedUrl) return;

    // Deduplicate
    if (seenUrls.has(normalizedUrl)) return;
    seenUrls.add(normalizedUrl);

    const anchorText = $(element).text().trim();
    const linkDomain = getDomain(normalizedUrl);
    const type = linkDomain === sitemapDomain ? "internal" : "external";

    links.push({
      url: normalizedUrl,
      anchorText,
      type,
    });
  });

  return { html, links, statusCode };
}

/**
 * Main crawl orchestrator: parses sitemap, crawls all pages,
 * stores results, and computes incoming links.
 */
export async function runCrawlJob(sitemapUrl: string): Promise<string> {
  await connectToDatabase();

  // Create a crawl job record
  const job = await CrawlJob.create({
    sitemapUrl,
    status: "in_progress",
    startedAt: new Date(),
  });

  try {
    // Step 1: Parse the sitemap to get all URLs
    const urls = await parseSitemap(sitemapUrl);
    const uniqueUrls = [...new Set(urls)];

    job.totalPages = uniqueUrls.length;
    await job.save();

    const sitemapDomain = getDomain(sitemapUrl);

    // Step 2: Crawl each page and store outgoing links
    for (const url of uniqueUrls) {
      try {
        const { html, links, statusCode } = await crawlPage(url, sitemapDomain);

        await Page.findOneAndUpdate(
          { url },
          {
            url,
            domain: getDomain(url),
            html,
            outgoingLinks: links,
            crawledAt: new Date(),
            statusCode,
            error: null,
          },
          { upsert: true, new: true }
        );

        job.crawledPages += 1;
        await job.save();
      } catch (error) {
        const errorMsg =
          error instanceof Error ? error.message : "Unknown crawl error";

        await Page.findOneAndUpdate(
          { url },
          {
            url,
            domain: getDomain(url),
            html: "",
            outgoingLinks: [],
            crawledAt: new Date(),
            statusCode: null,
            error: errorMsg,
          },
          { upsert: true, new: true }
        );

        job.failedPages += 1;
        await job.save();
      }
    }

    // Step 3: Compute incoming links for all pages in the sitemap
    // For each page, check all other pages' outgoing links
    await computeIncomingLinks();

    job.status = "completed";
    job.completedAt = new Date();
    await job.save();

    return job._id as string;
  } catch (error) {
    const errorMsg =
      error instanceof Error ? error.message : "Unknown job error";
    job.status = "failed";
    job.error = errorMsg;
    job.completedAt = new Date();
    await job.save();

    throw error;
  }
}

/**
 * Computes incoming links for all pages by analyzing outgoing links.
 * For each page A that links to page B, we add an incoming link record to B.
 */
async function computeIncomingLinks(): Promise<void> {
  // Clear all existing incoming links
  await Page.updateMany({}, { $set: { incomingLinks: [] } });

  // Get all crawled pages
  const allPages = await Page.find({}, { url: 1, outgoingLinks: 1 }).lean();

  // Build a map: targetUrl -> [{ sourceUrl, anchorText }]
  const incomingMap = new Map<
    string,
    { sourceUrl: string; anchorText: string }[]
  >();

  for (const page of allPages) {
    for (const link of page.outgoingLinks) {
      if (!incomingMap.has(link.url)) {
        incomingMap.set(link.url, []);
      }
      incomingMap.get(link.url)!.push({
        sourceUrl: page.url,
        anchorText: link.anchorText,
      });
    }
  }

  // Batch update incoming links for pages that exist in our DB
  const bulkOps = [];
  for (const [targetUrl, sources] of incomingMap) {
    bulkOps.push({
      updateOne: {
        filter: { url: targetUrl },
        update: { $set: { incomingLinks: sources } },
      },
    });
  }

  if (bulkOps.length > 0) {
    // Process in chunks to avoid overwhelming MongoDB
    const chunkSize = 100;
    for (let i = 0; i < bulkOps.length; i += chunkSize) {
      const chunk = bulkOps.slice(i, i + chunkSize);
      await Page.bulkWrite(chunk);
    }
  }
}
