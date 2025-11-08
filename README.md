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

This application is designed to be deployed on DigitalOcean droplets (Ubuntu 22.04 recommended).

### Prerequisites for Production

1. **Node.js 20+** - JavaScript runtime
2. **Chromium** - Required by Puppeteer for PDF generation
3. **PM2** - Process manager for Node.js applications
4. **nginx** (optional) - Reverse proxy for production

### DigitalOcean Droplet Setup

#### Step 1: Create and Configure Droplet

1. Create a Ubuntu 22.04 droplet (minimum 2GB RAM recommended)
2. SSH into your droplet:
```bash
ssh root@your_droplet_ip
```

3. Update system packages:
```bash
sudo apt-get update
sudo apt-get upgrade -y
```

#### Step 2: Install Node.js

```bash
# Install Node.js 20.x
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verify installation
node --version
npm --version
```

#### Step 3: Install Puppeteer Dependencies

Puppeteer requires Chromium and system libraries:

```bash
sudo apt-get install -y \
  chromium-browser \
  ca-certificates \
  fonts-liberation \
  libappindicator3-1 \
  libasound2 \
  libatk-bridge2.0-0 \
  libatk1.0-0 \
  libc6 \
  libcairo2 \
  libcups2 \
  libdbus-1-3 \
  libexpat1 \
  libfontconfig1 \
  libgbm1 \
  libgcc1 \
  libglib2.0-0 \
  libgtk-3-0 \
  libnspr4 \
  libnss3 \
  libpango-1.0-0 \
  libpangocairo-1.0-0 \
  libstdc++6 \
  libx11-6 \
  libx11-xcb1 \
  libxcb1 \
  libxcomposite1 \
  libxcursor1 \
  libxdamage1 \
  libxext6 \
  libxfixes3 \
  libxi6 \
  libxrandr2 \
  libxrender1 \
  libxss1 \
  libxtst6 \
  lsb-release \
  wget \
  xdg-utils
```

#### Step 4: Clone and Setup Application

```bash
# Create application directory
cd /var/www
git clone <your-repository-url> docx-comments-extraction
cd docx-comments-extraction

# Install dependencies
npm install --production

# Create necessary directories
mkdir -p uploads output logs

# Set proper permissions
chown -R $USER:$USER /var/www/docx-comments-extraction
```

#### Step 5: Install and Configure PM2

```bash
# Install PM2 globally
sudo npm install -g pm2

# Start application using PM2 ecosystem file
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save

# Setup PM2 to start on system boot
pm2 startup systemd
# Follow the command output instructions

# Check application status
pm2 status
pm2 logs docx-comments-extraction
```

#### Step 6: Configure Firewall

```bash
# Allow SSH, HTTP, and custom port
sudo ufw allow OpenSSH
sudo ufw allow 3000
sudo ufw enable
```

### PM2 Commands

Common PM2 commands for managing the application:

```bash
# View application status
pm2 status

# View logs
pm2 logs docx-comments-extraction

# Restart application
pm2 restart docx-comments-extraction

# Stop application
pm2 stop docx-comments-extraction

# Monitor resources
pm2 monit

# View detailed info
pm2 info docx-comments-extraction
```

### Optional: Nginx Reverse Proxy

For production, use nginx as a reverse proxy:

1. Install nginx:
```bash
sudo apt-get install -y nginx
```

2. Create nginx configuration:
```bash
sudo nano /etc/nginx/sites-available/docx-comments
```

3. Add configuration:
```nginx
server {
    listen 80;
    server_name your_domain.com;

    client_max_body_size 50M;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        
        # Increase timeouts for large file processing
        proxy_read_timeout 300s;
        proxy_connect_timeout 300s;
        proxy_send_timeout 300s;
    }
}
```

4. Enable configuration:
```bash
sudo ln -s /etc/nginx/sites-available/docx-comments /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

5. Update firewall:
```bash
sudo ufw allow 'Nginx Full'
sudo ufw delete allow 3000
```

### Monitoring and Logging

#### Application Logs

PM2 manages logs automatically:
- Error logs: `./logs/err.log`
- Output logs: `./logs/out.log`
- Combined logs: `./logs/combined.log`

View logs:
```bash
pm2 logs docx-comments-extraction
pm2 logs docx-comments-extraction --lines 100
```

#### System Monitoring

Monitor server resources:
```bash
# PM2 monitoring
pm2 monit

# System resources
htop
df -h
free -h
```

#### Log Rotation

Configure log rotation to prevent disk space issues:

```bash
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
```

### Health Checks

The application provides a health check endpoint:

```bash
curl http://localhost:3000/health
```

### Troubleshooting

#### Puppeteer Issues

If PDF generation fails:

```bash
# Check Chromium installation
which chromium-browser

# Test Puppeteer
node -e "const puppeteer = require('puppeteer'); puppeteer.launch().then(browser => { console.log('Puppeteer OK'); browser.close(); });"
```

#### Permission Issues

```bash
# Fix permissions
sudo chown -R $USER:$USER /var/www/docx-comments-extraction
chmod -R 755 /var/www/docx-comments-extraction
```

#### Memory Issues

If processing large files causes memory issues:

```bash
# Increase PM2 memory limit in ecosystem.config.js
max_memory_restart: '2G'  # Increase from 1G

# Restart with new config
pm2 restart ecosystem.config.js
```

### Backup and Recovery

Regular backups recommended:

```bash
# Backup uploaded files (if storing)
tar -czf backup-$(date +%Y%m%d).tar.gz uploads/

# Backup logs
tar -czf logs-backup-$(date +%Y%m%d).tar.gz logs/
```

### Security Recommendations

1. **Keep packages updated**: Run `npm audit` regularly
2. **Use HTTPS**: Configure SSL/TLS with Let's Encrypt
3. **Firewall**: Only allow necessary ports
4. **File limits**: Keep 50MB limit or adjust based on needs
5. **Rate limiting**: Consider adding rate limiting for production use

## Development Status

See the [PRD](prds/prd-docx-comments-pdf-export.md) and [Task List](tasks/tasks-prd-docx-comments-pdf-export.md) for implementation progress.

## License

ISC

