# Flux d'authentification HiQoRe Banking HR

## Vue d'ensemble

```mermaid
sequenceDiagram
    participant C as Client (SPA)
    participant API as API /api/auth
    participant DB as PostgreSQL
    participant JWT as Jose RS256

    C->>API: POST /login { email, password }
    API->>DB: findByEmail + verify Argon2id
    alt MFA requis (ADMIN, DRH ou mfaSecret)
        API-->>C: { requiresMfa: true, tempToken }
        C->>API: POST /mfa/verify { tempToken, code }
        API->>API: Vérifier TOTP (otplib)
    end
    API->>JWT: Sign accessToken (type: access, 15m)
    API->>JWT: Sign refreshToken (type: refresh, jti, 7d)
    API->>DB: SHA-256(jti) → users.refresh_token_hash
    API->>DB: audit_log (login success)
    API-->>C: { accessToken, refreshToken, user }

    Note over C,API: Requêtes protégées
    C->>API: GET /api/rh/... Authorization: Bearer accessToken
    API->>JWT: jwtVerify + type === access
    API->>DB: SET app.tenant_id (RLS)

    Note over C,API: Rotation refresh
    C->>API: POST /refresh { refreshToken }
    API->>JWT: Verify refresh + jti
    API->>DB: Compare refresh_token_hash
    API->>DB: Nouveau jti (rotation)
    API-->>C: Nouvelle paire de tokens

    Note over C,API: Logout
    C->>API: POST /logout { refreshToken }
    API->>DB: refresh_token_hash = NULL
    API-->>C: { loggedOut: true }
```

---

## Étapes détaillées

### 1. Login (`POST /api/auth/login`)

1. Recherche utilisateur par email (insensible à la casse).
2. Vérification mot de passe **Argon2id** (`memoryCost: 65536, timeCost: 3`).
3. Si rôle `ADMIN` ou `DRH`, ou si `mfaSecret` est défini → retourne `tempToken` JWT (`type: mfa_temp`, TTL 5 min).
4. Sinon → génère directement access + refresh tokens.

**Rate limit** : 5 tentatives / minute / IP.

### 2. MFA (`POST /api/auth/mfa/verify`)

1. Vérifie `tempToken` (RS256, claims `sub`, `tenantId`, `type: mfa_temp`).
2. Valide code TOTP 6 chiffres via **otplib** (`authenticator.verify`).
3. Émet access + refresh tokens identiques au login sans MFA.

### 3. Access Token (JWT RS256)

| Claim | Valeur |
|-------|--------|
| `sub` | User ID |
| `type` | `"access"` |
| `email` | Email utilisateur |
| `role` | `ADMIN`, `DRH`, `RH_GESTIONNAIRE`, etc. |
| `tenantId` | ID tenant (RLS) |
| `employeeId` | Lié si applicable |
| `exp` | 15 minutes (configurable `JWT_ACCESS_TTL`) |

Middleware `authenticate` : rejette si `type !== "access"`.

### 4. Refresh Token

| Claim | Valeur |
|-------|--------|
| `sub` | User ID |
| `type` | `"refresh"` |
| `jti` | UUID unique |
| `exp` | 7 jours (`JWT_REFRESH_TTL`) |

Stockage : `SHA-256(jti)` dans `users.refresh_token_hash`.

**Rotation** : chaque `/refresh` invalide l'ancien jti et en émet un nouveau.

### 5. Logout (`POST /api/auth/logout`)

1. Vérifie le refresh token.
2. Si le hash jti correspond → `refresh_token_hash = NULL`.
3. L'access token reste valide jusqu'à expiration (stateless).

### 6. Profil (`GET /api/auth/me`)

Requiert access token valide. Retourne le profil public (sans hash mot de passe).

### 7. Setup MFA (`POST /api/auth/mfa/setup`)

Réservé **ADMIN**. Génère un secret TOTP, URL otpauth et QR code data URL.

---

## Extraction tenant (RLS)

Après authentification, le middleware `extractTenant` exécute :

```sql
SELECT set_config('app.tenant_id', '<tenantId du JWT>', false);
```

Toutes les requêtes Drizzle passent par RLS — un token du tenant A ne voit pas les données du tenant B.

---

## Clés JWT

- Algorithme : **RS256**
- Clés PEM : `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY` (ou chemins `*_PATH`)
- Génération : `bash scripts/generate-keys.sh`

---

## Diagramme décision login

```mermaid
flowchart TD
    A[POST /login] --> B{User actif?}
    B -->|Non| E[401 Invalid credentials]
    B -->|Oui| C{Password OK?}
    C -->|Non| E
    C -->|Oui| D{MFA requis?}
    D -->|Oui| F[Retour tempToken]
    D -->|Non| G[Générer tokens]
    F --> H[POST /mfa/verify]
    H --> I{TOTP valide?}
    I -->|Non| E
    I -->|Oui| G
    G --> J[accessToken + refreshToken]
```

---

## Bonnes pratiques frontend

1. Stocker `refreshToken` en **httpOnly cookie** ou secure storage (pas localStorage en prod).
2. Intercepter les 401 → tenter `/refresh` une fois → sinon redirect login.
3. Pour ADMIN/DRH : afficher écran MFA si `requiresMfa: true`.
4. Inclure `Authorization: Bearer` sur toutes les routes `/api/rh`, `/api/dashboard`, `/api/workflows`, `/api/meta`.
