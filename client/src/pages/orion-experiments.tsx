import { useQuery } from "@tanstack/react-query";
import { OrionLayout, KpiCard, StatusBadge } from "@/components/orion-layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, BarChart, Bar, Cell } from "recharts";
import { Play, Star } from "lucide-react";

const ALGO_COLORS: Record<string, string> = {
  XGBoost: "#2563eb", LightGBM: "#7c3aed", "Random Forest": "#16a34a",
  "Logistic Regression": "#ea580c", CatBoost: "#db2777", "Neural Network": "#64748b"
};

export default function OrionExperiments() {
  const { data, isLoading } = useQuery<any>({ queryKey: ["/api/orion/experiments"] });
  const runs = data?.runs ?? [];
  const rocData = data?.rocData ?? [];
  const deciles = data?.deciles ?? [];
  const shap = data?.shap ?? [];

  const best = runs.find((r: any) => r.status === "Shortlisted") ?? runs[0];

  return (
    <OrionLayout page="Experiment Lab" pageNumber={8}
      actions={<Button size="sm" className="h-7 text-xs gap-1" data-testid="button-run-experiment"><Play className="w-3 h-3" />Run Experiment</Button>}>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-5 gap-4">
          {isLoading ? Array(5).fill(0).map((_, i) => <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />) : <>
            <KpiCard label="Total Runs" value={runs.length} />
            <KpiCard label="Best AUC" value={best?.auc?.toFixed(3) ?? "—"} color="green" />
            <KpiCard label="Best Recall" value={best?.recall?.toFixed(2) ?? "—"} color="blue" />
            <KpiCard label="Top Decile Capture" value={`${((best?.topDecileCapture ?? 0) * 100).toFixed(0)}%`} color="amber" />
            <KpiCard label="Shortlisted" value={runs.filter((r: any) => r.status === "Shortlisted").length} />
          </>}
        </div>

        {/* Run Table */}
        <div className="border rounded-lg overflow-hidden">
          <div className="px-4 py-2 border-b bg-muted/30 text-xs font-medium">Experiment Runs</div>
          <div className="overflow-auto max-h-[220px]">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-muted/80">
                <tr>{["Run ID", "Algorithm", "AUC", "Recall", "Precision", "F1", "Top Decile", "Calibration", "Duration", "Status", "Notes"].map(h => (
                  <th key={h} className="text-left px-4 py-2 font-medium text-muted-foreground whitespace-nowrap">{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {runs.map((r: any) => (
                  <tr key={r.id} className={`border-t hover:bg-muted/20 ${r.status === "Shortlisted" ? "bg-emerald-50/50 dark:bg-emerald-950/20" : ""}`} data-testid={`row-run-${r.id}`}>
                    <td className="px-4 py-2 font-mono">{r.id}</td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full" style={{ background: ALGO_COLORS[r.algo] ?? "#888" }} />
                        {r.algo}
                      </div>
                    </td>
                    <td className="px-4 py-2 font-mono font-semibold">{r.auc.toFixed(3)}</td>
                    <td className="px-4 py-2 font-mono">{r.recall.toFixed(2)}</td>
                    <td className="px-4 py-2 font-mono">{r.precision.toFixed(2)}</td>
                    <td className="px-4 py-2 font-mono">{r.f1.toFixed(2)}</td>
                    <td className="px-4 py-2 font-mono">{(r.topDecileCapture * 100).toFixed(0)}%</td>
                    <td className="px-4 py-2 text-muted-foreground">{r.calibration}</td>
                    <td className="px-4 py-2 font-mono text-muted-foreground">{r.duration}</td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-1">
                        {r.status === "Shortlisted" && <Star className="w-3 h-3 text-amber-500 fill-amber-500" />}
                        <StatusBadge status={r.status} />
                      </div>
                    </td>
                    <td className="px-4 py-2 text-muted-foreground text-[10px]">{r.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <Tabs defaultValue="roc">
          <TabsList className="h-8">
            <TabsTrigger value="roc" className="text-xs" data-testid="tab-roc">ROC Curve</TabsTrigger>
            <TabsTrigger value="decile" className="text-xs" data-testid="tab-decile">Decile Lift</TabsTrigger>
            <TabsTrigger value="shap" className="text-xs" data-testid="tab-shap">SHAP Importance</TabsTrigger>
          </TabsList>

          <TabsContent value="roc" className="mt-4">
            <div className="border rounded-lg p-5">
              <h3 className="text-sm font-semibold mb-1">ROC Curve — Best Model (XGBoost)</h3>
              <p className="text-xs text-muted-foreground mb-4">AUC = 0.847</p>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={rocData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="fpr" tickFormatter={v => `${(v * 100).toFixed(0)}%`} label={{ value: "False Positive Rate", position: "insideBottom", offset: -5, fontSize: 11 }} tick={{ fontSize: 10 }} />
                  <YAxis tickFormatter={v => `${(v * 100).toFixed(0)}%`} label={{ value: "True Positive Rate", angle: -90, position: "insideLeft", fontSize: 11 }} tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(v: any) => [`${(v * 100).toFixed(1)}%`]} />
                  <Line dataKey="tpr" stroke="#2563eb" strokeWidth={2} dot={false} name="TPR" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </TabsContent>

          <TabsContent value="decile" className="mt-4">
            <div className="border rounded-lg p-5">
              <h3 className="text-sm font-semibold mb-4">Decile Capture Rate</h3>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={deciles}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="decile" label={{ value: "Decile", position: "insideBottom", offset: -5, fontSize: 11 }} tick={{ fontSize: 10 }} />
                  <YAxis tickFormatter={v => `${v}%`} tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(v: any) => [`${v}%`, "Capture Rate"]} />
                  <Bar dataKey="captureRate" radius={[4, 4, 0, 0]}>
                    {deciles.map((_: any, i: number) => <Cell key={i} fill={i < 3 ? "#2563eb" : i < 6 ? "#7c3aed" : "#94a3b8"} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </TabsContent>

          <TabsContent value="shap" className="mt-4">
            <div className="border rounded-lg p-5">
              <h3 className="text-sm font-semibold mb-4">SHAP Feature Importance</h3>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={shap} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis type="number" domain={[0, 1]} tick={{ fontSize: 10 }} />
                  <YAxis type="category" dataKey="feature" tick={{ fontSize: 10 }} width={150} />
                  <Tooltip formatter={(v: any) => [v.toFixed(3), "SHAP Value"]} />
                  <Bar dataKey="importance" fill="#2563eb" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </OrionLayout>
  );
}
