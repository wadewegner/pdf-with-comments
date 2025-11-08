# PRD: DOCX Comments Extraction and PDF Export

## Introduction/Overview

This tool solves a critical problem: Microsoft Word 365 on macOS strips or truncates comments when exporting to PDF, losing author names, full comment text, and threaded replies. This makes it impossible to share documents where the comment context is valuable.

The primary use case is **optimizing documents with comments for LLM consumption**. When documents with extensive review comments are exported to PDF for LLM processing, all that valuable commentary is lost or becomes unreadable.

This web application allows users to upload a DOCX file and generates a PDF where comments are fully inline within the document text flow, clearly marked and distinguishable from document content, preserving author names and complete thread context.

## Goals

1. Extract 100% of comments from DOCX files with full author attribution
2. Preserve complete comment threads (parent comments and all replies)
3. Generate a PDF with comments clearly inline in the text flow
4. Preserve all document formatting including tables, images, complex layouts
5. Convert formatting to markdown for maximum transferability
6. Create output optimized for LLM reading and comprehension
7. Provide a simple, fast web interface (upload → process → download)
8. Deploy reliably on DigitalOcean infrastructure

## User Stories

**As a document reviewer**, I want to upload a DOCX file with comments so that I can get a PDF where all comments are visible and complete.

**As an LLM user**, I want comments to be clearly distinguished from document content so that the AI doesn't confuse commentary with the actual document text.

**As a document collaborator**, I want to see who wrote each comment and what they replied so that I can understand the full discussion context.

**As a content processor**, I want all document formatting (tables, images, lists) preserved so that the PDF accurately represents the original document structure.

**As an end user**, I want to simply upload a file and download a PDF without worrying about storage, accounts, or configuration.

## Functional Requirements

### Core Functionality

1. The system must provide a web interface for uploading DOCX files
2. The system must immediately process the uploaded DOCX file upon receipt
3. The system must extract all comments from the DOCX file, including:
   - Comment text (full content)
   - Comment author name
   - Comment timestamp
   - Comment position/anchor in the document
   - Threaded replies (maintaining parent-child relationships)
4. The system must extract all document content and formatting, including:
   - Text with formatting (bold, italic, underline, strikethrough, etc.)
   - Headings and heading levels
   - Lists (ordered and unordered)
   - Tables with all cells and formatting
   - Images (with positioning context)
   - Links
   - Complex layouts and document structure
5. The system must convert document formatting to markdown representation

### Comment Display Requirements

6. The system must display comments inline within the document text flow at their anchor points
7. The system must clearly mark comments as distinct from document content (e.g., using special markdown syntax, visual containers, or prefixes that LLMs can recognize)
8. The system must display comment metadata including:
   - Author name
   - Timestamp
   - Position in thread (if part of a reply chain)
9. The system must display threaded comments with clear relationship indicators showing which comments are replies to which parent comments
10. The system must display all replies at the same hierarchical level with visual or textual indicators of the threading relationship

### Export Functionality

11. The system must generate a PDF from the processed document with inline comments
12. The PDF must include all document content, formatting, and comments
13. The PDF must optimize for readability by LLMs while maintaining human readability
14. The system must automatically trigger a download of the generated PDF
15. The system must write temporary files to disk during processing without concern for cleanup or long-term storage

### Technical Requirements

16. The system must be built as a Node.js Express web application
17. The system must use established libraries for:
    - DOCX parsing and content extraction
    - Markdown conversion
    - PDF generation
18. The system must minimize custom code for format parsing (rely on mature libraries)
19. The system must be deployable on a DigitalOcean droplet
20. The system must handle file uploads with appropriate size limits (suggested: 50MB)

## Non-Goals (Out of Scope)

The following are explicitly **not** part of this feature:

