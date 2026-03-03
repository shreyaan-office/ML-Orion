import { db } from "./db";
import { eq, desc, sql, and, count } from "drizzle-orm";
import {
  customers, churnEvents, datasets, mlModels, predictions, recommendations,
  type InsertCustomer, type Customer,
  type InsertChurnEvent, type ChurnEvent,
  type InsertDataset, type Dataset,
  type InsertMlModel, type MlModel,
  type InsertPrediction, type Prediction,
  type InsertRecommendation, type Recommendation,
} from "@shared/schema";

export interface IStorage {
  getCustomers(): Promise<Customer[]>;
  getCustomer(id: number): Promise<Customer | undefined>;
  createCustomer(data: InsertCustomer): Promise<Customer>;
  getChurnEvents(): Promise<ChurnEvent[]>;
  createChurnEvent(data: InsertChurnEvent): Promise<ChurnEvent>;
  getDatasets(): Promise<Dataset[]>;
  getDataset(id: number): Promise<Dataset | undefined>;
  createDataset(data: InsertDataset): Promise<Dataset>;
  updateDataset(id: number, data: Partial<Dataset>): Promise<Dataset>;
  getMlModels(): Promise<MlModel[]>;
  getMlModel(id: number): Promise<MlModel | undefined>;
  createMlModel(data: InsertMlModel): Promise<MlModel>;
  updateMlModel(id: number, data: Partial<MlModel>): Promise<MlModel>;
  getPredictions(modelId?: number): Promise<Prediction[]>;
  createPrediction(data: InsertPrediction): Promise<Prediction>;
  getRecommendations(customerId?: number): Promise<Recommendation[]>;
  createRecommendation(data: InsertRecommendation): Promise<Recommendation>;
  updateRecommendation(id: number, data: Partial<Recommendation>): Promise<Recommendation>;
  getChurnAnalytics(): Promise<any>;
  getSegmentAnalytics(): Promise<any>;
  getCustomerCount(): Promise<number>;
}

export class DatabaseStorage implements IStorage {
  async getCustomers(): Promise<Customer[]> {
    return db.select().from(customers).orderBy(desc(customers.churnRiskScore));
  }

