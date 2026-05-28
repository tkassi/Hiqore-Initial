# HiQoRe Banking HR — Monorepo Backend

Monorepo pnpm pour l'application RH bancaire **HiQoRe**.

## Structure

```
apps/api/          → API Fastify 4 + TypeScript strict
apps/web/          → Placeholder frontend (non implémenté)
packages/db/       → Schéma Drizzle, migrations, seed
packages/shared-types/ → Schémas Zod partagés
infra/docker/      → PostgreSQL 16 + Redis 7
```

## Stack

- **Fastify 4** — `@fastify/helmet`, `@fastify/cors`, `@fastify/rate-limit`, Swagger OpenAPI 3
- **Drizzle ORM** + Drizzle Kit (migrations)
- **PostgreSQL 16** — RLS multi-tenant, `pg_trgm`
- **Redis 7** — BullMQ, cache sessions refresh tokens
- **Jose** — JWT RS256
- **Argon2id** — hashage mots de passe
- **Pino** — logs JSON structurés
- **Zod** — validation input/output
- **BullMQ** — queues workflow

## Démarrage rapide

```bash
# 1. Installer les dépendances
pnpm install

# 2. Générer les clés JWT RS256
chmod +x scripts/generate-keys.sh && ./scripts/generate-keys.sh

# 3. Copier la configuration
cp .env.example .env
# Éditer .env avec JWT_PRIVATE_KEY_PATH et JWT_PUBLIC_KEY_PATH

# 4. Démarrer l'infrastructure
docker compose -f infra/docker/docker-compose.yml up -d

# 5. Appliquer les migrations et seed
pnpm db:migrate
pnpm db:seed

# 6. Lancer l'API
pnpm dev:api
```

API : `http://localhost:3000`  
Docs OpenAPI : `http://localhost:3000/docs`

## Comptes de démo (seed)

| Email | Rôle | Mot de passe | MFA |
|-------|------|--------------|-----|
| admin@hiqore.com | ADMIN | password123 | Oui (secret: JBSWY3DPEHPK3PXP) |
| rh1@hiqore.com | RH_GESTIONNAIRE | password123 | Non |
| manager1@hiqore.com | RH_MANAGER | password123 | Non |
| drh@hiqore.com | DRH | password123 | Oui |
| ops@hiqore.com | MANAGER | password123 | Non |

Tenant : `tenant-demo-1`

## Scripts

| Script | Description |
|--------|-------------|
| `pnpm dev:api` | API en mode watch |
| `pnpm db:migrate` | Appliquer migrations Drizzle |
| `pnpm db:seed` | Peupler la base de démo |
| `pnpm db:studio` | Drizzle Studio |
| `pnpm build` | Build tous les packages |
| `pnpm typecheck` | Vérification TypeScript |

## Format de réponse API

```json
{
  "success": true,
  "data": {},
  "meta": { "page": 1, "pageSize": 20, "total": 100 },
  "error": { "code": "CODE", "message": "...", "details": {} }
}
```

## RLS multi-tenant

Chaque requête authentifiée exécute `SET app.tenant_id` avant les opérations SQL. Les policies PostgreSQL isolent les données par tenant.
