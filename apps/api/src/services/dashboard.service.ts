import type { DashboardPeriodQuery } from "@hiqore/shared-types";
import { getRedis } from "../config/redis.js";
import type { Env } from "../config/env.js";
import { DashboardRepository, parsePeriod } from "../repositories/dashboard.repository.js";

const CACHE_TTL_SECONDS = 300;
const DASHBOARD_CACHE_PATTERN = "dashboard:*";

export class DashboardService {
  constructor(
    private readonly dashboardRepo: DashboardRepository,
    private readonly env: Env,
  ) {}

  async getRhDashboard(tenantId: string, query: DashboardPeriodQuery) {
    const range = parsePeriod(query.period);
    const cacheKey = `dashboard:${tenantId}:${query.period}`;
    const redis = getRedis(this.env);

    const cached = await redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached) as Awaited<ReturnType<typeof this.buildDashboard>>;
    }

    const data = await this.buildDashboard(tenantId, range);
    await redis.setex(cacheKey, CACHE_TTL_SECONDS, JSON.stringify(data));
    return data;
  }

  async invalidateDashboardCache(tenantId?: string): Promise<void> {
    const redis = getRedis(this.env);
    if (tenantId) {
      // Invalidate cache for a specific tenant across all periods
      const pattern = `dashboard:${tenantId}:*`;
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } else {
      // Invalidate all dashboard caches
      const keys = await redis.keys(DASHBOARD_CACHE_PATTERN);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    }
  }

  private async buildDashboard(tenantId: string, range: ReturnType<typeof parsePeriod>) {
    const [kpis, effectifByDepartment, effectifByContractType, recentHires, upcomingEndDates] =
      await Promise.all([
        this.dashboardRepo.getKPIs(tenantId, range),
        this.dashboardRepo.getEffectifByDepartment(tenantId),
        this.dashboardRepo.getEffectifByContractType(tenantId),
        this.dashboardRepo.getRecentHires(tenantId, 5),
        this.dashboardRepo.getUpcomingEndDates(tenantId, 30),
      ]);

    return {
      kpis,
      effectifByDepartment: effectifByDepartment.map((row) => ({
        departmentId: row.departmentId,
        departmentLabel: row.departmentLabel,
        total: row.total,
      })),
      effectifByContractType,
      recentHires,
      upcomingEndDates,
    };
  }
}
