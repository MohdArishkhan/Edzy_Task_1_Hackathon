"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  FileText,
  ArrowDownToLine,
  ArrowUpFromLine,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface PageSummary {
  url: string;
  domain: string;
  crawledAt: string;
  statusCode: number | null;
  error: string | null;
  outgoingLinksCount: number;
  internalLinksCount: number;
  externalLinksCount: number;
  incomingLinksCount: number;
}

interface PagesData {
  totalPages: number;
  pages: PageSummary[];
}

export function PagesList({ refreshTrigger }: { refreshTrigger: number }) {
  const [data, setData] = useState<PagesData | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchPages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/pages");
      if (res.ok) {
        const result = await res.json();
        setData(result);
      }
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPages();
  }, [fetchPages, refreshTrigger]);

  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-card-foreground">
            <FileText className="h-5 w-5 text-primary" />
            Crawled Pages
            {data && (
              <Badge
                variant="secondary"
                className="bg-primary/15 text-primary border-primary/30 ml-1"
              >
                {data.totalPages}
              </Badge>
            )}
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={fetchPages}
            disabled={loading}
            className="text-muted-foreground hover:text-foreground"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
            />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading && !data ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        ) : !data || data.totalPages === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-muted-foreground">
              No pages crawled yet. Start a crawl to see results.
            </p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[600px] overflow-y-auto pr-1">
            {data.pages.map((page, i) => (
              <div
                key={i}
                className="rounded-lg bg-secondary border border-border p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-mono text-foreground truncate flex-1">
                    {page.url}
                  </p>
                  {page.statusCode && (
                    <Badge
                      variant="secondary"
                      className={`shrink-0 ${
                        page.statusCode >= 200 && page.statusCode < 300
                          ? "bg-primary/15 text-primary border-primary/30"
                          : "bg-destructive/15 text-destructive border-destructive/30"
                      }`}
                    >
                      {page.statusCode}
                    </Badge>
                  )}
                </div>

                <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <ArrowUpFromLine className="h-3 w-3" />
                    {page.outgoingLinksCount} out
                  </span>
                  <span className="flex items-center gap-1">
                    <ArrowDownToLine className="h-3 w-3" />
                    {page.incomingLinksCount} in
                  </span>
                  <span className="text-chart-2">
                    {page.internalLinksCount} internal
                  </span>
                  <span className="text-chart-3">
                    {page.externalLinksCount} external
                  </span>
                </div>

                {page.error && (
                  <p className="mt-1.5 text-xs text-destructive truncate">
                    Error: {page.error}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
