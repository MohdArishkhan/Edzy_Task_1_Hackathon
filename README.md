# Task 1 – Sitemap Crawler


A Next.js web application that crawls websites via XML sitemaps, analyzes internal and external links, and provides insights into page relationships and link structure.

## Features

- **Sitemap Crawling**: Parse XML sitemaps and recursively crawl all discovered pages
- **Link Analysis**: Extract and categorize incoming/outgoing links for each page
- **Top Pages**: View pages ranked by the number of incoming internal links
- **Link Queries**: Find all incoming or outgoing links for specific URLs
- **Persistent Storage**: All crawl data stored in MongoDB for later analysis

## Tech Stack

- **Framework**: Next.js 16 with React 19
- **Language**: TypeScript
- **Database**: MongoDB (via Mongoose)
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI primitives
- **Crawling**: Axios, Cheerio, xml2js

## Prerequisites

- Node.js 18+ 
- MongoDB database
- pnpm (or npm/yarn)

## Installation

1. Clone the repository
```bash
git clone <repository-url>
cd TasK_1_new
```

2. Install dependencies
```bash
pnpm install
```

3. Configure environment variables

Create a `.env` file in the root directory:
```env
MONGODB_URI=mongodb+srv://your-connection-string
```

4. Run the development server
```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

### 1. Crawl a Sitemap
- Navigate to the "Crawl" tab
- Enter a sitemap URL (e.g., `https://example.com/sitemap.xml`)
- Click "Start Crawl" to begin the process
- The crawler will fetch all pages and extract links

### 2. Query Links
- Use the "Link Query" tab to search for specific URLs
- View incoming links (who links to this page)
- View outgoing links (where this page links to)

### 3. View Top Pages
- The "Top Pages" tab displays pages ranked by incoming internal links
- Identify the most referenced pages in your crawled domain

### 4. Browse All Pages
- The "All Pages" tab lists all crawled pages
- View metadata including crawl status and link counts

## Project Structure

```
├── app/
│   ├── api/          # API routes for crawling and querying
│   ├── layout.tsx    # Root layout with theme provider
│   └── page.tsx      # Main application page
├── components/
│   ├── crawler/      # Crawler-related components
│   └── ui/           # Reusable UI components (Radix)
├── lib/
│   ├── models/       # Mongoose schemas (Page, CrawlJob)
│   ├── services/     # Crawler service logic
│   ├── mongodb.ts    # Database connection
│   └── utils.ts      # Utility functions
├── Bruno_Api/
│   ├── bruno.json    # Bruno API client configuration
│   ├── get all pages.bru          # Collection for retrieving all pages
│   ├── Get Top Pages.bru          # Collection for getting top pages by links
│   ├── Incoming links.bru         # Collection for querying incoming links
│   └── Outgoing links.bru         # Collection for querying outgoing links
└── .env              # Environment configuration
```

## API Endpoints

### 1. POST /api/crawl - Start a New Crawl Job
Initiates a sitemap crawl for a given website.

**Request:**
```bash
curl -X POST http://localhost:3000/api/crawl \
  -H "Content-Type: application/json" \
  -d '{
    "sitemapUrl": "https://example.com/sitemap.xml"
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "Crawl completed successfully",
  "jobId": "67a8f3c2d9e4b1a2c3d4e5f6"
}
```

---

### 2. GET /api/pages - Retrieve All Crawled Pages
Fetches all crawled pages with metadata and link counts.

**Request:**
```bash
curl -X GET http://localhost:3000/api/pages
```

**Response:**
```json
{
  "totalPages": 42,
  "pages": [
    {
      "url": "https://example.com/",
      "domain": "example.com",
      "crawledAt": "2026-02-06T10:30:00Z",
      "statusCode": 200,
      "error": null,
      "outgoingLinksCount": 15,
      "internalLinksCount": 12,
      "externalLinksCount": 3,
      "incomingLinksCount": 8
    },
    {
      "url": "https://example.com/about",
      "domain": "example.com",
      "crawledAt": "2026-02-06T10:31:00Z",
      "statusCode": 200,
      "error": null,
      "outgoingLinksCount": 5,
      "internalLinksCount": 4,
      "externalLinksCount": 1,
      "incomingLinksCount": 12
    }
  ]
}
```

---

### 3. POST /api/links/incoming - Get Incoming Links for a URL
Find all pages that link TO the specified URL.

**Request:**
```bash
curl -X POST http://localhost:3000/api/links/incoming \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.com/blog"
  }'
```

**Response:**
```json
{
  "url": "https://example.com/blog",
  "totalIncomingLinks": 5,
  "incomingLinks": [
    {
      "sourceUrl": "https://example.com/",
      "anchorText": "Read Our Blog"
    },
    {
      "sourceUrl": "https://example.com/resources",
      "anchorText": "Latest Articles"
    },
    {
      "sourceUrl": "https://example.com/about",
      "anchorText": "Blog Posts"
    }
  ]
}
```

---

### 4. POST /api/links/outgoing - Get Outgoing Links from a URL
Fetch all internal and external links FROM the specified page.

**Request:**
```bash
curl -X POST http://localhost:3000/api/links/outgoing \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.com/"
  }'
```

**Response:**
```json
{
  "url": "https://example.com/",
  "crawledAt": "2026-02-06T10:30:00Z",
  "statusCode": 200,
  "totalOutgoingLinks": 15,
  "internalLinks": {
    "count": 12,
    "links": [
      {
        "url": "https://example.com/about",
        "anchorText": "About Us",
        "type": "internal"
      },
      {
        "url": "https://example.com/blog",
        "anchorText": "Blog",
        "type": "internal"
      },
      {
        "url": "https://example.com/contact",
        "anchorText": "Contact",
        "type": "internal"
      }
    ]
  },
  "externalLinks": {
    "count": 3,
    "links": [
      {
        "url": "https://github.com",
        "anchorText": "GitHub",
        "type": "external"
      },
      {
        "url": "https://twitter.com",
        "anchorText": "Follow us",
        "type": "external"
      }
    ]
  }
}
```

---

### 5. POST /api/links/top - Get Top N Most-Linked Pages
Find the top N pages by number of incoming links.

**Request:**
```bash
curl -X POST http://localhost:3000/api/links/top \
  -H "Content-Type: application/json" \
  -d '{
    "n": 5
  }'
```

**Response:**
```json
{
  "topN": 5,
  "totalResults": 5,
  "pages": [
    {
      "url": "https://example.com/",
      "incomingLinkCount": 28,
      "linkedFrom": [
        {
          "sourceUrl": "https://example.com/about",
          "anchorText": "Home",
          "linkType": "internal"
        },
        {
          "sourceUrl": "https://example.com/blog",
          "anchorText": "Homepage",
          "linkType": "internal"
        }
      ]
    },
    {
      "url": "https://example.com/products",
      "incomingLinkCount": 15,
      "linkedFrom": [
        {
          "sourceUrl": "https://example.com/",
          "anchorText": "View Products",
          "linkType": "internal"
        }
      ]
    }
  ]
}
```

## Scripts

```bash
pnpm dev      # Start development server
pnpm build    # Build for production
pnpm start    # Start production server
pnpm lint     # Run ESLint
```

## License

Private project - not licensed for public use.
