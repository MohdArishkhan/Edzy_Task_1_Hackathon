import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { runCrawlJob } from "@/lib/services/crawler";
import CrawlJob from "@/lib/models/crawl-job";

/**
 * POST /api/crawl
 * Starts a new crawl job for a given sitemap URL.
 * Body: { sitemapUrl: string }
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { sitemapUrl } = body;

    if (!sitemapUrl || typeof sitemapUrl !== "string") {
      return NextResponse.json(
        { error: "sitemapUrl is required and must be a string" },
        { status: 400 }
      );
    }

    // Validate URL format
    try {
      new URL(sitemapUrl);
    } catch {
      return NextResponse.json(
        { error: "Invalid URL format for sitemapUrl" },
        { status: 400 }
      );
    }

    // Run the crawl job (this is synchronous in the request for simplicity)
    const jobId = await runCrawlJob(sitemapUrl);

    return NextResponse.json(
      {
        success: true,
        message: "Crawl completed successfully",
        jobId,
      },
      { status: 200 }
    );
  } catch (error) {
    const errorMsg =
      error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}

/**
 * GET /api/crawl
 * Returns the status of the latest crawl job.
 */
export async function GET() {
  try {
    await connectToDatabase();

    const latestJob = await CrawlJob.findOne()
      .sort({ createdAt: -1 })
      .lean();

    if (!latestJob) {
      return NextResponse.json(
        { message: "No crawl jobs found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ job: latestJob }, { status: 200 });
  } catch (error) {
    const errorMsg =
      error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
