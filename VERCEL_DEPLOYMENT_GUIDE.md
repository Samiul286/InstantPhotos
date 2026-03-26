# Complete Vercel Deployment Guide

This guide will walk you through deploying your Next.js passport photo application to Vercel.

## Prerequisites

- A [Vercel account](https://vercel.com/signup) (free tier works)
- Your code pushed to a Git repository (GitHub, GitLab, or Bitbucket)
- Node.js installed locally (for testing)

## Step 1: Prepare Your Project

### 1.1 Verify Build Configuration

Your `next.config.ts` is already configured correctly for Vercel. The key settings are:

```typescript
typescript: {
  ignoreBuildErrors: true, // Consider fixing TypeScript errors before production
},
reactStrictMode: true,
```

**Important:** Remove `output: "standalone"` if present - Vercel handles this automatically.

### 1.2 Check Package.json Scripts

Your build scripts are correctly configured:
```json
{
  "scripts": {
    "dev": "next dev -p 3000 2>&1 | tee dev.log",
    "build": "next build",
    "start": "next start",
    "lint": "eslint ."
  }
}
```

### 1.3 Test Build Locally

Before deploying, test your build locally:

```bash
npm run build
npm start
```

Visit `http://localhost:3000` to verify everything works.

## Step 2: Push to Git Repository

If you haven't already, push your code to GitHub, GitLab, or Bitbucket:

```bash
git init
git add .
git commit -m "Initial commit - ready for Vercel deployment"
git branch -M main
git remote add origin <your-repository-url>
git push -u origin main
```

## Step 3: Deploy to Vercel

### Option A: Deploy via Vercel Dashboard (Recommended)

1. **Go to Vercel Dashboard**
   - Visit [vercel.com](https://vercel.com)
   - Click "Add New..." → "Project"

2. **Import Your Repository**
   - Click "Import Git Repository"
   - Authorize Vercel to access your Git provider
   - Select your repository

3. **Configure Project**
   - **Project Name:** Choose a name (e.g., `passport-photo-app`)
   - **Framework Preset:** Next.js (auto-detected)
   - **Root Directory:** `./` (leave as default)
   - **Build Command:** `npm run build` (auto-detected)
   - **Output Directory:** `.next` (auto-detected)
   - **Install Command:** `npm install` (auto-detected)

4. **Environment Variables** (Optional)
   
   If you're using Cloudinary for image storage, add these:
   - Click "Environment Variables"
   - Add each variable:
     ```
     CLOUDINARY_CLOUD_NAME=your_cloud_name
     CLOUDINARY_API_KEY=your_api_key
     CLOUDINARY_API_SECRET=your_api_secret
     ```
   
   **Note:** Your app works without these - it processes images in-memory.

5. **Deploy**
   - Click "Deploy"
   - Wait 2-3 minutes for the build to complete
   - You'll get a URL like `https://your-app.vercel.app`

### Option B: Deploy via Vercel CLI

1. **Install Vercel CLI**
   ```bash
   npm install -g vercel
   ```

2. **Login to Vercel**
   ```bash
   vercel login
   ```

3. **Deploy**
   ```bash
   vercel
   ```
   
   Follow the prompts:
   - Set up and deploy? **Y**
   - Which scope? Select your account
   - Link to existing project? **N**
   - What's your project's name? Enter a name
   - In which directory is your code located? **./
   **
   - Want to override settings? **N**

4. **Deploy to Production**
   ```bash
   vercel --prod
   ```

## Step 4: Configure Custom Domain (Optional)

1. Go to your project in Vercel Dashboard
2. Click "Settings" → "Domains"
3. Add your custom domain
4. Follow DNS configuration instructions
5. Wait for DNS propagation (5-60 minutes)

## Step 5: Environment Variables Setup

### For Cloudinary (Optional)

If you want to store processed images:

1. Create a [Cloudinary account](https://cloudinary.com/users/register/free)
2. Get your credentials from the Dashboard
3. In Vercel:
   - Go to Project Settings → Environment Variables
   - Add:
     - `CLOUDINARY_CLOUD_NAME`
     - `CLOUDINARY_API_KEY`
     - `CLOUDINARY_API_SECRET`
4. Redeploy: `vercel --prod` or push a new commit

## Step 6: Verify Deployment

1. **Visit Your URL**
   - Open `https://your-app.vercel.app`
   - Test the passport photo upload functionality

2. **Check Build Logs**
   - Go to Vercel Dashboard → Your Project → Deployments
   - Click on the latest deployment
   - Review build logs for any warnings

3. **Test All Features**
   - Upload an image
   - Crop and adjust
   - Download PDF
   - Verify all API routes work

## Step 7: Continuous Deployment

Vercel automatically deploys when you push to your repository:

- **Production:** Pushes to `main` branch → `your-app.vercel.app`
- **Preview:** Pushes to other branches → unique preview URLs
- **Pull Requests:** Each PR gets a preview deployment

## Common Issues & Solutions

### Issue 1: Build Fails with TypeScript Errors

**Solution:** Your config has `ignoreBuildErrors: true`, but consider fixing errors:
```bash
npm run lint
```

### Issue 2: API Routes Return 404

**Solution:** Ensure API routes are in `src/app/api/` directory with `route.ts` files.

### Issue 3: Images Not Processing

**Solution:** 
- Check that `sharp` is in dependencies (✓ already included)
- Verify API routes are working: `https://your-app.vercel.app/api/process`

### Issue 4: Environment Variables Not Working

**Solution:**
- Redeploy after adding environment variables
- Check variable names match exactly
- Ensure no trailing spaces in values

### Issue 5: Build Timeout

**Solution:**
- Vercel free tier has 45-second build limit
- Your app should build quickly
- If timeout occurs, optimize dependencies

## Performance Optimization

### 1. Enable Image Optimization

Already configured with Next.js Image component.

### 2. Add Analytics (Optional)

```bash
npm install @vercel/analytics
```

In `src/app/layout.tsx`:
```typescript
import { Analytics } from '@vercel/analytics/react';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
```

### 3. Enable Speed Insights (Optional)

```bash
npm install @vercel/speed-insights
```

## Monitoring & Maintenance

1. **Check Deployment Status**
   - Vercel Dashboard → Your Project → Deployments

2. **View Logs**
   - Click on any deployment → "View Function Logs"

3. **Monitor Performance**
   - Vercel Dashboard → Analytics tab

4. **Set Up Alerts**
   - Project Settings → Notifications
   - Configure email alerts for failed deployments

## Rollback Procedure

If something goes wrong:

1. Go to Vercel Dashboard → Deployments
2. Find a working deployment
3. Click "..." → "Promote to Production"

Or via CLI:
```bash
vercel rollback
```

## Cost Considerations

**Vercel Free Tier Includes:**
- Unlimited deployments
- 100 GB bandwidth/month
- Serverless function execution
- Automatic HTTPS
- Preview deployments

**Upgrade if you need:**
- More bandwidth
- Longer function execution time
- Team collaboration features
- Advanced analytics

## Security Best Practices

1. **Never commit `.env` file**
   - Already in `.gitignore` ✓

2. **Use Environment Variables**
   - Store secrets in Vercel dashboard

3. **Enable HTTPS**
   - Automatic with Vercel ✓

4. **Review Dependencies**
   ```bash
   npm audit
   npm audit fix
   ```

## Next Steps

1. ✅ Deploy to Vercel
2. ✅ Test all functionality
3. 🔄 Set up custom domain (optional)
4. 🔄 Add analytics (optional)
5. 🔄 Configure monitoring
6. 🔄 Share your app!

## Support Resources

- [Vercel Documentation](https://vercel.com/docs)
- [Next.js Deployment Docs](https://nextjs.org/docs/deployment)
- [Vercel Community](https://github.com/vercel/vercel/discussions)

## Quick Reference Commands

```bash
# Deploy to preview
vercel

# Deploy to production
vercel --prod

# Check deployment status
vercel ls

# View logs
vercel logs <deployment-url>

# Remove deployment
vercel rm <deployment-name>

# Pull environment variables
vercel env pull
```

---

**Your app is now ready to deploy!** 🚀

The simplest path: Push to GitHub → Import to Vercel → Deploy (takes ~3 minutes)
