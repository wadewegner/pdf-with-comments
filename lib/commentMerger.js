const MarkdownConverter = require('./markdownConverter');

/**
 * Comment Merger Module
 * Merges comments inline with document content
 * Optimized for LLM consumption
 */

class CommentMerger {
    constructor() {
        this.markdownConverter = new MarkdownConverter();
    }

    /**
     * Merge comments into document content
     * @param {Object} parsedData - Output from DocxParser
     * @returns {string} Document with inline comments in markdown format
     */
    merge(parsedData) {
        const { content, comments, anchors } = parsedData;

        console.log(`Merging ${comments.length} comments into document`);

        // Build a map of comment IDs to comment objects
        const commentMap = new Map();
        comments.forEach(comment => {
            commentMap.set(comment.id, comment);
        });

        // Assign sequential numbers to top-level comments
        const topLevelComments = comments.filter(c => !c.isReply).sort((a, b) => {
            const aNum = parseInt(a.id) || 0;
            const bNum = parseInt(b.id) || 0;
            return aNum - bNum;
        });
        
        let commentNumber = 1;
        topLevelComments.forEach(comment => {
            comment.commentNumber = commentNumber;
            commentNumber++;
        });

        console.log(`Assigned sequential numbers 1-${commentNumber-1} to ${topLevelComments.length} top-level comments`);

        // Build a map of paragraph index to comments that should appear there
        const commentsByParagraph = this.mapCommentsToParagraphs(anchors, commentMap);

        // Extract commented text for each comment based on paragraph content
        this.extractCommentedText(content, commentsByParagraph);

        // Convert content to markdown (no inline markers needed)
        const converter = new MarkdownConverter();
        const contentMarkdown = converter.convert(content, null);

        // Insert comment blocks after their paragraphs
        const output = [];
        const lines = contentMarkdown.split('\n');
        
        let currentParaIndex = -1;
        
        lines.forEach(line => {
            output.push(line);
            
            // If this is a non-empty line (could be a paragraph), increment counter
            if (line.trim() && !line.startsWith('#') && !line.startsWith('|')) {
                currentParaIndex++;
                
                // Check if there are comments for this paragraph
                const commentsHere = commentsByParagraph.get(currentParaIndex);
                if (commentsHere && commentsHere.length > 0) {
                    // Sort comments by number
                    commentsHere.sort((a, b) => (a.commentNumber || 0) - (b.commentNumber || 0));
                    
                    commentsHere.forEach(comment => {
                        // Only show top-level comments; replies are nested inside
                        if (!comment.isReply) {
                            output.push(this.formatComment(comment));
                        }
                    });
                }
            }
        });

        // Handle comments that couldn't be positioned
        const positionedCommentIds = new Set();
        commentsByParagraph.forEach(comments => {
            comments.forEach(comment => positionedCommentIds.add(comment.id));
        });

        const unpositionedComments = comments.filter(c => 
            !positionedCommentIds.has(c.id) && !c.isReply
        );

        if (unpositionedComments.length > 0) {
            console.log(`Found ${unpositionedComments.length} comments without clear anchor positions`);
            output.push('\n---\n');
            output.push('## Additional Comments\n');
            unpositionedComments.forEach(comment => {
                output.push(this.formatComment(comment));
            });
        }

        return output.join('\n');
    }

    /**
     * Extract the commented text for each comment based on paragraph content
     */
    extractCommentedText(content, commentsByParagraph) {
        commentsByParagraph.forEach((comments, paraIndex) => {
            const paragraph = content[paraIndex];
            if (paragraph && paragraph.text) {
                // Use the full paragraph text as context
                // In a perfect world we'd extract just the commented portion,
                // but for now the full paragraph gives good context
                const paraText = paragraph.text.trim();
                
                comments.forEach(comment => {
                    if (!comment.commentedText && paraText) {
                        // For short paragraphs, use the whole thing
                        if (paraText.length < 150) {
                            comment.commentedText = paraText;
                        } else {
                            // For long paragraphs, use first 100 chars as context
                            comment.commentedText = paraText.substring(0, 100) + '...';
                        }
                    }
                });
            }
        });
    }

    /**
     * Map comments to paragraph indices where they should appear
     */
    mapCommentsToParagraphs(anchors, commentMap) {
        const map = new Map();

        // Group anchors by comment ID
        const anchorsByComment = new Map();
        anchors.forEach(anchor => {
            if (!anchorsByComment.has(anchor.commentId)) {
                anchorsByComment.set(anchor.commentId, []);
            }
            anchorsByComment.get(anchor.commentId).push(anchor);
        });

        // For each comment, find where it should be inserted
        anchorsByComment.forEach((commentAnchors, commentId) => {
            const comment = commentMap.get(commentId);
            if (!comment) return;

            // Find the end anchor to determine where to insert the comment
            const endAnchor = commentAnchors.find(a => a.type === 'end');
            if (endAnchor) {
                const paraIndex = endAnchor.paraIndex;
                if (!map.has(paraIndex)) {
                    map.set(paraIndex, []);
                }
                map.get(paraIndex).push(comment);
            } else {
                // If no end anchor, use start anchor
                const startAnchor = commentAnchors.find(a => a.type === 'start');
                if (startAnchor) {
                    const paraIndex = startAnchor.paraIndex;
                    if (!map.has(paraIndex)) {
                        map.set(paraIndex, []);
                    }
                    map.get(paraIndex).push(comment);
                }
            }
        });

        return map;
    }

    /**
     * Format a comment block optimized for LLM consumption
     */
    formatComment(comment) {
        const lines = [];
        
        // Separator line
        lines.push('\n---\n');
        
        // Format date
        const dateStr = comment.date 
            ? comment.date.toISOString().split('T')[0] 
            : 'Unknown Date';
        
        // Comment header with metadata (including reference number if available)
        const refNumber = comment.commentNumber ? `[${comment.commentNumber}] ` : '';
        lines.push(`**${refNumber}[COMMENT by ${comment.author} on ${dateStr}]**\n`);
        
        // Show the commented text for context
        if (comment.commentedText) {
            lines.push(`**Commented text:** "${comment.commentedText}"\n`);
        }
        
        // Comment text
        lines.push(`> ${comment.text.split('\n').join('\n> ')}\n`);
        
        // Add replies if any
        if (comment.replies && comment.replies.length > 0) {
            comment.replies.forEach(reply => {
                const replyDateStr = reply.date 
                    ? reply.date.toISOString().split('T')[0] 
                    : 'Unknown Date';
                
                lines.push(`> **[REPLY by ${reply.author} on ${replyDateStr}]**`);
                lines.push(`> ${reply.text.split('\n').join('\n> ')}\n`);
            });
        }
        
        lines.push('---\n');
        
        return lines.join('\n');
    }


    /**
     * Format comment for display at end of document
     */
    formatUnpositionedComment(comment, context = '') {
        return this.formatComment(comment) + 
            (context ? `\n*Context: ${context}*\n` : '');
    }
}

module.exports = CommentMerger;

