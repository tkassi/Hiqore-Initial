import * as argon2 from "argon2";
import { sql } from "drizzle-orm";
import { createDb } from "./client.js";
import { randomUUID } from "node:crypto";
import {
  contributionRate,
  payslip,
  payslipRule,
  refTable,
  refValue,
  salAdminSituation,
  salContract,
  salIdentity,
  tenantFieldSchema,
  tenants,
  users,
} from "./schema/index.js";

const TENANT_ID = "tenant-demo-1";
const MFA_TEST_SECRET = "JBSWY3DPEHPK3PXP";

type RefDef = { tableId: string; labelKey: string; module: string; values: { code: string; label: string }[] };

const REFERENTIALS: RefDef[] = [
  { tableId: "REF_TITRE", labelKey: "ref.titre", module: "SAL", values: [
    { code: "M", label: "Monsieur" }, { code: "MME", label: "Madame" }, { code: "DR", label: "Docteur" },
  ]},
  { tableId: "REF_CTR_TYPE", labelKey: "ref.ctr_type", module: "CTR", values: [
    { code: "CDI", label: "CDI" }, { code: "CDD", label: "CDD" }, { code: "ALTERNANCE", label: "Alternance" }, { code: "STAGE", label: "Stage" },
  ]},
  { tableId: "REF_CATEGORY", labelKey: "ref.category", module: "CTR", values: [
    { code: "CADRE", label: "Cadre" }, { code: "NON_CADRE", label: "Non-cadre" }, { code: "TAM", label: "TAM" },
  ]},
  { tableId: "REF_WORK_TIME", labelKey: "ref.work_time", module: "CTR", values: [
    { code: "FULL", label: "Temps plein" }, { code: "PART", label: "Temps partiel" },
  ]},
  { tableId: "REF_STATUT_SAL", labelKey: "ref.statut_sal", module: "SAL", values: [
    { code: "ACTIVE", label: "Actif" }, { code: "SUSPENDED", label: "Suspendu" }, { code: "LEFT", label: "Sorti" },
  ]},
  { tableId: "REF_DEVISE", labelKey: "ref.devise", module: "PAY", values: [
    { code: "EUR", label: "Euro" }, { code: "USD", label: "Dollar US" }, { code: "MAD", label: "Dirham marocain" },
  ]},
  { tableId: "REF_PAYMENT_METHOD", labelKey: "ref.payment", module: "PAY", values: [
    { code: "TRANSFER", label: "Virement" }, { code: "CHECK", label: "Chèque" },
  ]},
  { tableId: "REF_STATUS_SIT", labelKey: "ref.status_sit", module: "SIT", values: [
    { code: "ACTIVE", label: "Actif" }, { code: "LEAVE", label: "Congé" }, { code: "SICK", label: "Maladie" },
    { code: "MATERNITY", label: "Maternité" }, { code: "SUSPENDED", label: "Suspendu" },
  ]},
  { tableId: "REF_DEPARTMENT", labelKey: "ref.department", module: "ORG", values: [
    { code: "IT", label: "IT" }, { code: "RH", label: "RH" }, { code: "FIN", label: "Finance" },
    { code: "COM", label: "Commercial" }, { code: "PROD", label: "Production" },
  ]},
  { tableId: "REF_PAYS", labelKey: "ref.pays", module: "GEO", values: [
    { code: "FR", label: "France" }, { code: "MA", label: "Maroc" }, { code: "BE", label: "Belgique" },
    { code: "LU", label: "Luxembourg" }, { code: "SN", label: "Sénégal" },
  ]},
  { tableId: "REF_REASON_SIT", labelKey: "ref.reason_sit", module: "SIT", values: [
    { code: "PROMO", label: "Promotion" }, { code: "MUT", label: "Mutation" }, { code: "AUG", label: "Augmentation" }, { code: "EMB", label: "Embauche" },
  ]},
  { tableId: "REF_JOB_POSITION", labelKey: "ref.job", module: "ORG", values: [
    { code: "DEV", label: "Développeur" }, { code: "MGR_RH", label: "Manager RH" }, { code: "DIR", label: "Directeur" },
    { code: "ANA", label: "Analyste" }, { code: "CTRL", label: "Contrôleur" },
  ]},
];

