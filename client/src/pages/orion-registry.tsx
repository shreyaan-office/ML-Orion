import { useQuery } from "@tanstack/react-query";
import { OrionLayout, KpiCard, StatusBadge } from "@/components/orion-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, Database, GitBranch } from "lucide-react";
import { useState } from "react";

export default function OrionRegistry() {
  const { data, isLoading } = useQuery<any>({ queryKey: ["/api/orion/registry"] });
  const [search, setSearch] = useState("");

  const datasets = (data?.datasets ?? []).filter((d: any) =>
    d.name.toLowerCase().includes(search.toLowerCase()) || d.type.toLowerCase().includes(search.toLowerCase())
  );
  const features = data?.featureCatalog ?? [];

  return (
    <OrionLayout page="Data Assets Registry" pageNumber={4}
      actions={<Button size="sm" className="h-7 text-xs gap-1" data-testid="button-register-dataset"><Plus className="w-3 h-3" />Register Dataset</Button>}>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-4 gap-4">
          {isLoading ? Array(4).fill(0).map((_, i) => <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />) : <>
            <KpiCard label="Total Datasets" value={data?.datasets?.length ?? 0} />
            <KpiCard label="Active" value={data?.datasets?.filter((d: any) => d.status === "Active").length ?? 0} color="green" />
            <KpiCard label="Total Features" value={data?.featureCatalog?.length ?? 0} color="blue" />
            <KpiCard label="Drifting Features" value={data?.featureCatalog?.filter((f: any) => f.driftStatus === "Drifting").length ?? 0} color="amber" />
          </>}
        </div>

        <Tabs defaultValue="datasets">
          <TabsList className="h-8">
            <TabsTrigger value="datasets" className="text-xs gap-1.5" data-testid="tab-datasets"><Database className="w-3 h-3" />Datasets</TabsTrigger>
            <TabsTrigger value="features" className="text-xs gap-1.5" data-testid="tab-features"><GitBranch className="w-3 h-3" />Feature Catalog</TabsTrigger>
          </TabsList>

          <TabsContent value="datasets" className="mt-4 space-y-3">
            <div className="relative max-w-xs">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search datasets..." className="pl-8 h-8 text-xs" data-testid="input-dataset-search" />
            </div>
            <div className="border rounded-lg overflow-hidden">
              <div className="overflow-auto max-h-[440px]">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-muted/80">
                    <tr>{["Name", "Type", "Rows", "Cols", "Owner", "Refresh", "Last Refresh", "Models", "Quality", "Status", "Tags"].map(h => (
                      <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground whitespace-nowrap">{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody>
                    {isLoading ? <tr><td colSpan={11} className="px-4 py-8 text-center text-muted-foreground">Loading...</td></tr> :
                      datasets.map((d: any) => (
                        <tr key={d.id} className="border-t hover:bg-muted/30" data-testid={`row-dataset-${d.id}`}>
                          <td className="px-4 py-2.5 font-medium">{d.name}</td>
                          <td className="px-4 py-2.5 text-muted-foreground">{d.type}</td>
                          <td className="px-4 py-2.5 font-mono">{d.rows?.toLocaleString()}</td>
                          <td className="px-4 py-2.5 font-mono">{d.cols}</td>
                          <td className="px-4 py-2.5 text-muted-foreground">{d.owner}</td>
                          <td className="px-4 py-2.5 text-muted-foreground">{d.refreshFreq}</td>
                          <td className="px-4 py-2.5 text-muted-foreground whitespace-nowrap">{d.lastRefresh}</td>
                          <td className="px-4 py-2.5 font-mono">{d.usedInModels}</td>
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-1.5">
                              <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${d.qualityScore}%` }} />
                              </div>
                              <span className="font-mono tabular-nums">{d.qualityScore}%</span>
                            </div>
                          </td>
                          <td className="px-4 py-2.5"><StatusBadge status={d.status} /></td>
                          <td className="px-4 py-2.5">
                            <div className="flex flex-wrap gap-0.5">
                              {d.tags?.map((t: string) => <Badge key={t} variant="outline" className="text-[9px] px-1.5 py-0">{t}</Badge>)}
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="features" className="mt-4">
            <div className="border rounded-lg overflow-hidden">
              <div className="overflow-auto max-h-[480px]">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-muted/80">
                    <tr>{["Feature", "Category", "Description", "Used In", "Drift Status", "Importance (IV)"].map(h => (
                      <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground whitespace-nowrap">{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody>
                    {features.map((f: any) => (
                      <tr key={f.id} className="border-t hover:bg-muted/30" data-testid={`row-feature-${f.id}`}>
                        <td className="px-4 py-2.5 font-mono font-medium">{f.name}</td>
                        <td className="px-4 py-2.5 text-muted-foreground">{f.category}</td>
                        <td className="px-4 py-2.5 text-muted-foreground">{f.description}</td>
                        <td className="px-4 py-2.5 font-mono">{f.usedIn} models</td>
                        <td className="px-4 py-2.5"><StatusBadge status={f.driftStatus} /></td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2">
                            <div className="w-20 h-1.5 rounded-full bg-muted overflow-hidden">
                              <div className="h-full bg-primary rounded-full" style={{ width: `${f.importance * 100}%` }} />
                            </div>
                            <span className="font-mono tabular-nums">{f.importance.toFixed(2)}</span>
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
      </div>
    </OrionLayout>
  );
}
