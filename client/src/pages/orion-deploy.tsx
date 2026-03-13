import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { OrionLayout, KpiCard, StatusBadge } from "@/components/orion-layout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Rocket, PauseCircle, Zap, Activity, Target, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const RISK_COLORS = ["#22c55e", "#f59e0b", "#ef4444"];

export default function OrionDeploy() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("models");
  const [scoringModelId, setScoringModelId] = useState<number | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<number | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);

  const { data: models = [] } = useQuery<any[]>({ queryKey: ["/api/models"] });

  // Fetch ALL customers so we can show real names in the predictions table
  const { data: allCustomersRaw } = useQuery<any>({
    queryKey: ["/api/customers", "all"],
    queryFn: () => fetch("/api/customers?limit=600").then(r => r.json()),
  });
  const allCustomers: any[] = allCustomersRaw?.data || [];

  // Fetch predictions — filter by the selected model if one is chosen
  const { data: scoredPreds = [], isLoading: predsLoading } = useQuery<any[]>({
    queryKey: ["/api/predictions", selectedModelId],
    queryFn: () => {
      const url = selectedModelId
        ? `/api/predictions?modelId=${selectedModelId}`
        : "/api/predictions";
      return fetch(url).then(r => r.json());
    },
    enabled: true,
  });

  const { data: riskData } = useQuery<any>({ queryKey: ["/api/analytics/risk-intelligence"] });

  const deployMut = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("POST", `/api/models/${id}/deploy`);
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/models"] });
      toast({ title: "Model deployed to production" });
    },
  });

  const undeployMut = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("POST", `/api/models/${id}/undeploy`);
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/models"] });
      toast({ title: "Model undeployed" });
    },
  });

  const scoreMut = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("POST", `/api/models/${id}/predict-customers`);
      return res.json();
    },
    onSuccess: (data: any, modelId: number) => {
      // Invalidate both predictions (all and specific model)
      qc.invalidateQueries({ queryKey: ["/api/predictions"] });
      qc.invalidateQueries({ queryKey: ["/api/predictions", modelId] });
      qc.invalidateQueries({ queryKey: ["/api/orion/overview"] });
      // Auto-select the just-scored model and switch to the scoring tab
      setSelectedModelId(modelId);
      setActiveTab("scoring");
      setScoringModelId(null);
      toast({
        title: "Scoring complete",
        description: `${data?.predicted ?? "All"} customers scored`,
      });
    },
    onError: (e: any) => {
      setScoringModelId(null);
      toast({ title: "Scoring failed", description: e.message, variant: "destructive" });
    },
  });

  const deleteMut = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("DELETE", `/api/models/${id}`);
      return res.json();
    },
    onSuccess: (_: any, id: number) => {
      qc.invalidateQueries({ queryKey: ["/api/models"] });
      qc.invalidateQueries({ queryKey: ["/api/predictions"] });
      qc.invalidateQueries({ queryKey: ["/api/orion/overview"] });
      if (selectedModelId === id) setSelectedModelId(null);
      setDeleteTargetId(null);
      toast({ title: "Model deleted", description: "The model and all its predictions have been removed." });
    },
    onError: (e: any) => {
      setDeleteTargetId(null);
      toast({ title: "Delete failed", description: e.message, variant: "destructive" });
    },
  });

  const handleScore = (modelId: number) => {
    setScoringModelId(modelId);
    scoreMut.mutate(modelId);
  };

  const deployed = (models as any[]).filter(m => m.isDeployed);
  const notDeployed = (models as any[]).filter(m => !m.isDeployed);
  const scoredModels = (models as any[]).filter(m => {
    const pCount = (scoredPreds as any[]).filter((p: any) => p.modelId === m.id).length;
    return pCount > 0 || m.isDeployed;
  });

  // Build customer lookup map
  const customerMap = new Map(allCustomers.map((c: any) => [c.id, c]));

  // Enrich predictions with customer data, sorted by probability descending
  const predsWithCustomers = (scoredPreds as any[])
    .map((p: any) => {
      const cust = customerMap.get(p.customerId) as any;
      return {
        ...p,
        customerName: cust?.name || `Customer #${p.customerId}`,
        region: cust?.region || "—",
        revenue: cust?.monthlyRevenue || 0,
        contractStatus: cust?.contractStatus || "—",
      };
    })
    .sort((a: any, b: any) => b.churnProbability - a.churnProbability);

  // KPI stats for scoring tab
  const highRisk = predsWithCustomers.filter(p => p.riskCategory === "high").length;
  const medRisk = predsWithCustomers.filter(p => p.riskCategory === "medium").length;
  const lowRisk = predsWithCustomers.filter(p => p.riskCategory === "low").length;
  const avgProb = predsWithCustomers.length
    ? predsWithCustomers.reduce((s, p) => s + p.churnProbability, 0) / predsWithCustomers.length
    : 0;

  // Risk distribution from real customer data (monitoring tab)
  const riskDist = riskData?.riskDistribution || { low: 0, medium: 0, high: 0 };
  const pieData = [
    { name: "Low Risk", value: riskDist.low, color: RISK_COLORS[0] },
    { name: "Medium Risk", value: riskDist.medium, color: RISK_COLORS[1] },
    { name: "High Risk", value: riskDist.high, color: RISK_COLORS[2] },
  ];

  // Probability distribution histogram for the scored predictions
  const driftBuckets = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90].map(min => {
    const max = min + 10;
    const count = predsWithCustomers.filter(
      p => p.churnProbability * 100 >= min && p.churnProbability * 100 < max,
    ).length;
    return { range: `${min}–${max}`, count };
  });

  // Total predictions per model (for monitoring table)
  const predCountByModel: Record<number, number> = {};
  (scoredPreds as any[]).forEach((p: any) => {
    predCountByModel[p.modelId] = (predCountByModel[p.modelId] || 0) + 1;
  });

  const selectedModel = (models as any[]).find(m => m.id === selectedModelId);

  return (
    <OrionLayout title="Deployment & Scoring" subtitle="Deploy models to production and score the customer base">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <KpiCard label="Deployed Models" value={deployed.length} />
        <KpiCard label="Total Models" value={(models as any[]).length} />
        <KpiCard label="Customers Scored" value={new Set((scoredPreds as any[]).map((p: any) => p.customerId)).size.toLocaleString()} />
        <KpiCard label="Total Predictions" value={(scoredPreds as any[]).length.toLocaleString()} />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="models" data-testid="tab-models">Model Management</TabsTrigger>
          <TabsTrigger value="scoring" data-testid="tab-scoring">
            Scoring Results
            {selectedModelId && (
              <Badge className="ml-2 bg-blue-100 text-blue-700 text-[10px] px-1 py-0">
                {selectedModel?.algorithm?.split(" ")[0] ?? "Model"}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="monitoring" data-testid="tab-monitoring">Monitoring</TabsTrigger>
        </TabsList>

        {/* ── MODEL MANAGEMENT ── */}
        <TabsContent value="models">
          {deployed.length > 0 && (
            <div className="mb-5">
              <h3 className="text-sm font-semibold mb-3 text-green-700 flex items-center gap-2">
                <Activity className="w-4 h-4" /> Production Models
              </h3>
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
                      {[
                        { label: "AUC", v: m.auc },
                        { label: "Accuracy", v: m.accuracy },
                        { label: "F1", v: m.f1Score },
                      ].map(metric => (
                        <div key={metric.label} className="bg-white rounded p-1.5 border">
                          <div className="text-[10px] text-muted-foreground">{metric.label}</div>
                          <div className="text-xs font-bold">
                            {metric.v ? `${(metric.v * 100).toFixed(1)}%` : "—"}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="text-xs gap-1 flex-1"
                        onClick={() => handleScore(m.id)}
                        disabled={scoringModelId !== null || scoreMut.isPending}
                        data-testid={`button-score-${m.id}`}
                      >
                        <Zap className="w-3 h-3" />
                        {scoringModelId === m.id ? "Scoring…" : "Score All Customers"}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs gap-1"
                        onClick={() => undeployMut.mutate(m.id)}
                        disabled={undeployMut.isPending}
                        data-testid={`button-undeploy-${m.id}`}
                      >
                        <PauseCircle className="w-3 h-3" /> Undeploy
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs gap-1 text-red-600 hover:bg-red-50 border-red-200"
                        onClick={() => setDeleteTargetId(m.id)}
                        data-testid={`button-delete-deployed-${m.id}`}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                    <button
                      className="mt-2 text-[11px] text-blue-600 hover:underline w-full text-left"
                      onClick={() => { setSelectedModelId(m.id); setActiveTab("scoring"); }}
                    >
                      View scoring results →
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <h3 className="text-sm font-semibold mb-3 text-muted-foreground">Available for Deployment</h3>
          {notDeployed.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">All models are deployed. Train more in the Experiments page.</p>
          ) : (
            <div className="border rounded-lg bg-card overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/50">
                  <tr>
                    {["Name", "Algorithm", "Accuracy", "AUC", "F1", "Status", "Actions"].map(h => (
                      <th key={h} className="text-left p-3 font-medium text-muted-foreground">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {notDeployed.map((m: any) => (
                    <tr key={m.id} className="border-t hover:bg-muted/30" data-testid={`row-model-${m.id}`}>
                      <td className="p-3 font-medium max-w-[200px] truncate">{m.name}</td>
                      <td className="p-3">{m.algorithm}</td>
                      <td className="p-3">{m.accuracy ? `${(m.accuracy * 100).toFixed(1)}%` : "—"}</td>
                      <td className="p-3 font-semibold text-blue-600">{m.auc ? `${(m.auc * 100).toFixed(1)}%` : "—"}</td>
                      <td className="p-3">{m.f1Score ? `${(m.f1Score * 100).toFixed(1)}%` : "—"}</td>
                      <td className="p-3"><StatusBadge status={m.status} /></td>
                      <td className="p-3">
                        <div className="flex gap-1.5">
                          <Button
                            size="sm"
                            className="h-6 text-xs gap-1"
                            onClick={() => deployMut.mutate(m.id)}
                            disabled={deployMut.isPending}
                            data-testid={`button-deploy-${m.id}`}
                          >
                            <Rocket className="w-3 h-3" /> Deploy
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 text-xs gap-1"
                            onClick={() => handleScore(m.id)}
                            disabled={scoringModelId !== null || scoreMut.isPending}
                            data-testid={`button-score-undeployed-${m.id}`}
                          >
                            <Target className="w-3 h-3" /> Score
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 text-xs gap-1 text-red-600 hover:bg-red-50 border-red-200"
                            onClick={() => setDeleteTargetId(m.id)}
                            data-testid={`button-delete-undeployed-${m.id}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        {/* ── SCORING RESULTS ── */}
        <TabsContent value="scoring">
          {/* Model selector */}
          <div className="flex items-center gap-3 mb-4">
            <span className="text-sm text-muted-foreground whitespace-nowrap">Showing results for:</span>
            <Select
              value={selectedModelId ? String(selectedModelId) : "all"}
              onValueChange={v => setSelectedModelId(v === "all" ? null : Number(v))}
            >
              <SelectTrigger className="w-64 h-8 text-xs" data-testid="select-scoring-model">
                <SelectValue placeholder="All predictions" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All predictions</SelectItem>
                {(models as any[]).map(m => (
                  <SelectItem key={m.id} value={String(m.id)}>
                    {m.name} ({m.algorithm})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedModelId && (
              <button
                className="text-xs text-muted-foreground hover:text-foreground"
                onClick={() => setSelectedModelId(null)}
              >
                Clear
              </button>
            )}
          </div>

          {predsLoading ? (
            <div className="text-center py-10 text-sm text-muted-foreground">Loading predictions…</div>
          ) : predsWithCustomers.length === 0 ? (
            <div className="text-center py-12 border rounded-lg bg-muted/20">
              <Target className="w-10 h-10 mx-auto mb-3 text-muted-foreground opacity-40" />
              <p className="text-sm text-muted-foreground mb-1">No predictions yet for this selection.</p>
              <p className="text-xs text-muted-foreground">Deploy a model and click <strong>Score All Customers</strong> or <strong>Score</strong> on any model in the Model Management tab.</p>
            </div>
          ) : (
            <>
              {/* KPIs */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                <KpiCard label="High Risk" value={highRisk} />
                <KpiCard label="Medium Risk" value={medRisk} />
                <KpiCard label="Low Risk" value={lowRisk} />
                <KpiCard label="Avg Churn Prob" value={`${(avgProb * 100).toFixed(1)}%`} />
              </div>

              {/* Predictions table */}
              <div className="border rounded-lg bg-card overflow-x-auto">
                <div className="flex items-center justify-between px-3 py-2 border-b">
                  <span className="text-xs text-muted-foreground">
                    {predsWithCustomers.length} predictions — sorted by churn probability (highest first)
                  </span>
                  {selectedModel && (
                    <Badge variant="outline" className="text-[10px]">{selectedModel.algorithm}</Badge>
                  )}
                </div>
                <table className="w-full text-xs">
                  <thead className="bg-muted/50">
                    <tr>
                      {["Customer", "Region", "Contract", "Revenue/mo", "Churn Prob", "Risk", "Top Driver", "Recommended Action"].map(h => (
                        <th key={h} className="text-left p-3 font-medium text-muted-foreground">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {predsWithCustomers.slice(0, 200).map((p: any) => {
                      const drivers = (p.topDrivers as any[]) || [];
                      return (
                        <tr key={p.id} className="border-t hover:bg-muted/20" data-testid={`row-prediction-${p.id}`}>
                          <td className="p-3 font-medium whitespace-nowrap">{p.customerName}</td>
                          <td className="p-3 text-muted-foreground">{p.region}</td>
                          <td className="p-3 text-muted-foreground whitespace-nowrap">{p.contractStatus}</td>
                          <td className="p-3">${p.revenue?.toFixed(0)}</td>
                          <td className="p-3" data-testid={`text-prob-${p.id}`}>
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-16 bg-muted rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${Math.min(100, p.churnProbability * 100)}%`,
                                    background:
                                      p.churnProbability > 0.6
                                        ? "#ef4444"
                                        : p.churnProbability > 0.3
                                        ? "#f59e0b"
                                        : "#22c55e",
                                  }}
                                />
                              </div>
                              <span className="font-mono font-semibold">
                                {(p.churnProbability * 100).toFixed(1)}%
                              </span>
                            </div>
                          </td>
                          <td className="p-3">
                            <Badge
                              className={
                                p.riskCategory === "high"
                                  ? "bg-red-100 text-red-700"
                                  : p.riskCategory === "medium"
                                  ? "bg-amber-100 text-amber-700"
                                  : "bg-green-100 text-green-700"
                              }
                            >
                              {p.riskCategory}
                            </Badge>
                          </td>
                          <td className="p-3 text-muted-foreground">{drivers[0]?.driver || "—"}</td>
                          <td className="p-3 text-muted-foreground max-w-[200px] truncate">
                            {p.recommendedAction || "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {predsWithCustomers.length > 200 && (
                  <div className="p-3 text-center text-xs text-muted-foreground border-t">
                    Showing top 200 of {predsWithCustomers.length} predictions
                  </div>
                )}
              </div>
            </>
          )}
        </TabsContent>

        {/* ── MONITORING ── */}
        <TabsContent value="monitoring">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
            <div className="border rounded-lg p-4 bg-card">
              <h3 className="text-sm font-semibold mb-1">Customer Risk Distribution</h3>
              <p className="text-xs text-muted-foreground mb-3">Based on rule-based churnRiskScore from CRM data</p>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={pieData} dataKey="value" cx="50%" cy="50%" outerRadius={70} label={({ name, value }) => `${value}`}>
                    {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex gap-4 justify-center text-xs mt-1">
                {pieData.map(p => (
                  <span key={p.name} style={{ color: p.color }}>{p.name}: {p.value}</span>
                ))}
              </div>
            </div>

            <div className="border rounded-lg p-4 bg-card">
              <h3 className="text-sm font-semibold mb-1">ML Model Probability Distribution</h3>
              <p className="text-xs text-muted-foreground mb-3">
                Distribution of churn probabilities assigned by {selectedModel?.algorithm ?? "selected model"}
              </p>
              {predsWithCustomers.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">Score customers to see distribution.</p>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={driftBuckets} margin={{ left: -20 }}>
                    <XAxis dataKey="range" tick={{ fontSize: 9 }} />
                    <YAxis tick={{ fontSize: 10 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Customers" fill="#8b5cf6" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="border rounded-lg p-4 bg-card">
            <h3 className="text-sm font-semibold mb-3">All Models — Health Summary</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/50">
                  <tr>
                    {["Model", "Algorithm", "Status", "AUC", "Accuracy", "Has Weights", "Actions"].map(h => (
                      <th key={h} className="text-left p-3 font-medium text-muted-foreground">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(models as any[]).length === 0 && (
                    <tr><td colSpan={7} className="p-6 text-center text-muted-foreground">No models available.</td></tr>
                  )}
                  {(models as any[]).map(m => (
                    <tr key={m.id} className="border-t hover:bg-muted/30">
                      <td className="p-3 font-medium max-w-[180px] truncate">{m.name}</td>
                      <td className="p-3 text-muted-foreground">{m.algorithm}</td>
                      <td className="p-3"><StatusBadge status={m.isDeployed ? "Production" : m.status} /></td>
                      <td className="p-3 font-semibold text-blue-600">{m.auc ? `${(m.auc * 100).toFixed(1)}%` : "—"}</td>
                      <td className="p-3">{m.accuracy ? `${(m.accuracy * 100).toFixed(1)}%` : "—"}</td>
                      <td className="p-3">
                        <Badge className={m.modelWeights ? "bg-green-100 text-green-700" : "bg-muted text-muted-foreground"}>
                          {m.modelWeights ? "✓ Real ML" : "Formula"}
                        </Badge>
                      </td>
                      <td className="p-3">
                        <div className="flex gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 text-xs"
                            onClick={() => { setSelectedModelId(m.id); setActiveTab("scoring"); }}
                          >
                            View Scores
                          </Button>
                          <Button
                            size="sm"
                            className="h-6 text-xs gap-1"
                            onClick={() => handleScore(m.id)}
                            disabled={scoringModelId !== null || scoreMut.isPending}
                          >
                            <Zap className="w-3 h-3" /> Score
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 text-xs gap-1 text-red-600 hover:bg-red-50 border-red-200"
                            onClick={() => setDeleteTargetId(m.id)}
                            data-testid={`button-delete-monitoring-${m.id}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Delete confirmation dialog */}
      <AlertDialog open={deleteTargetId !== null} onOpenChange={open => { if (!open) setDeleteTargetId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this model?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the model and all its scoring predictions. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() => deleteTargetId !== null && deleteMut.mutate(deleteTargetId)}
              data-testid="button-confirm-delete"
            >
              {deleteMut.isPending ? "Deleting…" : "Delete Model"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </OrionLayout>
  );
}