const DEMO_USERS = [
  { email: "admin@hiqore.com", firstName: "Admin", lastName: "Système", role: "ADMIN" as const, mfa: true },
  { email: "rh1@hiqore.com", firstName: "Marie", lastName: "Dupont", role: "RH_GESTIONNAIRE" as const, mfa: false },
  { email: "manager1@hiqore.com", firstName: "Pierre", lastName: "Martin", role: "RH_MANAGER" as const, mfa: false },
  { email: "drh@hiqore.com", firstName: "Sophie", lastName: "Bernard", role: "DRH" as const, mfa: true },
  { email: "ops@hiqore.com", firstName: "Luc", lastName: "Petit", role: "MANAGER" as const, mfa: false },
  { email: "paie@hiqore.com", firstName: "Nadia", lastName: "Leroy", role: "PAIE_ADMIN" as const, mfa: false },
];

const FR_PAYSLIP_RULES = [
  { name: "BASE_PRORATA", nameKey: "paie.rule.base_prorata", type: "BASE", formula: "baseSalary * activityRate / 100", priority: 10 },
  { name: "ANCIENNETE", nameKey: "paie.rule.anciennete", type: "GAIN", condition: "seniorityYears >= 1", formula: "baseSalary * 0.005 * seniorityYears", priority: 20 },
  { name: "HS_25", nameKey: "paie.rule.hs25", type: "GAIN", condition: "overtimeHours > 0", formula: "overtimeHours * (baseSalary / 151.67) * 1.25", priority: 30 },
  { name: "URSSAF_MALADIE_SAL", nameKey: "paie.rule.urssaf_maladie", type: "CONTRIBUTION_SAL", formula: "min(grossSalary, 3864) * 0.065", priority: 40 },
  { name: "RETRAITE_BASE_SAL", nameKey: "paie.rule.retraite_sal", type: "CONTRIBUTION_SAL", formula: "min(grossSalary, 3864) * 0.069", priority: 50 },
  { name: "RETRAITE_BASE_PAT", nameKey: "paie.rule.retraite_pat", type: "CONTRIBUTION_PAT", formula: "min(grossSalary, 3864) * 0.0855", priority: 60, isEmployer: true },
  { name: "CSG_CRDS", nameKey: "paie.rule.csg_crds", type: "CONTRIBUTION_SAL", formula: "grossSalary * 0.097", priority: 70 },
  { name: "PRELEVEMENT_SOURCE", nameKey: "paie.rule.prelevement", type: "TAX", condition: "taxableNet > 0", formula: "taxableNet * 0.12", priority: 80 },
];

const FR_CONTRIBUTION_RATES = [
  { label: "URSSAF Maladie salariale", labelKey: "paie.contrib.urssaf_maladie", type: "SALARIAL", rate: "0.0650", ceiling: "3864.00", baseRef: "SS_CEILING" },
  { label: "Retraite base salariale", labelKey: "paie.contrib.retraite_sal", type: "SALARIAL", rate: "0.0690", ceiling: "3864.00", baseRef: "SS_CEILING" },
  { label: "Retraite base patronale", labelKey: "paie.contrib.retraite_pat", type: "PATRONAL", rate: "0.0855", ceiling: "3864.00", baseRef: "SS_CEILING" },
  { label: "CSG/CRDS", labelKey: "paie.contrib.csg", type: "SALARIAL", rate: "0.0970", baseRef: "GROSS" },
  { label: "Prélèvement à la source", labelKey: "paie.contrib.pas", type: "SALARIAL", rate: "0.1200", baseRef: "TAXABLE_NET" },
];

