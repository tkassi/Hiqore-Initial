# HiQoRe Banking HR — Contrat API

Base URL dev : `http://localhost:3000`  
Documentation interactive : `GET /api/docs`  
Format de réponse standard :

```json
{
  "success": true,
  "data": { },
  "meta": { "page": 1, "pageSize": 20, "total": 42 }
}
```

Erreur :

```json
{
  "success": false,
  "error": { "code": "NOT_FOUND", "message": "..." }
}
```

---

## Auth (`/api/auth`)

| Méthode | URL | Auth | Body Zod | Description |
|---------|-----|------|----------|-------------|
| POST | `/api/auth/login` | Public | `LoginSchema` | Login email/password |
| POST | `/api/auth/mfa/verify` | Public | `MfaVerifySchema` | Validation TOTP |
| POST | `/api/auth/refresh` | Public | `RefreshSchema` | Rotation refresh token |
| POST | `/api/auth/logout` | Public | `LogoutSchema` | Révocation refresh |
| GET | `/api/auth/me` | Bearer | — | Profil utilisateur |
| POST | `/api/auth/mfa/setup` | Bearer ADMIN | — | Setup MFA (QR) |

### POST `/api/auth/login`

**Body** (`LoginSchema`) :
```json
{ "email": "rh1@hiqore.com", "password": "password123" }
```

**Réponse sans MFA** :
```json
{
  "success": true,
  "data": {
    "requiresMfa": false,
    "accessToken": "eyJ...",
    "refreshToken": "eyJ...",
    "expiresIn": "15m",
    "tokenType": "Bearer",
    "user": { "id": "uuid", "email": "...", "role": "RH_GESTIONNAIRE", "tenantId": "tenant-demo-1" }
  }
}
```

**Réponse MFA requise** (ADMIN, DRH) :
```json
{
  "success": true,
  "data": { "requiresMfa": true, "tempToken": "eyJ..." }
}
```

### POST `/api/auth/mfa/verify`

**Body** (`MfaVerifySchema`) :
```json
{ "tempToken": "eyJ...", "code": "123456" }
```

### POST `/api/auth/refresh`

**Body** (`RefreshSchema`) :
```json
{ "refreshToken": "eyJ..." }
```

---

## RH — Salariés (`/api/rh`)

Toutes les routes nécessitent `Authorization: Bearer <accessToken>`.

| Méthode | URL | Permission | Body / Query |
|---------|-----|------------|--------------|
| GET | `/api/rh/salaries` | `employee:read` | `PaginationQuerySchema` + `status`, `departmentId`, `ctrTypeId`, `search` |
| GET | `/api/rh/salaries/:id` | `employee:read` | — |
| POST | `/api/rh/salaries` | `employee:write` | `EmployeeCreateSchema` |
| PUT | `/api/rh/salaries/:id` | `employee:write` | `EmployeeUpdateSchema` |
| DELETE | `/api/rh/salaries/:id` | `employee:write` | Soft delete (status LEFT) |

### POST `/api/rh/salaries`

**Body** (`EmployeeCreateSchema`) :
```json
{
  "usageLastName": "Dupont",
  "firstName": "Marie",
  "emailWork": "marie.dupont@banque-demo.fr",
  "birthDate": "1990-01-01",
  "status": "ACTIVE"
}
```

**Réponse 201** :
```json
{
  "success": true,
  "data": {
    "employeeId": "uuid",
    "employeeNumber": "EMP-2026-0003",
    "usageLastName": "Dupont",
    "firstName": "Marie",
    "status": "ACTIVE"
  }
}
```

---

## RH — Contrats (`/api/rh`)

| Méthode | URL | Permission | Body |
|---------|-----|------------|------|
| GET | `/api/rh/salaries/:id/contracts` | `contract:read` | — |
| POST | `/api/rh/contracts` | `contract:write` | `ContractCreateSchema` |
| PUT | `/api/rh/contracts/:id` | `contract:write` | `ContractUpdateSchema` |

### POST `/api/rh/contracts`

**Body** (`ContractCreateSchema`) :
```json
{
  "employeeId": "uuid",
  "ctrTypeId": "CDI",
  "startDate": "2026-01-01",
  "baseSalary": "4200.00",
  "ctrJsonExt": { "custom_1": "Commentaire", "custom_2": true }
}
```

**Réponse 201** (contrat ACT → déclenche `WF_CONTRAT_VALID`) :
```json
{
  "success": true,
  "data": {
    "contractId": "uuid",
    "wfStatus": "WF_PENDING",
    "ctrStatus": "ACT",
    "baseSalary": "4200.00"
  }
}
```

Champs custom : seules les clés définies dans `tenant_field_schema` sont acceptées (`custom_1`, `custom_2` pour tenant-demo-1).

---

## RH — Situations SCD2 (`/api/rh`)

