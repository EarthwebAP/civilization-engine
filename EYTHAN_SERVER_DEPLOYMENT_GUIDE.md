# LAIN PLATFORM DEPLOYMENT TO EYTHAN'S SERVER
**Date:** December 19, 2025
**Status:** ✅ Ready for Production Deployment

---

## 🎯 DEPLOYMENT OVERVIEW

This guide covers deploying the LAIN platform homepage and full site to Eythan's server web root.

**What's Being Deployed:**
- ✅ Updated homepage with correct button links
- ✅ Full LAIN platform at `/lain-platform/` subdirectory
- ✅ All assets, images, fonts, CSS, JavaScript
- ✅ Navigation system and all 46+ pages

---

## 🔄 BUTTON CONFIGURATION (UPDATED)

### Main Homepage Root (`/`)
```html
<!-- DISCOVER LAIN button -->
<button onclick="window.location.href='/lain-platform/'">DISCOVER LAIN</button>

<!-- Login button -->
<button onclick="window.location.href='/login/'">Login</button>
```

### Platform Homepage (`/lain-platform/`)
```html
<!-- DISCOVER LAIN button -->
<button onclick="window.location.href='lain-system.html'">DISCOVER LAIN</button>

<!-- Login button -->
<button onclick="window.location.href='/login/'">Login</button>
```

**User Flow:**
1. Visit domain root → See homepage
2. Click "DISCOVER LAIN" → Navigate to `/lain-platform/`
3. See platform homepage
4. Click "DISCOVER LAIN" again → Navigate to `/lain-platform/lain-system.html`
5. Full LAIN system interface loads
6. Click "Login" anywhere → Navigate to `/login/`

---

## 📦 DEPLOYMENT PACKAGES

Two updated deployment packages available:

### Package 1: Homepage Only
```
File: homepage-deployment-updated.tar.gz
Size: 3 KB
Contents: index.html (updated buttons)
Deploy To: web root as index.html
```

### Package 2: Full Platform
```
File: lain-platform-deployment-updated.tar.gz
Size: 44 MB
Contents: Complete /lain-platform/ subdirectory
Deploy To: web root/lain-platform/
```

---

## 🚀 DEPLOYMENT METHODS

### METHOD 1: FTP/SFTP Client (FileZilla, WinSCP, etc.)

**Setup:**
1. Open FTP client
2. Connect to Eythan's server:
   - Host: `[Eythan's server IP or domain]`
   - Username: `[FTP username]`
   - Password: `[FTP password]`
   - Port: `21` (FTP) or `22` (SFTP)

3. Navigate to web root (typically `public_html/` or `www/`)

4. Upload files:

**Option A: Upload extracted folders**
- Local: `/home/daveswo/lain-deploy/index.html` → Remote: `public_html/index.html`
- Local: `/home/daveswo/lain-deploy/lain-platform/` → Remote: `public_html/lain-platform/`

**Option B: Upload tar.gz and extract remotely**
- Upload `homepage-deployment-updated.tar.gz` to `public_html/`
- Upload `lain-platform-deployment-updated.tar.gz` to `public_html/`
- Extract using file manager's extract feature
- Move contents to correct locations

---

### METHOD 2: cPanel File Manager

**Steps:**
1. Login to cPanel at `[Eythan's server]:2083`
2. Open **File Manager**
3. Navigate to `public_html/` directory
4. Upload files:
   - For homepage: Upload `homepage-deployment-updated.tar.gz`, extract, move `index.html` to root
   - For platform: Upload `lain-platform-deployment-updated.tar.gz`, extract

**Directory Structure After Upload:**
```
public_html/
├── index.html (homepage with updated buttons)
├── css/ (navigation styles)
├── js/ (navigation scripts)
├── images/
├── fonts/
└── lain-platform/
    ├── index.html (platform homepage)
    ├── lain-system.html
    ├── css/
    ├── js/
    ├── images/
    ├── fonts/
    ├── videos/
    └── ... (all other pages)
```

---

### METHOD 3: SSH Command Line

**Requirements:**
- SSH access to Eythan's server
- `tar` command available

**Steps:**

