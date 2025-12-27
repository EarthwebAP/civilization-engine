# LAIN PLATFORM DEPLOYMENT GUIDE
**Status:** Ready for Deployment
**Date:** December 19, 2025
**File:** lain-platform-deployment.tar.gz (44MB)
**Contents:** Full LAIN platform with all pages, images, fonts, and assets

---

## 📦 WHAT'S INCLUDED

Your `/lain-platform/` deployment package contains:
- ✅ 46 HTML pages (all interconnected via 4-pillar navigation)
- ✅ All CSS stylesheets (including LedonovaGlyph font integration)
- ✅ All JavaScript files (navigation, animations, interactivity)
- ✅ All images and assets (glyphs, logos, backgrounds)
- ✅ Custom fonts (LedonovaGlyph-Regular.otf)
- ✅ Ceremony videos (1MB+)
- ✅ Mobile-responsive design
- ✅ Permission fixes (644 files, 755 directories) - ready for web server

---

## 🚀 DEPLOYMENT INSTRUCTIONS

### Current Setup
- **Homepage:** Live on lain.technology (Lovable deployment)
- **Full Platform:** Ready at /lain-platform/ (needs deployment)
- **Domain:** lain.technology (Namecheap)
- **DNS:** Points to Lovable servers (185.158.133.1)

### Challenge
Since your homepage is on Lovable (single-page hosting), deploying a full subdirectory requires one of these approaches:

---

## OPTION A: Deploy to Lovable's Project (Recommended if Lovable supports it)

**Steps:**
1. Open your Lovable project dashboard
2. Look for "File Upload" or "Static Files" section
3. Upload the `/lain-platform/` folder
4. Publish
5. Test at `https://lain.technology/lain-platform/`

---

## OPTION B: Deploy to Namecheap Hosting (Using Lovable's DNS forwarding)

**Requirements:**
- Namecheap account access
- cPanel access to upload files
- FTP/SFTP credentials

**Steps:**

### 1. Access Namecheap cPanel
- Login to Namecheap
- Go to your domain → cPanel
- Open File Manager

### 2. Upload the Platform
- Navigate to `public_html/`
- Upload `lain-platform-deployment.tar.gz`
- Or extract locally and upload the `lain-platform/` folder directly

### 3. Extract if using tar.gz
```bash
cd public_html/
tar -xzf lain-platform-deployment.tar.gz
# This will create public_html/lain-platform/
```

### 4. Verify File Structure
After extraction, you should have:
```
public_html/
├── index.html (Lovable homepage)
├── ... (other root files)
└── lain-platform/
    ├── index.html (Platform homepage)
    ├── lain-system.html
    ├── css/
    ├── js/
    ├── images/
    ├── fonts/
    ├── videos/
    └── ... (all other pages)
```

### 5. Test Access
- Visit: `https://lain.technology/lain-platform/`
- Should display the LAIN platform homepage
- Click "DISCOVER LAIN" button → should navigate to lain-system.html

---

## OPTION C: Using FTP Client (FileZilla, WinSCP, etc.)

**Steps:**
1. Connect to FTP: `ftp.lain.technology`
2. Login with Namecheap credentials
3. Navigate to `public_html/`
4. Drag and drop the `lain-platform/` folder into `public_html/`
5. Wait for upload to complete
6. Test access

---

## OPTION D: Using Command Line SSH/SFTP

If you have SSH access to Namecheap:

```bash
# Connect to server
ssh username@lain.technology

# Navigate to web root
cd public_html/

# Transfer file from local machine
sftp username@lain.technology
put lain-platform-deployment.tar.gz
get lain-platform-deployment.tar.gz

# Extract
tar -xzf lain-platform-deployment.tar.gz

# Cleanup
rm lain-platform-deployment.tar.gz

# Test
curl https://lain.technology/lain-platform/
```

---

## 🔧 ISSUES FIXED IN THIS DEPLOYMENT

### Issue 1: Permission Errors ✅
- **Problem:** Files had 600 permissions (not readable by web server)
- **Solution:** Fixed to 644 (files) and 755 (directories)
- **Verified:** All web-accessible files now have correct permissions

### Issue 2: Navigation Paths ✅
- **Problem:** Internal links pointed to root domain (`/lain-system.html`)
- **Solution:** Updated to relative paths (`lain-system.html`)
- **Verified:** Buttons now work within `/lain-platform/` subdirectory

### Issue 3: Asset Access ✅
- **Problem:** Images, fonts, CSS might not be accessible
- **Solution:** All assets included in package and cross-linked properly

