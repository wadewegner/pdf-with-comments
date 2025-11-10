# Deployment Guide - DigitalOcean Droplet

Complete guide to deploying the DOCX Comments Extraction application on a DigitalOcean droplet.

---

## Table of Contents

1. [Create DigitalOcean Droplet](#1-create-digitalocean-droplet)
2. [Initial Server Setup](#2-initial-server-setup)
3. [Install Dependencies](#3-install-dependencies)
4. [Clone and Setup Application](#4-clone-and-setup-application)
5. [Configure PM2 Process Manager](#5-configure-pm2-process-manager)
6. [Setup Firewall](#6-setup-firewall)
7. [Optional: Setup Nginx Reverse Proxy](#7-optional-setup-nginx-reverse-proxy)
8. [Optional: Setup Domain and SSL](#8-optional-setup-domain-and-ssl)
9. [Verification and Testing](#9-verification-and-testing)
10. [Maintenance and Updates](#10-maintenance-and-updates)
11. [Troubleshooting](#11-troubleshooting)

---

## 1. Create DigitalOcean Droplet

### 1.1 Login to DigitalOcean
- Go to https://cloud.digitalocean.com
- Login to your account
- Click **Create** → **Droplets**

### 1.2 Choose Configuration

**Operating System:**
- Select **Ubuntu 22.04 (LTS) x64**

**Droplet Plan:**
- **Recommended:** Basic - Regular - $12/month (2GB RAM, 1 vCPU, 50GB SSD)
- **Minimum:** $6/month (1GB RAM) - may struggle with large files
- **Better:** $18/month (2GB RAM, 2 vCPU) - for better performance

**Datacenter Region:**
- Choose closest to your users (e.g., New York, San Francisco, London)

**Authentication:**
- **SSH Key (Recommended)** - More secure
  - Click "New SSH Key"
  - On your local machine, generate key if you don't have one:
    ```bash
    ssh-keygen -t ed25519 -C "your_email@example.com"
    ```
  - Copy public key:
    ```bash
    cat ~/.ssh/id_ed25519.pub
    ```
  - Paste into DigitalOcean and give it a name
  
- **Password** - Simpler but less secure
  - Choose a strong password
  - Will be emailed to you

**Hostname:**
- Give it a meaningful name: `docx-comments-extraction`

**Tags (Optional):**
- Add tags like `production`, `nodejs`, `app`

### 1.3 Create Droplet
- Click **Create Droplet**
- Wait 1-2 minutes for provisioning
- Note the **IP address** once ready (e.g., `167.99.123.45`)

---

## 2. Initial Server Setup

### 2.1 SSH Into Your Droplet

**If using SSH key:**
```bash
ssh root@YOUR_DROPLET_IP
```

**If using password:**
```bash
ssh root@YOUR_DROPLET_IP
# Enter the password from your email
```

**First time connecting:**
- You'll see: "The authenticity of host can't be established"
- Type `yes` and press Enter

### 2.2 Update System Packages

Once logged in, update all packages:

```bash
apt update
apt upgrade -y
```

This may take 2-5 minutes.

### 2.3 Create Non-Root User (Security Best Practice)

```bash
# Create new user
adduser appuser

# You'll be prompted for:
# - Password: Choose a strong password
# - Full Name: Can leave blank or enter your name
# - Other info: Press Enter to skip

# Add user to sudo group
usermod -aG sudo appuser

# Switch to new user
su - appuser
```

**Note:** For the rest of this guide, we'll use `appuser`. If you skip this step and stay as `root`, adjust commands accordingly.

### 2.4 Setup SSH for New User (If Using SSH Keys)

Still as `appuser`:

```bash
# Create .ssh directory
mkdir -p ~/.ssh

# Copy authorized keys from root
sudo cp /root/.ssh/authorized_keys ~/.ssh/
sudo chown appuser:appuser ~/.ssh/authorized_keys
chmod 700 ~/.ssh
chmod 600 ~/.ssh/authorized_keys

# Exit and reconnect as new user
exit
exit

# SSH back in as appuser
ssh appuser@YOUR_DROPLET_IP
```

---

## 3. Install Dependencies

### 3.1 Install Node.js 20.x

```bash
# Download and install NodeSource repository
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -

# Install Node.js
sudo apt install -y nodejs

# Verify installation
node --version  # Should show v20.x.x
npm --version   # Should show 10.x.x or higher
```

### 3.2 Install Git

```bash
sudo apt install -y git

# Verify
git --version
```

### 3.3 Install Puppeteer/Chromium Dependencies

This is the most important step - Puppeteer needs many system libraries:

```bash
sudo apt install -y \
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

This will take 2-3 minutes.

### 3.4 Install PM2 (Process Manager)

```bash
sudo npm install -g pm2

# Verify
pm2 --version
```

---

## 4. Clone and Setup Application

### 4.1 Setup SSH Key for GitHub (If Repo is Private)

**If your repo is public, skip to 4.2**

```bash
# Generate SSH key on droplet
ssh-keygen -t ed25519 -C "your_email@example.com"
# Press Enter for all prompts (use defaults)

# Display public key
cat ~/.ssh/id_ed25519.pub

# Copy the output
```

**Add to GitHub:**
- Go to GitHub.com → Your Repository → Settings → Deploy Keys
- Click "Add deploy key"
- Paste the key, give it a name
- Check "Allow write access" if you want to push from server
- Click "Add key"

### 4.2 Clone Repository

```bash
# Create directory for apps
mkdir -p ~/apps
cd ~/apps

# Clone repository (adjust URL to your repo)
# For public repo:
git clone https://github.com/YOUR_USERNAME/docx-comments-extraction.git

# For private repo (after adding deploy key):
git clone git@github.com:YOUR_USERNAME/docx-comments-extraction.git

# Enter directory
cd docx-comments-extraction
```

### 4.3 Install Node Dependencies

```bash
npm install --production

# This will take 3-5 minutes due to Puppeteer downloading Chromium
```

**Expected output:**
- You should see "added XXX packages"
- Puppeteer will download ~170MB of Chromium

### 4.4 Create Required Directories

```bash
mkdir -p uploads output logs
```

### 4.5 Test Puppeteer

Verify Puppeteer can launch Chromium:

```bash
node -e "const puppeteer = require('puppeteer'); puppeteer.launch().then(browser => { console.log('✓ Puppeteer OK'); browser.close(); }).catch(err => console.error('✗ Puppeteer Error:', err));"
```

**Expected output:** `✓ Puppeteer OK`

**If you see errors**, see [Troubleshooting](#11-troubleshooting) section.

### 4.6 Test Application

Quick test to make sure the server starts:

```bash
npm start
```

**Expected output:**
```
Server running on http://localhost:3000
Upload your DOCX files to extract comments!
```

Press `Ctrl+C` to stop.

---

## 5. Configure PM2 Process Manager

PM2 will keep your application running, restart it if it crashes, and start it automatically on server reboot.

### 5.1 Start Application with PM2

```bash
# Start using the ecosystem config file
pm2 start ecosystem.config.js

# Or start directly
pm2 start server.js --name docx-comments
```

### 5.2 Verify Application is Running

```bash
pm2 status
```

**Expected output:**
```
┌────┬────────────────────┬──────────┬──────┬───────────┬──────────┐
│ id │ name               │ mode     │ ↺    │ status    │ cpu      │
├────┼────────────────────┼──────────┼──────┼───────────┼──────────┤
│ 0  │ docx-comments-...  │ fork     │ 0    │ online    │ 0%       │
└────┴────────────────────┴──────────┴──────┴───────────┴──────────┘
```

### 5.3 View Logs

```bash
# View all logs
pm2 logs

# View last 100 lines
pm2 logs --lines 100

# View only errors
pm2 logs --err

# Press Ctrl+C to exit log view
```

### 5.4 Save PM2 Configuration

```bash
# Save current PM2 processes
pm2 save

# Setup PM2 to start on system boot
pm2 startup systemd

# This will output a command - copy and run it
# It will look like:
# sudo env PATH=$PATH:/usr/bin /usr/lib/node_modules/pm2/bin/pm2 startup systemd -u appuser --hp /home/appuser

# Run the command it outputs (copy the exact command from your output)
```

### 5.5 Useful PM2 Commands

```bash
# Restart application
pm2 restart docx-comments-extraction

# Stop application
pm2 stop docx-comments-extraction

# View detailed info
pm2 info docx-comments-extraction

# Monitor resource usage (press Ctrl+C to exit)
pm2 monit

# Delete from PM2
pm2 delete docx-comments-extraction
```

---

## 6. Setup Firewall

Secure your server by allowing only necessary ports.

### 6.1 Check Current Firewall Status

```bash
sudo ufw status
```

### 6.2 Configure Firewall Rules

```bash
# Allow SSH (IMPORTANT: Do this first!)
sudo ufw allow OpenSSH

# Allow port 3000 (our application)
sudo ufw allow 3000

# Enable firewall
sudo ufw enable

# You'll see: "Command may disrupt existing ssh connections"
# Type 'y' and press Enter

# Verify rules
sudo ufw status
```

**Expected output:**
```
Status: active

To                         Action      From
--                         ------      ----
OpenSSH                    ALLOW       Anywhere
3000                       ALLOW       Anywhere
```

---

## 7. Optional: Setup Nginx Reverse Proxy

Use Nginx to:
- Serve on port 80 (standard HTTP)
- Add SSL/HTTPS
- Better production setup
- Custom domain support

### 7.1 Install Nginx

```bash
sudo apt install -y nginx

# Verify installation
nginx -v
```

### 7.2 Create Nginx Configuration

```bash
sudo nano /etc/nginx/sites-available/docx-comments
```

Paste this configuration:

```nginx
server {
    listen 80;
    server_name YOUR_DOMAIN_OR_IP;  # Change this to your domain or droplet IP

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
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Increase timeouts for large file processing
        proxy_read_timeout 300s;
        proxy_connect_timeout 300s;
        proxy_send_timeout 300s;
    }
}
```

**Save and exit:** `Ctrl+X`, then `Y`, then `Enter`

### 7.3 Enable Configuration

```bash
# Create symbolic link
sudo ln -s /etc/nginx/sites-available/docx-comments /etc/nginx/sites-enabled/

# Test configuration
sudo nginx -t

# Expected output: "syntax is ok" and "test is successful"

# Restart Nginx
sudo systemctl restart nginx

# Enable Nginx to start on boot
sudo systemctl enable nginx
```

### 7.4 Update Firewall for Nginx

```bash
# Allow HTTP (port 80)
sudo ufw allow 'Nginx Full'

# Remove direct access to port 3000 (now behind Nginx)
sudo ufw delete allow 3000

# Verify
sudo ufw status
```

---

## 8. Optional: Setup Domain and SSL

### 8.1 Point Domain to Droplet

**In your domain registrar (e.g., Namecheap, GoDaddy):**
1. Go to DNS settings
2. Add an A record:
   - **Host:** `@` (for root domain) or `docx` (for subdomain)
   - **Value:** Your droplet IP address
   - **TTL:** 300 (5 minutes)
3. Wait 5-30 minutes for DNS propagation

**Verify DNS:**
```bash
nslookup yourdomain.com
# Should show your droplet IP
```

### 8.2 Install Certbot (Let's Encrypt SSL)

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Obtain SSL certificate
sudo certbot --nginx -d yourdomain.com

# Follow prompts:
# - Enter email address
# - Agree to terms (Y)
# - Share email with EFF (optional - your choice)
# - Certbot will automatically configure Nginx for HTTPS

# Test auto-renewal
sudo certbot renew --dry-run
```

**Your site is now available at:**
- `https://yourdomain.com` (secure)
- HTTP will auto-redirect to HTTPS

---

## 9. Verification and Testing

### 9.1 Check Application is Accessible

**If using Nginx + domain:**
```bash
curl http://yourdomain.com
```

**If using direct port 3000:**
```bash
curl http://YOUR_DROPLET_IP:3000
```

**Expected:** HTML output of the upload page

### 9.2 Test in Browser

Open browser and go to:
- With Nginx: `http://yourdomain.com` or `http://YOUR_DROPLET_IP`
- Direct: `http://YOUR_DROPLET_IP:3000`

**You should see:** The DOCX Comments Extraction upload interface

### 9.3 Test File Upload

1. Upload a DOCX file with comments
2. Click "Generate PDF with Comments"
3. Verify PDF downloads with comments visible

### 9.4 Check Logs

```bash
# PM2 logs
pm2 logs docx-comments-extraction --lines 50

# Nginx logs (if using Nginx)
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

---

## 10. Maintenance and Updates

### 10.1 Deploying Updates

When you have code changes to deploy:

```bash
# SSH into server
ssh appuser@YOUR_DROPLET_IP

# Navigate to app directory
cd ~/apps/docx-comments-extraction

# Pull latest changes
git pull origin main

# Install any new dependencies
npm install --production

# Restart application
pm2 restart docx-comments-extraction

# Check logs
pm2 logs docx-comments-extraction --lines 20
```

### 10.2 Monitor Application

```bash
# View PM2 status
pm2 status

# View resource usage
pm2 monit

# View detailed info
pm2 info docx-comments-extraction

# Check disk space
df -h

# Check memory usage
free -h

# Check system resources
htop  # Press 'q' to quit
```

### 10.3 Backup Important Data

```bash
# Backup logs (if needed)
tar -czf logs-backup-$(date +%Y%m%d).tar.gz ~/apps/docx-comments-extraction/logs/

# Download to local machine
# Run this from your LOCAL machine:
scp appuser@YOUR_DROPLET_IP:~/logs-backup-*.tar.gz ~/Downloads/
```

### 10.4 Update System Packages

Run monthly:

```bash
sudo apt update
sudo apt upgrade -y
sudo apt autoremove -y

# Reboot if kernel was updated
sudo reboot

# After reboot, verify app started
pm2 status
```

### 10.5 Rotate PM2 Logs

Prevent logs from growing too large:

```bash
# Install PM2 log rotate module
pm2 install pm2-logrotate

# Configure log rotation
pm2 set pm2-logrotate:max_size 10M      # Rotate when logs reach 10MB
pm2 set pm2-logrotate:retain 7          # Keep 7 rotated logs
pm2 set pm2-logrotate:compress true     # Compress old logs
```

---

## 11. Troubleshooting

### Problem: Puppeteer fails to launch

**Error:** `Error: Failed to launch the browser process`

**Solution:**
```bash
# Install missing dependencies
sudo apt install -y chromium-browser fonts-liberation libappindicator3-1 libatk-bridge2.0-0 libatk1.0-0 libcups2 libdrm2 libgbm1 libgtk-3-0 libnss3 libxcomposite1 libxdamage1 libxrandr2

# Test Puppeteer again
node -e "const puppeteer = require('puppeteer'); puppeteer.launch().then(b => { console.log('OK'); b.close(); });"
```

### Problem: Port 3000 already in use

**Error:** `Error: listen EADDRINUSE: address already in use :::3000`

**Solution:**
```bash
# Find process using port 3000
sudo lsof -i :3000

# Kill the process (replace PID with actual process ID)
kill -9 PID

# Or restart PM2
pm2 restart all
```

### Problem: Cannot connect to application

**Check 1: Is application running?**
```bash
pm2 status
# If not running:
pm2 start ecosystem.config.js
```

**Check 2: Is firewall blocking?**
```bash
sudo ufw status
# Should show port 3000 or Nginx allowed
```

**Check 3: Is Nginx running?**
```bash
sudo systemctl status nginx
# If not running:
sudo systemctl start nginx
```

**Check 4: Check application logs**
```bash
pm2 logs docx-comments-extraction --err --lines 50
```

### Problem: Nginx 502 Bad Gateway

**Cause:** Nginx can't connect to Node.js application

**Solution:**
```bash
# Check if app is running
pm2 status

# Restart app
pm2 restart docx-comments-extraction

# Check Nginx error log
sudo tail -f /var/log/nginx/error.log

# Test Nginx config
sudo nginx -t
```

### Problem: Out of disk space

**Check disk usage:**
```bash
df -h
```

**Clean up:**
```bash
# Remove old logs
rm -rf ~/apps/docx-comments-extraction/logs/*

# Clean apt cache
sudo apt clean
sudo apt autoremove -y

# Find large files
du -h ~/apps/docx-comments-extraction | sort -rh | head -20
```

### Problem: Out of memory

**Symptoms:** Application crashes or slow

**Check memory:**
```bash
free -h
pm2 monit
```

**Solution 1: Add swap**
```bash
# Create 2GB swap file
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile

# Make permanent
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

**Solution 2: Upgrade droplet**
- Upgrade to droplet with more RAM (2GB → 4GB)

### Problem: Application not starting after reboot

**Solution:**
```bash
# Check PM2 startup configuration
pm2 startup

# Copy and run the command it outputs

# Save PM2 processes
pm2 save

# Reboot to test
sudo reboot

# After reboot, check
pm2 status
```

---

## Quick Reference Commands

```bash
# SSH into server
ssh appuser@YOUR_DROPLET_IP

# Navigate to app
cd ~/apps/docx-comments-extraction

# Pull updates
git pull origin main
npm install --production

# PM2 commands
pm2 status
pm2 restart docx-comments-extraction
pm2 logs docx-comments-extraction
pm2 monit

# Nginx commands
sudo systemctl status nginx
sudo systemctl restart nginx
sudo nginx -t
sudo tail -f /var/log/nginx/error.log

# Firewall
sudo ufw status
sudo ufw allow 3000
sudo ufw reload

# System
df -h          # Disk space
free -h        # Memory usage
htop           # System monitor
sudo reboot    # Reboot server
```

---

## Security Best Practices

1. **Keep system updated:**
   ```bash
   sudo apt update && sudo apt upgrade -y
   ```

2. **Use SSH keys instead of passwords**

3. **Don't use root user** - use `appuser` or similar

4. **Configure firewall** - only allow necessary ports

5. **Enable automatic security updates:**
   ```bash
   sudo apt install -y unattended-upgrades
   sudo dpkg-reconfigure --priority=low unattended-upgrades
   ```

6. **Regular backups** - backup code and data

7. **Monitor logs regularly**
   ```bash
   pm2 logs --lines 100
   ```

8. **Consider fail2ban** to prevent brute-force attacks:
   ```bash
   sudo apt install -y fail2ban
   ```

---

## Support

If you encounter issues not covered here:

1. Check application logs: `pm2 logs docx-comments-extraction`
2. Check system logs: `sudo journalctl -xe`
3. Verify all services are running: `pm2 status`, `sudo systemctl status nginx`
4. Check firewall: `sudo ufw status`
5. Test Puppeteer: See troubleshooting section

---

**Deployment Complete!** 🎉

Your DOCX Comments Extraction application should now be running in production on DigitalOcean.

