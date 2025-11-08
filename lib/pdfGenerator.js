const puppeteer = require('puppeteer');
const { marked } = require('marked');
const fs = require('fs').promises;
const path = require('path');

/**
 * PDF Generator Module
 * Converts markdown content to styled PDF using Puppeteer
 */

class PdfGenerator {
    constructor() {
        this.browser = null;
    }

    /**
     * Generate PDF from markdown content
     * @param {string} markdown - Markdown formatted document with inline comments
     * @param {string} outputPath - Path where PDF should be saved
     * @returns {Promise<string>} Path to generated PDF file
     */
    async generate(markdown, outputPath) {
        console.log('Generating PDF from markdown content...');

        try {
            // Convert markdown to HTML
            const html = this.convertMarkdownToHtml(markdown);

            // Generate PDF using Puppeteer
            await this.generatePdfFromHtml(html, outputPath);

            console.log('PDF generated successfully:', outputPath);
            return outputPath;

        } catch (error) {
            console.error('Error generating PDF:', error);
            throw new Error(`Failed to generate PDF: ${error.message}`);
        }
    }

    /**
     * Convert markdown to HTML with styling
     */
    convertMarkdownToHtml(markdown) {
        // Convert markdown to HTML
        const contentHtml = marked(markdown);

        // Wrap in complete HTML document with CSS
        const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>DOCX with Comments</title>
    <style>
        ${this.getStyles()}
    </style>
</head>
<body>
    <div class="document">
        ${contentHtml}
    </div>
</body>
</html>
        `;

        return html;
    }

    /**
     * Get CSS styles for PDF rendering
     */
    getStyles() {
        return `
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
            }

            body {
                font-family: 'Georgia', 'Times New Roman', serif;
                font-size: 12pt;
                line-height: 1.6;
                color: #333;
                background: white;
            }

            .document {
                max-width: 8.5in;
                margin: 0 auto;
                padding: 1in;
            }

            /* Headings */
            h1, h2, h3, h4, h5, h6 {
                margin-top: 24pt;
                margin-bottom: 12pt;
                font-weight: bold;
                color: #1a1a1a;
                line-height: 1.3;
            }

            h1 { font-size: 24pt; }
            h2 { font-size: 20pt; }
            h3 { font-size: 16pt; }
            h4 { font-size: 14pt; }
            h5 { font-size: 12pt; }
            h6 { font-size: 11pt; }

            /* Paragraphs */
            p {
                margin-bottom: 12pt;
                text-align: justify;
            }

            /* Lists */
            ul, ol {
                margin-left: 24pt;
                margin-bottom: 12pt;
            }

            li {
                margin-bottom: 6pt;
            }

            /* Text formatting */
            strong {
                font-weight: bold;
            }

            em {
                font-style: italic;
            }

            code {
                font-family: 'Courier New', monospace;
                background: #f5f5f5;
                padding: 2px 4px;
                border-radius: 3px;
                font-size: 10pt;
            }

            pre {
                background: #f5f5f5;
                padding: 12pt;
                border-radius: 4px;
                margin-bottom: 12pt;
                overflow-x: auto;
            }

            pre code {
                background: none;
                padding: 0;
            }

            /* Links */
            a {
                color: #0066cc;
                text-decoration: underline;
            }

            /* Tables */
            table {
                width: 100%;
                border-collapse: collapse;
                margin-bottom: 12pt;
                font-size: 11pt;
            }

            th, td {
                border: 1px solid #ddd;
                padding: 8pt;
                text-align: left;
            }

            th {
                background-color: #f5f5f5;
                font-weight: bold;
            }

            tr:nth-child(even) {
                background-color: #fafafa;
            }

            /* Horizontal rules */
            hr {
                border: none;
                border-top: 2px solid #4a90e2;
                margin: 18pt 0;
            }

            /* Blockquotes - Used for comments */
            blockquote {
                margin: 12pt 0;
                padding: 12pt 16pt;
                background: #fff8dc;
                border-left: 4px solid #ffa500;
                font-size: 11pt;
                color: #555;
            }

            blockquote p {
                margin-bottom: 6pt;
            }

            blockquote p:last-child {
                margin-bottom: 0;
            }

            /* Comment headers with special styling */
            blockquote strong {
                color: #d97706;
                display: block;
                margin-bottom: 8pt;
                font-size: 10pt;
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }

            /* Comment reference markers in text - styled as superscript */
            strong {
                font-weight: 600;
            }

            /* Style for comment markers at end of paragraphs */
            p strong:last-child {
                color: #d97706;
                font-size: 9pt;
                vertical-align: super;
                line-height: 0;
                margin-left: 2pt;
            }

            /* Make nested replies more visible */
            blockquote blockquote {
                margin-top: 8pt;
                margin-left: 12pt;
                background: #fef3c7;
                border-left-color: #f59e0b;
            }

            /* Page breaks */
            .page-break {
                page-break-after: always;
            }

            /* Print-specific styles */
            @media print {
                body {
                    background: white;
                }
                
                .document {
                    padding: 0;
                }

                /* Avoid breaking comments across pages */
                blockquote {
                    page-break-inside: avoid;
                }

                table {
                    page-break-inside: avoid;
                }

                h1, h2, h3, h4, h5, h6 {
                    page-break-after: avoid;
                }
            }

            /* Special styling for comment markers in text */
            [data-comment] {
                background-color: #fef3c7;
                border-bottom: 2px dotted #f59e0b;
            }
        `;
    }

    /**
     * Generate PDF from HTML using Puppeteer
     */
    async generatePdfFromHtml(html, outputPath) {
        let browser = null;

        try {
            // Launch headless browser
            console.log('Launching browser...');
            browser = await puppeteer.launch({
                headless: true,
                args: [
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-dev-shm-usage',
                    '--disable-gpu'
                ]
            });

            const page = await browser.newPage();

            // Set content
            await page.setContent(html, {
                waitUntil: 'networkidle0'
            });

            // Generate PDF with options
            await page.pdf({
                path: outputPath,
                format: 'Letter',
                margin: {
                    top: '0.75in',
                    right: '0.75in',
                    bottom: '0.75in',
                    left: '0.75in'
                },
                printBackground: true,
                preferCSSPageSize: false
            });

            console.log('PDF file created');

        } catch (error) {
            console.error('Puppeteer error:', error);
            throw error;
        } finally {
            if (browser) {
                await browser.close();
            }
        }
    }

    /**
     * Clean up temporary files
     */
    async cleanup(filePath) {
        try {
            await fs.unlink(filePath);
            console.log('Cleaned up temporary file:', filePath);
        } catch (error) {
            console.error('Error cleaning up file:', error);
        }
    }
}

module.exports = PdfGenerator;

