"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Loader2,
  ArrowDownToLine,
  ArrowUpFromLine,
  ExternalLink,
  Link as LinkIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface IncomingLink {
  sourceUrl: string;
  anchorText: string;
}

interface OutgoingLink {
  url: string;
  anchorText: string;
  type: "internal" | "external";
}

interface IncomingResult {
  url: string;
  totalIncomingLinks: number;
  incomingLinks: IncomingLink[];
}

interface OutgoingResult {
  url: string;
  totalOutgoingLinks: number;
  internalLinks: { count: number; links: OutgoingLink[] };
  externalLinks: { count: number; links: OutgoingLink[] };
}

export function LinkQuery() {
  const [url, setUrl] = useState("");
  const [activeTab, setActiveTab] = useState<"incoming" | "outgoing">(
    "incoming"
  );
  const [loading, setLoading] = useState(false);
  const [incomingResult, setIncomingResult] = useState<IncomingResult | null>(
    null
  );
  const [outgoingResult, setOutgoingResult] = useState<OutgoingResult | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  const queryLinks = async () => {
    if (!url) return;
    setLoading(true);
    setError(null);

    try {
      const endpoint =
        activeTab === "incoming"
          ? "/api/links/incoming"
          : "/api/links/outgoing";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Request failed");
        return;
      }

      if (activeTab === "incoming") {
        setIncomingResult(data);
        setOutgoingResult(null);
      } else {
        setOutgoingResult(data);
        setIncomingResult(null);
      }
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
          <LinkIcon className="h-5 w-5 text-primary" />
          Query Page Links
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setActiveTab("incoming")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              activeTab === "incoming"
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-muted-foreground hover:text-foreground"
            }`}
          >
            <ArrowDownToLine className="h-3.5 w-3.5" />
            Incoming
          </button>
          <button
            onClick={() => setActiveTab("outgoing")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
              activeTab === "outgoing"
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-muted-foreground hover:text-foreground"
            }`}
          >
            <ArrowUpFromLine className="h-3.5 w-3.5" />
            Outgoing
          </button>
        </div>

        <div className="flex gap-3">
          <Input
            placeholder="https://www.edzy.ai/some-page"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="flex-1 bg-secondary border-border text-foreground placeholder:text-muted-foreground font-mono text-sm"
          />
          <Button
            onClick={queryLinks}
            disabled={loading || !url}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Query"
            )}
          </Button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg bg-destructive/10 border border-destructive/30 p-3 text-destructive text-sm">
            {error}
          </div>
        )}

        {incomingResult && (
          <div className="mt-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Pages linking to this URL
              </p>
              <Badge
                variant="secondary"
                className="bg-primary/15 text-primary border-primary/30"
              >
                {incomingResult.totalIncomingLinks} incoming
              </Badge>
            </div>
            <div className="max-h-80 overflow-y-auto space-y-1.5 pr-1">
              {incomingResult.incomingLinks.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  No incoming links found
                </p>
              ) : (
                incomingResult.incomingLinks.map((link, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2 rounded-md bg-secondary p-2.5 border border-border"
                  >
                    <ArrowDownToLine className="h-3.5 w-3.5 mt-0.5 text-primary shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-mono text-foreground truncate">
                        {link.sourceUrl}
                      </p>
                      {link.anchorText && (
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                          Anchor: {'"'}
                          {link.anchorText}
                          {'"'}
                        </p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {outgoingResult && (
          <div className="mt-4 space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge
                variant="secondary"
                className="bg-primary/15 text-primary border-primary/30"
              >
                {outgoingResult.totalOutgoingLinks} total
              </Badge>
              <Badge
                variant="secondary"
                className="bg-chart-2/15 text-chart-2 border-chart-2/30"
              >
                {outgoingResult.internalLinks.count} internal
              </Badge>
              <Badge
                variant="secondary"
                className="bg-chart-3/15 text-chart-3 border-chart-3/30"
              >
                {outgoingResult.externalLinks.count} external
              </Badge>
            </div>

            {outgoingResult.internalLinks.links.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                  Internal Links
                </p>
                <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                  {outgoingResult.internalLinks.links.map((link, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 rounded-md bg-secondary p-2.5 border border-border"
                    >
                      <LinkIcon className="h-3.5 w-3.5 mt-0.5 text-chart-2 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-mono text-foreground truncate">
                          {link.url}
                        </p>
                        {link.anchorText && (
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">
                            {link.anchorText}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {outgoingResult.externalLinks.links.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                  External Links
                </p>
                <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                  {outgoingResult.externalLinks.links.map((link, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 rounded-md bg-secondary p-2.5 border border-border"
                    >
                      <ExternalLink className="h-3.5 w-3.5 mt-0.5 text-chart-3 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-mono text-foreground truncate">
                          {link.url}
                        </p>
                        {link.anchorText && (
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">
                            {link.anchorText}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