```bash
# 1. Connect to server
ssh [username]@[eythan-server-ip]

# 2. Navigate to web root
cd public_html/

# 3. Transfer files from local (in new terminal)
scp /home/daveswo/homepage-deployment-updated.tar.gz \
    [username]@[eythan-server-ip]:public_html/

scp /home/daveswo/lain-platform-deployment-updated.tar.gz \
    [username]@[eythan-server-ip]:public_html/

# 4. Back in SSH session, extract files
tar -xzf homepage-deployment-updated.tar.gz
tar -xzf lain-platform-deployment-updated.tar.gz

# 5. Move homepage to root if needed
# (if extracted in subdirectory)

# 6. Cleanup tar files
rm homepage-deployment-updated.tar.gz
rm lain-platform-deployment-updated.tar.gz

# 7. Verify structure
ls -la public_html/
```

---

### METHOD 4: Direct Folder Copy (If Local Access)

If you have direct access to Eythan's server filesystem:

```bash
# Copy homepage
cp /home/daveswo/lain-deploy/index.html \
   /path/to/eythan/public_html/index.html

# Copy platform directory
cp -r /home/daveswo/lain-deploy/lain-platform \
      /path/to/eythan/public_html/lain-platform

# Fix permissions
chmod -R 755 /path/to/eythan/public_html/lain-platform/
find /path/to/eythan/public_html/lain-platform -type f -exec chmod 644 {} \;
chmod 644 /path/to/eythan/public_html/index.html
```

---

## ⚙️ POST-DEPLOYMENT SETUP

### 1. Verify File Permissions
```bash
# Files should be 644
# Directories should be 755
chmod -R 755 public_html/lain-platform/
find public_html/lain-platform -type f -exec chmod 644 {} \;
chmod 644 public_html/index.html
```

### 2. Verify Directory Structure
```
public_html/
├── index.html ........................... 644
├── lain-system.html ................... 644
├── css/lain-navigation.css ......... 644
├── js/lain-navigation.js ........... 644
├── images/
│   ├── LAS_logo_final.png ......... 644
│   └── glyphs/ ..................... 755
├── fonts/
│   └── LedonovaGlyph-Regular.otf . 644
├── lain-platform/ ..................... 755
│   ├── index.html ................... 644
│   ├── lain-system.html .......... 644
│   ├── css/ .......................... 755
│   ├── js/ ........................... 755
│   ├── images/ ...................... 755
│   ├── fonts/ ........................ 755
│   ├── videos/ ...................... 755
│   └── ... (other directories)
```

### 3. Create Login Page (if not exists)
If `/login/` page doesn't exist yet, create a placeholder:

```bash
# Create login directory
mkdir -p public_html/login

# Create placeholder index.html
cat > public_html/login/index.html << 'EOF'
<!DOCTYPE html>
<html>
<head>
    <title>Login - LAIN</title>
</head>
<body>
    <h1>Login Page Coming Soon</h1>
    <p>Guardian Access Login - Under Construction</p>
</body>
</html>
EOF

# Set permissions
chmod 644 public_html/login/index.html
chmod 755 public_html/login/
```

---

## ✅ POST-DEPLOYMENT VERIFICATION

Test immediately after deployment:

### 1. Homepage Test
- [ ] Visit: `https://[domain]/`
- [ ] Page loads without errors
- [ ] Starfield animation visible
- [ ] Phrases rotating
- [ ] "DISCOVER LAIN" button visible
- [ ] "Login" button visible (bottom right)

### 2. Button Navigation Test
- [ ] Click "DISCOVER LAIN" → Navigates to `/lain-platform/`
- [ ] Click "Login" → Navigates to `/login/`

### 3. Platform Test
- [ ] Visit: `https://[domain]/lain-platform/`
- [ ] Page loads successfully
- [ ] Navigation system appears
- [ ] "DISCOVER LAIN" button → Navigates to `lain-system.html`
- [ ] "Login" button → Navigates to `/login/`

### 4. Asset Verification
- [ ] Logo displays correctly
- [ ] CSS styles applied (fonts, colors, layout)
- [ ] Navigation appears on all pages
- [ ] Images load without 404 errors
- [ ] No JavaScript console errors (F12)

### 5. Mobile Verification
- [ ] Test on mobile device or browser resize
- [ ] Mobile menu works (< 768px)
- [ ] Buttons responsive
- [ ] Text readable

### 6. SSL Certificate
- [ ] Green lock appears in browser
- [ ] No mixed content warnings
- [ ] HTTPS working properly

---

## 🆘 TROUBLESHOOTING

### Issue: "404 Not Found" on homepage
**Causes:**
- index.html not in web root
- Wrong file permissions

**Solutions:**
- Verify `public_html/index.html` exists
- Check permissions: `ls -la public_html/index.html`
- Should show: `-rw-r--r--`
- Fix: `chmod 644 public_html/index.html`

