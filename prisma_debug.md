# 📌 Prisma Setup & Troubleshooting Guide

> **Monorepo • Turborepo • pnpm**

This repository uses a Turborepo monorepo with a dedicated Prisma workspace. Because pnpm uses hoisted + virtual node_modules, Prisma Client can easily end up generated in the wrong place. This guide ensures Prisma always works in development, CI, Vercel, Docker, and production builds.

---

## 🚀 Project Structure

```
/
├── apps/
│   └── web/                 # Next.js app (may import Prisma directly)
└── packages/
    └── prisma/              # Prisma workspace
        ├── prisma/
        │   └── schema.prisma
        └── node_modules/    # ⚠️ Prisma Client must generate HERE
```

> **Critical Rule:** Prisma must always generate its client inside the SAME workspace that resolves `@prisma/client` at runtime.

---

## ⚙️ Correct Setup

### 1. Install Prisma in the Prisma Package

```bash
cd packages/prisma
npm install @prisma/client
npm install -D prisma
```

### 2. Configure `packages/prisma/package.json`

```json
{
  "name": "@repo/prisma",
  "prisma": {
    "schema": "prisma/schema.prisma"
  },
  "scripts": {
    "generate": "prisma generate"
  }
}
```

This guarantees the generated client ends up in the correct place.

---

## 🔨 Correct Way to Generate Prisma Client

Always run this inside the Prisma package:

```bash
cd packages/prisma
npx prisma generate --schema=./prisma/schema.prisma
```

**Expected output:**
```
✔ Generated Prisma Client to packages/prisma/node_modules/.prisma/client
```

### ❌ Wrong Output

If it generates into:
```
../../node_modules/.pnpm/....
```

**→ It's WRONG.** You ran generate from the wrong workspace.

---

## 🧩 How Prisma Resolution Works

When your code runs:
```typescript
import { PrismaClient } from "@prisma/client";
```

Node resolves:
```
(node_modules of CURRENT workspace)/@prisma/client
```

This means:

- **If Next.js imports Prisma directly** → it needs its own generated client
- **If Next.js imports a wrapper from `packages/prisma`** → the client must be generated in `packages/prisma/node_modules`
- **If Prisma Client is not generated in the correct workspace** → ❗ Error: `"@prisma/client did not initialize yet"`

---

## 🆘 Prisma Troubleshooting Playbook

Follow this EXACT order. No shortcuts.

### 1️⃣ Stop the Dev Server

Next.js caches module resolution. Kill it completely.

### 2️⃣ Generate Where the Schema Actually Lives

```bash
cd packages/prisma
npx prisma generate --schema=./prisma/schema.prisma
```

✔ Should output to: `packages/prisma/node_modules/.prisma/client`

### 3️⃣ Ensure the Runtime Package Has `@prisma/client`

If your app imports Prisma directly:
```bash
cd apps/web
npm install @prisma/client
```

If only your wrapper imports it, skip this.

### 4️⃣ Verify the Generated Client Exists

Run all 3:
```bash
ls -la packages/prisma/node_modules/.prisma/client
ls -la apps/web/node_modules/.prisma/client
ls -la node_modules/.prisma/client      # usually useless (pnpm hoist)
```

If it's only in the root `.pnpm` folder → ❗ Generate was run in the wrong workspace.

### 5️⃣ Clean & Regenerate (Fixes 90% of Issues)

```bash
rm -rf node_modules
rm -rf packages/prisma/node_modules/.prisma

npm install
cd packages/prisma
npx prisma generate --schema=./prisma/schema.prisma
```

### 6️⃣ pnpm Workspace Fixes

Because pnpm hoists dependencies, enforce correct generation:

- **ALWAYS** run generate inside `packages/prisma`
- **ALWAYS** use explicit schema paths
- Add this to root `package.json`:

```json
"scripts": {
  "postinstall": "cd packages/prisma && npm run generate"
}
```

This prevents CI / Docker / Vercel from breaking.

---

## 🐳 Docker Setup

Inside your Dockerfile:

```dockerfile
RUN npm ci
RUN npx prisma generate --schema=./packages/prisma/prisma/schema.prisma
```

**Important:** Prisma MUST be generated during build, not runtime.

---

## 🏗 CI / Vercel Deployment Checklist

Make sure:

- ✅ `postinstall` ran successfully
- ✅ `packages/prisma/node_modules/.prisma/client` exists
- ✅ Build logs show Prisma Client generation

If needed, set build command to:
```bash
cd packages/prisma && npm run generate
```

---

## 🔍 Diagnostic Commands

Run these whenever something breaks:

```bash
npx prisma -v

npx prisma generate --schema=./packages/prisma/prisma/schema.prisma

ls -la packages/prisma/node_modules/.prisma/client
ls -la apps/web/node_modules/.prisma/client
ls -la node_modules/.prisma/client

cat packages/prisma/package.json
cat apps/web/package.json
```

---

## 🤬 Common Root Causes

- ❌ Ran `prisma generate` from the wrong folder
- ❌ Next.js resolved `@prisma/client` from a different workspace
- ❌ pnpm hoisted Prisma into `.pnpm` and broke resolution
- ❌ `@prisma/client` not installed in the runtime package
- ❌ Custom generator output path not updated in imports
- ❌ CI / Docker / Vercel skipped `prisma generate`

---

## 🧱 Recommended Prisma Wrapper

Create `packages/prisma/index.ts`:

```typescript
import { PrismaClient } from "@prisma/client";

declare global {
  var prisma: PrismaClient | undefined;
}

export const prismaClient = global.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") global.prisma = prismaClient;
```

Now, in any workspace:
```typescript
import { prismaClient } from "@repo/prisma";
```

This guarantees a single shared client across the monorepo.

---

## ✔ Final Advice

> **Critical Rule:** Prisma Client must be generated INSIDE the same workspace that resolves `@prisma/client` at runtime.

Everything else is noise.