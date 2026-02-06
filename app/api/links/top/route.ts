import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import Page from "@/lib/models/page";

/**
 * POST /api/links/top
 * Given n, returns the top n most linked-to pages
 * (pages with the highest number of incoming links).
 * Body: { n: number }
 */
export async function POST(request: Request) {
  try {
    await connectToDatabase();

    const body = await request.json();
    const { n } = body;

    if (!n || typeof n !== "number" || n < 1 || !Number.isInteger(n)) {
      return NextResponse.json(
        { error: "n is required and must be a positive integer" },
        { status: 400 }
      );
    }

    // Use aggregation pipeline to compute incoming link counts
    // by checking how many pages have outgoing links pointing to each URL
    const results = await Page.aggregate([
      { $unwind: "$outgoingLinks" },
      {
        $group: {
          _id: "$outgoingLinks.url",
          incomingLinkCount: { $sum: 1 },
          linkedFrom: {
            $push: {
              sourceUrl: "$url",
              anchorText: "$outgoingLinks.anchorText",
              linkType: "$outgoingLinks.type",
            },
          },
        },
      },
      { $sort: { incomingLinkCount: -1 } },
      { $limit: n },
      {
        $project: {
          url: "$_id",
          incomingLinkCount: 1,
          linkedFrom: 1,
          _id: 0,
        },
      },
    ]);

    return NextResponse.json(
      {
        topN: n,
        totalResults: results.length,
        pages: results,
      },
      { status: 200 }
    );
  } catch (error) {
    const errorMsg =
      error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: errorMsg }, { status: 500 });
  }
}
