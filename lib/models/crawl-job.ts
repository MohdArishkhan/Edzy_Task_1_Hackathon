import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface ICrawlJob extends Document {
  sitemapUrl: string;
  status: "pending" | "in_progress" | "completed" | "failed";
  totalPages: number;
  crawledPages: number;
  failedPages: number;
  startedAt: Date;
  completedAt: Date | null;
  error: string | null;
}

const CrawlJobSchema = new Schema<ICrawlJob>(
  {
    sitemapUrl: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending", "in_progress", "completed", "failed"],
      default: "pending",
    },
    totalPages: { type: Number, default: 0 },
    crawledPages: { type: Number, default: 0 },
    failedPages: { type: Number, default: 0 },
    startedAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null },
    error: { type: String, default: null },
  },
  {
    timestamps: true,
  }
);

const CrawlJob: Model<ICrawlJob> =
  mongoose.models.CrawlJob ||
  mongoose.model<ICrawlJob>("CrawlJob", CrawlJobSchema);

export default CrawlJob;
