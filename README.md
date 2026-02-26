# Meteotrack Platform

## 🏗️ Architecture

- **Backend**: Firebase Cloud Functions (Node.js 20) with hexagonal architecture
- **Frontend**: Next.js 15 + React 19 + TypeScript
- **Database**: Firestore
- **Authentication**: Firebase Auth + WorkOS (Magic Link, SSO)
- **Monorepo**: Turbo + npm workspaces

## 🚀 Quick Start - Local Development

### Requirements

- **Node.js** >= 20.0.0
- **npm** >= 10.0.0
- **Java** >= 21 (for Firebase Emulators)
- **Firebase CLI** (will install automatically)

### Check Java Version

```bash
java -version
```

If you have Java < 21, install a newer version:

```bash
# macOS (Homebrew)
brew install openjdk@21

# Add to PATH
echo 'export PATH="/opt/homebrew/opt/openjdk@21/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```

---

## 📦 Installation

### 1. Clone the repository

```bash
git clone <repository-url>
cd meteotrack-platform
```

### 2. Install dependencies

```bash
npm install
```

### 3. Environment Variables Configuration

> **📝 You only need 2 files:**
> 1. `packages/api-gateway/.env` - backend
> 2. `packages/web/.env.local` - frontend

#### 3.1. Backend (Firebase Functions)

Create `.env` file in the **`packages/api-gateway/`** directory:

```bash
cp .env.example packages/api-gateway/.env
```

Edit `packages/api-gateway/.env` and fill in:

```env
# WorkOS - for authentication
WORKOS_API_KEY=sk_test_... # API key from WorkOS Dashboard
WORKOS_CLIENT_ID=client_... # Client ID from WorkOS Dashboard

# GUS BIR1 API (optional)
GUS_BIR1_API_KEY=
```

> **💡 Why this location?** Firebase Functions looks for `.env` in the source directory specified in `firebase.json` (`packages/api-gateway/`).

#### 3.2. Frontend (Next.js)

Create `packages/web/.env.local` file:

```bash
cp .env.example packages/web/.env.local
```

Edit `packages/web/.env.local`:

```env
# Development mode - use Firebase emulators
NEXT_PUBLIC_USE_EMULATORS=true

# WorkOS (client-side - visible in browser)
NEXT_PUBLIC_WORKOS_CLIENT_ID=client_... # Client ID from WorkOS Dashboard
NEXT_PUBLIC_WORKOS_REDIRECT_URI=http://localhost:5000/api/auth/callback

# Firebase (for emulators you can use fake values)
NEXT_PUBLIC_FIREBASE_API_KEY=fake-api-key-for-emulators
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=meteotrack-master.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=meteotrack-master
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=meteotrack-master.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=225317919626
NEXT_PUBLIC_FIREBASE_APP_ID=fake-app-id-for-emulators

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> **💡 Note**: Next.js frontend only sees variables with the `NEXT_PUBLIC_` prefix. Variables without this prefix are ignored.

---

## 🎯 Running the Application

Open **3 terminals** and run:

**Terminal 1 - Firebase Emulators:**
```bash
npm run emulators
```

**Terminal 2 - Frontend:**
```bash
npm run dev:web
```

**Terminal 3 - Optional - Watch mode for backend:**
```bash
npm run build:api -- --watch
```

---

## 🧪 Testing

Open http://localhost:3000 in your browser and:

1. Click "Login"
2. Enter any email (e.g. `test@example.com`)
3. Open **DevTools Console** (F12)
4. You should see:
   ```
   🔥 Firebase Functions initialization: {USE_EMULATORS: true, ...}
   🔌 Connecting to Functions Emulator at localhost:5001
   ```
5. The `sendAuthCode` function will send a request to `localhost:5001`

### Debugging

#### Frontend
Check Next.js server logs or open DevTools in the browser.

#### Backend (Cloud Functions)
Check Firebase Emulator logs:
```bash
# Logs are visible in the terminal where you ran npm run emulators
# Or in Emulator UI: http://localhost:4000/functions
```

---

## 🛠️ Useful Commands

### Development

```bash
# Entire project in dev mode
npm run dev

# Frontend only
npm run dev:web

# Firebase Emulators only
npm run emulators
```

### Build

```bash
# Build everything
npm run build

# Build frontend (static export)
npm run build:web

# Build Cloud Functions
npm run build:api
```

### Deploy (production)

```bash
# Deploy everything
npm run deploy

# Deploy functions only
npm run deploy:functions

