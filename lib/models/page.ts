//schema for the sitemap crawler ..
import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface ILink {
  url: string;
  anchorText: string;
  type: "internal" | "external";
}

export interface IPage extends Document {
  url: string;
  domain: string;
  html: string;
  outgoingLinks: ILink[];
  incomingLinks: { sourceUrl: string; anchorText: string }[];
  crawledAt: Date;
  statusCode: number | null;
  error: string | null;
}

const LinkSchema = new Schema<ILink>(
  {
    url: { type: String, required: true },
    anchorText: { type: String, default: "" },
    type: { type: String, enum: ["internal", "external"], required: true },
  },
  { _id: false }
);

const IncomingLinkSchema = new Schema(
  {
    sourceUrl: { type: String, required: true },
    anchorText: { type: String, default: "" },
  },
  { _id: false }
);

const PageSchema = new Schema<IPage>(
  {
    url: { type: String, required: true, unique: true, index: true },
    domain: { type: String, required: true, index: true },
    html: { type: String, default: "" },
    outgoingLinks: { type: [LinkSchema], default: [] },
    incomingLinks: { type: [IncomingLinkSchema], default: [] },
    crawledAt: { type: Date, default: Date.now },
    statusCode: { type: Number, default: null },
    error: { type: String, default: null },
  },
  {
    timestamps: true,
  }
);

// Index for efficient querying of incoming links
PageSchema.index({ "outgoingLinks.url": 1 });
PageSchema.index({ "incomingLinks.sourceUrl": 1 });

const Page: Model<IPage> =
  mongoose.models.Page || mongoose.model<IPage>("Page", PageSchema);

export default Page;
