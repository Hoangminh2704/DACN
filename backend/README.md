Backend scaffold for DACN

This folder contains a minimal Prisma schema to create the PostgreSQL database for the DACN frontend.

Quick start

1. Copy `.env.example` to `.env` and set your `DATABASE_URL` to a running PostgreSQL instance.

2. Install dependencies (from `backend`):

```powershell
cd backend
npm install
```

3. Generate Prisma client and run migrations:

```powershell
npx prisma generate
npx prisma migrate dev --name init
```

4. Use `prisma studio` to inspect data:

```powershell
npx prisma studio
```

What I created

- `prisma/schema.prisma` — Prisma schema defining `Product`, `Order`, `OrderItem` and `StockStatus` enum
- `.env.example` — example DB URL
- `package.json` — scripts for Prisma

Notes & next steps

- I set `Product.color` as a `String[]` to store available colors. You may want a separate `Color` table if you need normalized colors.
- `Order.id` is a string (to match the current frontend order id format). You can change to `Int @id @default(autoincrement())` if you prefer numeric IDs.
- I did not scaffold NestJS controllers/services. If you want, I can scaffold a NestJS app with PrismaService and a couple of CRUD endpoints next.