| Méthode | URL | Permission | Body |
|---------|-----|------------|------|
| GET | `/api/rh/contracts/:id/situations` | `situation:read` | Historique SCD2 |
| GET | `/api/rh/contracts/:id/situations/current` | `situation:read` | Situation courante |
| POST | `/api/rh/contracts/:id/situations` | `situation:write` | `SituationCreateSchema` |

### POST `/api/rh/contracts/:id/situations`

**Body** (`SituationCreateSchema`) :
```json
{
  "effectiveDate": "2026-01-01",
  "baseSalary": "4500.00",
  "departmentId": "IT",
  "statusId": "ACTIVE",
  "reasonId": "AUG",
  "sitJsonExt": {}
}
```

Comportement SCD2 : clôture automatique de la ligne `is_current=true` (`end_date = effectiveDate - 1j`), insertion nouvelle version.

---

## Workflows (`/api`)

| Méthode | URL | Permission | Body |
|---------|-----|------------|------|
| GET | `/api/workflows/pending` | `workflow:read` | Tâches en attente pour le rôle |
| POST | `/api/workflows/action` | `workflow:write` | `WorkflowActionBodySchema` |

### POST `/api/workflows/action`

> Note : l'API utilise un endpoint unique d'action (pas de `/api/workflow/instances/:id/steps`).

**Body** (`WorkflowActionBodySchema`) :
```json
{
  "instanceId": "uuid",
  "stepId": "uuid",
  "action": "APPROVE",
  "comment": "OK pour validation"
}
```

Actions : `SUBMIT`, `APPROVE`, `REJECT`, `ASK_INFO`, `SIGN`

**Parcours WF_CONTRAT_VALID** :
1. SAISIE → `SUBMIT` → VALID_N1
2. VALID_N1 → `APPROVE` → VALID_DRH (si salaire ≥ 50 000 €) ou SIGNE (skip DRH)
3. VALID_DRH → `APPROVE` → SIGNE
4. SIGNE → `SIGN` → DONE (contrat `wfStatus = APPROVED`)

---

## Dashboard (`/api/dashboard`)

| Méthode | URL | Permission | Query |
|---------|-----|------------|-------|
| GET | `/api/dashboard/rh` | `dashboard:read` | `period=YYYY-MM` |

**Réponse** (`DashboardRhResponseSchema`) :
```json
{
  "success": true,
  "data": {
    "kpis": {
      "totalActive": 10,
      "hiresInPeriod": 0,
      "exitsInPeriod": 0,
      "turnoverRate": 0,
      "period": "2026-01"
    },
    "effectifByDepartment": [{ "departmentId": "IT", "departmentLabel": "IT", "total": 3 }],
    "effectifByContractType": [{ "ctrTypeId": "CDI", "total": 7 }],
    "recentHires": [],
    "upcomingEndDates": []
  }
}
```

Cache Redis : `dashboard:{tenantId}:{period}` TTL 300s.

---

## Meta — Champs custom (`/api/meta`)

| Méthode | URL | Permission | Query |
|---------|-----|------------|-------|
| GET | `/api/meta/tenant-fields` | `employee:read` | `entity=CONTRACT\|SITUATION` |

**Réponse** :
```json
{
  "success": true,
  "data": [
    {
      "fieldId": "uuid",
      "fieldName": "custom_1",
      "fieldType": "TEXT",
      "validationRules": { "label": "Commentaire banque" },
      "entity": "CONTRACT",
      "active": true
    }
  ]
}
```

---

## Référentiels

| Méthode | URL | Auth |
|---------|-----|------|
| GET | `/api/ref/:tableId` | Public |
| GET | `/api/v1/references/:tableId` | Public (legacy) |

Exemples : `REF_DEPARTMENT`, `REF_CTR_TYPE`, `REF_JOB_POSITION`

---

## Santé

| Méthode | URL | Auth |
|---------|-----|------|
| GET | `/health` | Public |
| GET | `/api/health` | Public |

```json
{ "success": true, "data": { "status": "ok", "service": "hiqore-api" } }
```

---

## Headers requis (routes protégées)

```
Authorization: Bearer <accessToken>
x-correlation-id: <uuid>  (optionnel)
```

Le tenant est extrait du JWT (`tenantId`) et appliqué via RLS PostgreSQL (`SET app.tenant_id`).

---

## Schémas Zod (package `@hiqore/shared-types`)

- Auth : `LoginSchema`, `MfaVerifySchema`, `RefreshSchema`, `LogoutSchema`
- RH : `EmployeeCreateSchema`, `ContractCreateSchema`, `SituationCreateSchema`
- Workflow : `WorkflowActionBodySchema`, `WorkflowConfigSchema`
- Dashboard : `DashboardPeriodQuerySchema`, `DashboardRhResponseSchema`
- Meta : `TenantFieldSchema`, `CustomFieldsValidationSchema`

Import :
```typescript
import { LoginSchema, ContractCreateSchema } from "@hiqore/shared-types";
```
