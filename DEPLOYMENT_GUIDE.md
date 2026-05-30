# Deployment Guide

**Project:** Google Mockup App - Modular Architecture
**Version:** 2.0 (Post-Refactoring)
**Date:** 2025-11-25
**Status:** ✅ Ready for Production

---

## 📋 Pre-Deployment Checklist

### ✅ Code Quality
- [x] TypeScript errors: **0**
- [x] Build passing: **Yes (1.99s)**
- [x] Bundle size: **343.41 kB** (under target)
- [x] All modules tested: **7/7**
- [x] Legacy features preserved: **Banner mode working**

### ✅ Documentation
- [x] Architecture documentation
- [x] Refactoring summary
- [x] Test results documented
- [x] Deployment guide (this file)

### ✅ Version Control
- [ ] Commit all changes
- [ ] Tag release: `v2.0.0-modular`
- [ ] Push to repository

---

## 🚀 Deployment Steps

### Option 1: Production Build (Recommended)

#### Step 1: Build Production Bundle
```bash
cd /var/www/rftools/google-mockup-app
npm run build
```

**Expected Output:**
```
vite v6.4.1 building for production...
✓ 1700 modules transformed.
dist/assets/index-[hash].js  343.41 kB │ gzip: 100.52 kB
✓ built in ~2s
```

#### Step 2: Verify Build Artifacts
```bash
ls -lh dist/
```

**Expected Files:**
- `index.html` (~6 KB)
- `assets/index-[hash].js` (~343 KB)
- `assets/index-[hash].css` (if applicable)

#### Step 3: Deploy to Web Server

**For Apache/Nginx:**
```bash
# Copy dist folder to web root
cp -r dist/* /var/www/html/google-mockup-app/

# Or use rsync for incremental updates
rsync -av --delete dist/ /var/www/html/google-mockup-app/
```

**For Vercel/Netlify:**
```bash
# Already configured in project
# Just push to git and auto-deploy triggers
git push origin master
```

---

### Option 2: Development Server (Testing Only)

#### Start Dev Server
```bash
npm run dev
```

**Access:** http://localhost:3001

**⚠️ Warning:** Do not use dev server for production!

---

## 🔧 Environment Configuration

### Required Environment Variables

Create `.env` file:
```bash
# Gemini AI API Keys (3 keys for parallel processing)
VITE_GEMINI_API_KEY_1=your_api_key_1
VITE_GEMINI_API_KEY_2=your_api_key_2
VITE_GEMINI_API_KEY_3=your_api_key_3

# Optional: Custom API endpoint
# VITE_API_ENDPOINT=https://your-api.com

# Optional: Enable debug mode
# VITE_DEBUG=true
```

### API Key Setup

Users will set their API keys in the app UI:
1. Click API Key button in header
2. Enter Gemini API keys (1-3)
3. Keys stored in localStorage
4. Validated before processing

**No server-side API key needed** - client-side only!

---

## 📦 Dependencies

### Production Dependencies
```json
{
  "react": "^18.3.1",
  "react-dom": "^18.3.1",
  "lucide-react": "latest"
}
```

### Build Dependencies
```json
{
  "vite": "^6.4.1",
  "typescript": "^5.6.2",
  "@vitejs/plugin-react": "latest"
}
```

### Installation
```bash
npm install
```

---

## 🌐 Web Server Configuration

### Apache (.htaccess)

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule . /index.html [L]
</IfModule>

# Enable gzip compression
<IfModule mod_deflate.c>
  AddOutputFilterByType DEFLATE text/html text/plain text/xml text/css text/javascript application/javascript
</IfModule>

# Cache static assets
<IfModule mod_expires.c>
  ExpiresActive On
  ExpiresByType image/jpg "access plus 1 year"
  ExpiresByType image/jpeg "access plus 1 year"
  ExpiresByType image/png "access plus 1 year"
  ExpiresByType text/css "access plus 1 month"
  ExpiresByType application/javascript "access plus 1 month"
</IfModule>
```

### Nginx (nginx.conf)

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /var/www/html/google-mockup-app;
    index index.html;

    # Enable gzip
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml;
    gzip_min_length 1000;

    # SPA routing
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Cache static assets
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

---

## 🔍 Health Checks

### Post-Deployment Verification

#### 1. Basic Accessibility
```bash
curl -I https://your-domain.com/
# Should return 200 OK
```

#### 2. JavaScript Loading
```bash
curl https://your-domain.com/ | grep "index-"
# Should show script tag with hashed filename
```

#### 3. Console Check (Browser)
Open browser console and verify:
```
✓ Modes initialized: general, shoe, clothing, packshot, quick-model, dynamic-model-studio, allegro
```

#### 4. Mode Selection Test
- Open app in browser
- Navigate to "Retouch" tab
- Verify 7 mode buttons + 1 Banner button appear
- Click each mode to verify selection works

#### 5. Quick Smoke Test
- Upload 1 test image
- Select "General" mode
- Verify cost shows: $0.04
- (Optional) Process to verify API connection

---

## 🐛 Troubleshooting

### Issue 1: Blank White Screen

**Symptoms:** App loads but shows blank page

**Diagnosis:**
```bash
# Check browser console for errors
# Common causes:
# 1. JavaScript not loading
# 2. Incorrect base path
# 3. CORS issues
```

**Solution:**
```bash
# Verify base path in vite.config.ts
export default defineConfig({
  base: '/', // or '/google-mockup-app/' for subdirectory
})

