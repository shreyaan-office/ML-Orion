import { useQuery } from "@tanstack/react-query";
import { OrionLayout, KpiCard, StatusBadge } from "@/components/orion-layout";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Plus, Sparkles, Check, X } from "lucide-react";
import { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

export default function OrionFeatures() {
  const { data, isLoading } = useQuery<any>({ queryKey: ["/api/orion/features"] });
  const features = data?.features ?? [];
  const engineered = data?.engineered ?? [];
  const [selected, setSelected] = useState<Set<string>>(new Set(features.filter((f: any) => f.selected).map((f: any) => f.id)));

  const toggle = (id: string) => setSelected(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const selectedCount = selected.size;
  const topByImportance = [...features].sort((a, b) => b.importance - a.importance).slice(0, 10);

  return (
    <OrionLayout page="Feature Studio" pageNumber={7}
      actions={<Button size="sm" className="h-7 text-xs gap-1" data-testid="button-new-feature"><Plus className="w-3 h-3" />Engineer Feature</Button>}>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-4 gap-4">
          {isLoading ? Array(4).fill(0).map((_, i) => <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />) : <>
            <KpiCard label="Total Features" value={features.length} />
            <KpiCard label="Selected" value={selectedCount} color="green" />
            <KpiCard label="Drifting" value={features.filter((f: any) => f.stability === "Drifting").length} color="amber" />
            <KpiCard label="Engineered" value={engineered.length} color="blue" />
          </>}
        </div>

        <Tabs defaultValue="selection">
          <TabsList className="h-8">
            <TabsTrigger value="selection" className="text-xs" data-testid="tab-selection">Feature Selection</TabsTrigger>
            <TabsTrigger value="importance" className="text-xs" data-testid="tab-importance">Importance Chart</TabsTrigger>
            <TabsTrigger value="engineer" className="text-xs" data-testid="tab-engineer">Engineered Features</TabsTrigger>
          </TabsList>

          <TabsContent value="selection" className="mt-4">
            <div className="border rounded-lg overflow-hidden">
              <div className="px-4 py-2 border-b bg-muted/30 flex items-center justify-between">
                <span className="text-xs font-medium">{selectedCount} of {features.length} features selected</span>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="h-6 text-[10px]" onClick={() => setSelected(new Set(features.map((f: any) => f.id)))} data-testid="button-select-all">Select All</Button>
                  <Button variant="outline" size="sm" className="h-6 text-[10px]" onClick={() => setSelected(new Set())} data-testid="button-clear-all">Clear All</Button>
                </div>
              </div>
              <div className="overflow-auto max-h-[420px]">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-muted/80">
                    <tr>{["", "Feature", "Category", "Type", "Importance", "PSI", "IV", "Stability", ""].map((h, i) => (
                      <th key={i} className="text-left px-4 py-2.5 font-medium text-muted-foreground whitespace-nowrap">{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody>
                    {isLoading ? <tr><td colSpan={9} className="px-4 py-8 text-center text-muted-foreground">Loading...</td></tr> :
                      features.map((f: any) => (
                        <tr key={f.id} className="border-t hover:bg-muted/20" data-testid={`row-feature-${f.id}`}>
                          <td className="px-4 py-2.5">
                            <button onClick={() => toggle(f.id)} className={`w-4 h-4 rounded border flex items-center justify-center ${selected.has(f.id) ? "bg-primary border-primary text-primary-foreground" : "border-muted-foreground/40"}`} data-testid={`toggle-feature-${f.id}`}>
                              {selected.has(f.id) && <Check className="w-2.5 h-2.5" />}
                            </button>
                          </td>
                          <td className="px-4 py-2.5 font-mono font-medium">{f.name}</td>
                          <td className="px-4 py-2.5 text-muted-foreground">{f.category}</td>
                          <td className="px-4 py-2.5 text-muted-foreground">{f.type}</td>
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-1.5 rounded-full bg-muted overflow-hidden">
                                <div className="h-full bg-primary rounded-full" style={{ width: `${f.importance * 100}%` }} />
                              </div>
                              <span className="font-mono tabular-nums">{f.importance.toFixed(2)}</span>
                            </div>
                          </td>
                          <td className="px-4 py-2.5 font-mono tabular-nums">{f.psi.toFixed(2)}</td>
                          <td className="px-4 py-2.5 font-mono tabular-nums">{f.iv.toFixed(2)}</td>
                          <td className="px-4 py-2.5"><StatusBadge status={f.stability} /></td>
                          <td className="px-4 py-2.5">
                            {f.stability === "Drifting" && <Badge variant="outline" className="text-[9px] text-amber-600 border-amber-300">Review</Badge>}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="importance" className="mt-4">
            <div className="border rounded-lg p-5">
              <h3 className="text-sm font-semibold mb-4">Feature Importance Ranking</h3>
              <ResponsiveContainer width="100%" height={320}>
                <BarChart data={topByImportance} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis type="number" domain={[0, 1]} tick={{ fontSize: 10 }} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 10 }} width={160} />
                  <Tooltip formatter={(v: any) => [v.toFixed(3), "Importance"]} />
                  <Bar dataKey="importance" fill="#2563eb" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </TabsContent>

          <TabsContent value="engineer" className="mt-4 space-y-4">
            <div className="border rounded-lg overflow-hidden">
              <div className="px-4 py-2 border-b bg-muted/30 flex items-center justify-between">
                <span className="text-xs font-medium">Engineered Features</span>
                <Button size="sm" className="h-6 text-[10px] gap-1"><Sparkles className="w-3 h-3" />New</Button>
              </div>
              <table className="w-full text-xs">
                <thead className="bg-muted/80">
                  <tr>{["Name", "Formula", "Type", "Status"].map(h => <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {engineered.map((f: any) => (
                    <tr key={f.id} className="border-t" data-testid={`row-eng-${f.id}`}>
                      <td className="px-4 py-2.5 font-mono font-medium">{f.name}</td>
                      <td className="px-4 py-2.5 font-mono text-muted-foreground text-[11px]">{f.formula}</td>
                      <td className="px-4 py-2.5 text-muted-foreground">{f.type}</td>
                      <td className="px-4 py-2.5"><StatusBadge status={f.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border rounded-lg p-5">
              <h3 className="text-sm font-semibold mb-3">Feature Builder</h3>
              <div className="grid grid-cols-3 gap-4 text-xs">
                <div className="space-y-1">
                  <label className="text-muted-foreground">Feature Name</label>
                  <input className="w-full h-8 border rounded px-2 bg-background text-xs" placeholder="my_new_feature" data-testid="input-feature-name" />
                </div>
                <div className="space-y-1">
                  <label className="text-muted-foreground">Type</label>
                  <select className="w-full h-8 border rounded px-2 bg-background text-xs" data-testid="select-feature-type">
                    <option>Rolling Average</option><option>Delta</option><option>Flag</option><option>Composite Score</option><option>Ratio</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-muted-foreground">Window</label>
                  <select className="w-full h-8 border rounded px-2 bg-background text-xs" data-testid="select-feature-window">
                    <option>30 days</option><option>60 days</option><option>90 days</option><option>6 months</option>
                  </select>
                </div>
              </div>
              <div className="mt-3 space-y-1">
                <label className="text-xs text-muted-foreground">Expression</label>
                <textarea rows={2} className="w-full text-xs border rounded p-2 font-mono bg-background resize-none" placeholder="avg(tickets_last_30d) over 90 days" data-testid="input-feature-expr" />
              </div>
              <Button size="sm" className="mt-3 text-xs h-7" data-testid="button-create-feature">Create Feature</Button>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </OrionLayout>
  );
}