1. **Editing or modifying DOCX files** - This is a read-only extraction and conversion tool
2. **Support for other file formats** - No Google Docs, Apple Pages, ODT, or other formats in the initial version
3. **User authentication or accounts** - No login, user management, or saved sessions
4. **File storage or management** - Files are processed transiently; no database or persistent storage
5. **Collaborative editing or real-time features** - Single-user, single-session operation only
6. **Comment moderation or filtering** - All comments are included as-is
7. **Customization or export options** - Single default export format with sensible defaults
8. **Multi-document processing or batch operations** - One file at a time
9. **Mobile-optimized interface** - Desktop/web browser is the primary target
10. **Advanced PDF features** - No interactive forms, annotations, or PDF commenting features

## Design Considerations

### User Interface

- **Single-page application** with clear workflow: Upload → Process → Download
- **Minimal UI** - Focus on functionality over aesthetics
- **Progress indication** during processing (optional but helpful for large files)
- **Clear success/error messaging**

### Comment Formatting for LLM Optimization

Comments should be formatted to be unambiguous for LLM parsing. Example approaches:

- Use consistent markdown syntax like blockquotes or admonitions
- Use clear prefixes like `[COMMENT by Author Name on Date]`
- Use visual separation (horizontal rules or spacing)
- Maintain consistent structure for all comments and replies

Example format:
```
---
[COMMENT by John Doe on 2025-11-08]
This section needs more detail about the implementation approach.

  [REPLY by Jane Smith on 2025-11-09]
  I agree, I'll add more technical specifications here.
---
```

### Document Structure

The processed document should maintain:
- Original document flow and reading order
- Comments inserted at their anchor points
- Formatting converted to markdown (then rendered in PDF)
- Images embedded or referenced appropriately

## Technical Considerations

### Recommended Libraries

- **DOCX Parsing**: `mammoth.js` or `docx` npm package for extracting content and comments
- **Markdown Processing**: `marked` or `markdown-it` for rendering markdown
- **PDF Generation**: `puppeteer` (HTML → PDF) or `pdfkit` for direct PDF creation
- **File Upload**: `multer` for Express file handling
- **Comment Extraction**: May require custom code to access Word's comment API through the DOCX structure

### Architecture

```
User uploads DOCX
    ↓
Express server receives file
    ↓
Parse DOCX (extract content + comments)
    ↓
Merge comments inline at anchor points
    ↓
Convert to markdown (or HTML)
    ↓
Generate PDF
    ↓
Return PDF download to user
```

### Deployment

- **Platform**: DigitalOcean Droplet (Ubuntu recommended)
- **Web Server**: Node.js with Express, optionally behind nginx
- **Process Management**: PM2 or similar for Node.js process management
- **Dependencies**: Ensure puppeteer dependencies (chromium) are installed if used

### Edge Cases to Handle

- DOCX files with no comments (just export formatted document)
- Comments without authors (display as "Unknown" or "Anonymous")
- Very large files (consider timeout handling)
- Corrupted or invalid DOCX files (proper error handling)
- Comments on non-text elements (images, tables) - determine appropriate inline placement

## Success Metrics

1. **Accuracy**: 100% of comments extracted with author names and full text
2. **Readability**: PDF is clear and understandable by both humans and LLMs
3. **Format Preservation**: All critical formatting (tables, images, lists) preserved in output
4. **Performance**: Processing completes in reasonable time (< 30 seconds for typical documents)
5. **Reliability**: No crashes or data loss during processing
6. **Usability**: Single-page workflow is intuitive and requires no documentation

## Open Questions

1. Should we support tracked changes in addition to comments? (Suggest: defer to future version)
2. What should happen if comment anchors are ambiguous or lost? (Suggest: append at end with context)
3. Should images be embedded in the PDF or linked? (Suggest: embedded for portability)
4. What file size limit should we enforce? (Suggest: 50MB to start, adjustable)
5. Should there be any output formatting options (font size, page size)? (Suggest: sensible defaults for now, defer customization)

## Implementation Priority

### Phase 1 (MVP)
- Basic file upload interface
- DOCX parsing with comment extraction
- Simple inline comment rendering
- PDF generation and download
- Basic error handling

### Phase 2 (Enhancement)
- Improved comment formatting for LLM optimization
- Better handling of complex layouts
- Progress indicators
- Enhanced error messages

### Phase 3 (Polish)
- Performance optimization
- Edge case handling
- Production deployment configuration
- Monitoring and logging

