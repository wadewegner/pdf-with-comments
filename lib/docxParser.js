const JSZip = require('jszip');
const xml2js = require('xml2js');
const fs = require('fs').promises;

/**
 * DOCX Parser Module
 * Extracts document content and comments from DOCX files
 */

class DocxParser {
    constructor() {
        this.parser = new xml2js.Parser({ explicitArray: false });
    }

    /**
     * Main function to parse DOCX file and extract content with comments
     * @param {string} filePath - Path to the DOCX file
     * @returns {Promise<Object>} Parsed document with content and comments
     */
    async parse(filePath) {
        console.log('Parsing DOCX file:', filePath);

        try {
            // Read the DOCX file (which is actually a ZIP archive)
            const data = await fs.readFile(filePath);
            const zip = await JSZip.loadAsync(data);

            // Extract document structure
            const documentXml = await this.extractFile(zip, 'word/document.xml');
            const commentsXml = await this.extractFile(zip, 'word/comments.xml');
            const relationshipsXml = await this.extractFile(zip, 'word/_rels/document.xml.rels');
            
            // Parse XML to JavaScript objects
            const document = await this.parseXml(documentXml);
            const comments = commentsXml ? await this.parseXml(commentsXml) : null;
            const relationships = relationshipsXml ? await this.parseXml(relationshipsXml) : null;

            // Extract and structure the data
            const documentContent = this.extractDocumentContent(document);
            const commentsList = this.extractComments(comments);
            const commentAnchors = this.extractCommentAnchors(document);

            console.log(`Extracted ${commentsList.length} comments from document`);
            console.log(`Found ${commentAnchors.length} comment anchors`);

            return {
                content: documentContent,
                comments: commentsList,
                anchors: commentAnchors,
                raw: {
                    document,
                    comments,
                    relationships
                }
            };

        } catch (error) {
            console.error('Error parsing DOCX:', error);
            throw new Error(`Failed to parse DOCX file: ${error.message}`);
        }
    }

    /**
     * Extract a file from the ZIP archive
     */
    async extractFile(zip, path) {
        const file = zip.file(path);
        if (!file) {
            console.log(`File not found in archive: ${path}`);
            return null;
        }
        return await file.async('text');
    }

    /**
     * Parse XML string to JavaScript object
     */
    async parseXml(xmlString) {
        if (!xmlString) return null;
        return await this.parser.parseStringPromise(xmlString);
    }

    /**
     * Extract document content with structure
     */
    extractDocumentContent(document) {
        if (!document || !document['w:document'] || !document['w:document']['w:body']) {
            return [];
        }

        const body = document['w:document']['w:body'];
        const elements = [];

        // Extract paragraphs
        if (body['w:p']) {
            const paragraphs = Array.isArray(body['w:p']) ? body['w:p'] : [body['w:p']];
            
            paragraphs.forEach((para, index) => {
                const element = this.extractParagraph(para, index);
                if (element) {
                    elements.push(element);
                }
            });
        }

        // Extract tables
        if (body['w:tbl']) {
            const tables = Array.isArray(body['w:tbl']) ? body['w:tbl'] : [body['w:tbl']];
            
            tables.forEach((table, index) => {
                const element = this.extractTable(table, index);
                if (element) {
                    elements.push(element);
                }
            });
        }

        return elements;
    }

