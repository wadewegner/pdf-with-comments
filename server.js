const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;

// Import our modules
const DocxParser = require('./lib/docxParser');
const CommentMerger = require('./lib/commentMerger');
const PdfGenerator = require('./lib/pdfGenerator');

const app = express();
const PORT = process.env.PORT || 3000;

// Set timeout for long-running requests (5 minutes for large files)
const TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + '-' + file.originalname);
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 50 * 1024 * 1024 // 50MB limit
    },
    fileFilter: (req, file, cb) => {
        if (file.originalname.toLowerCase().endsWith('.docx')) {
            cb(null, true);
        } else {
            cb(new Error('Only .docx files are allowed'));
        }
    }
});

// Serve static files from public directory
app.use(express.static('public'));

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});

// Upload endpoint - processes DOCX and generates PDF
app.post('/upload', upload.single('docx'), async (req, res) => {
    let uploadedFilePath = null;
    let pdfFilePath = null;

    // Set timeout for this request
    req.setTimeout(TIMEOUT_MS);
    res.setTimeout(TIMEOUT_MS);

    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }

        console.log('\n=== Processing DOCX File ===');
        console.log('File uploaded:', req.file.originalname);
        console.log('Saved as:', req.file.filename);
        console.log('Size:', req.file.size, 'bytes');

        uploadedFilePath = req.file.path;

        // Step 1: Parse DOCX file
        console.log('\n=== Step 1: Parsing DOCX ===');
        const parser = new DocxParser();
        const parsedData = await parser.parse(uploadedFilePath);
        console.log(`✓ Parsed document with ${parsedData.content.length} elements`);
        console.log(`✓ Found ${parsedData.comments.length} comments`);

        // Step 2: Merge comments into document content
        console.log('\n=== Step 2: Merging Comments ===');
        const merger = new CommentMerger();
        const markdown = merger.merge(parsedData);
        console.log(`✓ Generated markdown with inline comments`);

        // Step 3: Generate PDF from markdown
        console.log('\n=== Step 3: Generating PDF ===');
        const generator = new PdfGenerator();
        const outputFilename = req.file.filename.replace('.docx', '_with_comments.pdf');
        pdfFilePath = path.join('output', outputFilename);
        await generator.generate(markdown, pdfFilePath);
        console.log(`✓ PDF generated: ${outputFilename}`);

        // Step 4: Send PDF to client
        console.log('\n=== Step 4: Sending PDF ===');
        res.download(pdfFilePath, req.file.originalname.replace('.docx', '_with_comments.pdf'), async (err) => {
            // Cleanup uploaded file and generated PDF after download
            if (uploadedFilePath) {
                await fs.unlink(uploadedFilePath).catch(e => console.error('Cleanup error:', e));
            }
            if (pdfFilePath) {
                await fs.unlink(pdfFilePath).catch(e => console.error('Cleanup error:', e));
            }

            if (err) {
                console.error('Download error:', err);
            } else {
                console.log('✓ PDF sent successfully\n');
            }
        });

    } catch (error) {
        console.error('\n❌ Processing error:', error);
        
        // Cleanup on error
        if (uploadedFilePath) {
            await fs.unlink(uploadedFilePath).catch(e => console.error('Cleanup error:', e));
        }
        if (pdfFilePath) {
            await fs.unlink(pdfFilePath).catch(e => console.error('Cleanup error:', e));
        }

        res.status(500).json({ 
            error: error.message || 'Failed to process document',
            details: error.stack
        });
    }
});

// Error handling middleware
app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: 'File is too large. Maximum size is 50MB' });
        }
        return res.status(400).json({ error: error.message });
    }
    
    if (error) {
        return res.status(400).json({ error: error.message });
    }
    
    next();
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log('Upload your DOCX files to extract comments!');
});

