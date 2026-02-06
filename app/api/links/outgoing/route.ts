import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import Page from "@/lib/models/page";

/**
 * POST /api/links/outgoing
 * Given a URL, returns all outgoing links from that page.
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

    const page = await Page.findOne(
      { url: normalizedUrl },
      { url: 1, outgoingLinks: 1, crawledAt: 1, statusCode: 1 }
    ).lean();

    if (!page) {
      return NextResponse.json(
        { error: `Page not found in database: ${normalizedUrl}` },
        { status: 404 }
      );
    }

    const internalLinks = page.outgoingLinks.filter(
      (l) => l.type === "internal"
    );
    const externalLinks = page.outgoingLinks.filter(
      (l) => l.type === "external"
    );

    return NextResponse.json(
      {
        url: normalizedUrl,
        crawledAt: page.crawledAt,
        statusCode: page.statusCode,
        totalOutgoingLinks: page.outgoingLinks.length,
        internalLinks: {
          count: internalLinks.length,
          links: internalLinks,
        },
        externalLinks: {
          count: externalLinks.length,
          links: externalLinks,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    const errorMsg =
      error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
