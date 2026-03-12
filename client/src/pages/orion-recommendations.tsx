import { useQuery } from "@tanstack/react-query";
import { OrionLayout, KpiCard, StatusBadge } from "@/components/orion-layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, LineChart, Line } from "recharts";

export default function OrionRecommendations() {
  const { data, isLoading } = useQuery<any>({ queryKey: ["/api/orion/recommendations"] });
  const summary = data?.summary ?? {};
  const engines = data?.engines ?? [];
  const actionDist = data?.actionDistribution ?? [];
  const timeline = data?.recTimeline ?? [];

  return (
    <OrionLayout page="Recommendation Engine Ops" pageNumber={12}>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-5 gap-4">
          {isLoading ? Array(5).fill(0).map((_, i) => <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />) : <>
            <KpiCard label="Total Recs (30d)" value={summary.totalRecs?.toLocaleString() ?? 0} />
            <KpiCard label="Served Today" value={summary.servedToday?.toLocaleString() ?? 0} color="blue" />
            <KpiCard label="Acceptance Rate" value={`${summary.acceptanceRate ?? 0}%`} color="green" />
            <KpiCard label="Avg Uplift" value={`${summary.avgUplift ?? 0}%`} color="amber" />
            <KpiCard label="Active Engines" value={summary.modelsActive ?? 0} />
          </>}
        </div>

        {/* Engine Cards */}
        <div className="grid grid-cols-3 gap-4">
          {isLoading ? Array(3).fill(0).map((_, i) => <div key={i} className="h-32 bg-muted animate-pulse rounded-lg" />) :
            engines.map((e: any) => (
              <div key={e.id} className="border rounded-lg p-4" data-testid={`card-engine-${e.id}`}>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-semibold">{e.name}</h3>
                  <StatusBadge status={e.status} />
                </div>
                <p className="text-[10px] text-muted-foreground mb-3">{e.model}</p>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div><p className="text-lg font-bold">{e.recs?.toLocaleString()}</p><p className="text-[10px] text-muted-foreground">Recs Served</p></div>
                  <div><p className="text-lg font-bold text-emerald-500">{e.acceptance}%</p><p className="text-[10px] text-muted-foreground">Acceptance</p></div>
                  <div><p className="text-lg font-bold text-blue-500">{e.coverage}%</p><p className="text-[10px] text-muted-foreground">Coverage</p></div>
                </div>
              </div>
            ))}
        </div>

        <Tabs defaultValue="actions">
          <TabsList className="h-8">
            <TabsTrigger value="actions" className="text-xs" data-testid="tab-actions">Action Distribution</TabsTrigger>
            <TabsTrigger value="timeline" className="text-xs" data-testid="tab-timeline">Rec Timeline</TabsTrigger>
          </TabsList>

          <TabsContent value="actions" className="mt-4">
            <div className="grid grid-cols-2 gap-5">
              <div className="border rounded-lg p-5">
                <h3 className="text-sm font-semibold mb-4">Actions by Volume</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={actionDist} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis type="number" tick={{ fontSize: 10 }} />
                    <YAxis type="category" dataKey="action" tick={{ fontSize: 10 }} width={110} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#2563eb" radius={[0, 4, 4, 0]} name="Volume" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="border rounded-lg p-5">
                <h3 className="text-sm font-semibold mb-4">Acceptance Rate by Action</h3>
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={actionDist} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis type="number" tickFormatter={v => `${v}%`} tick={{ fontSize: 10 }} />
                    <YAxis type="category" dataKey="action" tick={{ fontSize: 10 }} width={110} />
                    <Tooltip formatter={(v: any) => [`${v}%`, "Acceptance"]} />
                    <Bar dataKey="acceptRate" fill="#16a34a" radius={[0, 4, 4, 0]} name="Acceptance" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="timeline" className="mt-4">
            <div className="border rounded-lg p-5">
              <h3 className="text-sm font-semibold mb-4">Daily Recommendations — Served vs Accepted</h3>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={timeline}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Line dataKey="served" stroke="#2563eb" strokeWidth={2} name="Served" dot />
                  <Line dataKey="accepted" stroke="#16a34a" strokeWidth={2} name="Accepted" dot />
                </LineChart>
              </ResponsiveContainer>
              <div className="flex items-center gap-4 mt-2 text-[10px]">
                <div className="flex items-center gap-1.5"><div className="w-4 h-0.5 bg-[#2563eb]" /><span>Served</span></div>
                <div className="flex items-center gap-1.5"><div className="w-4 h-0.5 bg-[#16a34a]" /><span>Accepted</span></div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </OrionLayout>
  );
}
