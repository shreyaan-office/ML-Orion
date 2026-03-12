import { useQuery } from "@tanstack/react-query";
import { OrionLayout, KpiCard, StatusBadge } from "@/components/orion-layout";
import { Button } from "@/components/ui/button";
import { Plus, ChevronRight } from "lucide-react";
import { useState } from "react";

const STAGES = ["Draft", "Data Ready", "Training", "Validated", "Approved", "Live"];

const stageColors: Record<string, string> = {
  Draft: "bg-gray-100 dark:bg-gray-800",
  "Data Ready": "bg-blue-50 dark:bg-blue-950",
  Training: "bg-amber-50 dark:bg-amber-950",
  Validated: "bg-purple-50 dark:bg-purple-950",
  Approved: "bg-emerald-50 dark:bg-emerald-950",
  Live: "bg-emerald-100 dark:bg-emerald-900",
};

const priorityColors: Record<string, string> = {
  High: "text-red-500",
  Medium: "text-amber-500",
  Low: "text-green-500",
};

export default function OrionPipeline() {
  const { data, isLoading } = useQuery<any>({ queryKey: ["/api/orion/pipeline"] });
  const [selected, setSelected] = useState<any>(null);

  const useCases = data?.useCases ?? [];
  const stages = data?.stages ?? STAGES;

  const byStage = (stage: string) => useCases.filter((u: any) => u.stage === stage);

  return (
    <OrionLayout page="Use Case Pipeline" pageNumber={2}
      actions={<Button size="sm" className="h-7 text-xs gap-1" data-testid="button-new-usecase"><Plus className="w-3 h-3" />New Use Case</Button>}>
      <div className="p-6 space-y-6">
        {/* Stage KPIs */}
        <div className="grid grid-cols-6 gap-3">
          {stages.map((s: string) => (
            <div key={s} className={`border rounded-lg p-3 ${stageColors[s] ?? ""}`}>
              <p className="text-[10px] font-medium text-muted-foreground mb-1">{s}</p>
              <p className="text-xl font-bold">{isLoading ? "-" : byStage(s).length}</p>
            </div>
          ))}
        </div>

        {/* Pipeline Board — Kanban style */}
        <div className="flex gap-4 overflow-x-auto pb-2">
          {stages.map((stage: string) => (
            <div key={stage} className="min-w-[220px] flex-shrink-0">
              <div className="flex items-center justify-between mb-2 px-1">
                <span className="text-xs font-semibold">{stage}</span>
                <span className="text-[10px] bg-muted rounded-full px-2 py-0.5">{byStage(stage).length}</span>
              </div>
              <div className="space-y-2">
                {isLoading ? <div className="h-24 bg-muted animate-pulse rounded-lg" /> :
                  byStage(stage).map((uc: any) => (
                    <button key={uc.id} onClick={() => setSelected(uc)} data-testid={`card-usecase-${uc.id}`}
                      className="w-full text-left bg-card border rounded-lg p-3 hover:border-primary/50 hover:shadow-sm transition-all">
                      <p className="text-xs font-medium leading-tight mb-1">{uc.title}</p>
                      <p className="text-[10px] text-muted-foreground mb-2">{uc.objective}</p>
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] font-medium ${priorityColors[uc.priority] ?? ""}`}>{uc.priority}</span>
                        <span className="text-[10px] text-muted-foreground">{uc.owner}</span>
                      </div>
                      {uc.model && <p className="text-[10px] font-mono text-primary mt-1">{uc.model}</p>}
                    </button>
                  ))
                }
              </div>
            </div>
          ))}
        </div>

        {/* Detail panel */}
        {selected && (
          <div className="border rounded-lg p-5 bg-card">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="font-semibold">{selected.title}</h3>
                <p className="text-sm text-muted-foreground mt-0.5">{selected.objective}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={selected.stage} />
                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setSelected(null)}>Close</Button>
              </div>
            </div>
            <div className="grid grid-cols-5 gap-4 text-xs">
              <div><p className="text-muted-foreground mb-0.5">Dataset</p><p className="font-medium">{selected.dataset}</p></div>
              <div><p className="text-muted-foreground mb-0.5">Features</p><p className="font-medium">{selected.features}</p></div>
              <div><p className="text-muted-foreground mb-0.5">Linked Model</p><p className="font-medium">{selected.model}</p></div>
              <div><p className="text-muted-foreground mb-0.5">Business KPI</p><p className="font-medium font-mono">{selected.kpi}</p></div>
              <div><p className="text-muted-foreground mb-0.5">Owner</p><p className="font-medium">{selected.owner}</p></div>
            </div>
            <div className="mt-4 flex items-center gap-2">
              {STAGES.map((s, i) => (
                <div key={s} className="flex items-center gap-1">
                  <div className={`px-2.5 py-1 rounded text-[10px] font-medium ${s === selected.stage ? "bg-primary text-primary-foreground" : STAGES.indexOf(selected.stage) > i ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300" : "bg-muted text-muted-foreground"}`}>{s}</div>
                  {i < STAGES.length - 1 && <ChevronRight className="w-3 h-3 text-muted-foreground" />}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Table view */}
        <div className="border rounded-lg overflow-hidden">
          <div className="px-4 py-2 border-b bg-muted/30 flex items-center justify-between">
            <span className="text-xs font-medium">All Use Cases</span>
            <span className="text-[10px] text-muted-foreground">{useCases.length} total</span>
          </div>
          <div className="overflow-auto max-h-[320px]">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-muted/80 backdrop-blur">
                <tr>{["Title", "Stage", "Features", "Linked Model", "KPI", "Priority", "Owner"].map(h => (
                  <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground whitespace-nowrap">{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {useCases.map((u: any) => (
                  <tr key={u.id} className="border-t hover:bg-muted/30 cursor-pointer" onClick={() => setSelected(u)} data-testid={`row-usecase-${u.id}`}>
                    <td className="px-4 py-2.5 font-medium">{u.title}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={u.stage} /></td>
                    <td className="px-4 py-2.5">{u.features}</td>
                    <td className="px-4 py-2.5 font-mono text-muted-foreground">{u.model}</td>
                    <td className="px-4 py-2.5 font-mono">{u.kpi}</td>
                    <td className={`px-4 py-2.5 font-medium ${priorityColors[u.priority] ?? ""}`}>{u.priority}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{u.owner}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </OrionLayout>
  );
}