    /**
     * Extract paragraph content with formatting and comment positions
     */
    extractParagraph(para, index) {
        const paraId = this.getElementId(para);
        const runs = [];
        const commentPositions = []; // Track where comments end within runs
        
        // Get paragraph properties
        const pPr = para['w:pPr'];
        const style = this.extractParagraphStyle(pPr);

        // Process all paragraph children in order to track comment ranges
        // We need to maintain order of commentRangeStart, runs, commentRangeEnd
        const activeComments = new Set(); // Track which comments are currently active
        
        // Get all child elements (they're mixed: runs, commentRangeStart, commentRangeEnd, etc.)
        const children = [];
        
        // Collect all children with their types
        for (const key in para) {
            if (key === 'w:r') {
                const paraRuns = Array.isArray(para['w:r']) ? para['w:r'] : [para['w:r']];
                paraRuns.forEach(run => children.push({ type: 'run', data: run }));
            } else if (key === 'w:commentRangeStart') {
                const starts = Array.isArray(para['w:commentRangeStart']) ? para['w:commentRangeStart'] : [para['w:commentRangeStart']];
                starts.forEach(start => children.push({ type: 'commentStart', data: start }));
            } else if (key === 'w:commentRangeEnd') {
                const ends = Array.isArray(para['w:commentRangeEnd']) ? para['w:commentRangeEnd'] : [para['w:commentRangeEnd']];
                ends.forEach(end => children.push({ type: 'commentEnd', data: end }));
            } else if (key === 'w:hyperlink') {
                const hyperlinks = Array.isArray(para['w:hyperlink']) ? para['w:hyperlink'] : [para['w:hyperlink']];
                hyperlinks.forEach(link => children.push({ type: 'hyperlink', data: link }));
            }
        }

        // Process children (note: DOCX doesn't preserve perfect order, but runs are usually sequential)
        // We'll track comment ranges and mark runs accordingly
        let runIndex = 0;
        
        // First pass: extract runs and track comment ranges
        if (para['w:commentRangeStart']) {
            const starts = Array.isArray(para['w:commentRangeStart']) ? para['w:commentRangeStart'] : [para['w:commentRangeStart']];
            starts.forEach(start => {
                const commentId = start.$?.['w:id'] || start.$.id;
                activeComments.add(commentId);
            });
        }

        // Extract runs (text segments with formatting)
        if (para['w:r']) {
            const paraRuns = Array.isArray(para['w:r']) ? para['w:r'] : [para['w:r']];
            
            paraRuns.forEach(run => {
                const runData = this.extractRun(run);
                if (runData) {
                    runData.runIndex = runIndex;
                    runs.push(runData);
                    runIndex++;
                }
            });
        }

        // Handle hyperlinks
        if (para['w:hyperlink']) {
            const hyperlinks = Array.isArray(para['w:hyperlink']) ? para['w:hyperlink'] : [para['w:hyperlink']];
            hyperlinks.forEach(link => {
                if (link['w:r']) {
                    const linkRuns = Array.isArray(link['w:r']) ? link['w:r'] : [link['w:r']];
                    linkRuns.forEach(run => {
                        const runData = this.extractRun(run);
                        if (runData) {
                            runData.hyperlink = link.$?.['r:id'] || link.$?.id;
                            runData.runIndex = runIndex;
                            runs.push(runData);
                            runIndex++;
                        }
                    });
                }
            });
        }

        // Track comment end positions
        if (para['w:commentRangeEnd']) {
            const ends = Array.isArray(para['w:commentRangeEnd']) ? para['w:commentRangeEnd'] : [para['w:commentRangeEnd']];
            ends.forEach(end => {
                const commentId = end.$?.['w:id'] || end.$.id;
                // Mark this comment as ending after the last run we've seen
                commentPositions.push({
                    commentId,
                    afterRunIndex: runIndex - 1 // Place marker after the last run
                });
            });
        }

        return {
            type: 'paragraph',
            id: paraId,
            index,
            style,
            runs,
            commentPositions, // New: tracks where comment markers should appear
            text: runs.map(r => r.text).join('')
        };
    }

    /**
     * Extract table structure
     */
    extractTable(table, index) {
        const rows = [];
        
        if (table['w:tr']) {
            const tableRows = Array.isArray(table['w:tr']) ? table['w:tr'] : [table['w:tr']];
            
            tableRows.forEach(row => {
                const cells = [];
                
                if (row['w:tc']) {
                    const tableCells = Array.isArray(row['w:tc']) ? row['w:tc'] : [row['w:tc']];
                    
                    tableCells.forEach(cell => {
                        const cellContent = [];
                        
                        if (cell['w:p']) {
                            const cellParas = Array.isArray(cell['w:p']) ? cell['w:p'] : [cell['w:p']];
                            cellParas.forEach(para => {
                                const p = this.extractParagraph(para, 0);
                                if (p) {
                                    cellContent.push(p);
                                }
                            });
                        }
                        
                        cells.push({ content: cellContent });
                    });
                }
                
                rows.push({ cells });
            });
        }

        return {
            type: 'table',
            index,
            rows
        };
    }

    /**
     * Extract run (text segment) with formatting
     */
    extractRun(run) {
        const rPr = run['w:rPr'];
        const formatting = this.extractRunFormatting(rPr);
        
        let text = '';
        
        // Extract text
        if (run['w:t']) {
            text = run['w:t']._ || run['w:t'] || '';
        }
        
        // Handle tab characters
        if (run['w:tab']) {
            text += '\t';
        }
        
        // Handle line breaks
        if (run['w:br']) {
            text += '\n';
        }

        return text ? { text, formatting } : null;
    }

    /**
     * Extract paragraph style information
     */
    extractParagraphStyle(pPr) {
        if (!pPr) return {};
        
        const style = {};
        
        // Check for heading style
        if (pPr['w:pStyle']) {
            const styleVal = pPr['w:pStyle'].$?.['w:val'] || pPr['w:pStyle'].$.val;
            style.styleName = styleVal;
            
            // Detect heading levels
            if (styleVal && styleVal.match(/heading/i)) {
                const match = styleVal.match(/(\d+)/);
                style.heading = match ? parseInt(match[1]) : 1;
            }
        }
        
        // Check for list/numbering
        if (pPr['w:numPr']) {
            style.list = true;
            if (pPr['w:numPr']['w:ilvl']) {
                style.listLevel = parseInt(pPr['w:numPr']['w:ilvl'].$?.['w:val'] || pPr['w:numPr']['w:ilvl'].$.val || 0);
            }
        }
        
        return style;
    }

