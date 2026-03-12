import { useQuery } from "@tanstack/react-query";
import { OrionLayout, KpiCard, StatusBadge } from "@/components/orion-layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, Clock, ThumbsUp } from "lucide-react";

export default function OrionValidation() {
  const { data, isLoading } = useQuery<any>({ queryKey: ["/api/orion/validation"] });
  const champion = data?.champion ?? {};
  const challenger = data?.challenger ?? {};
  const segments = data?.segments ?? [];
  const checklist = data?.checklist ?? [];
  const fairness = data?.fairness ?? [];

  const passedChecks = checklist.filter((c: any) => c.status === "Pass").length;

  const metrics = [
    { label: "AUC", champKey: "auc", challKey: "auc" },
    { label: "Recall", champKey: "recall", challKey: "recall" },
    { label: "Precision", champKey: "precision", challKey: "precision" },
    { label: "Top Decile Capture", champKey: "topDecile", challKey: "topDecile" },
    { label: "Stability", champKey: "stability", challKey: "stability" },
    { label: "Calibration", champKey: "calibration", challKey: "calibration" },
  ];

  return (
    <OrionLayout page="Model Validation" pageNumber={9}
      actions={<Button size="sm" className="h-7 text-xs gap-1" data-testid="button-approve-model"><ThumbsUp className="w-3 h-3" />Approve Model</Button>}>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-4 gap-4">
          {isLoading ? Array(4).fill(0).map((_, i) => <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />) : <>
            <KpiCard label="Challenger AUC" value={challenger.auc?.toFixed(3) ?? "—"} color="green" />
            <KpiCard label="Champion AUC" value={champion.auc?.toFixed(3) ?? "—"} />
            <KpiCard label="Checks Passed" value={`${passedChecks}/${checklist.length}`} color={passedChecks === checklist.length ? "green" : "amber"} />
            <KpiCard label="Approval Status" value={passedChecks >= 8 ? "Ready" : "Pending"} color={passedChecks >= 8 ? "green" : "amber"} />
          </>}
        </div>

        <Tabs defaultValue="champion">
          <TabsList className="h-8">
            <TabsTrigger value="champion" className="text-xs" data-testid="tab-champion">Champion vs Challenger</TabsTrigger>
            <TabsTrigger value="segments" className="text-xs" data-testid="tab-segments">Segment Performance</TabsTrigger>
            <TabsTrigger value="checklist" className="text-xs" data-testid="tab-checklist">Approval Checklist</TabsTrigger>
            <TabsTrigger value="fairness" className="text-xs" data-testid="tab-fairness">Fairness & Bias</TabsTrigger>
          </TabsList>

          <TabsContent value="champion" className="mt-4">
            <div className="border rounded-lg overflow-hidden">
              <div className="overflow-auto">
                <table className="w-full text-xs">
                  <thead className="bg-muted/80">
                    <tr>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">Metric</th>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">{isLoading ? "Champion" : champion.name}</th>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">{isLoading ? "Challenger" : challenger.name}</th>
                      <th className="text-left px-4 py-3 font-medium text-muted-foreground">Winner</th>
                    </tr>
                  </thead>
                  <tbody>
                    {metrics.map(m => {
                      const cv = champion[m.champKey] ?? 0;
                      const chv = challenger[m.challKey] ?? 0;
                      const winner = chv > cv ? "Challenger" : "Champion";
                      return (
                        <tr key={m.label} className="border-t" data-testid={`row-metric-${m.label}`}>
                          <td className="px-4 py-3 font-medium">{m.label}</td>
                          <td className="px-4 py-3 font-mono tabular-nums">{isLoading ? "—" : cv.toFixed ? cv.toFixed(3) : cv}</td>
                          <td className={`px-4 py-3 font-mono tabular-nums ${chv > cv ? "text-emerald-600 font-semibold" : ""}`}>{isLoading ? "—" : chv.toFixed ? chv.toFixed(3) : chv}</td>
                          <td className="px-4 py-3">
                            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${winner === "Challenger" ? "bg-emerald-100 text-emerald-700" : "bg-blue-100 text-blue-700"}`}>{isLoading ? "—" : winner}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="segments" className="mt-4">
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-muted/80">
                  <tr>{["Segment", "Champion AUC", "Challenger AUC", "Winner"].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-medium text-muted-foreground">{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {segments.map((s: any) => (
                    <tr key={s.segment} className="border-t" data-testid={`row-segment-${s.segment}`}>
                      <td className="px-4 py-3 font-medium">{s.segment}</td>
                      <td className="px-4 py-3 font-mono">{s.championAUC.toFixed(3)}</td>
                      <td className={`px-4 py-3 font-mono ${s.winner === "Challenger" ? "text-emerald-600 font-semibold" : ""}`}>{s.challengerAUC.toFixed(3)}</td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${s.winner === "Challenger" ? "bg-emerald-100 text-emerald-700" : "bg-blue-100 text-blue-700"}`}>{s.winner}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>

          <TabsContent value="checklist" className="mt-4">
            <div className="border rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b bg-muted/30 flex items-center justify-between">
                <span className="text-xs font-medium">Deployment Readiness Checklist</span>
                <span className="text-[10px] text-muted-foreground">{passedChecks}/{checklist.length} passed</span>
              </div>
              <div className="divide-y">
                {checklist.map((c: any, i: number) => (
                  <div key={i} className="px-4 py-3 flex items-center justify-between" data-testid={`row-check-${i}`}>
                    <div className="flex items-center gap-2">
                      {c.status === "Pass" ? <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" /> :
                        c.status === "Pending" ? <Clock className="w-4 h-4 text-amber-500 shrink-0" /> :
                          <XCircle className="w-4 h-4 text-red-500 shrink-0" />}
                      <span className="text-xs">{c.item}</span>
                    </div>
                    <StatusBadge status={c.status} />
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="fairness" className="mt-4">
            <div className="border rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b bg-muted/30 text-xs font-medium">Fairness & Bias Analysis</div>
              <table className="w-full text-xs">
                <thead className="bg-muted/80">
                  <tr>{["Dimension", "Bias Level", "Fairness Score"].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-medium text-muted-foreground">{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {fairness.map((f: any) => (
                    <tr key={f.dimension} className="border-t" data-testid={`row-fairness-${f.dimension}`}>
                      <td className="px-4 py-3 font-medium">{f.dimension}</td>
                      <td className="px-4 py-3">
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${f.bias === "Low" ? "bg-emerald-100 text-emerald-700" : f.bias === "Minimal" ? "bg-blue-100 text-blue-700" : "bg-red-100 text-red-700"}`}>{f.bias}</span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-1.5 rounded-full bg-muted overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${f.score * 100}%` }} />
                          </div>
                          <span className="font-mono">{(f.score * 100).toFixed(0)}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </OrionLayout>
  );
}
