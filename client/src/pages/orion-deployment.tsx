import { useQuery } from "@tanstack/react-query";
import { OrionLayout, KpiCard, StatusBadge } from "@/components/orion-layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Rocket, RotateCcw, ArrowRightLeft, Settings } from "lucide-react";

export default function OrionDeployment() {
  const { data, isLoading } = useQuery<any>({ queryKey: ["/api/orion/deployment"] });
  const deployments = data?.deployments ?? [];
  const thresholds = data?.thresholds ?? [];
  const outputMapping = data?.outputMapping ?? [];

  const runningCount = deployments.filter((d: any) => d.status === "Running").length;

  return (
    <OrionLayout page="Deployment Center" pageNumber={10}
      actions={<Button size="sm" className="h-7 text-xs gap-1" data-testid="button-new-deployment"><Rocket className="w-3 h-3" />Deploy Model</Button>}>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-4 gap-4">
          {isLoading ? Array(4).fill(0).map((_, i) => <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />) : <>
            <KpiCard label="Total Deployments" value={deployments.length} />
            <KpiCard label="Running" value={runningCount} color="green" />
            <KpiCard label="Standby" value={deployments.filter((d: any) => d.status === "Standby").length} color="blue" />
            <KpiCard label="Total Scored" value={deployments.reduce((s: number, d: any) => s + (d.scored || 0), 0).toLocaleString()} />
          </>}
        </div>

        <Tabs defaultValue="deployments">
          <TabsList className="h-8">
            <TabsTrigger value="deployments" className="text-xs" data-testid="tab-deployments">Deployments</TabsTrigger>
            <TabsTrigger value="thresholds" className="text-xs" data-testid="tab-thresholds">Thresholds</TabsTrigger>
            <TabsTrigger value="mapping" className="text-xs" data-testid="tab-mapping">Output Mapping</TabsTrigger>
          </TabsList>

          <TabsContent value="deployments" className="mt-4">
            <div className="border rounded-lg overflow-hidden">
              <div className="overflow-auto max-h-[420px]">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-muted/80">
                    <tr>{["Model", "Environment", "Mode", "SLA", "Last Run", "Next Run", "Status", "Scored", "Latency", "Actions"].map(h => (
                      <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground whitespace-nowrap">{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody>
                    {isLoading ? <tr><td colSpan={10} className="px-4 py-8 text-center text-muted-foreground">Loading...</td></tr> :
                      deployments.map((d: any) => (
                        <tr key={d.id} className="border-t hover:bg-muted/20" data-testid={`row-deploy-${d.id}`}>
                          <td className="px-4 py-2.5 font-medium">{d.model}</td>
                          <td className="px-4 py-2.5">
                            <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${d.env === "Production" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{d.env}</span>
                          </td>
                          <td className="px-4 py-2.5 text-muted-foreground">{d.mode}</td>
                          <td className="px-4 py-2.5 font-mono">{d.sla}</td>
                          <td className="px-4 py-2.5 text-muted-foreground whitespace-nowrap">{d.lastRun}</td>
                          <td className="px-4 py-2.5 text-muted-foreground whitespace-nowrap">{d.nextRun}</td>
                          <td className="px-4 py-2.5"><StatusBadge status={d.status} /></td>
                          <td className="px-4 py-2.5 font-mono">{d.scored > 0 ? d.scored.toLocaleString() : "—"}</td>
                          <td className="px-4 py-2.5 font-mono text-muted-foreground">{d.latency}</td>
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-1">
                              <Button variant="ghost" size="icon" className="h-6 w-6" data-testid={`button-rollback-${d.id}`}><RotateCcw className="w-3 h-3" /></Button>
                              <Button variant="ghost" size="icon" className="h-6 w-6" data-testid={`button-settings-dep-${d.id}`}><Settings className="w-3 h-3" /></Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="thresholds" className="mt-4">
            <div className="border rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b bg-muted/30 text-xs font-medium">Risk Score Thresholds</div>
              {thresholds.map((t: any) => (
                <div key={t.model} className="p-5 border-b last:border-b-0" data-testid={`card-threshold-${t.model}`}>
                  <h4 className="text-xs font-semibold mb-3">{t.model}</h4>
                  <div className="flex items-center gap-4">
                    <div className="flex-1 h-8 rounded-lg overflow-hidden flex">
                      <div className="flex items-center justify-center text-[10px] font-medium text-emerald-700 bg-emerald-100" style={{ width: `${t.low * 100}%` }}>Low ≤{(t.low * 100).toFixed(0)}%</div>
                      <div className="flex items-center justify-center text-[10px] font-medium text-amber-700 bg-amber-100" style={{ width: `${(t.medium - t.low) * 100}%` }}>Med</div>
                      <div className="flex items-center justify-center text-[10px] font-medium text-orange-700 bg-orange-100" style={{ width: `${(t.high - t.medium) * 100}%` }}>High</div>
                      <div className="flex items-center justify-center text-[10px] font-medium text-red-700 bg-red-100 flex-1">Critical {">"}{(t.high * 100).toFixed(0)}%</div>
                    </div>
                  </div>
                  <div className="flex gap-6 mt-2 text-[10px] text-muted-foreground">
                    <span>Low: ≤{(t.low * 100).toFixed(0)}</span>
                    <span>Medium: {(t.low * 100).toFixed(0)}–{(t.medium * 100).toFixed(0)}</span>
                    <span>High: {(t.medium * 100).toFixed(0)}–{(t.high * 100).toFixed(0)}</span>
                    <span>Critical: {">"}{(t.high * 100).toFixed(0)}</span>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="mapping" className="mt-4">
            <div className="border rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b bg-muted/30 text-xs font-medium">Prediction Output Mapping</div>
              <table className="w-full text-xs">
                <thead className="bg-muted/80">
                  <tr>{["Source Model", "Target Module", "Output Field"].map(h => <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {outputMapping.map((m: any, i: number) => (
                    <tr key={i} className="border-t" data-testid={`row-mapping-${i}`}>
                      <td className="px-4 py-2.5 font-medium">{m.model}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">{m.target}</td>
                      <td className="px-4 py-2.5 font-mono text-primary">{m.field}</td>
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
