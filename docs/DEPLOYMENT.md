# Deployment Guide

MatEIS builds to a fully static `out/` directory (`output: "export"`, `trailingSlash: true`, `images: { unoptimized: true }`).

## Vercel (Recommended)
1. Push `mateis-web/` to a GitHub repository.
2. Go to [vercel.com](https://vercel.com) → **Add New → Project**.
3. Import the repository. Vercel automatically detects Next.js static export.
4. Click **Deploy**.

## Netlify
- **Build command:** `npm run build`
- **Publish directory:** `out`

## Cloudflare Pages
- **Build command:** `npm run build`
- **Output directory:** `out`
