import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line, AreaChart, Area, RadarChart,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from "recharts";

const COLORS = ["hsl(210, 75%, 38%)", "hsl(185, 70%, 35%)", "hsl(25, 75%, 42%)", "hsl(280, 65%, 38%)", "hsl(140, 60%, 35%)", "#6366f1"];

export default function DescriptiveAnalytics() {
  const { data: analytics, isLoading } = useQuery<any>({ queryKey: ["/api/dashboard"] });
  const { data: segments } = useQuery<any>({ queryKey: ["/api/segments"] });

  if (isLoading) return <div className="p-6"><Skeleton className="h-[600px]" /></div>;
  if (!analytics) return null;

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto" data-testid="descriptive-page">
      <div>
        <h1 className="text-2xl font-bold">Descriptive Analytics</h1>
        <p className="text-sm text-muted-foreground mt-1">Historical copper churn patterns, trends, and segment analysis</p>
      </div>

      <Tabs defaultValue="trends" className="space-y-4">
        <TabsList>
          <TabsTrigger value="trends" data-testid="tab-trends">Churn Trends</TabsTrigger>
          <TabsTrigger value="segments" data-testid="tab-segments">Segment Analysis</TabsTrigger>
          <TabsTrigger value="drivers" data-testid="tab-drivers">Root Cause Drivers</TabsTrigger>
          <TabsTrigger value="financial" data-testid="tab-financial">Financial Impact</TabsTrigger>
        </TabsList>

        <TabsContent value="trends" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Monthly Churn Volume</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={analytics.monthlyChurnTrend || []}>
                    <defs>
                      <linearGradient id="churnAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                    <Area type="monotone" dataKey="count" stroke="#ef4444" fill="url(#churnAreaGrad)" strokeWidth={2} name="Churned" />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Monthly Revenue Impact</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={(analytics.monthlyChurnTrend || []).map((m: any) => ({ ...m, revenue: parseFloat((m.revenue || 0).toFixed(0)) }))}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${(v/1000).toFixed(0)}K`} />
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v: any) => [`$${Number(v).toLocaleString()}`, "Revenue Lost"]} />
                    <Bar dataKey="revenue" fill="hsl(25, 75%, 42%)" name="Revenue Lost" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Churn by Tenure Segment</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={(analytics.churnByTenure || []).map((t: any) => ({
                  ...t,
                  churnRate: t.total > 0 ? parseFloat(((t.churned / t.total) * 100).toFixed(1)) : 0,
                  retentionRate: t.total > 0 ? parseFloat((((t.total - t.churned) / t.total) * 100).toFixed(1)) : 100,
                }))}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="bucket" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="retentionRate" fill="hsl(210, 75%, 38%)" name="Retention %" radius={[3, 3, 0, 0]} stackId="a" />
                  <Bar dataKey="churnRate" fill="#ef4444" name="Churn %" radius={[3, 3, 0, 0]} stackId="a" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="segments" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {segments?.byValueTier && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold">Value Tier Analysis</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={segments.byValueTier.map((t: any) => ({
                      ...t,
                      churnRate: t.total > 0 ? parseFloat(((t.churned / t.total) * 100).toFixed(1)) : 0,
                      avgRevenue: parseFloat((t.avgRevenue || 0).toFixed(0)),
                    }))}>
                      <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                      <XAxis dataKey="tier" tick={{ fontSize: 11 }} />
                      <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} />
                      <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar yAxisId="left" dataKey="churnRate" fill="#ef4444" name="Churn Rate %" radius={[3, 3, 0, 0]} />
                      <Bar yAxisId="right" dataKey="avgRevenue" fill="hsl(210, 75%, 38%)" name="Avg Revenue $" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {segments?.byContractStatus && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold">Contract Status Impact</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie data={segments.byContractStatus.map((c: any) => ({
                        ...c,
                        churnRate: c.total > 0 ? parseFloat(((c.churned / c.total) * 100).toFixed(1)) : 0,
                        name: `${c.status} (${c.total > 0 ? ((c.churned / c.total) * 100).toFixed(0) : 0}%)`
                      }))} dataKey="total" nameKey="name" cx="50%" cy="50%" outerRadius={100} innerRadius={45} strokeWidth={2}>
                        {segments.byContractStatus.map((_: any, i: number) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                      <Legend wrapperStyle={{ fontSize: 10 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {segments?.byBundleType && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold">Bundle Type Analysis</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={segments.byBundleType.map((b: any) => ({
                      ...b,
                      churnRate: b.total > 0 ? parseFloat(((b.churned / b.total) * 100).toFixed(1)) : 0,
                    }))} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis dataKey="bundle" type="category" tick={{ fontSize: 10 }} width={100} />
                      <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                      <Bar dataKey="churnRate" fill="hsl(185, 70%, 35%)" name="Churn Rate %" radius={[0, 3, 3, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Regional Churn Comparison</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={280}>
                  <RadarChart data={(analytics.regionChurn || []).map((r: any) => ({
                    region: r.region,
                    churnRate: r.total > 0 ? parseFloat(((r.churned / r.total) * 100).toFixed(1)) : 0,
                  }))}>
                    <PolarGrid className="opacity-30" />
                    <PolarAngleAxis dataKey="region" tick={{ fontSize: 10 }} />
                    <PolarRadiusAxis tick={{ fontSize: 9 }} />
                    <Radar name="Churn Rate" dataKey="churnRate" stroke="hsl(210, 75%, 38%)" fill="hsl(210, 75%, 38%)" fillOpacity={0.3} />
                  </RadarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="drivers" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Churn Reason Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={350}>
                  <BarChart data={analytics.churnByReason || []} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis type="number" tick={{ fontSize: 11 }} />
                    <YAxis dataKey="reason" type="category" tick={{ fontSize: 10 }} width={130} />
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                    <Bar dataKey="count" fill="hsl(25, 75%, 42%)" radius={[0, 3, 3, 0]}>
                      {(analytics.churnByReason || []).map((_: any, i: number) => (
                        <Cell key={i} fill={COLORS[i % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Driver Classification</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { category: "Competitive", drivers: ["Fiber availability", "Competitor presence", "Speed gap"], impact: "High", color: "#ef4444" },
                  { category: "Service Quality", drivers: ["Outage frequency", "Resolution time", "Speed delivery"], impact: "High", color: "#f59e0b" },
                  { category: "Pricing", drivers: ["Bill shock", "Price sensitivity", "Value perception"], impact: "Medium", color: "hsl(25, 75%, 42%)" },
                  { category: "Behavioral", drivers: ["Engagement decline", "NPS drop", "Complaint patterns"], impact: "Medium", color: "hsl(185, 70%, 35%)" },
                  { category: "Lifecycle", drivers: ["Contract expiry", "Tenure stage", "Migration readiness"], impact: "Medium", color: "hsl(210, 75%, 38%)" },
                ].map((cat) => (
                  <div key={cat.category} className="p-3 rounded-md bg-muted/50">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-sm font-medium">{cat.category}</span>
                      <Badge variant={cat.impact === "High" ? "destructive" : "secondary"} className="text-[10px]">{cat.impact} Impact</Badge>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {cat.drivers.map(d => (
                        <Badge key={d} variant="outline" className="text-[10px]">{d}</Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="financial" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Annual Revenue Lost</p>
                <p className="text-3xl font-bold mt-2 text-red-500">${((analytics.revenueAtRisk || 0) * 12 / 1000).toFixed(0)}K</p>
                <p className="text-xs text-muted-foreground mt-1">From churned copper customers</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Avg Revenue per Churned Customer</p>
                <p className="text-3xl font-bold mt-2">${analytics.avgMonthlyRevenue ? parseFloat(analytics.avgMonthlyRevenue).toFixed(0) : 0}/mo</p>
                <p className="text-xs text-muted-foreground mt-1">Monthly recurring charge</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Active Revenue Base</p>
                <p className="text-3xl font-bold mt-2 text-emerald-500">${((analytics.totalActiveRevenue || 0) / 1000).toFixed(0)}K/mo</p>
                <p className="text-xs text-muted-foreground mt-1">From {analytics.activeCustomers} active accounts</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Revenue Impact by Churn Reason</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={(analytics.churnByReason || []).map((r: any) => ({ ...r, estimatedRevenueLoss: (r.count * (analytics.avgMonthlyRevenue || 75) * 12) }))}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="reason" tick={{ fontSize: 9 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `$${(v/1000).toFixed(0)}K`} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(v: any) => [`$${Number(v).toLocaleString()}`, "Annual Revenue Loss"]} />
                  <Bar dataKey="estimatedRevenueLoss" fill="#ef4444" name="Revenue Loss" radius={[3, 3, 0, 0]}>
                    {(analytics.churnByReason || []).map((_: any, i: number) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
