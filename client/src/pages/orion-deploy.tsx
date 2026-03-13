import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { OrionLayout, KpiCard, StatusBadge } from "@/components/orion-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, CartesianGrid } from "recharts";
import { Rocket, PauseCircle, Zap, Activity } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const RISK_COLORS = ["#22c55e", "#f59e0b", "#ef4444"];

export default function OrionDeploy() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [scoringModelId, setScoringModelId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState("models");

  const { data: models = [] } = useQuery<any[]>({ queryKey: ["/api/models"] });
  const { data: allPreds = [] } = useQuery<any[]>({ queryKey: ["/api/predictions"] });
  const { data: allCustomers = [] } = useQuery<any>({ queryKey: ["/api/customers"], select: (d: any) => d.data || [] });
  const { data: riskData } = useQuery<any>({ queryKey: ["/api/analytics/risk-intelligence"] });

  const deployMut = useMutation({
    mutationFn: (id: number) => apiRequest("POST", `/api/models/${id}/deploy`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["/api/models"] }); qc.invalidateQueries({ queryKey: ["/api/orion/overview"] }); toast({ title: "Model deployed to production" }); },
  });
  const undeployMut = useMutation({
    mutationFn: (id: number) => apiRequest("POST", `/api/models/${id}/undeploy`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["/api/models"] }); toast({ title: "Model undeployed" }); },
  });
  const scoreMut = useMutation({
    mutationFn: (id: number) => apiRequest("POST", `/api/models/${id}/predict-customers`),
    onSuccess: (r: any) => {
      qc.invalidateQueries({ queryKey: ["/api/predictions"] });
      qc.invalidateQueries({ queryKey: ["/api/orion/overview"] });
      toast({ title: "Scoring complete", description: `${r.predicted} customers scored — see Scoring Results tab` });
      setScoringModelId(null);
      setActiveTab("scoring");
    },
    onError: (e: any) => { toast({ title: "Scoring failed", description: e.message, variant: "destructive" }); setScoringModelId(null); },
  });

  const handleScore = async (modelId: number) => {
    setScoringModelId(modelId);
    await scoreMut.mutateAsync(modelId);
  };

  const deployed = (models as any[]).filter(m => m.isDeployed);
  const notDeployed = (models as any[]).filter(m => !m.isDeployed);

  // Build prediction table with customer names
  const customerMap = new Map((allCustomers as any[]).map((c: any) => [c.id, c]));
  const predsWithCustomers = (allPreds as any[]).slice(0, 100).map((p: any) => {
    const cust = customerMap.get(p.customerId) as any;
    return { ...p, customerName: cust?.name || `Customer #${p.customerId}`, region: cust?.region || "—", revenue: cust?.monthlyRevenue || 0 };
  }).sort((a: any, b: any) => b.churnProbability - a.churnProbability);

  const predsByModel = (modelId: number) => predsWithCustomers.filter(p => p.modelId === modelId);

  // Risk distribution from real customer data
  const riskDist = riskData?.riskDistribution || { low: 0, medium: 0, high: 0 };
  const pieData = [
    { name: "Low Risk", value: riskDist.low, color: RISK_COLORS[0] },
    { name: "Medium Risk", value: riskDist.medium, color: RISK_COLORS[1] },
    { name: "High Risk", value: riskDist.high, color: RISK_COLORS[2] },
  ];

  // Drift: compare model prediction distribution vs actual churnRiskScore distribution
  const driftBuckets = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90].map(min => {
    const max = min + 10;
    const modPreds = predsWithCustomers.filter(p => p.churnProbability * 100 >= min && p.churnProbability * 100 < max);
    return { range: `${min}-${max}%`, model: modPreds.length };
  });

  // Total predictions per model
  const predCountByModel: Record<number, number> = {};
  (allPreds as any[]).forEach((p: any) => { predCountByModel[p.modelId] = (predCountByModel[p.modelId] || 0) + 1; });

  return (
    <OrionLayout title="Deployment & Scoring" subtitle="Deploy models to production and score the customer base">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <KpiCard label="Deployed Models" value={deployed.length} />
        <KpiCard label="Total Models" value={(models as any[]).length} />
        <KpiCard label="Customers Scored" value={new Set((allPreds as any[]).map((p: any) => p.customerId)).size.toLocaleString()} />
        <KpiCard label="Total Predictions" value={(allPreds as any[]).length.toLocaleString()} />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="models" data-testid="tab-models">Model Management</TabsTrigger>
          <TabsTrigger value="scoring" data-testid="tab-scoring">Scoring Results</TabsTrigger>
          <TabsTrigger value="monitoring" data-testid="tab-monitoring">Monitoring & Drift</TabsTrigger>
        </TabsList>

        <TabsContent value="models">
          {deployed.length > 0 && (
            <div className="mb-4">
              <h3 className="text-sm font-semibold mb-3 text-green-700 flex items-center gap-2"><Activity className="w-4 h-4" />Production Models</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {deployed.map((m: any) => (
                  <div key={m.id} className="border border-green-200 rounded-lg p-4 bg-green-50/30">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="font-medium text-sm">{m.name}</div>
                        <div className="text-xs text-muted-foreground">{m.algorithm}</div>
                      </div>
                      <StatusBadge status="Production" />
                    </div>
                    <div className="grid grid-cols-3 gap-2 mb-3 text-center">
                      {[{ label: "AUC", v: m.auc }, { label: "Accuracy", v: m.accuracy }, { label: "F1", v: m.f1Score }].map(metric => (
                        <div key={metric.label} className="bg-white rounded p-1.5 border">
                          <div className="text-[10px] text-muted-foreground">{metric.label}</div>
                          <div className="text-xs font-bold">{metric.v ? `${(metric.v * 100).toFixed(1)}%` : "—"}</div>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" className="text-xs gap-1 flex-1" onClick={() => handleScore(m.id)} disabled={scoringModelId === m.id || scoreMut.isPending} data-testid={`button-score-${m.id}`}>
                        <Zap className="w-3 h-3" />
                        {scoringModelId === m.id ? "Scoring…" : "Score All Customers"}
                      </Button>
                      <Button size="sm" variant="outline" className="text-xs gap-1" onClick={() => undeployMut.mutate(m.id)} disabled={undeployMut.isPending} data-testid={`button-undeploy-${m.id}`}>
                        <PauseCircle className="w-3 h-3" /> Undeploy
                      </Button>
                    </div>
                    {predCountByModel[m.id] > 0 && (
                      <p className="text-xs text-muted-foreground mt-2">{predCountByModel[m.id]} predictions on record for this model</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          <h3 className="text-sm font-semibold mb-3 text-muted-foreground">Available for Deployment</h3>
          {notDeployed.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">All trained models are deployed. Train more in Experiment Lab.</p>
          ) : (
            <div className="border rounded-lg bg-card overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/50"><tr>{["Name", "Algorithm", "Accuracy", "AUC", "F1", "Status", "Action"].map(h => <th key={h} className="text-left p-3 font-medium text-muted-foreground">{h}</th>)}</tr></thead>
                <tbody>
                  {notDeployed.map((m: any) => (
                    <tr key={m.id} className="border-t hover:bg-muted/30" data-testid={`row-model-${m.id}`}>
                      <td className="p-3 font-medium max-w-[180px] truncate">{m.name}</td>
                      <td className="p-3">{m.algorithm}</td>
                      <td className="p-3">{m.accuracy ? `${(m.accuracy * 100).toFixed(1)}%` : "—"}</td>
                      <td className="p-3 font-semibold text-blue-600">{m.auc ? `${(m.auc * 100).toFixed(1)}%` : "—"}</td>
                      <td className="p-3">{m.f1Score ? `${(m.f1Score * 100).toFixed(1)}%` : "—"}</td>
                      <td className="p-3"><StatusBadge status={m.status} /></td>
                      <td className="p-3">
                        <Button size="sm" className="h-6 text-xs gap-1" onClick={() => deployMut.mutate(m.id)} disabled={deployMut.isPending} data-testid={`button-deploy-${m.id}`}>
                          <Rocket className="w-3 h-3" /> Deploy
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="scoring">
          {predsWithCustomers.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-sm text-muted-foreground mb-4">No predictions yet. Deploy a model and click "Score All Customers" to generate predictions.</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                <KpiCard label="High Risk" value={predsWithCustomers.filter(p => p.riskCategory === "high").length} />
                <KpiCard label="Medium Risk" value={predsWithCustomers.filter(p => p.riskCategory === "medium").length} />
                <KpiCard label="Low Risk" value={predsWithCustomers.filter(p => p.riskCategory === "low").length} />
                <KpiCard label="Avg Churn Prob" value={`${(predsWithCustomers.reduce((s, p) => s + p.churnProbability, 0) / predsWithCustomers.length * 100).toFixed(1)}%`} />
              </div>
              <div className="border rounded-lg bg-card overflow-x-auto">
                <div className="p-3 border-b text-xs text-muted-foreground">Top predictions by churn probability — {predsWithCustomers.length} total</div>
                <table className="w-full text-xs">
                  <thead className="bg-muted/50"><tr>{["Customer", "Region", "Revenue/mo", "Churn Probability", "Risk", "Top Driver", "Recommended Action"].map(h => <th key={h} className="text-left p-3 font-medium text-muted-foreground">{h}</th>)}</tr></thead>
                  <tbody>
                    {predsWithCustomers.slice(0, 50).map((p: any) => {
                      const drivers = (p.topDrivers as any[]) || [];
                      return (
                        <tr key={p.id} className="border-t hover:bg-muted/20" data-testid={`row-prediction-${p.id}`}>
                          <td className="p-3 font-medium">{p.customerName}</td>
                          <td className="p-3 text-muted-foreground">{p.region}</td>
                          <td className="p-3">${p.revenue?.toFixed(0)}</td>
                          <td className="p-3">
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-16 bg-muted rounded-full overflow-hidden">
                                <div className="h-full rounded-full" style={{ width: `${p.churnProbability * 100}%`, background: p.churnProbability > 0.6 ? "#ef4444" : p.churnProbability > 0.3 ? "#f59e0b" : "#22c55e" }} />
                              </div>
                              <span className="font-mono">{(p.churnProbability * 100).toFixed(1)}%</span>
                            </div>
                          </td>
                          <td className="p-3">
                            <Badge className={p.riskCategory === "high" ? "bg-red-100 text-red-700" : p.riskCategory === "medium" ? "bg-amber-100 text-amber-700" : "bg-green-100 text-green-700"}>{p.riskCategory}</Badge>
                          </td>
                          <td className="p-3 text-muted-foreground">{drivers[0]?.driver || "—"}</td>
                          <td className="p-3 text-muted-foreground max-w-[180px] truncate">{p.recommendedAction || "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="monitoring">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
            <div className="border rounded-lg p-4 bg-card">
              <h3 className="text-sm font-semibold mb-1">Actual Customer Risk Distribution</h3>
              <p className="text-xs text-muted-foreground mb-3">Same data as Command Center — validates model alignment with real risk scores</p>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" cx="50%" cy="50%" outerRadius={70} label={({ name, value }) => `${value}`}>
                    {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex gap-4 justify-center text-xs mt-1">
                {pieData.map(p => <span key={p.name} style={{ color: p.color }}>{p.name}: {p.value}</span>)}
              </div>
            </div>

            <div className="border rounded-lg p-4 bg-card">
              <h3 className="text-sm font-semibold mb-1">Model Prediction Distribution</h3>
              <p className="text-xs text-muted-foreground mb-3">Distribution of churn probabilities assigned by deployed models</p>
              {predsWithCustomers.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">Score customers to see distribution.</p>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={driftBuckets} margin={{ left: -20 }}>
                    <XAxis dataKey="range" tick={{ fontSize: 9 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="model" name="Predictions" fill="#8b5cf6" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="border rounded-lg p-4 bg-card">
            <h3 className="text-sm font-semibold mb-3">Model Health Summary</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/50"><tr>{["Model", "Status", "AUC", "Accuracy", "Predictions", "Health"].map(h => <th key={h} className="text-left p-3 font-medium text-muted-foreground">{h}</th>)}</tr></thead>
                <tbody>
                  {(models as any[]).length === 0 && <tr><td colSpan={6} className="p-6 text-center text-muted-foreground">No models available.</td></tr>}
                  {(models as any[]).map(m => {
                    const pCount = predCountByModel[m.id] || 0;
                    const health = m.isDeployed ? (m.auc >= 0.8 ? "Healthy" : "Warning") : "Idle";
                    return (
                      <tr key={m.id} className="border-t">
                        <td className="p-3 font-medium max-w-[180px] truncate">{m.name}</td>
                        <td className="p-3"><StatusBadge status={m.isDeployed ? "Production" : m.status} /></td>
                        <td className="p-3 font-semibold text-blue-600">{m.auc ? `${(m.auc * 100).toFixed(1)}%` : "—"}</td>
                        <td className="p-3">{m.accuracy ? `${(m.accuracy * 100).toFixed(1)}%` : "—"}</td>
                        <td className="p-3">{pCount.toLocaleString()}</td>
                        <td className="p-3"><Badge className={health === "Healthy" ? "bg-green-100 text-green-700" : health === "Warning" ? "bg-amber-100 text-amber-700" : "bg-muted text-muted-foreground"}>{health}</Badge></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </OrionLayout>
  );
}
