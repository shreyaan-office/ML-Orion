import { useQuery } from "@tanstack/react-query";
import { OrionLayout, KpiCard, StatusBadge } from "@/components/orion-layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar } from "recharts";
import { AlertTriangle, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function OrionMonitoring() {
  const { data, isLoading } = useQuery<any>({ queryKey: ["/api/orion/monitoring"] });
  const summary = data?.summary ?? {};
  const healthTimeline = data?.healthTimeline ?? [];
  const driftMetrics = data?.driftMetrics ?? [];
  const perfDecay = data?.performanceDecay ?? [];
  const predDist = data?.predictionDistribution ?? [];

  return (
    <OrionLayout page="Monitoring & Drift" pageNumber={11}
      actions={<Button size="sm" className="h-7 text-xs gap-1" variant="outline" data-testid="button-alerts"><Bell className="w-3 h-3" />Alerts ({summary.driftAlerts ?? 0})</Button>}>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-5 gap-4">
          {isLoading ? Array(5).fill(0).map((_, i) => <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />) : <>
            <KpiCard label="Live Models" value={summary.liveModels ?? 0} />
            <KpiCard label="Healthy" value={summary.healthyModels ?? 0} color="green" />
            <KpiCard label="Drift Alerts" value={summary.driftAlerts ?? 0} color="red" />
            <KpiCard label="Stale Models" value={summary.staleModels ?? 0} color="amber" />
            <KpiCard label="Prediction Coverage" value={`${summary.predictionCoverage ?? 0}%`} color="blue" />
          </>}
        </div>

        <Tabs defaultValue="health">
          <TabsList className="h-8">
            <TabsTrigger value="health" className="text-xs" data-testid="tab-health">Health Timeline</TabsTrigger>
            <TabsTrigger value="drift" className="text-xs" data-testid="tab-drift">Drift Dashboard</TabsTrigger>
            <TabsTrigger value="performance" className="text-xs" data-testid="tab-performance">Performance Decay</TabsTrigger>
            <TabsTrigger value="predictions" className="text-xs" data-testid="tab-predictions">Prediction Distribution</TabsTrigger>
          </TabsList>

          <TabsContent value="health" className="mt-4">
            <div className="border rounded-lg p-5">
              <h3 className="text-sm font-semibold mb-4">Model Health Score — 7 Days</h3>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={healthTimeline}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis domain={[60, 100]} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Line dataKey="churnRisk" stroke="#2563eb" strokeWidth={2} dot={false} name="Churn Risk v3.2" />
                  <Line dataKey="driverAttr" stroke="#7c3aed" strokeWidth={2} dot={false} name="Driver Attribution" />
                  <Line dataKey="nba" stroke="#ea580c" strokeWidth={2} dot={false} name="Next Best Action" />
                </LineChart>
              </ResponsiveContainer>
              <div className="flex items-center gap-4 mt-3 text-[10px]">
                <div className="flex items-center gap-1.5"><div className="w-4 h-0.5 bg-[#2563eb]" /><span>Churn Risk v3.2</span></div>
                <div className="flex items-center gap-1.5"><div className="w-4 h-0.5 bg-[#7c3aed]" /><span>Driver Attribution</span></div>
                <div className="flex items-center gap-1.5"><div className="w-4 h-0.5 bg-[#ea580c]" /><span>Next Best Action</span></div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="drift" className="mt-4">
            <div className="border rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b bg-muted/30 flex items-center justify-between">
                <span className="text-xs font-medium">Feature Drift Metrics</span>
                <span className="text-[10px] text-muted-foreground">PSI &gt; 0.1 = Warning · &gt; 0.2 = Alert</span>
              </div>
              <div className="overflow-auto max-h-[380px]">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-muted/80">
                    <tr>{["Model", "Feature", "PSI", "KS Statistic", "Status", "Action"].map(h => (
                      <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground whitespace-nowrap">{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody>
                    {isLoading ? <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Loading...</td></tr> :
                      driftMetrics.map((d: any, i: number) => (
                        <tr key={i} className={`border-t ${d.status === "Alert" ? "bg-red-50/50 dark:bg-red-950/20" : d.status === "Warning" ? "bg-amber-50/50 dark:bg-amber-950/20" : ""}`} data-testid={`row-drift-${i}`}>
                          <td className="px-4 py-2.5 font-medium">{d.model}</td>
                          <td className="px-4 py-2.5 font-mono">{d.feature}</td>
                          <td className="px-4 py-2.5 font-mono">
                            <span className={d.psi > 0.15 ? "text-red-600 font-semibold" : d.psi > 0.1 ? "text-amber-600" : ""}>{d.psi.toFixed(3)}</span>
                          </td>
                          <td className="px-4 py-2.5 font-mono">{d.ks.toFixed(3)}</td>
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-1">
                              {(d.status === "Alert" || d.status === "Warning") && <AlertTriangle className={`w-3.5 h-3.5 ${d.status === "Alert" ? "text-red-500" : "text-amber-500"}`} />}
                              <StatusBadge status={d.status} />
                            </div>
                          </td>
                          <td className="px-4 py-2.5">
                            {d.status !== "Stable" && <Button variant="outline" size="sm" className="h-5 text-[10px]" data-testid={`button-retrain-${i}`}>Retrain</Button>}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="performance" className="mt-4">
            <div className="border rounded-lg p-5">
              <h3 className="text-sm font-semibold mb-4">Performance Decay — Churn Risk v3.2</h3>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={perfDecay}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis domain={[0.6, 0.9]} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Line dataKey="auc" stroke="#2563eb" strokeWidth={2} name="AUC" dot />
                  <Line dataKey="recall" stroke="#16a34a" strokeWidth={2} name="Recall" dot />
                  <Line dataKey="precision" stroke="#ea580c" strokeWidth={2} name="Precision" dot />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </TabsContent>

          <TabsContent value="predictions" className="mt-4">
            <div className="border rounded-lg p-5">
              <h3 className="text-sm font-semibold mb-4">Prediction Score Distribution</h3>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={predDist}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="bucket" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(v: any) => [v.toLocaleString(), "Customers"]} />
                  <Bar dataKey="count" fill="#2563eb" radius={[4, 4, 0, 0]} name="Customers" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </OrionLayout>
  );
}