const EMPLOYEES = [
  { num: "EMP001", first: "Jean", last: "Durand", dept: "IT", job: "DEV", salary: "4200.00", type: "CDI" as const, cat: "Cadre" as const },
  { num: "EMP002", first: "Claire", last: "Moreau", dept: "RH", job: "MGR_RH", salary: "5500.00", type: "CDI" as const, cat: "Cadre" as const },
  { num: "EMP003", first: "Thomas", last: "Lefebvre", dept: "FIN", job: "ANA", salary: "3800.00", type: "CDI" as const, cat: "Non-cadre" as const },
  { num: "EMP004", first: "Isabelle", last: "Roux", dept: "COM", job: "DIR", salary: "7200.00", type: "CDI" as const, cat: "Cadre" as const },
  { num: "EMP005", first: "Nicolas", last: "Fournier", dept: "PROD", job: "CTRL", salary: "3400.00", type: "CDD" as const, cat: "TAM" as const },
  { num: "EMP006", first: "Émilie", last: "Girard", dept: "IT", job: "DEV", salary: "4100.00", type: "CDI" as const, cat: "Cadre" as const },
  { num: "EMP007", first: "Antoine", last: "Bonnet", dept: "FIN", job: "CTRL", salary: "3600.00", type: "ALTERNANCE" as const, cat: "Non-cadre" as const },
  { num: "EMP008", first: "Camille", last: "Lambert", dept: "RH", job: "ANA", salary: "3200.00", type: "STAGE" as const, cat: "Non-cadre" as const },
  { num: "EMP009", first: "Julien", last: "Fontaine", dept: "COM", job: "ANA", salary: "3900.00", type: "CDI" as const, cat: "Non-cadre" as const },
  { num: "EMP010", first: "Laura", last: "Chevalier", dept: "IT", job: "DEV", salary: "4500.00", type: "CDI" as const, cat: "Cadre" as const },
];

async function setTenantContext(client: ReturnType<typeof createDb>["client"], tenantId: string) {
  await client`SELECT set_config('app.tenant_id', ${tenantId}, false)`;
}