  async getCustomer(id: number): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.id, id));
    return customer;
  }

  async createCustomer(data: InsertCustomer): Promise<Customer> {
    const [customer] = await db.insert(customers).values(data).returning();
    return customer;
  }

  async getChurnEvents(): Promise<ChurnEvent[]> {
    return db.select().from(churnEvents).orderBy(desc(churnEvents.churnDate));
  }

  async createChurnEvent(data: InsertChurnEvent): Promise<ChurnEvent> {
    const [event] = await db.insert(churnEvents).values(data).returning();
    return event;
  }

  async getDatasets(): Promise<Dataset[]> {
    return db.select().from(datasets).orderBy(desc(datasets.uploadedAt));
  }

  async getDataset(id: number): Promise<Dataset | undefined> {
    const [dataset] = await db.select().from(datasets).where(eq(datasets.id, id));
    return dataset;
  }

  async createDataset(data: InsertDataset): Promise<Dataset> {
    const [dataset] = await db.insert(datasets).values(data).returning();
    return dataset;
  }

  async updateDataset(id: number, data: Partial<Dataset>): Promise<Dataset> {
    const [dataset] = await db.update(datasets).set(data).where(eq(datasets.id, id)).returning();
    return dataset;
  }

  async getMlModels(): Promise<MlModel[]> {
    return db.select().from(mlModels).orderBy(desc(mlModels.trainedAt));
  }

  async getMlModel(id: number): Promise<MlModel | undefined> {
    const [model] = await db.select().from(mlModels).where(eq(mlModels.id, id));
    return model;
  }

  async createMlModel(data: InsertMlModel): Promise<MlModel> {
    const [model] = await db.insert(mlModels).values(data).returning();
    return model;
  }

  async updateMlModel(id: number, data: Partial<MlModel>): Promise<MlModel> {
    const [model] = await db.update(mlModels).set(data).where(eq(mlModels.id, id)).returning();
    return model;
  }

  async getPredictions(modelId?: number): Promise<Prediction[]> {
    if (modelId) {
      return db.select().from(predictions).where(eq(predictions.modelId, modelId));
    }
    return db.select().from(predictions);
  }

  async createPrediction(data: InsertPrediction): Promise<Prediction> {
    const [prediction] = await db.insert(predictions).values(data).returning();
    return prediction;
  }

  async getRecommendations(customerId?: number): Promise<Recommendation[]> {
    if (customerId) {
      return db.select().from(recommendations).where(eq(recommendations.customerId, customerId));
    }
    return db.select().from(recommendations).orderBy(desc(recommendations.createdAt));
  }

  async createRecommendation(data: InsertRecommendation): Promise<Recommendation> {
    const [rec] = await db.insert(recommendations).values(data).returning();
    return rec;
  }

  async updateRecommendation(id: number, data: Partial<Recommendation>): Promise<Recommendation> {
    const [rec] = await db.update(recommendations).set(data).where(eq(recommendations.id, id)).returning();
    return rec;
  }

  async getCustomerCount(): Promise<number> {
    const [result] = await db.select({ count: count() }).from(customers);
    return result.count;
  }

  async getChurnAnalytics(): Promise<any> {
    const totalCustomers = await db.select({ count: count() }).from(customers);
    const churnedCustomers = await db.select({ count: count() }).from(customers).where(eq(customers.isChurned, true));
    const activeCustomers = await db.select({ count: count() }).from(customers).where(eq(customers.isChurned, false));

    const avgRevenue = await db.select({
      avg: sql<number>`avg(${customers.monthlyRevenue})`,
      total: sql<number>`sum(${customers.monthlyRevenue})`,
    }).from(customers).where(eq(customers.isChurned, false));

    const revenueAtRisk = await db.select({
      total: sql<number>`sum(${customers.monthlyRevenue})`,
    }).from(customers).where(and(eq(customers.isChurned, false), sql`${customers.churnRiskScore} > 0.6`));

    const riskDistribution = await db.select({
      category: customers.churnRiskCategory,
      count: count(),
    }).from(customers).where(eq(customers.isChurned, false)).groupBy(customers.churnRiskCategory);

    const regionChurn = await db.select({
      region: customers.region,
      total: count(),
      churned: sql<number>`sum(case when ${customers.isChurned} = true then 1 else 0 end)`,
    }).from(customers).groupBy(customers.region);

    const churnByReason = await db.select({
      reason: customers.churnReason,
      count: count(),
    }).from(customers).where(eq(customers.isChurned, true)).groupBy(customers.churnReason);

    const churnByTenure = await db.select({
      bucket: sql<string>`case 
        when ${customers.tenureMonths} < 12 then '0-12 months'
        when ${customers.tenureMonths} < 24 then '12-24 months'
        when ${customers.tenureMonths} < 48 then '24-48 months'
        else '48+ months'
      end`,
      total: count(),
      churned: sql<number>`sum(case when ${customers.isChurned} = true then 1 else 0 end)`,
    }).from(customers).groupBy(sql`case 
        when ${customers.tenureMonths} < 12 then '0-12 months'
        when ${customers.tenureMonths} < 24 then '12-24 months'
        when ${customers.tenureMonths} < 48 then '24-48 months'
        else '48+ months'
      end`);

    const monthlyChurnTrend = await db.select({
      month: sql<string>`to_char(${customers.churnDate}, 'YYYY-MM')`,
      count: count(),
      revenue: sql<number>`sum(${customers.monthlyRevenue})`,
    }).from(customers).where(sql`${customers.churnDate} is not null`).groupBy(sql`to_char(${customers.churnDate}, 'YYYY-MM')`).orderBy(sql`to_char(${customers.churnDate}, 'YYYY-MM')`);

    return {
      totalCustomers: totalCustomers[0].count,
      churnedCustomers: churnedCustomers[0].count,
      activeCustomers: activeCustomers[0].count,
      churnRate: totalCustomers[0].count > 0 ? (churnedCustomers[0].count / totalCustomers[0].count * 100).toFixed(1) : 0,
      avgMonthlyRevenue: avgRevenue[0]?.avg || 0,
      totalActiveRevenue: avgRevenue[0]?.total || 0,
      revenueAtRisk: revenueAtRisk[0]?.total || 0,
      riskDistribution,
      regionChurn,
      churnByReason,
      churnByTenure,
      monthlyChurnTrend,
    };
  }

  async getSegmentAnalytics(): Promise<any> {
    const byValueTier = await db.select({
      tier: customers.valueTier,
      total: count(),
      churned: sql<number>`sum(case when ${customers.isChurned} = true then 1 else 0 end)`,
      avgRevenue: sql<number>`avg(${customers.monthlyRevenue})`,
      avgRisk: sql<number>`avg(${customers.churnRiskScore})`,
    }).from(customers).groupBy(customers.valueTier);

    const byContractStatus = await db.select({
      status: customers.contractStatus,
      total: count(),
      churned: sql<number>`sum(case when ${customers.isChurned} = true then 1 else 0 end)`,
    }).from(customers).groupBy(customers.contractStatus);

    const byBundleType = await db.select({
      bundle: customers.bundleType,
      total: count(),
      churned: sql<number>`sum(case when ${customers.isChurned} = true then 1 else 0 end)`,
    }).from(customers).groupBy(customers.bundleType);

    const fiberImpact = await db.select({
      fiberAvailable: customers.fiberAvailable,
      total: count(),
      churned: sql<number>`sum(case when ${customers.isChurned} = true then 1 else 0 end)`,
    }).from(customers).groupBy(customers.fiberAvailable);

    const competitorImpact = await db.select({
      competitorAvailable: customers.competitorAvailable,
      total: count(),
      churned: sql<number>`sum(case when ${customers.isChurned} = true then 1 else 0 end)`,
    }).from(customers).groupBy(customers.competitorAvailable);

    return {
      byValueTier,
      byContractStatus,
      byBundleType,
      fiberImpact,
      competitorImpact,
    };
  }
}

export const storage = new DatabaseStorage();