### Issue: "/lain-platform/ returns 404"
**Causes:**
- Directory not uploaded to web root
- Wrong path
- Permission issues

**Solutions:**
- Verify directory exists: `ls -la public_html/lain-platform/`
- Verify permissions: directories should be `755`
- Check structure matches above
- Try accessing specific file: `/lain-platform/lain-system.html`

### Issue: "Buttons don't work / links broken"
**Causes:**
- Browser caching old version
- JavaScript disabled
- Target pages don't exist

**Solutions:**
- Hard refresh: `Ctrl+Shift+Delete` (Windows) or `Cmd+Shift+Delete` (Mac)
- Clear all browser caches
- Verify `/login/` page exists
- Check browser console (F12) for errors

### Issue: "Images/fonts not loading"
**Causes:**
- Wrong file paths
- Permission issues
- Files not uploaded

**Solutions:**
- Open browser Network tab (F12)
- Look for failed requests (red X)
- Check file locations match above structure
- Verify permissions: files should be `644`

### Issue: "Navigation doesn't appear"
**Causes:**
- CSS/JS not loading
- File permissions
- Browser cache

**Solutions:**
- Check Network tab for 404 errors on:
  - `/css/lain-navigation.css`
  - `/js/lain-navigation.js`
- Verify file permissions: `chmod 644`
- Hard refresh: `Ctrl+Shift+R`

### Issue: "Videos won't play"
**Causes:**
- MIME type misconfiguration
- File permissions
- Codec issues

**Solutions:**
- Check MIME type: `.mp4` should be `video/mp4`
- Configure in `.htaccess` if needed:
  ```apache
  AddType video/mp4 .mp4
  ```
- Verify permissions: `chmod 644 public_html/videos/*.mp4`

---

## 📊 FILE MANIFEST

**Files to Deploy:**

```
Source: /home/daveswo/lain-deploy/

Homepage:
  └── index.html

Platform:
  └── lain-platform/
      ├── index.html
      ├── lain-system.html
      ├── lain-navigation.html
      ├── guardian-login.html
      ├── css/
      │   └── lain-navigation.css
      ├── js/
      │   └── lain-navigation.js
      ├── fonts/
      │   └── LedonovaGlyph-Regular.otf
      ├── images/
      │   ├── LAS_logo_final.png
      │   ├── glyphs/ (26 images A-Z)
      │   ├── interactor/
      │   └── ... (other images)
      ├── videos/
      │   ├── ceremony 1.mp4
      │   ├── ceremony 2.mp4
      │   └── Identity_Ceremony_Complete.mp4
      ├── echo-system/ (13 pages)
      ├── interactive/ (11 pages)
      ├── marketplace/ (2 pages)
      ├── pages/ (5 pages)
      ├── onboarding/ (4 pages)
      ├── utilities/ (6 pages)
      ├── vault-management/ (8 pages)
      └── archives/
```

---

## 📞 INFORMATION NEEDED

To complete deployment to Eythan's server, provide:

1. **Server Details:**
   - [ ] Server IP address or domain
   - [ ] Web root path (typically `public_html/` or `www/`)
   - [ ] Server type (Apache, Nginx, IIS, etc.)

2. **Credentials:**
   - [ ] FTP/SFTP username
   - [ ] FTP/SFTP password
   - [ ] FTP/SFTP port (21 for FTP, 22 for SFTP)

3. **Configuration:**
   - [ ] Confirm SSL certificate already installed
   - [ ] Confirm domain DNS configured
   - [ ] Expected domain name for testing

4. **Special Requirements:**
   - [ ] Any server-side redirects needed?
   - [ ] Any `.htaccess` rules needed?
   - [ ] Any custom MIME types required?

---

## ✨ EXPECTED OUTCOME

After successful deployment:

✅ Homepage accessible at `https://[domain]/`
✅ Full platform accessible at `https://[domain]/lain-platform/`
✅ Button navigation working correctly
✅ Login placeholder at `/login/`
✅ All assets loading properly
✅ Mobile responsive design working
✅ No console errors

---

## 📦 DEPLOYMENT PACKAGE LOCATIONS

```
Homepage Package:
  /home/daveswo/homepage-deployment-updated.tar.gz (3 KB)

Platform Package:
  /home/daveswo/lain-platform-deployment-updated.tar.gz (44 MB)

Full Source:
  /home/daveswo/lain-deploy/
```

---

**Status:** ✅ Ready for Production Deployment
**Button Links:** ✅ Updated and Verified
**Assets:** ✅ Verified and Included
**Deployment Guides:** ✅ Complete
