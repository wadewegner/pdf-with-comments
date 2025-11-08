# Task List: DOCX Comments Extraction and PDF Export

## Relevant Files

- `server.js` - Main Express application server and route handlers
- `package.json` - Project dependencies and npm scripts
- `public/index.html` - Upload interface frontend
- `lib/docxParser.js` - DOCX file parsing and comment extraction logic
- `lib/commentMerger.js` - Merges comments inline with document content
- `lib/markdownConverter.js` - Converts DOCX content and formatting to markdown
- `lib/pdfGenerator.js` - Generates PDF from processed content
- `uploads/` - Temporary directory for uploaded files
- `output/` - Temporary directory for generated PDFs
- `.gitignore` - Ignore temporary files and node_modules
- `README.md` - Setup and usage instructions

### Notes

- This project uses plain JavaScript (not TypeScript) per user preference
- Focus on using established libraries to minimize custom parsing code
- Files in `uploads/` and `output/` directories are temporary and not tracked in git
- Deploy to DigitalOcean droplet - consider PM2 for process management

## Tasks

- [x] 1.0 Project Setup and Dependencies
  - [x] 1.1 Initialize npm project with `npm init -y`
  - [x] 1.2 Install Express and middleware: `npm install express multer`
  - [x] 1.3 Research and install DOCX parsing library (evaluate `mammoth` vs `docx` vs `docx-parser`)
  - [x] 1.4 Install PDF generation library: `npm install puppeteer` (or `pdfkit` as alternative)
  - [x] 1.5 Install markdown processing: `npm install marked` (or `markdown-it`)
  - [x] 1.6 Create directory structure: `lib/`, `public/`, `uploads/`, `output/`
  - [x] 1.7 Create `.gitignore` to exclude `node_modules/`, `uploads/`, `output/`, and temp files
  - [x] 1.8 Create basic `README.md` with setup instructions

- [x] 2.0 Build File Upload Interface
  - [x] 2.1 Create `public/index.html` with file upload form (accept `.docx` files only)
  - [x] 2.2 Add basic CSS styling for clean, functional UI
  - [x] 2.3 Add client-side JavaScript for file validation (file type and size check)
  - [x] 2.4 Add loading/progress indicator (spinner or progress message)
  - [x] 2.5 Add success and error message display areas
  - [x] 2.6 Configure Express to serve static files from `public/` directory

- [x] 3.0 Implement DOCX Parsing and Comment Extraction
  - [x] 3.1 Create `lib/docxParser.js` module
  - [x] 3.2 Implement function to read DOCX file buffer
  - [x] 3.3 Extract document body content with formatting
  - [x] 3.4 Extract all comments from DOCX XML structure (including comment IDs)
  - [x] 3.5 Extract comment metadata: author, timestamp, comment ID
  - [x] 3.6 Extract threaded replies and map to parent comments
  - [x] 3.7 Extract comment anchor positions (paragraph IDs, text ranges)
  - [x] 3.8 Preserve formatting: bold, italic, headings, lists, tables, images, links
  - [x] 3.9 Return structured data object with content and comments mapped by position
  - [x] 3.10 Add logging to verify all comments are extracted

- [ ] 4.0 Implement Comment Merging and Markdown Conversion
  - [x] 4.1 Create `lib/commentMerger.js` module
  - [x] 4.2 Create `lib/markdownConverter.js` module
  - [x] 4.3 Design LLM-optimized comment format (e.g., `[COMMENT by Author on Date]` with separators)
  - [x] 4.4 Convert document content to markdown (headings, bold, italic, lists, tables)
  - [x] 4.5 Handle image embedding or references in markdown
  - [x] 4.6 Implement logic to insert comments at correct anchor points in document flow
  - [x] 4.7 Format parent comments with metadata
  - [x] 4.8 Format threaded replies with indentation or visual indicators showing relationship
  - [x] 4.9 Handle comments on non-text elements (tables, images) - insert nearby or at element boundary
  - [x] 4.10 Add visual separators (horizontal rules) around comment blocks
  - [x] 4.11 Return complete merged markdown document

- [ ] 5.0 Implement PDF Generation and Download
  - [ ] 5.1 Create `lib/pdfGenerator.js` module
  - [ ] 5.2 Convert markdown to HTML (if using puppeteer approach)
  - [ ] 5.3 Apply CSS styling to HTML for readable PDF output
  - [ ] 5.4 Configure PDF generation settings (page size, margins, fonts)
  - [ ] 5.5 Generate PDF from processed content
  - [ ] 5.6 Write PDF to `output/` directory with unique filename
  - [ ] 5.7 Implement file download response in Express route
  - [ ] 5.8 Test PDF output with sample DOCX files containing comments

- [ ] 6.0 Error Handling and Edge Cases
  - [ ] 6.1 Add try-catch blocks around all async operations
  - [ ] 6.2 Handle invalid or corrupted DOCX files with clear error message
  - [ ] 6.3 Handle DOCX files with no comments (process as normal document)
  - [ ] 6.4 Handle comments without author names (display as "Unknown" or "Anonymous")
  - [ ] 6.5 Handle comments with missing timestamps
  - [ ] 6.6 Add file size limit validation in multer configuration (50MB suggested)
  - [ ] 6.7 Add timeout handling for large file processing
  - [ ] 6.8 Return appropriate HTTP status codes and error messages to client
  - [ ] 6.9 Log errors for debugging purposes
  - [ ] 6.10 Test with edge case files (empty docs, huge files, complex formatting)

- [ ] 7.0 Deployment Configuration
  - [ ] 7.1 Create production `package.json` scripts for starting server
  - [ ] 7.2 Document environment variables needed (PORT, upload limits, etc.)
  - [ ] 7.3 Create PM2 ecosystem configuration file (`ecosystem.config.js`)
  - [ ] 7.4 Document DigitalOcean droplet setup steps in README
  - [ ] 7.5 Document puppeteer/chromium dependencies installation for Ubuntu
  - [ ] 7.6 (Optional) Create nginx configuration for reverse proxy
  - [ ] 7.7 Add instructions for running server with PM2
  - [ ] 7.8 Test deployment process on clean Ubuntu environment
  - [ ] 7.9 Add monitoring/logging recommendations