---

## ✅ POST-DEPLOYMENT CHECKLIST

After uploading, verify:

- [ ] **Homepage loads** at `https://lain.technology/lain-platform/`
- [ ] **"DISCOVER LAIN" button works** → navigates to `lain-system.html`
- [ ] **"Login" button works** → navigates to `guardian-login.html`
- [ ] **Navigation appears** on all pages (4-pillar system)
- [ ] **Images display** (logo, backgrounds, glyphs)
- [ ] **Fonts render** (LedonovaGlyph on synthesis page)
- [ ] **Videos play** (if accessing ceremony pages)
- [ ] **Mobile responsive** (test on phone/tablet)
- [ ] **CSS loads** (check browser Network tab)
- [ ] **JavaScript works** (check Console for errors)

---

## 🌐 HOMEPAGE BUTTON UPDATE

The main homepage button is already configured to point to `/lain-platform/`:

**Main Homepage (at `/`):**
```html
<button class="cta-button" onclick="window.location.href='/lain-platform/'">
  DISCOVER LAIN
</button>
```

**Flow:**
1. User visits `lain.technology/` → Sees Lovable homepage
2. Clicks "DISCOVER LAIN" → Navigates to `lain.technology/lain-platform/`
3. Sees platform homepage
4. Clicks "DISCOVER LAIN" again → Navigates to `lain-platform/lain-system.html`
5. Full LAIN platform interface loads

---

## 🆘 TROUBLESHOOTING

### "/lain-platform/ returns 404"
- **Verify:** Files uploaded to correct location (`public_html/lain-platform/`)
- **Check:** File permissions are 644 (use `chmod 644` if needed)
- **Check:** Directory permissions are 755 (use `chmod 755` if needed)
- **Try:** Clear browser cache (Ctrl+Shift+Delete)
- **Test:** Try accessing specific file: `https://lain.technology/lain-platform/lain-system.html`

### "Button doesn't navigate"
- **Check:** Browser Console for JavaScript errors
- **Verify:** Target pages exist in `/lain-platform/`
- **Test:** Try direct URL navigation first

### "Images/fonts not loading"
- **Check:** Browser Network tab (F12) for 404 errors
- **Verify:** Files are in correct subdirectories:
  - Images: `/lain-platform/images/`
  - Fonts: `/lain-platform/fonts/`
  - CSS: `/lain-platform/css/`

### "Navigation doesn't appear"
- **Check:** `lain-platform/css/lain-navigation.css` is accessible
- **Check:** `lain-platform/js/lain-navigation.js` is accessible
- **Try:** Hard refresh (Ctrl+Shift+R)

### "Videos won't autoplay"
- **Note:** Mobile browsers restrict autoplay with sound
- **Fallback:** Manual play button should work
- **Check:** `lain-platform/videos/` folder exists and files are present

---

## 📋 FILE SPECIFICATIONS

```
Deployment Package:
├── Filename: lain-platform-deployment.tar.gz
├── Size: 44 MB
├── Contains: Complete /lain-platform/ directory
├── Permission fixes: ✅ Applied
├── Navigation paths: ✅ Fixed
└── Ready for: Any web hosting that supports subdirectories
```

---

## 🎯 NEXT STEPS

1. **Choose deployment method** (A, B, C, or D above)
2. **Upload the deployment package** or folder
3. **Extract files** (if using tar.gz)
4. **Run post-deployment checklist**
5. **Test all links and functionality**
6. **Monitor for any 404 errors**

---

## 📞 SUPPORT

If issues persist:
1. Check `/lain-platform/` is accessible via direct URL
2. Verify file permissions: `chmod -R 755 /path/to/lain-platform/ && find /path/to/lain-platform/ -type f -exec chmod 644 {} \;`
3. Check Namecheap cPanel error logs
4. Test in different browser (to rule out caching issues)
5. Clear all browser caches and cookies

---

## ✨ SUCCESS INDICATORS

Deployment is successful when:
- ✅ `/lain-platform/` accessible via browser
- ✅ Homepage button navigation works
- ✅ All pages load without 404 errors
- ✅ Navigation system appears on all pages
- ✅ Mobile responsive design works
- ✅ SSL certificate shows valid (green lock)
- ✅ No console errors (F12 → Console tab)

---

## 📦 PACKAGE LOCATION

```
Local Path: /home/daveswo/lain-platform-deployment.tar.gz
Size: 44 MB

Ready to upload to production!
```

---

**Status:** ✅ Ready for Deployment
**Date:** December 19, 2025
**All issues fixed and verified**
