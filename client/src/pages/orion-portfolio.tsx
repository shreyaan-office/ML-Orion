import { useQuery } from "@tanstack/react-query";
import { OrionLayout, KpiCard, StatusBadge } from "@/components/orion-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Plus, Search, Copy, GitCompare, ExternalLink, AlertTriangle } from "lucide-react";
import { useState } from "react";

export default function OrionPortfolio() {
  const { data, isLoading } = useQuery<any>({ queryKey: ["/api/orion/portfolio"] });
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const kpis = data?.kpis;
  const models = (data?.models ?? []).filter((m: any) => {
    const matchSearch = m.name.toLowerCase().includes(search.toLowerCase()) || m.useCase.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === "all" || m.type === typeFilter;
    const matchStatus = statusFilter === "all" || m.status === statusFilter;
    return matchSearch && matchType && matchStatus;
  });

  const types = [...new Set((data?.models ?? []).map((m: any) => m.type))];

  return (
    <OrionLayout page="Model Portfolio" pageNumber={1}
      actions={<Button size="sm" className="h-7 text-xs gap-1" data-testid="button-create-model"><Plus className="w-3 h-3" />New Model</Button>}>
      <div className="p-6 space-y-6">
        {/* KPIs */}
        <div className="grid grid-cols-5 gap-4">
          {isLoading ? Array(5).fill(0).map((_, i) => <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />) : <>
            <KpiCard label="Total Models" value={kpis?.totalModels ?? 0} />
            <KpiCard label="In Production" value={kpis?.inProduction ?? 0} color="green" />
            <KpiCard label="Need Retraining" value={kpis?.needRetraining ?? 0} color="amber" />
            <KpiCard label="With Alerts" value={kpis?.withAlerts ?? 0} color="red" />
            <KpiCard label="Avg Health" value={`${kpis?.avgHealthScore ?? 0}%`} color="blue" />
          </>}
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search models..." className="pl-8 h-8 text-xs" data-testid="input-model-search" />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="h-8 text-xs w-40" data-testid="select-type-filter"><SelectValue placeholder="Type" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              {types.map((t: any) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="h-8 text-xs w-36" data-testid="select-status-filter"><SelectValue placeholder="Status" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {["Production", "Pilot", "Training", "Validation", "Draft", "Archived"].map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Model Table */}
        <div className="border rounded-lg overflow-hidden">
          <div className="overflow-auto max-h-[480px]">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-muted/80 backdrop-blur">
                <tr>
                  {["Model Name", "Type", "Use Case", "Version", "Status", "Health", "KPI", "Last Trained", "Owner", "Actions"].map(h => (
                    <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={10} className="px-4 py-8 text-center text-muted-foreground">Loading models...</td></tr>
                ) : models.map((m: any) => (
                  <tr key={m.id} className="border-t hover:bg-muted/30 transition-colors" data-testid={`row-model-${m.id}`}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {m.driftAlert && <AlertTriangle className="w-3 h-3 text-amber-500 shrink-0" />}
                        <span className="font-medium">{m.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{m.type}</td>
                    <td className="px-4 py-3 text-muted-foreground">{m.useCase}</td>
                    <td className="px-4 py-3 font-mono">{m.version}</td>
                    <td className="px-4 py-3"><StatusBadge status={m.status} /></td>
                    <td className="px-4 py-3 w-32">
                      <div className="flex items-center gap-2">
                        <Progress value={m.health} className="h-1.5 flex-1" />
                        <span className="tabular-nums">{m.health}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-muted-foreground">{m.metric}</td>
                    <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{m.lastTrained}</td>
                    <td className="px-4 py-3 text-muted-foreground">{m.owner}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="h-6 w-6" data-testid={`button-clone-${m.id}`}><Copy className="w-3 h-3" /></Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6" data-testid={`button-compare-${m.id}`}><GitCompare className="w-3 h-3" /></Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6" data-testid={`button-open-${m.id}`}><ExternalLink className="w-3 h-3" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t px-4 py-2 flex items-center justify-between text-[10px] text-muted-foreground bg-muted/20">
            <span>{models.length} model{models.length !== 1 ? "s" : ""}</span>
            <span>{data?.models?.filter((m: any) => m.status === "Production").length ?? 0} in production</span>
          </div>
        </div>
      </div>
    </OrionLayout>
  );
}
