/**
 * Markdown Converter Module
 * Converts DOCX content structure to Markdown format
 */

class MarkdownConverter {
    constructor() {
        this.output = [];
    }

    /**
     * Convert document content to markdown
     * @param {Array} content - Parsed document content from DocxParser
     * @param {Map} commentMarkers - Optional map of commentId to marker text
     * @returns {string} Markdown formatted text
     */
    convert(content, commentMarkers = null) {
        this.output = [];
        this.commentMarkers = commentMarkers;

        content.forEach(element => {
            if (element.type === 'paragraph') {
                this.convertParagraph(element);
            } else if (element.type === 'table') {
                this.convertTable(element);
            }
        });

        return this.output.join('\n');
    }

    /**
     * Convert a paragraph to markdown with inline comment markers
     */
    convertParagraph(para) {
        // Handle headings
        if (para.style && para.style.heading) {
            const level = para.style.heading;
            const prefix = '#'.repeat(Math.min(level, 6));
            this.output.push(`${prefix} ${para.text}`);
            this.output.push('');
            return;
        }

        // Handle lists
        if (para.style && para.style.list) {
            const indent = '  '.repeat(para.style.listLevel || 0);
            this.output.push(`${indent}- ${this.convertRunsWithMarkers(para.runs, para.commentPositions)}`);
            return;
        }

        // Regular paragraph
        if (para.text.trim()) {
            this.output.push(this.convertRunsWithMarkers(para.runs, para.commentPositions));
            this.output.push('');
        } else {
            // Empty paragraph - preserve spacing
            this.output.push('');
        }
    }

    /**
     * Convert runs with inline comment markers at proper positions
     */
    convertRunsWithMarkers(runs, commentPositions) {
        if (!runs || runs.length === 0) return '';

        // Build a map of runIndex -> comment markers that should appear after it
        const markersAfterRun = new Map();
        if (commentPositions && this.commentMarkers) {
            commentPositions.forEach(pos => {
                const marker = this.commentMarkers.get(pos.commentId);
                if (marker) {
                    if (!markersAfterRun.has(pos.afterRunIndex)) {
                        markersAfterRun.set(pos.afterRunIndex, []);
                    }
                    markersAfterRun.get(pos.afterRunIndex).push(marker);
                }
            });
        }

        // Convert runs and insert markers
        let result = '';
        runs.forEach((run, index) => {
            let text = run.text;

            // Apply formatting
            if (run.formatting) {
                if (run.formatting.bold && run.formatting.italic) {
                    text = `***${text}***`;
                } else if (run.formatting.bold) {
                    text = `**${text}**`;
                } else if (run.formatting.italic) {
                    text = `*${text}*`;
                }

                if (run.formatting.strikethrough) {
                    text = `~~${text}~~`;
                }
            }

            // Handle hyperlinks
            if (run.hyperlink) {
                text = `[${text}](${run.hyperlink})`;
            }

            result += text;

            // Add comment markers after this run if any
            const markers = markersAfterRun.get(index);
            if (markers && markers.length > 0) {
                result += `**${markers.join('')}**`;
            }
        });

        return result;
    }

    /**
     * Convert runs (text segments with formatting) to markdown
     */
    convertRuns(runs) {
        if (!runs || runs.length === 0) return '';

        return runs.map(run => {
            let text = run.text;

            // Apply formatting
            if (run.formatting) {
                if (run.formatting.bold && run.formatting.italic) {
                    text = `***${text}***`;
                } else if (run.formatting.bold) {
                    text = `**${text}**`;
                } else if (run.formatting.italic) {
                    text = `*${text}*`;
                }

                if (run.formatting.strikethrough) {
                    text = `~~${text}~~`;
                }
            }

            // Handle hyperlinks
            if (run.hyperlink) {
                text = `[${text}](${run.hyperlink})`;
            }

            return text;
        }).join('');
    }

    /**
     * Convert a table to markdown
     */
    convertTable(table) {
        if (!table.rows || table.rows.length === 0) return;

        // Process each row
        table.rows.forEach((row, rowIndex) => {
            const cellTexts = row.cells.map(cell => {
                // Extract text from all paragraphs in the cell
                const cellText = cell.content
                    .map(para => this.convertRuns(para.runs))
                    .filter(text => text.trim())
                    .join(' ');
                return cellText || ' ';
            });

            // Output table row
            this.output.push('| ' + cellTexts.join(' | ') + ' |');

            // Add separator after header row (first row)
            if (rowIndex === 0) {
                const separator = cellTexts.map(() => '---').join(' | ');
                this.output.push('| ' + separator + ' |');
            }
        });

        this.output.push('');
    }

    /**
     * Escape markdown special characters in text
     */
    escapeMarkdown(text) {
        // Escape characters that have special meaning in markdown
        return text.replace(/([\\`*_{}[\]()#+\-.!])/g, '\\$1');
    }
}

module.exports = MarkdownConverter;