# Deploy hosting only
npm run deploy:hosting
```

---

## 🚢 Production Deployment

### Prerequisites

1. **Firebase CLI authenticated:**
   ```bash
   firebase login
   ```

2. **Correct Firebase project selected:**
   ```bash
   firebase use default
   # Or specify project:
   firebase use <project-id>
   ```

3. **Environment variables configured** in Firebase:
   ```bash
   # Set secrets for Cloud Functions (production)
   firebase functions:secrets:set WORKOS_API_KEY
   firebase functions:secrets:set WORKOS_CLIENT_ID
   firebase functions:secrets:set GUS_BIR1_API_KEY  # optional
   ```

---

### Deployment Options

#### 🎯 Full Deployment (Everything)

Deploys both Cloud Functions and static hosting:

```bash
npm run deploy
```

This will:
1. Build all packages (`turbo run build`)
2. Bundle workspace dependencies into `_vendor/`
3. Deploy Cloud Functions to Firebase
4. Deploy Next.js static site to Firebase Hosting

---

#### ⚡ Backend Only (Cloud Functions)

Deploy only the backend API:

```bash
npm run deploy:functions
```

**What happens:**
1. Runs `scripts/prepare-api-gateway.sh`:
   - Builds all workspace packages (`npm run build`)
   - Bundles `shared-kernel`, `shared`, and all contexts into `packages/api-gateway/_vendor/`
   - Updates `package.json` to use `file:` references
2. Deploys to Firebase Functions
3. **Note**: After deployment, restore workspace dependencies:
   ```bash
   mv packages/api-gateway/package.json.workspace packages/api-gateway/package.json
   ```

**Use case:** When you only changed backend code (contexts, domain logic, handlers)

---

#### 🌐 Frontend Only (Hosting)

Deploy only the frontend static site:

```bash
npm run deploy:hosting
```

**What happens:**
1. Builds Next.js app with static export (`npm run build:web`)
2. Exports to `packages/web/out/`
3. Deploys to Firebase Hosting

**Use case:** When you only changed frontend code (UI components, pages, styles)

---

### Deployment Workflow

#### Step 1: Verify everything works locally

```bash
# Run tests
npm run test

# Lint code
npm run lint

# Test with emulators
npm run emulators
npm run dev:web
```

#### Step 2: Build for production

```bash
# Build everything
npm run build

# Or build specific parts
npm run build:api    # Backend
npm run build:web    # Frontend
```

#### Step 3: Deploy

```bash
# Choose deployment strategy:

# Option A: Full deployment
npm run deploy

# Option B: Backend only
npm run deploy:functions

# Option C: Frontend only
npm run deploy:hosting
```

#### Step 4: Verify deployment

1. **Check Firebase Console**: https://console.firebase.google.com
   - Functions: Check if new functions are deployed
   - Hosting: Check deployment history

2. **Test production endpoints**:
   ```bash
   # Test Cloud Function
   curl https://europe-west1-<project-id>.cloudfunctions.net/sendAuthCode

   # Test hosting
   curl https://<project-id>.web.app
   ```

3. **Monitor logs**:
   ```bash
   # View function logs
   firebase functions:log

   # Or in Firebase Console > Functions > Logs
   ```

---

### Testing

```bash
# Run all tests
npm run test

# Linting
npm run lint
```

### Cleanup

```bash
# Clean build artifacts
npm run clean

# Clean node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

---

## 🔧 Troubleshooting

### Problem: Ports are busy

```bash
# Stop all processes on Firebase ports
lsof -ti:4000,9099,8080,5001,5002 | xargs kill -9

# Or kill Firebase processes
pkill -f "firebase emulators"
```

### Problem: Java version < 21

```bash
# Check version
java -version

# Install Java 21 (macOS)
brew install openjdk@21
echo 'export PATH="/opt/homebrew/opt/openjdk@21/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```

### Problem: CORS error / undefined in URL

Check if:
1. ✅ File `packages/web/.env.local` contains `NEXT_PUBLIC_USE_EMULATORS=true`
2. ✅ File `packages/web/.env.local` contains `NEXT_PUBLIC_FIREBASE_PROJECT_ID=meteotrack-master`
3. ✅ You restarted the frontend after changing `.env.local`

```bash
# Stop frontend (Ctrl+C) and restart
npm run dev:web
```

### Problem: WorkOS API Key missing

Check if:
1. ✅ File `packages/api-gateway/.env` contains `WORKOS_API_KEY`
2. ✅ You restarted emulators after changing `.env`

```bash
# Restart emulators
npm run emulators
```

### Problem: Environment variables not loaded

**Frontend (Next.js)**: Variables must be in `packages/web/.env.local` (not in root directory!)

**Backend (Functions)**: Variables must be in `packages/api-gateway/.env` (not in root directory!)

---

## 🌐 Firebase Emulator UI

After starting emulators, open **http://localhost:4000** to:
- Browse Firestore data
- Manage Auth users
- Monitor Functions calls
- View real-time logs

---

## 📖 Documentation

More information about architecture:
- `docs/ddd-architecture.md` - DDD architecture and bounded contexts
- `docs/meteotrack-master-spec.md` - Complete project specification


## 📝 License

Proprietary - Meteotrack Platform