    /**
     * Extract text formatting (bold, italic, etc.)
     */
    extractRunFormatting(rPr) {
        if (!rPr) return {};
        
        const formatting = {};
        
        if (rPr['w:b']) formatting.bold = true;
        if (rPr['w:i']) formatting.italic = true;
        if (rPr['w:u']) formatting.underline = true;
        if (rPr['w:strike']) formatting.strikethrough = true;
        
        return formatting;
    }

    /**
     * Extract all comments from the document
     */
    extractComments(commentsData) {
        if (!commentsData || !commentsData['w:comments'] || !commentsData['w:comments']['w:comment']) {
            console.log('No comments found in document');
            return [];
        }

        const comments = [];
        const commentElements = Array.isArray(commentsData['w:comments']['w:comment']) 
            ? commentsData['w:comments']['w:comment'] 
            : [commentsData['w:comments']['w:comment']];

        commentElements.forEach(comment => {
            const commentData = this.extractComment(comment);
            if (commentData) {
                comments.push(commentData);
            }
        });

        // Build comment threads (parent-child relationships)
        this.buildCommentThreads(comments);

        return comments;
    }

    /**
     * Extract individual comment data
     */
    extractComment(comment) {
        const id = comment.$?.['w:id'] || comment.$.id;
        const author = comment.$?.['w:author'] || comment.$.author || 'Unknown';
        const date = comment.$?.['w:date'] || comment.$.date;
        const initials = comment.$?.['w:initials'] || comment.$.initials;
        
        // Extract comment text from paragraphs
        let text = '';
        if (comment['w:p']) {
            const paragraphs = Array.isArray(comment['w:p']) ? comment['w:p'] : [comment['w:p']];
            
            paragraphs.forEach(para => {
                if (para['w:r']) {
                    const runs = Array.isArray(para['w:r']) ? para['w:r'] : [para['w:r']];
                    runs.forEach(run => {
                        if (run['w:t']) {
                            text += (run['w:t']._ || run['w:t'] || '') + ' ';
                        }
                    });
                }
                text += '\n';
            });
        }

        return {
            id,
            author,
            date: date ? new Date(date) : null,
            initials,
            text: text.trim(),
            paraId: comment.$?.paraId,
            paraIdParent: comment.$?.paraIdParent
        };
    }

    /**
     * Build comment thread relationships
     */
    buildCommentThreads(comments) {
        // Create a map for quick lookup
        const commentMap = new Map();
        comments.forEach(comment => {
            commentMap.set(comment.id, comment);
            comment.replies = [];
        });

        // Link replies to parent comments
        comments.forEach(comment => {
            if (comment.paraIdParent) {
                const parent = commentMap.get(comment.paraIdParent);
                if (parent) {
                    parent.replies.push(comment);
                    comment.isReply = true;
                }
            }
        });
    }

    /**
     * Extract comment anchor positions from document
     */
    extractCommentAnchors(document) {
        if (!document || !document['w:document'] || !document['w:document']['w:body']) {
            return [];
        }

        const anchors = [];
        const body = document['w:document']['w:body'];

        // Search paragraphs for comment markers
        if (body['w:p']) {
            const paragraphs = Array.isArray(body['w:p']) ? body['w:p'] : [body['w:p']];
            
            paragraphs.forEach((para, paraIndex) => {
                if (para['w:commentRangeStart']) {
                    const starts = Array.isArray(para['w:commentRangeStart']) 
                        ? para['w:commentRangeStart'] 
                        : [para['w:commentRangeStart']];
                    
                    starts.forEach(start => {
                        const commentId = start.$?.['w:id'] || start.$.id;
                        anchors.push({
                            commentId,
                            type: 'start',
                            paraIndex,
                            paraId: this.getElementId(para)
                        });
                    });
                }
                
                if (para['w:commentRangeEnd']) {
                    const ends = Array.isArray(para['w:commentRangeEnd']) 
                        ? para['w:commentRangeEnd'] 
                        : [para['w:commentRangeEnd']];
                    
                    ends.forEach(end => {
                        const commentId = end.$?.['w:id'] || end.$.id;
                        anchors.push({
                            commentId,
                            type: 'end',
                            paraIndex,
                            paraId: this.getElementId(para)
                        });
                    });
                }
            });
        }

        return anchors;
    }

    /**
     * Get element ID if it exists
     */
    getElementId(element) {
        if (element['w:pPr'] && element['w:pPr']['w14:paraId']) {
            return element['w:pPr']['w14:paraId'].$?.['w14:val'] 
                || element['w:pPr']['w14:paraId'].$.val;
        }
        return null;
    }
}

module.exports = DocxParser;

