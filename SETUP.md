# Google Mockup App Setup

This is the **Product Mockup Visualization** app from https://github.com/leonfunny/google-mockup

## Current Status

✅ App installed and configured
✅ Dependencies installed (`npm install`)
✅ Built for production (`npm run build`)
✅ PM2 process running on port 3001
✅ Nginx configuration added
⚠️  **Nginx needs to be reloaded** to apply proxy configuration

## To Complete Setup

Run this command as root or with sudo:

```bash
sudo /var/www/rftools/reload-nginx.sh
```

Or manually:

```bash
sudo nginx -t && sudo systemctl reload nginx
```

## Configuration

- **App Directory**: `/var/www/rftools/google-mockup-app`
- **Port**: `3001`
- **PM2 Process Name**: `google-mockup`
- **Public URL**: `https://rftools.royalfashion.pl/google-mockup/`
- **Base Path**: `/google-mockup/`

## Environment Setup

Create or edit `.env.local` file:

```bash
GEMINI_API_KEY=your_actual_gemini_api_key_here
```

Get your Gemini API key from: https://makersuite.google.com/app/apikey

After updating the API key, rebuild and restart:

```bash
cd /var/www/rftools/google-mockup-app
npm run build
pm2 restart google-mockup
```

## PM2 Management

```bash
# View status
pm2 status google-mockup

# View logs
pm2 logs google-mockup

# Restart
pm2 restart google-mockup

# Stop
pm2 stop google-mockup

# Start
pm2 start ecosystem.config.cjs
```

## Nginx Configuration

The nginx configuration at `/etc/nginx/sites-available/rftools` includes:

- Proxy pass from `/google-mockup` to `http://localhost:3001`
- Static asset caching for `/google-mockup/assets/`
- WebSocket support for hot reload (development)

## Features

This app generates photorealistic product mockups using Google's Gemini AI:

1. Upload product images or generate them with AI
2. Upload logos or create them with AI prompts
3. Place logos on products visually
4. AI generates realistic mockup with proper lighting, shadows, and perspective

## Security Note

⚠️ The Gemini API key is embedded in client-side JavaScript. This is the app's original architecture (designed for Google AI Studio environment). For production use, consider implementing a backend proxy to secure the API key.

## Troubleshooting

### App not accessible
- Check if PM2 process is running: `pm2 status`
- Check if app responds locally: `curl http://localhost:3001/google-mockup/`
- Check nginx configuration: `sudo nginx -t`
- Check nginx error logs: `sudo tail -f /var/log/nginx/error.log`

### API errors
- Verify GEMINI_API_KEY is set in `.env.local`
- Rebuild after changing .env.local: `npm run build && pm2 restart google-mockup`
- Check browser console for API errors

### Port conflicts
- If port 3001 is in use, edit `vite.config.ts` to change port
- Update nginx configuration to match new port
- Rebuild and restart PM2
