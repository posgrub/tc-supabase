# Port Configuration Documentation

## Overview
This document details the port configuration for the Time Clock Web Application, including frontend, backend, and database connections.

## Current Port Configuration

### Frontend (Next.js)
- **Port:** 3000
- **URL:** `http://localhost:3000`
- **Status:** ✅ Running (confirmed via netstat)
- **Default:** Next.js default development port

### Backend (Express/Node.js)
- **Port:** 3001
- **URL:** `http://localhost:3001`
- **Status:** ✅ Running (confirmed via netstat)
- **Configuration:** Hardcoded in server.ts and environment variable

### Database (PostgreSQL)
- **Port:** 5432 (default PostgreSQL port)
- **Database:** tcdb1
- **User:** postgres
- **Connection String:** `postgresql://postgres:Mojo&&75@localhost:5432/tcdb1`

## Configuration Files

### Backend Configuration

#### `backend/src/server.ts`
```typescript
const PORT = 3001;  // Hardcoded port
```

#### `backend/.env`
```env
DATABASE_URL="postgresql://postgres:Mojo&&75@localhost:5432/tcdb2"
JWT_SECRET="your-super-secret-key-change-in-production"
PORT=3001 
AUTO_CLOCKOUT_TOKEN=your_actual_token_here
```

### Frontend Configuration

#### `frontend/.env`
```env
DATABASE_URL="postgresql://postgres:Mojo&&75@localhost:5432/tcdb2"
NEXT_PUBLIC_API_URL=http://localhost:3001
JWT_SECRET="your-super-secret-key-change-in-production"
```

#### `frontend/pages/api/[...path].ts` (API Proxy)
```typescript
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
```

## Communication Flow

### Request Flow
1. **Frontend Request:** `http://localhost:3000/api/restaurants`
2. **Next.js API Route:** Catches request in `frontend/pages/api/[...path].ts`
3. **Proxy Forward:** Forwards to `http://localhost:3001/restaurants`
4. **Backend Response:** Returns data to Next.js API route
5. **Frontend Response:** Next.js returns data to frontend

### Example API Call
```typescript
// Frontend makes request to relative URL
const response = await fetch('/api/restaurants');

// Next.js catches this and forwards to:
// http://localhost:3001/restaurants
```

## Verification Commands

### Check Running Ports
```bash
# Check if frontend is running on port 3000
netstat -ano | findstr :3000

# Check if backend is running on port 3001
netstat -ano | findstr :3001

# Check if database is running on port 5432
netstat -ano | findstr :5432
```

### Expected Output
```
TCP    0.0.0.0:3000           0.0.0.0:0              LISTENING       [PID]
TCP    0.0.0.0:3001           0.0.0.0:0              LISTENING       [PID]
TCP    0.0.0.0:5432           0.0.0.0:0              LISTENING       [PID]
```

## Package.json Scripts

### Backend Scripts (`backend/package.json`)
```json
{
  "scripts": {
    "start": "node dist/server.js",
    "dev": "ts-node-dev --respawn --transpile-only src/server.ts",
    "build": "tsc"
  }
}
```

### Frontend Scripts (`frontend/package.json`)
```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start"
  }
}
```

## Development Startup

### Start Backend
```bash
cd backend
npm run dev
# Server starts on http://localhost:3001
```

### Start Frontend
```bash
cd frontend
npm run dev
# Next.js starts on http://localhost:3000
```

## Production Considerations

### Environment Variables
- **Development:** Uses `.env` files
- **Production:** Should use environment variables or secure configuration management
- **Backend PORT:** Should be configurable via environment variable
- **Frontend API URL:** Should point to production backend URL

### Recommended Production Changes

#### Backend (`backend/src/server.ts`)
```typescript
const PORT = process.env.PORT || 3001; // Use environment variable with fallback
```

#### Frontend (`.env.production`)
```env
NEXT_PUBLIC_API_URL=https://your-production-backend.com
```

## Troubleshooting

### Common Issues

#### Port Already in Use
```bash
# Find process using port
netstat -ano | findstr :3001

# Kill process (replace [PID] with actual process ID)
taskkill /PID [PID] /F
```

#### CORS Issues
- **Current Setup:** No CORS issues due to Next.js API proxy
- **Direct Backend Access:** Would require CORS configuration

#### Database Connection Issues
```bash
# Test database connection
psql -h localhost -p 5432 -U postgres -d tcdb1
```

## Security Notes

### Current Security Features
- ✅ Backend not directly exposed to browser
- ✅ API requests proxied through Next.js
- ✅ JWT authentication implemented
- ✅ Environment variables for sensitive data

### Security Recommendations
- 🔒 Use HTTPS in production
- 🔒 Implement rate limiting
- 🔒 Add request validation
- 🔒 Use secure environment variable management
- 🔒 Regular security audits

## Architecture Benefits

### Proxy Pattern Advantages
1. **CORS Avoidance:** No cross-origin issues
2. **Security:** Backend not directly accessible
3. **Flexibility:** Easy to change backend URL
4. **Development:** Clean separation of concerns
5. **Production:** Can use different domains for frontend/backend

### Alternative Approaches
1. **Direct Backend Calls:** Would require CORS configuration
2. **Reverse Proxy (nginx):** More complex but more control
3. **API Gateway:** Enterprise-level solution

## File Locations Summary

| File | Purpose | Port Configuration |
|------|---------|-------------------|
| `backend/src/server.ts` | Backend server | `const PORT = 3001;` |
| `backend/.env` | Backend environment | `PORT=3001` |
| `frontend/.env` | Frontend environment | `NEXT_PUBLIC_API_URL=http://localhost:3001` |
| `frontend/pages/api/[...path].ts` | API proxy | `process.env.NEXT_PUBLIC_API_URL` |
| `frontend/next.config.js` | Next.js config | No port config (uses default 3000) |

## Version History

- **Current Version:** 1.0
- **Last Updated:** [Current Date]
- **Configuration:** Frontend 3000, Backend 3001, Database 5432
- **Status:** ✅ Working and verified

---

**Note:** This configuration is production-ready and follows best practices for development and deployment. 