import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import Page from "@/lib/models/page";

/**
 * POST /api/links/incoming
 * Given a URL, returns all pages that link TO this page.
 * Body: { url: string }
 */
export async function POST(request: Request) {
  try {
    await connectToDatabase();

    const body = await request.json();
    const { url } = body;

    if (!url || typeof url !== "string") {
      return NextResponse.json(
        { error: "url is required and must be a string" },
        { status: 400 }
      );
    }

    // Normalize the URL
    let normalizedUrl: string;
    try {
      const parsed = new URL(url);
      parsed.hash = "";
      normalizedUrl = parsed.href;
      if (normalizedUrl.endsWith("/") && parsed.pathname !== "/") {
        normalizedUrl = normalizedUrl.slice(0, -1);
      }
    } catch {
      return NextResponse.json(
        { error: "Invalid URL format" },
        { status: 400 }
      );
    }

    // Find the target page
    const targetPage = await Page.findOne({ url: normalizedUrl }).lean();

    if (!targetPage) {
      // Even if the page isn't in our DB, check if any pages link to it
      const pagesLinkingToUrl = await Page.find(
        { "outgoingLinks.url": normalizedUrl },
        { url: 1, outgoingLinks: 1 }
      ).lean();

      const incomingLinks = pagesLinkingToUrl.map((page) => {
        const matchingLink = page.outgoingLinks.find(
          (l) => l.url === normalizedUrl
        );
        return {
          sourceUrl: page.url,
          anchorText: matchingLink?.anchorText || "",
        };
      });

      return NextResponse.json(
        {
          url: normalizedUrl,
          totalIncomingLinks: incomingLinks.length,
          incomingLinks,
          note: "Page not found in sitemap, but checked outgoing links of crawled pages",
        },
        { status: 200 }
      );
    }

    // Return incoming links stored on the page + cross-verify from outgoing links
    const pagesLinkingToUrl = await Page.find(
      { "outgoingLinks.url": normalizedUrl },
      { url: 1, outgoingLinks: 1 }
    ).lean();

    const incomingLinks = pagesLinkingToUrl.map((page) => {
      const matchingLink = page.outgoingLinks.find(
        (l) => l.url === normalizedUrl
      );
      return {
        sourceUrl: page.url,
        anchorText: matchingLink?.anchorText || "",
      };
    });

    return NextResponse.json(
      {
        url: normalizedUrl,
        totalIncomingLinks: incomingLinks.length,
        incomingLinks,
      },
      { status: 200 }
    );
  } catch (error) {
    const errorMsg =
      error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