async function main() {
  const connectionString = process.env.DATABASE_URL ?? "postgresql://hiqore:hiqore@localhost:5432/hiqore";
  const { db, client } = createDb(connectionString);

  console.log("🌱 Seeding HiQoRe database...");

  const passwordHash = await argon2.hash("password123", { type: argon2.argon2id });

  await client`TRUNCATE TABLE payslip, payslip_rule, contribution_rate, sal_situation_history, sal_admin_situation, sal_contract, sal_identity, workflow_step, workflow_instance, audit_log, users, tenant_field_schema, ref_value, ref_table, tenants CASCADE`;

  await setTenantContext(client, TENANT_ID);

  await db.insert(tenants).values({
    id: TENANT_ID,
    name: "Banque Démo",
    countryCode: "FR",
    currencyCode: "EUR",
    smicAmount: "1766.92",
    configJsonb: { locale: "fr-FR", fiscalYearStart: "01-01", ssCeiling: 3864 },
  });

  for (const ref of REFERENTIALS) {
    await db.insert(refTable).values({
      refTableId: ref.tableId,
      refLabelKey: ref.labelKey,
      module: ref.module,
      editable: true,
      versioned: false,
      hierarchy: false,
    });
    let order = 0;
    for (const v of ref.values) {
      await db.insert(refValue).values({
        refTableId: ref.tableId,
        refCode: v.code,
        refLabelKey: v.label,
        refOrder: order++,
        refActive: true,
      });
    }
  }

  for (const u of DEMO_USERS) {
    await db.insert(users).values({
      email: u.email,
      passwordHash,
      firstName: u.firstName,
      lastName: u.lastName,
      role: u.role,
      tenantId: TENANT_ID,
      mfaSecret: u.mfa ? MFA_TEST_SECRET : null,
      isActive: true,
    });
  }

  await db.insert(tenantFieldSchema).values([
    {
      tenantId: TENANT_ID,
      entity: "CONTRACT",
      fieldName: "custom_1",
      fieldType: "TEXT",
      validationRules: { label: "Commentaire banque" },
      fieldOrder: 1,
      active: true,
    },
    {
      tenantId: TENANT_ID,
      entity: "CONTRACT",
      fieldName: "custom_2",
      fieldType: "BOOLEAN",
      validationRules: { label: "Convention collective applicable" },
      fieldOrder: 2,
      active: true,
    },
  ]);

  for (const rule of FR_PAYSLIP_RULES) {
    await db.insert(payslipRule).values({
      countryCode: "FR",
      name: rule.name,
      nameKey: rule.nameKey,
      type: rule.type,
      condition: rule.condition ?? null,
      formula: rule.formula,
      isEmployer: rule.isEmployer ?? false,
      priority: rule.priority,
      active: true,
      tenantId: TENANT_ID,
      createdBy: "seed",
      updatedBy: "seed",
    });
  }

  for (const c of FR_CONTRIBUTION_RATES) {
    await db.insert(contributionRate).values({
      countryCode: "FR",
      year: 2026,
      label: c.label,
      labelKey: c.labelKey,
      type: c.type,
      rate: c.rate,
      ceiling: c.ceiling ?? null,
      baseRef: c.baseRef,
      effectiveDate: "2026-01-01",
      tenantId: TENANT_ID,
      createdBy: "seed",
      updatedBy: "seed",
    });
  }

  const startDate = "2022-01-15";
  const demoEmployees: { employeeId: string; contractId: string; baseSalary: string }[] = [];
  let idx = 0;
  for (const emp of EMPLOYEES) {
    idx++;
    const emailWork = `${emp.first.toLowerCase()}.${emp.last.toLowerCase()}@banque-demo.fr`;

    const [identity] = await db
      .insert(salIdentity)
      .values({
        employeeNumber: emp.num,
        socialSecurityNr: `1${String(80 + idx).padStart(2, "0")}01${String(75 + idx).padStart(2, "0")}123456${idx}`,
        usageLastName: emp.last,
        firstName: emp.first,
        gender: idx % 2 === 0 ? "F" : "M",
        birthDate: `198${idx % 10}-0${(idx % 9) + 1}-15`,
        birthPlace: "Paris",
        nationalityId: "FR",
        addrStreet: `${idx * 10} rue de la Paix`,
        addrZipCode: "7500" + String(idx),
        addrCity: "Paris",
        addrCountryId: "FR",
        emailWork,
        phoneWork: `+331${String(40000000 + idx)}`,
        status: "ACTIVE",
        tenantId: TENANT_ID,
        createdBy: "seed",
        updatedBy: "seed",
      })
      .returning();

    if (!identity) continue;

    const ctrNumber = `CTR-${emp.num}`;
    const [contract] = await db
      .insert(salContract)
      .values({
        employeeId: identity.employeeId,
        ctrNumber,
        ctrTypeId: emp.type,
        startDate,
        seniorityDate: startDate,
        workTimeTypeId: "FULL",
        activityRate: "100.00",
        weeklyHours: "35.00",
        categoryId: emp.cat,
        jobPositionId: emp.job,
        baseSalary: emp.salary,
        currencyId: "EUR",
        paymentMethodId: "TRANSFER",
        iban: `FR76${String(3000 + idx).padStart(4, "0")}000000000000${String(idx).padStart(4, "0")}`,
        bic: "BNPAFRPP",
        ctrStatus: "ACT",
        tenantId: TENANT_ID,
        createdBy: "seed",
        updatedBy: "seed",
      })
      .returning();

    if (!contract) continue;

    if (demoEmployees.length < 3) {
      demoEmployees.push({
        employeeId: identity.employeeId,
        contractId: contract.contractId,
        baseSalary: emp.salary,
      });
    }

    const grossTotal = (parseFloat(emp.salary) * 1.22).toFixed(2);

    await db.insert(salAdminSituation).values({
      ctrId: contract.contractId,
      employeeId: identity.employeeId,
      effectiveDate: startDate,
      version: 1,
      jobPositionId: emp.job,
      departmentId: emp.dept,
      baseSalary: emp.salary,
      seniorityBonus: "0.00",
      grossTotal,
      workTimeTypeId: "FULL",
      activityRate: "100.00",
      weeklyHours: "35.00",
      reasonId: "EMB",
      statusId: "ACTIVE",
      isCurrent: true,
      wfStatus: "APPROVED",
      tenantId: TENANT_ID,
      createdBy: "seed",
      updatedBy: "seed",
      approvedAt: new Date(),
      approvedBy: "seed",
    });

    if (idx <= 3) {
      const promoDate = "2024-06-01";
      const newSalary = (parseFloat(emp.salary) * 1.08).toFixed(2);
      await db
        .update(salAdminSituation)
        .set({ isCurrent: false, endDate: "2024-05-31", updatedBy: "seed" })
        .where(sql`${salAdminSituation.employeeId} = ${identity.employeeId} AND ${salAdminSituation.isCurrent} = true`);

      await db.insert(salAdminSituation).values({
        ctrId: contract.contractId,
        employeeId: identity.employeeId,
        effectiveDate: promoDate,
        version: 2,
        jobPositionId: emp.job,
        departmentId: emp.dept,
        baseSalary: newSalary,
        seniorityBonus: "150.00",
        grossTotal: (parseFloat(newSalary) * 1.22).toFixed(2),
        workTimeTypeId: "FULL",
        activityRate: "100.00",
        weeklyHours: "35.00",
        reasonId: "AUG",
        statusId: "ACTIVE",
        isCurrent: true,
        wfStatus: "APPROVED",
        tenantId: TENANT_ID,
        createdBy: "seed",
        updatedBy: "seed",
        approvedAt: new Date(),
        approvedBy: "seed",
      });
    }
  }

  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const period = `${year}-${String(month).padStart(2, "0")}`;

  for (const demo of demoEmployees) {
    const base = parseFloat(demo.baseSalary);
    const gross = base;
    const urssaf = Math.min(gross, 3864) * 0.065;
    const retraite = Math.min(gross, 3864) * 0.069;
    const csg = gross * 0.097;
    const deductions = urssaf + retraite + csg;
    const employer = Math.min(gross, 3864) * 0.0855;
    const taxableNet = gross - deductions;
    const tax = taxableNet > 0 ? taxableNet * 0.12 : 0;
    const netPay = gross - deductions - tax;

    await db.insert(payslip).values({
      employeeId: demo.employeeId,
      contractId: demo.contractId,
      month,
      year,
      period,
      status: "DRAFT",
      baseSalary: demo.baseSalary,
      activityRate: "100.00",
      grossSalary: gross.toFixed(2),
      taxableNet: taxableNet.toFixed(2),
      netPay: netPay.toFixed(2),
      totalDeductions: deductions.toFixed(2),
      totalEmployer: employer.toFixed(2),
      taxWithheld: tax.toFixed(2),
      lines: [
        { id: randomUUID(), code: "BASE_PRORATA", labelKey: "paie.rule.base_prorata", type: "BASE", amount: gross, order: 0 },
        { id: randomUUID(), code: "URSSAF_MALADIE_SAL", labelKey: "paie.rule.urssaf_maladie", type: "CONTRIBUTION_SAL", amount: Math.round(urssaf * 100) / 100, order: 1 },
        { id: randomUUID(), code: "PRELEVEMENT_SOURCE", labelKey: "paie.rule.prelevement", type: "TAX", amount: Math.round(tax * 100) / 100, order: 2 },
      ],
      calculationLog: { source: "seed" },
      tenantId: TENANT_ID,
      createdBy: "seed",
      updatedBy: "seed",
    });
  }

  console.log("✅ Seed completed successfully");
  await client.end({ timeout: 5 });
}

main().catch((err: unknown) => {
  console.error("❌ Seed failed:", err);
  process.exit(1);
});
