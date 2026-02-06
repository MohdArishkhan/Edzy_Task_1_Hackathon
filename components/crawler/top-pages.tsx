"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Trophy, ArrowDownToLine } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface TopPage {
  url: string;
  incomingLinkCount: number;
  linkedFrom: {
    sourceUrl: string;
    anchorText: string;
    linkType: string;
  }[];
}

interface TopResult {
  topN: number;
  totalResults: number;
  pages: TopPage[];
}

export function TopPages() {
  const [n, setN] = useState("10");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<TopResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expandedPage, setExpandedPage] = useState<string | null>(null);

  const queryTopPages = async () => {
    const num = parseInt(n);
    if (isNaN(num) || num < 1) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/links/top", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ n: num }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Request failed");
        return;
      }

      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-border bg-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-card-foreground">
          <Trophy className="h-5 w-5 text-primary" />
          Top Linked Pages
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex gap-3">
          <Input
            type="number"
            min="1"
            placeholder="Number of top pages"
            value={n}
            onChange={(e) => setN(e.target.value)}
            className="w-40 bg-secondary border-border text-foreground placeholder:text-muted-foreground font-mono text-sm"
          />
          <Button
            onClick={queryTopPages}
            disabled={loading || !n}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Get Top Pages"
            )}
          </Button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg bg-destructive/10 border border-destructive/30 p-3 text-destructive text-sm">
            {error}
          </div>
        )}

        {result && (
          <div className="mt-4 space-y-2">
            <p className="text-sm text-muted-foreground">
              Showing top {result.totalResults} most linked-to pages
            </p>
            <div className="max-h-[500px] overflow-y-auto space-y-2 pr-1">
              {result.pages.map((page, i) => (
                <div
                  key={i}
                  className="rounded-lg bg-secondary border border-border overflow-hidden"
                >
                  <button
                    onClick={() =>
                      setExpandedPage(
                        expandedPage === page.url ? null : page.url
                      )
                    }
                    className="w-full flex items-center gap-3 p-3 text-left hover:bg-muted/50 transition-colors"
                  >
                    <span className="flex items-center justify-center h-7 w-7 rounded-md bg-primary/15 text-primary text-xs font-bold shrink-0">
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-mono text-foreground truncate">
                        {page.url}
                      </p>
                    </div>
                    <Badge
                      variant="secondary"
                      className="bg-primary/15 text-primary border-primary/30 shrink-0"
                    >
                      {page.incomingLinkCount} links
                    </Badge>
                  </button>

                  {expandedPage === page.url && (
                    <div className="border-t border-border p-3 space-y-1.5">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                        Linked from:
                      </p>
                      {page.linkedFrom.slice(0, 20).map((source, j) => (
                        <div key={j} className="flex items-start gap-2">
                          <ArrowDownToLine className="h-3 w-3 mt-0.5 text-primary shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-mono text-foreground truncate">
                              {source.sourceUrl}
                            </p>
                            {source.anchorText && (
                              <p className="text-xs text-muted-foreground truncate">
                                {source.anchorText}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                      {page.linkedFrom.length > 20 && (
                        <p className="text-xs text-muted-foreground">
                          ...and {page.linkedFrom.length - 20} more
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
