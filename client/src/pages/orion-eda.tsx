import { useQuery } from "@tanstack/react-query";
import { OrionLayout, KpiCard } from "@/components/orion-layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid, Cell, ScatterChart, Scatter } from "recharts";

const COLORS = ["#2563eb", "#7c3aed", "#db2777", "#ea580c", "#16a34a"];

export default function OrionEDA() {
  const { data, isLoading } = useQuery<any>({ queryKey: ["/api/orion/eda"] });
  const s = data?.summary ?? {};
  const tenureChurn = data?.churnByTenure ?? [];
  const mrcChurn = data?.churnByMRC ?? [];
  const correlations = data?.correlations ?? [];
  const byRegion = data?.churnByRegion ?? [];
  const byBundle = data?.churnByBundle ?? [];

  return (
    <OrionLayout page="Exploratory Data Analysis" pageNumber={6}>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-5 gap-4">
          {isLoading ? Array(5).fill(0).map((_, i) => <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />) : <>
            <KpiCard label="Total Records" value={s.rows?.toLocaleString() ?? 0} />
            <KpiCard label="Features" value={s.cols ?? 0} />
            <KpiCard label="Churn Rate" value={`${s.churnRate ?? 0}%`} color="red" />
            <KpiCard label="Avg Tenure" value={`${s.avgTenure ?? 0}m`} />
            <KpiCard label="Avg MRC" value={`$${s.avgMRC ?? 0}`} color="blue" />
          </>}
        </div>

        <Tabs defaultValue="tenure">
          <TabsList className="h-8">
            {["tenure", "mrc", "region", "bundle", "correlation"].map(t => (
              <TabsTrigger key={t} value={t} className="text-xs capitalize" data-testid={`tab-eda-${t}`}>{t === "mrc" ? "MRC" : t === "correlation" ? "Correlations" : t.charAt(0).toUpperCase() + t.slice(1)}</TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="tenure" className="mt-4">
            <div className="border rounded-lg p-5">
              <h3 className="text-sm font-semibold mb-1">Churn Rate by Tenure Band</h3>
              <p className="text-xs text-muted-foreground mb-4">Customers with shorter tenures churn at higher rates</p>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={tenureChurn}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="bucket" tick={{ fontSize: 11 }} />
                  <YAxis tickFormatter={v => `${v}%`} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: any) => [`${v}%`, "Churn Rate"]} />
                  <Bar dataKey="churnRate" radius={[4, 4, 0, 0]}>
                    {tenureChurn.map((_: any, i: number) => <Cell key={i} fill={COLORS[0]} opacity={0.7 + i * 0.05} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div className="mt-4 overflow-auto max-h-[180px]">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-muted/80"><tr>
                    {["Tenure Band", "Churn Rate", "Customer Count"].map(h => <th key={h} className="text-left px-4 py-2 font-medium text-muted-foreground">{h}</th>)}
                  </tr></thead>
                  <tbody>
                    {tenureChurn.map((r: any) => (
                      <tr key={r.bucket} className="border-t" data-testid={`row-tenure-${r.bucket}`}>
                        <td className="px-4 py-2">{r.bucket}</td>
                        <td className="px-4 py-2 font-mono">{r.churnRate}%</td>
                        <td className="px-4 py-2 font-mono">{r.count?.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="mrc" className="mt-4">
            <div className="border rounded-lg p-5">
              <h3 className="text-sm font-semibold mb-1">Churn Rate by Monthly Revenue (MRC)</h3>
              <p className="text-xs text-muted-foreground mb-4">Lower MRC customers have higher churn risk</p>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={mrcChurn}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="bucket" tick={{ fontSize: 11 }} />
                  <YAxis tickFormatter={v => `${v}%`} tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: any) => [`${v}%`, "Churn Rate"]} />
                  <Bar dataKey="churnRate" fill="#db2777" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </TabsContent>

          <TabsContent value="region" className="mt-4">
            <div className="grid grid-cols-2 gap-5">
              <div className="border rounded-lg p-5">
                <h3 className="text-sm font-semibold mb-4">Churn Rate by Region</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={byRegion} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis type="number" tickFormatter={v => `${v}%`} tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="region" tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v: any) => [`${v}%`, "Churn Rate"]} />
                    <Bar dataKey="churnRate" fill="#7c3aed" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="border rounded-lg p-5">
                <h3 className="text-sm font-semibold mb-4">Churn Rate by Bundle Type</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={byBundle} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis type="number" tickFormatter={v => `${v}%`} tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="bundle" tick={{ fontSize: 11 }} width={100} />
                    <Tooltip formatter={(v: any) => [`${v}%`, "Churn Rate"]} />
                    <Bar dataKey="churnRate" fill="#ea580c" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="bundle" className="mt-4">
            <div className="border rounded-lg p-5">
              <h3 className="text-sm font-semibold mb-4">Bundle Mix Distribution</h3>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={byBundle}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="bundle" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#16a34a" radius={[4, 4, 0, 0]} name="Customers" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </TabsContent>

          <TabsContent value="correlation" className="mt-4">
            <div className="border rounded-lg p-5">
              <h3 className="text-sm font-semibold mb-1">Feature–Churn Correlations</h3>
              <p className="text-xs text-muted-foreground mb-4">Pearson correlation with churn label</p>
              <div className="space-y-2">
                {correlations.map((c: any) => (
                  <div key={c.feature} className="flex items-center gap-3" data-testid={`row-corr-${c.feature}`}>
                    <span className="text-xs font-mono w-44 text-muted-foreground truncate">{c.feature}</span>
                    <div className="flex-1 h-5 relative flex items-center">
                      <div className="absolute left-1/2 w-px h-full bg-border" />
                      <div className={`h-4 rounded ${c.correlation < 0 ? "bg-blue-500" : "bg-red-500"} opacity-80`}
                        style={{ width: `${Math.abs(c.correlation) * 40}%`, marginLeft: c.correlation < 0 ? `calc(50% - ${Math.abs(c.correlation) * 40}%)` : "50%" }} />
                    </div>
                    <span className={`text-xs font-mono w-10 text-right ${c.correlation < 0 ? "text-blue-500" : "text-red-500"}`}>
                      {c.correlation > 0 ? "+" : ""}{c.correlation.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </OrionLayout>
  );
}
