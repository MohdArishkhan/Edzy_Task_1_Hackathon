"use client";

import { useState } from "react";
import { CrawlStarter } from "@/components/crawler/crawl-starter";
import { LinkQuery } from "@/components/crawler/link-query";
import { TopPages } from "@/components/crawler/top-pages";
import { PagesList } from "@/components/crawler/pages-list";
import { Globe, Link, Trophy, FileText } from "lucide-react";

const tabs = [
  { id: "crawl", label: "Crawl", icon: Globe },
  { id: "links", label: "Link Query", icon: Link },
  { id: "top", label: "Top Pages", icon: Trophy },
  { id: "pages", label: "All Pages", icon: FileText },
] as const;

type TabId = (typeof tabs)[number]["id"];

export default function Page() {
  const [activeTab, setActiveTab] = useState<TabId>("crawl");
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleCrawlComplete = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto max-w-5xl px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/15">
              <Globe className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-foreground tracking-tight">
                Edzy Sitemap Crawler
              </h1>
              <p className="text-xs text-muted-foreground">
                Crawl, analyze, and explore in-linking and out-linking across
                your sitemap
              </p>
            </div>
          </div>
        </div>
      </header>

      <nav className="border-b border-border bg-card">
        <div className="mx-auto max-w-5xl px-4">
          <div className="flex gap-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? "border-primary text-primary"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <div className="space-y-6">
          {activeTab === "crawl" && (
            <>
              <CrawlStarter onCrawlComplete={handleCrawlComplete} />
              <div className="rounded-lg border border-border bg-card p-5">
                <h3 className="text-sm font-semibold text-foreground mb-3">
                  API Endpoints
                </h3>
                <div className="space-y-3">
                  <div className="rounded-md bg-secondary p-3 border border-border">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-chart-2/15 text-chart-2">
                        POST
                      </span>
                      <code className="text-sm font-mono text-foreground">
                        /api/crawl
                      </code>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Start a new crawl job. Body: {'{ "sitemapUrl": "https://www.edzy.ai/sitemap.xml" }'}
                    </p>
                  </div>
                  <div className="rounded-md bg-secondary p-3 border border-border">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-chart-2/15 text-chart-2">
                        POST
                      </span>
                      <code className="text-sm font-mono text-foreground">
                        /api/links/incoming
                      </code>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Get all pages linking TO a given URL. Body: {'{ "url": "https://..." }'}
                    </p>
                  </div>
                  <div className="rounded-md bg-secondary p-3 border border-border">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-chart-2/15 text-chart-2">
                        POST
                      </span>
                      <code className="text-sm font-mono text-foreground">
                        /api/links/outgoing
                      </code>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Get all outgoing links FROM a given URL (internal + external). Body: {'{ "url": "https://..." }'}
                    </p>
                  </div>
                  <div className="rounded-md bg-secondary p-3 border border-border">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-chart-2/15 text-chart-2">
                        POST
                      </span>
                      <code className="text-sm font-mono text-foreground">
                        /api/links/top
                      </code>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Get top N most linked-to pages. Body: {'{ "n": 10 }'}
                    </p>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === "links" && <LinkQuery />}
          {activeTab === "top" && <TopPages />}
          {activeTab === "pages" && (
            <PagesList refreshTrigger={refreshTrigger} />
          )}
        </div>
      </main>
    </div>
  );
}
