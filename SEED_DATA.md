# Données de seed — Tests manuels

> **Important** : les UUID sont régénérés à chaque `pnpm db:seed`. Les valeurs ci-dessous correspondent au dernier seed exécuté. Pour récupérer les IDs actuels :
>
> ```sql
> SELECT employee_number, employee_id, first_name, usage_last_name, email_work
> FROM sal_identity ORDER BY employee_number;
>
> SELECT email, id, role FROM users ORDER BY email;
> ```

## Tenant

| Clé | Valeur |
|-----|--------|
| ID | `tenant-demo-1` |
| Nom | Banque Démo |
| SMIC | 1766.92 EUR |

## Comptes utilisateurs

Mot de passe commun : **`password123`** (Argon2id)

| Email | User ID | Rôle | MFA |
|-------|---------|------|-----|
| admin@hiqore.com | `7d9314f8-49ff-4de3-bb63-3bbf074c9563` | ADMIN | Oui |
| rh1@hiqore.com | `8bfbadaa-094b-4e31-ab4f-ccfe7941ffc3` | RH_GESTIONNAIRE | Non |
| manager1@hiqore.com | `c0ab6336-772c-4d43-a897-8bc04451f75d` | RH_MANAGER | Non |
| drh@hiqore.com | `b6431ba0-91a6-48e8-9da8-f4b0dba59d01` | DRH | Oui |
| ops@hiqore.com | `52be9f56-8c4b-4169-8dd7-8530cd1be684` | MANAGER | Non |

### MFA (admin + DRH)

Secret TOTP de test : **`JBSWY3DPEHPK3PXP`**

Générer un code :
```bash
# Avec otplib ou une app TOTP configurée avec ce secret
```

---

## 10 salariés de démo

Contrat de début : `2022-01-15` — Les 3 premiers ont une situation SCD2 v2 (promotion 2024-06-01).

| Matricule | Employee ID | Prénom | Nom | Email pro | Dept | Salaire | Type |
|-----------|-------------|--------|-----|-----------|------|---------|------|
| EMP001 | `6d84c4a9-4c86-451f-9ffc-1ed60d4372ff` | Jean | Durand | jean.durand@banque-demo.fr | IT | 4200 € | CDI |
| EMP002 | `a10ac0d4-c00b-4f50-a292-9fdfe50464ee` | Claire | Moreau | claire.moreau@banque-demo.fr | RH | 5500 € | CDI |
| EMP003 | `a4f19cec-5795-492f-92b9-519abcbb2d6b` | Thomas | Lefebvre | thomas.lefebvre@banque-demo.fr | FIN | 3800 € | CDI |
| EMP004 | `b401f3d1-2033-485b-bbfd-6ea42a9af702` | Isabelle | Roux | isabelle.roux@banque-demo.fr | COM | 7200 € | CDI |
| EMP005 | `5d299640-3a04-43bf-bd6a-b76cc7868d0b` | Nicolas | Fournier | nicolas.fournier@banque-demo.fr | PROD | 3400 € | CDD |
| EMP006 | `e5a9cca4-5742-496b-89ec-8bedd03d5189` | Émilie | Girard | emilie.girard@banque-demo.fr | IT | 4100 € | CDI |
| EMP007 | `fc191802-cda4-4475-9115-38e885f7bb36` | Antoine | Bonnet | antoine.bonnet@banque-demo.fr | FIN | 3600 € | Alternance |
| EMP008 | `be1672cc-59b8-4c54-81d8-78850ecee285` | Camille | Lambert | camille.lambert@banque-demo.fr | RH | 3200 € | Stage |
| EMP009 | `e1472d82-f950-4d67-87e7-73bfc6f0f75d` | Julien | Fontaine | julien.fontaine@banque-demo.fr | COM | 3900 € | CDI |
| EMP010 | `e7520742-aca2-4114-a7ce-367fc134d9d6` | Laura | Chevalier | laura.chevalier@banque-demo.fr | IT | 4500 € | CDI |

---

## Champs custom (CONTRACT)

| fieldName | Type | Label |
|-----------|------|-------|
| custom_1 | TEXT | Commentaire banque |
| custom_2 | BOOLEAN | Convention collective applicable |

---

## Scénarios de test rapides

### Login RH sans MFA
```bash
curl -s -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"rh1@hiqore.com","password":"password123"}'
```

### Dashboard RH
```bash
TOKEN="<accessToken>"
curl -s "http://localhost:3000/api/dashboard/rh?period=2026-01" \
  -H "Authorization: Bearer $TOKEN"
```

### Workflow complet (salaire ≥ 50k → DRH)
1. `rh1@hiqore.com` — créer contrat CDD 52 000 €
2. `rh1` — `POST /api/workflows/action` action `SUBMIT`
3. `ops@hiqore.com` (MANAGER) — action `APPROVE` (VALID_N1)
4. `drh@hiqore.com` + MFA — action `APPROVE` (VALID_DRH)
5. `drh` — action `SIGN` (SIGNE)

---

## Commandes seed

```bash
docker compose -f infra/docker/docker-compose.yml up -d
pnpm db:migrate
pnpm db:seed
```
