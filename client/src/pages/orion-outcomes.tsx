import { useQuery } from "@tanstack/react-query";
import { OrionLayout, KpiCard } from "@/components/orion-layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export default function OrionOutcomes() {
  const { data, isLoading } = useQuery<any>({ queryKey: ["/api/orion/outcomes"] });
  const summary = data?.summary ?? {};
  const accuracy = data?.modelAccuracy ?? [];
  const funnel = data?.saveFunnel ?? [];
  const revenue = data?.revenueImpact ?? [];

  const saveRate = summary.successfulSaves && summary.saveActions
    ? ((summary.successfulSaves / summary.saveActions) * 100).toFixed(1)
    : "—";

  return (
    <OrionLayout page="Outcome Measurement" pageNumber={13}>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-4 gap-4">
          {isLoading ? Array(4).fill(0).map((_, i) => <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />) : <>
            <KpiCard label="Total Predictions" value={summary.totalPredictions?.toLocaleString() ?? 0} />
            <KpiCard label="Actual Churn" value={summary.actualChurn?.toLocaleString() ?? 0} color="red" />
            <KpiCard label="Save Success Rate" value={`${saveRate}%`} color="green" />
            <KpiCard label="Revenue Protected" value={`$${((summary.revenueProtected ?? 0) / 1000).toFixed(0)}K`} color="blue" />
          </>}
        </div>

        <Tabs defaultValue="accuracy">
          <TabsList className="h-8">
            <TabsTrigger value="accuracy" className="text-xs" data-testid="tab-accuracy">Model Accuracy</TabsTrigger>
            <TabsTrigger value="funnel" className="text-xs" data-testid="tab-funnel">Save Funnel</TabsTrigger>
            <TabsTrigger value="revenue" className="text-xs" data-testid="tab-revenue">Revenue Impact</TabsTrigger>
          </TabsList>

          <TabsContent value="accuracy" className="mt-4">
            <div className="border rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b bg-muted/30 text-xs font-medium">Post-Deployment Model Accuracy — Q1 2026</div>
              <table className="w-full text-xs">
                <thead className="bg-muted/80">
                  <tr>{["Model", "Period", "AUC", "Precision", "Recall", "F1", "Brier Score"].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground">{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {isLoading ? <tr><td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">Loading...</td></tr> :
                    accuracy.map((m: any) => (
                      <tr key={m.model} className="border-t" data-testid={`row-outcome-${m.model}`}>
                        <td className="px-4 py-2.5 font-medium">{m.model}</td>
                        <td className="px-4 py-2.5 text-muted-foreground">{m.period}</td>
                        <td className="px-4 py-2.5 font-mono">{m.auc > 0 ? m.auc.toFixed(3) : "—"}</td>
                        <td className="px-4 py-2.5 font-mono">{m.precision.toFixed(2)}</td>
                        <td className="px-4 py-2.5 font-mono">{m.recall.toFixed(2)}</td>
                        <td className="px-4 py-2.5 font-mono">{m.f1.toFixed(2)}</td>
                        <td className="px-4 py-2.5 font-mono">{m.brier > 0 ? m.brier.toFixed(3) : "—"}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </TabsContent>

          <TabsContent value="funnel" className="mt-4">
            <div className="border rounded-lg p-5">
              <h3 className="text-sm font-semibold mb-4">Customer Save Funnel</h3>
              <div className="space-y-3">
                {funnel.map((f: any, i: number) => (
                  <div key={f.stage} className="flex items-center gap-4" data-testid={`row-funnel-${i}`}>
                    <div className="w-40 text-xs text-muted-foreground text-right shrink-0">{f.stage}</div>
                    <div className="flex-1 h-9 bg-muted rounded overflow-hidden relative">
                      <div className="h-full rounded flex items-center justify-end pr-3"
                        style={{ width: `${(f.count / funnel[0].count) * 100}%`, background: i === 0 ? "#2563eb" : i === 1 ? "#7c3aed" : i === 2 ? "#ea580c" : "#16a34a" }}>
                        <span className="text-white text-xs font-medium">{f.count.toLocaleString()}</span>
                      </div>
                    </div>
                    <div className="w-16 text-xs text-muted-foreground">
                      {i > 0 ? `${((f.count / funnel[i - 1].count) * 100).toFixed(0)}%` : "100%"}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="revenue" className="mt-4">
            <div className="border rounded-lg p-5">
              <h3 className="text-sm font-semibold mb-4">Monthly Revenue Protected vs Lost</h3>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={revenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                  <YAxis tickFormatter={v => `$${(v / 1000).toFixed(0)}K`} tick={{ fontSize: 10 }} />
                  <Tooltip formatter={(v: any) => [`$${v.toLocaleString()}`, ""]} />
                  <Bar dataKey="protected" fill="#16a34a" radius={[4, 4, 0, 0]} name="Revenue Protected" />
                  <Bar dataKey="lost" fill="#dc2626" radius={[4, 4, 0, 0]} name="Revenue Lost" />
                </BarChart>
              </ResponsiveContainer>
              <div className="flex items-center gap-4 mt-2 text-[10px]">
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-emerald-500" /><span>Protected</span></div>
                <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded bg-red-500" /><span>Lost</span></div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </OrionLayout>
  );
}
