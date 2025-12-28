# LEDONOVA Vercel Deployment Guide

This guide covers deploying the LEDONOVA civilization engine to Vercel.

## Prerequisites

- Node.js 18+
- Vercel CLI installed (`npm install -g vercel`)
- GitHub account with repository access
- MongoDB Atlas account (or self-hosted MongoDB)
- Redis instance (or self-hosted Redis)

## Deployment Steps

### 1. Prepare Your Repository

```bash
# Ensure all changes are committed
git status

# Push to your Git repository
git push origin master
```

### 2. Configure Environment Variables

Create a `.env.production` file with the following variables:

```env
NODE_ENV=production
DATABASE_URI=<your-mongodb-connection-string>
REDIS_URI=<your-redis-connection-string>
JWT_SECRET=<your-jwt-secret>
API_PORT=3000
```

**Important:** These should be configured in Vercel's environment variables dashboard, not in the repository.

### 3. Deploy to Vercel

#### Option A: Using Vercel CLI

```bash
# Login to Vercel
vercel login

# Deploy the project
vercel --prod

# Set environment variables
vercel env add DATABASE_URI
vercel env add REDIS_URI
vercel env add JWT_SECRET

# Redeploy after setting env vars
vercel --prod
```

#### Option B: Using GitHub Integration

1. Push your code to GitHub
2. Go to [Vercel Dashboard](https://vercel.com/dashboard)
3. Click "New Project"
4. Select your GitHub repository
5. Set environment variables in project settings
6. Click "Deploy"

### 4. Configure Project Settings in Vercel

**Build Command:**
```
npm run build (if applicable, otherwise leave blank)
```

**Start Command:**
```
node system-bootstrap.js
```

**Install Command:**
```
npm install
```

**Node Version:** 18.x (selected automatically)

### 5. Verify Deployment

```bash
# Check deployment status
vercel status

# View logs
vercel logs

# Visit your deployment
vercel --cwd .
```

## Environment Variables Required

| Variable | Description | Example |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `production` |
| `DATABASE_URI` | MongoDB connection string | `mongodb+srv://user:pass@cluster.mongodb.net/ledonova` |
| `REDIS_URI` | Redis connection string | `redis://:password@host:port` |
| `JWT_SECRET` | JWT signing secret | `your-secret-key-min-32-chars` |
| `API_PORT` | Server port | `3000` |

## Post-Deployment

### Health Check

```bash
# Test the deployment
curl https://your-deployment.vercel.app/health

# View logs in Vercel dashboard
# Settings → Logs
```

### Monitoring

1. Set up error tracking (e.g., Sentry)
2. Configure logs aggregation
3. Set up uptime monitoring

### Database Backups

- Enable automatic backups in MongoDB Atlas
- Configure backup schedules
- Test restore procedures regularly

## Scaling Considerations

### Current Setup

- **Max concurrent connections:** 5,000 (configurable)
- **Function timeout:** 60 seconds
- **Memory:** 1GB default (can increase to 3GB)

### For Higher Load

1. Upgrade Vercel plan (Pro/Enterprise)
2. Configure serverless functions separately
3. Use Vercel Edge Network for static assets
4. Implement database read replicas

## Troubleshooting

### Build Fails

```bash
# Check logs
vercel logs --tail

# Verify dependencies
npm install

# Test locally
npm start
```

### Deployment Timeout

- Increase function timeout in `vercel.json`
- Optimize database queries
- Move heavy operations to background jobs

### Environment Variables Not Working

1. Verify variables are set in Vercel dashboard
2. Rebuild after setting variables: `vercel --prod`
3. Check variable names match exactly

### Connection Issues

- Verify database/Redis connection strings
- Check IP whitelist (MongoDB Atlas)
- Ensure environment variables are set

## Rollback

```bash
# View deployment history
vercel list

# Rollback to previous deployment
vercel rollback
```

## Cost Optimization

- Use serverless functions (pay only for execution)
- Enable caching headers on responses
- Optimize bundle size
- Use CDN for static assets

## Security Checklist

- [ ] All secrets in environment variables (never in code)
- [ ] HTTPS enforced (automatic with Vercel)
- [ ] Database credentials rotated
- [ ] JWT secret is strong (min 32 chars)
- [ ] CORS configured correctly
- [ ] Rate limiting enabled
- [ ] Helmet.js security headers configured
- [ ] Regular security audits

## Further Resources

- [Vercel Documentation](https://vercel.com/docs)
- [Node.js on Vercel](https://vercel.com/docs/concepts/runtimes/node-js)
- [Environment Variables](https://vercel.com/docs/concepts/projects/environment-variables)
- [Deployment Best Practices](https://vercel.com/guides)

## Support

For deployment issues:
1. Check Vercel logs: `vercel logs --tail`
2. Review [Vercel Status](https://www.vercelstatus.com/)
3. Contact [Vercel Support](https://vercel.com/support)
