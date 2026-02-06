import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import Page from "@/lib/models/page";

/**
 * GET /api/pages
 * Returns all crawled pages with summary info (no HTML content).
 */
export async function GET() {
  try {
    await connectToDatabase();

    const pages = await Page.find(
      {},
      {
        url: 1,
        domain: 1,
        crawledAt: 1,
        statusCode: 1,
        error: 1,
        outgoingLinks: 1,
        incomingLinks: 1,
      }
    )
      .sort({ url: 1 })
      .lean();

    const summary = pages.map((page) => ({
      url: page.url,
      domain: page.domain,
      crawledAt: page.crawledAt,
      statusCode: page.statusCode,
      error: page.error,
      outgoingLinksCount: page.outgoingLinks?.length || 0,
      internalLinksCount:
        page.outgoingLinks?.filter((l) => l.type === "internal").length || 0,
      externalLinksCount:
        page.outgoingLinks?.filter((l) => l.type === "external").length || 0,
      incomingLinksCount: page.incomingLinks?.length || 0,
    }));

    return NextResponse.json(
      {
        totalPages: summary.length,
        pages: summary,
      },
      { status: 200 }
    );
  } catch (error) {
    const errorMsg =
      error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