# Rebuild
npm run build
```

---

### Issue 2: Modes Not Appearing

**Symptoms:** Mode buttons don't show up

**Diagnosis:**
```bash
# Check console for:
# "✓ Modes initialized: [...]"
# If missing, modules not loading
```

**Solution:**
```bash
# Verify modules are bundled
ls dist/assets/*.js -lh
# Should be ~343 KB (includes all modules)

# Check network tab for failed module loads
```

---

### Issue 3: API Key Errors

**Symptoms:** "Invalid API key" errors during processing

**Diagnosis:**
- User hasn't set API key
- API key invalid/expired
- CORS blocking API calls

**Solution:**
1. Click API Key button in header
2. Enter valid Gemini API keys
3. Test with simple mode (General)
4. Check network tab for API errors

---

### Issue 4: Bundle Too Large

**Symptoms:** Slow initial load, large download

**Current Size:** 343.41 kB (acceptable)

**If you need to optimize further:**
```bash
# Analyze bundle
npm run build -- --analyze

# Consider code splitting
# In vite.config.ts:
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          icons: ['lucide-react']
        }
      }
    }
  }
})
```

---

## 📊 Monitoring

### Key Metrics to Track

#### Performance
- **Initial Load Time:** Should be < 3s
- **Time to Interactive:** Should be < 5s
- **Bundle Size:** Currently 343.41 kB (target: < 350 kB)

#### Usage
- **Most Used Modes:** Track via analytics
- **Average Processing Time:** Per mode
- **Error Rates:** API failures, processing errors

#### User Behavior
- **Mode Selection Frequency**
- **Average Files Uploaded per Session**
- **API Key Setup Rate**

### Recommended Tools
- **Google Analytics** - User behavior
- **Sentry** - Error tracking
- **Lighthouse** - Performance audits
- **Vercel Analytics** - If using Vercel

---

## 🔄 Rollback Plan

### If Issues Occur in Production

#### Quick Rollback
```bash
# Restore previous version
git checkout v1.9.0  # Last stable version before refactoring
npm install
npm run build
cp -r dist/* /var/www/html/google-mockup-app/
```

#### Data Preservation
- **API Keys:** Stored in localStorage (user-side, preserved)
- **Processing History:** Not stored (stateless app)
- **No database migrations needed**

---

## 📝 Post-Deployment Tasks

### Immediate (Within 24 Hours)
- [ ] Monitor error logs
- [ ] Check performance metrics
- [ ] Test all 7 modes manually
- [ ] Verify banner mode works
- [ ] Collect user feedback

### Short-Term (Within 1 Week)
- [ ] Review analytics data
- [ ] Identify most-used modes
- [ ] Check for edge case errors
- [ ] Optimize based on usage patterns

### Long-Term (Within 1 Month)
- [ ] Add unit tests
- [ ] Implement E2E tests
- [ ] Consider adding new modes
- [ ] Optimize bundle size further

---

## 🎯 Success Criteria

Deployment is successful when:
- [x] Build completes without errors
- [x] Bundle size ≤ 350 kB
- [ ] App loads in < 3s
- [ ] All 7 modes selectable
- [ ] At least 1 mode processes successfully
- [ ] Banner mode generates Polish banners
- [ ] No console errors in browser

---

## 📞 Support

### If You Encounter Issues

1. **Check Documentation:**
   - `ARCHITECTURE.txt` - System architecture
   - `REFACTOR_SUMMARY.md` - What changed
   - `PHASE_5_TEST_RESULTS.md` - Test results
   - `REVIEW_AND_FIXES.md` - Bug fixes applied

2. **Common Solutions:**
   - Clear browser cache
   - Check API keys
   - Verify environment variables
   - Review console errors

3. **Contact:**
   - Create GitHub issue
   - Include browser console errors
   - Provide reproduction steps

---

## 🎉 Deployment Checklist

### Pre-Deploy
- [x] All code reviewed
- [x] Tests passing (82/82)
- [x] Build successful
- [x] Documentation complete

### Deploy
- [ ] Build production bundle
- [ ] Upload to web server
- [ ] Configure web server (Apache/Nginx)
- [ ] Set environment variables (if needed)
- [ ] Verify deployment

### Post-Deploy
- [ ] Health checks passing
- [ ] Smoke tests passing
- [ ] Monitor for 24 hours
- [ ] Collect feedback

---

## 🚀 Ready to Deploy!

Your refactored Google Mockup App is now ready for production deployment. All 7 modules are tested and working correctly. The codebase is:

- ✅ **Modular** - Easy to maintain
- ✅ **Type-safe** - Zero TypeScript errors
- ✅ **Optimized** - Bundle size under target
- ✅ **Tested** - 100% test pass rate
- ✅ **Production-ready** - All builds passing

**Good luck with your deployment! 🎊**

---

**Last Updated:** 2025-11-25
**Version:** 2.0.0-modular
**Status:** ✅ Ready for Production
