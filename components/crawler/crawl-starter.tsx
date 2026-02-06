"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Globe, CheckCircle2, XCircle } from "lucide-react";

interface CrawlResult {
  success?: boolean;
  message?: string;
  error?: string;
  jobId?: string;
}

export function CrawlStarter({
  onCrawlComplete,
}: {
  onCrawlComplete: () => void;
}) {
  const [sitemapUrl, setSitemapUrl] = useState(
    "https://www.edzy.ai/sitemap.xml"
  );
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CrawlResult | null>(null);

  const startCrawl = async () => {
    setLoading(true);
    setResult(null);

    try {
      const res = await fetch("/api/crawl", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sitemapUrl }),
      });

      const data = await res.json();
      setResult(data);

      if (data.success) {
        onCrawlComplete();
      }
    } catch (err) {
      setResult({
        error: err instanceof Error ? err.message : "Failed to start crawl",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-card-foreground">
          <Globe className="h-5 w-5 text-primary" />
          Start Sitemap Crawl
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex gap-3">
          <Input
            placeholder="https://www.edzy.ai/sitemap.xml"
            value={sitemapUrl}
            onChange={(e) => setSitemapUrl(e.target.value)}
            className="flex-1 bg-secondary border-border text-foreground placeholder:text-muted-foreground font-mono text-sm"
            disabled={loading}
          />
          <Button
            onClick={startCrawl}
            disabled={loading || !sitemapUrl}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Crawling...
              </>
            ) : (
              "Start Crawl"
            )}
          </Button>
        </div>

        {loading && (
          <div className="mt-4 rounded-lg bg-secondary p-4 border border-border">
            <div className="flex items-center gap-2 text-muted-foreground text-sm">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              <span>
                Crawling sitemap... This may take a minute. Fetching pages,
                extracting links, and computing incoming references.
              </span>
            </div>
          </div>
        )}

        {result && !loading && (
          <div
            className={`mt-4 rounded-lg p-4 border ${
              result.success
                ? "bg-primary/10 border-primary/30 text-primary"
                : "bg-destructive/10 border-destructive/30 text-destructive"
            }`}
          >
            <div className="flex items-center gap-2 text-sm">
              {result.success ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              <span>{result.message || result.error}</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
