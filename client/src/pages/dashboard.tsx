import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { KPICard } from "@/components/kpi-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Users, DollarSign, AlertTriangle, TrendingDown, Activity, Shield } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, Legend, AreaChart, Area
} from "recharts";

const COLORS = ["hsl(210, 75%, 38%)", "hsl(185, 70%, 35%)", "hsl(25, 75%, 42%)", "hsl(280, 65%, 38%)", "hsl(140, 60%, 35%)"];
const RISK_COLORS: Record<string, string> = { High: "#ef4444", Medium: "#f59e0b", Low: "#22c55e" };

export default function Dashboard() {
  const { data, isLoading } = useQuery<any>({ queryKey: ["/api/dashboard"] });
  const { data: segments } = useQuery<any>({ queryKey: ["/api/segments"] });

  if (isLoading) return <DashboardSkeleton />;
  if (!data) return null;

  const churnRate = parseFloat(data.churnRate);
  const revenueAtRisk = data.revenueAtRisk || 0;
  const annualRevenueAtRisk = revenueAtRisk * 12;

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto" data-testid="dashboard-page">
      <div>
        <h1 className="text-2xl font-bold">Copper Churn Intelligence</h1>
        <p className="text-sm text-muted-foreground mt-1">Real-time overview of copper service churn metrics and financial impact</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Total Customers" value={data.totalCustomers?.toLocaleString()} subtitle={`${data.activeCustomers} active`} icon={Users} variant="default" />
        <KPICard title="Churn Rate" value={`${churnRate}%`} subtitle={`${data.churnedCustomers} churned`} icon={TrendingDown} variant="danger" trend={{ value: 2.3, label: "vs last quarter" }} />
        <KPICard title="Revenue at Risk" value={`$${(revenueAtRisk / 1000).toFixed(0)}K/mo`} subtitle={`$${(annualRevenueAtRisk / 1000).toFixed(0)}K annual impact`} icon={DollarSign} variant="warning" />
        <KPICard title="High Risk Accounts" value={data.riskDistribution?.find((r: any) => r.category === "High")?.count || 0} subtitle="Requiring immediate action" icon={AlertTriangle} variant="danger" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Activity className="w-4 h-4 text-muted-foreground" />
              Monthly Churn Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={data.monthlyChurnTrend || []}>
                <defs>
                  <linearGradient id="churnGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(210, 75%, 38%)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(210, 75%, 38%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Area type="monotone" dataKey="count" stroke="hsl(210, 75%, 38%)" fill="url(#churnGrad)" strokeWidth={2} name="Churned Customers" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Shield className="w-4 h-4 text-muted-foreground" />
              Risk Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="50%" height={240}>
                <PieChart>
                  <Pie data={data.riskDistribution || []} dataKey="count" nameKey="category" cx="50%" cy="50%" outerRadius={90} innerRadius={50} strokeWidth={2}>
                    {(data.riskDistribution || []).map((entry: any, i: number) => (
                      <Cell key={i} fill={RISK_COLORS[entry.category] || COLORS[i]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-3 flex-1">
                {(data.riskDistribution || []).map((item: any) => (
                  <div key={item.category} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: RISK_COLORS[item.category] }} />
                      <span className="text-sm">{item.category} Risk</span>
                    </div>
                    <Badge variant="secondary">{item.count}</Badge>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Churn by Region</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={(data.regionChurn || []).map((r: any) => ({ ...r, churnRate: r.total > 0 ? ((r.churned / r.total) * 100).toFixed(1) : 0 }))}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="region" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="total" fill="hsl(210, 75%, 38%)" name="Total" radius={[3, 3, 0, 0]} />
                <Bar dataKey="churned" fill="#ef4444" name="Churned" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Churn by Reason</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data.churnByReason || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="reason" type="category" tick={{ fontSize: 10 }} width={120} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Bar dataKey="count" fill="hsl(25, 75%, 42%)" radius={[0, 3, 3, 0]} name="Count" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Churn by Tenure</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={(data.churnByTenure || []).map((t: any) => ({ ...t, churnRate: t.total > 0 ? ((t.churned / t.total) * 100).toFixed(1) : 0 }))}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="bucket" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Bar dataKey="churnRate" fill="hsl(185, 70%, 35%)" name="Churn Rate %" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {segments && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Competitive Environment Impact</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 pt-2">
                {(segments.fiberImpact || []).map((item: any) => {
                  const rate = item.total > 0 ? ((item.churned / item.total) * 100).toFixed(1) : "0";
                  return (
                    <div key={String(item.fiberAvailable)} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span>{item.fiberAvailable ? "Fiber Available" : "No Fiber"}</span>
                        <span className="font-semibold">{rate}% churn rate</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full">
                        <div className="h-2 rounded-full bg-primary" style={{ width: `${Math.min(parseFloat(rate) * 2, 100)}%` }} />
                      </div>
                    </div>
                  );
                })}
                {(segments.competitorImpact || []).map((item: any) => {
                  const rate = item.total > 0 ? ((item.churned / item.total) * 100).toFixed(1) : "0";
                  return (
                    <div key={String(item.competitorAvailable)} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span>{item.competitorAvailable ? "Competitor Present" : "No Competitor"}</span>
                        <span className="font-semibold">{rate}% churn rate</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full">
                        <div className="h-2 rounded-full bg-amber-500" style={{ width: `${Math.min(parseFloat(rate) * 2, 100)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
      <Skeleton className="h-8 w-64" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-28" />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[1, 2].map(i => <Skeleton key={i} className="h-72" />)}
      </div>
    </div>
  );
}
