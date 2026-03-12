import { useQuery } from "@tanstack/react-query";
import { OrionLayout, KpiCard, StatusBadge } from "@/components/orion-layout";
import { Button } from "@/components/ui/button";
import { CheckCircle2, AlertTriangle, XCircle, Play } from "lucide-react";

export default function OrionQuality() {
  const { data, isLoading } = useQuery<any>({ queryKey: ["/api/orion/quality"] });
  const summary = data?.summary ?? {};
  const checks = data?.checks ?? [];
  const profile = data?.profileStats ?? {};

  const passCount = checks.filter((c: any) => c.status === "Pass").length;
  const warnCount = checks.filter((c: any) => c.status === "Warning").length;
  const failCount = checks.filter((c: any) => c.status === "Fail").length;

  return (
    <OrionLayout page="Data Readiness & Quality" pageNumber={5}
      actions={<Button size="sm" className="h-7 text-xs gap-1" data-testid="button-run-checks"><Play className="w-3 h-3" />Run Checks</Button>}>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-5 gap-4">
          {isLoading ? Array(5).fill(0).map((_, i) => <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />) : <>
            <KpiCard label="Overall Score" value={`${summary.overallScore ?? 0}%`} color="green" />
            <KpiCard label="Datasets Checked" value={summary.datasetsChecked ?? 0} />
            <KpiCard label="Passed" value={passCount} color="green" />
            <KpiCard label="Warnings" value={warnCount} color="amber" />
            <KpiCard label="Failed" value={failCount} color="red" />
          </>}
        </div>

        <div className="grid grid-cols-3 gap-6">
          {/* Check Results */}
          <div className="col-span-2 border rounded-lg overflow-hidden">
            <div className="px-4 py-2 border-b bg-muted/30 flex items-center justify-between">
              <span className="text-xs font-medium">Quality Check Results</span>
              <span className="text-[10px] text-muted-foreground">Last run: {summary.lastRun}</span>
            </div>
            <div className="overflow-auto max-h-[420px]">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-muted/80">
                  <tr>{["Dataset", "Check Type", "Score", "Status", "Detail"].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground whitespace-nowrap">{h}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {isLoading ? <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Loading...</td></tr> :
                    checks.map((c: any, i: number) => (
                      <tr key={i} className="border-t hover:bg-muted/30" data-testid={`row-check-${i}`}>
                        <td className="px-4 py-2.5 font-medium text-[11px]">{c.dataset}</td>
                        <td className="px-4 py-2.5 text-muted-foreground">{c.check}</td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <div className="w-12 h-1.5 rounded-full bg-muted overflow-hidden">
                              <div className={`h-full rounded-full ${c.score >= 90 ? "bg-emerald-500" : c.score >= 70 ? "bg-amber-500" : "bg-red-500"}`} style={{ width: `${c.score}%` }} />
                            </div>
                            <span className="font-mono tabular-nums">{c.score}%</span>
                          </div>
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-1">
                            {c.status === "Pass" && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                            {c.status === "Warning" && <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />}
                            {c.status === "Fail" && <XCircle className="w-3.5 h-3.5 text-red-500" />}
                            <StatusBadge status={c.status} />
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-muted-foreground">{c.detail}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Profile Stats */}
          <div className="space-y-4">
            <div className="border rounded-lg p-4">
              <h3 className="text-xs font-semibold mb-3">Dataset Profile — Customer 360 v4</h3>
              <div className="space-y-3">
                {[
                  { label: "Total Rows", value: profile.totalRows?.toLocaleString() },
                  { label: "Total Features", value: profile.totalFeatures },
                  { label: "Avg Missingness", value: `${profile.missingnessAvg}%` },
                  { label: "Class Imbalance Ratio", value: `${profile.classImbalanceRatio}:1` },
                  { label: "Duplicate Rows", value: profile.duplicateRows ?? 0 },
                  { label: "Outlier Cells", value: profile.outlierCells ?? 0 },
                ].map(item => (
                  <div key={item.label} className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{item.label}</span>
                    <span className="text-xs font-mono font-medium">{isLoading ? "—" : item.value}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="border rounded-lg p-4">
              <h3 className="text-xs font-semibold mb-3">Score Breakdown</h3>
              {[
                { label: "Completeness", score: 96 },
                { label: "Freshness", score: 88 },
                { label: "Consistency", score: 82 },
                { label: "Accuracy", score: 84 },
                { label: "Leakage Safety", score: 91 },
              ].map(item => (
                <div key={item.label} className="mb-2">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-[11px] text-muted-foreground">{item.label}</span>
                    <span className="text-[11px] font-mono">{item.score}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div className={`h-full rounded-full ${item.score >= 90 ? "bg-emerald-500" : item.score >= 75 ? "bg-amber-500" : "bg-red-500"}`} style={{ width: `${item.score}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </OrionLayout>
  );
}
