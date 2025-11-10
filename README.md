# DOCX Comments Extraction and PDF Export

A Node.js web application that extracts comments from Microsoft Word DOCX files and generates PDFs with comments fully inline and visible - optimized for LLM consumption.

## Problem

Microsoft Word 365 on macOS strips or truncates comments when exporting to PDF, losing:
- Comment author names
- Full comment text and threads
- Comment context and placement

This tool solves that problem by extracting all comment data from the DOCX XML structure and embedding it inline in the PDF output.

## Features

- Upload DOCX files via web interface
- Extract 100% of comments with full author attribution
- Preserve complete comment threads (parent and replies)
- Maintain document formatting (tables, images, lists, links, etc.)
- Generate PDFs with comments clearly inline in text flow
- Output optimized for LLM reading and comprehension

## Setup

### Prerequisites

- Node.js 20+ and npm
- Chromium dependencies (for Puppeteer PDF generation)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd docx-comments-extraction
```

2. Install dependencies:
```bash
npm install
```

3. Start the server:
```bash
npm start
```

4. Open your browser to `http://localhost:3000`

## Usage

1. Open the web interface
2. Upload a DOCX file with comments
3. The file is processed automatically
4. Download the generated PDF with inline comments

## Architecture

- **Express** - Web server and file upload handling
- **Multer** - File upload middleware
- **Mammoth** - DOCX content extraction
- **JSZip** - Access to DOCX XML structure for comment extraction
- **xml2js** - XML parsing for comment data
- **Marked** - Markdown to HTML conversion
- **Puppeteer** - HTML to PDF generation

## Directory Structure

```
docx-comments-extraction/
├── lib/
│   ├── docxParser.js       # DOCX parsing and comment extraction
│   ├── commentMerger.js    # Merge comments inline with content
│   ├── markdownConverter.js # Convert to markdown
│   └── pdfGenerator.js     # Generate PDF from content
├── public/
│   └── index.html          # Upload interface
├── uploads/                # Temporary upload directory
├── output/                 # Temporary PDF output directory
├── server.js               # Main Express application
└── package.json            # Dependencies and scripts
```

## Configuration

### Environment Variables

The following environment variables can be configured:

- `PORT` - Server port (default: 3000)
- `NODE_ENV` - Environment mode (`development` or `production`)
- `MAX_FILE_SIZE` - Maximum upload size in bytes (default: 50MB)
- `TIMEOUT_MS` - Request timeout in milliseconds (default: 300000 / 5 minutes)

Create a `.env` file in the project root:

```bash
PORT=3000
NODE_ENV=production
```

## Deployment

For complete, step-by-step instructions on how to deploy this application to a DigitalOcean droplet, please refer to the comprehensive [Deployment Guide](DEPLOY.md).

## License

ISC