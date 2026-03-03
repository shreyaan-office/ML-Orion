import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Target, CheckCircle, Clock, XCircle, DollarSign, TrendingUp, Zap, Shield } from "lucide-react";
import { KPICard } from "@/components/kpi-card";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from "recharts";

const STATUS_COLORS: Record<string, string> = { pending: "bg-amber-500/10 text-amber-600", in_progress: "bg-blue-500/10 text-blue-600", completed: "bg-emerald-500/10 text-emerald-600", declined: "bg-red-500/10 text-red-600" };
const STATUS_ICONS: Record<string, any> = { pending: Clock, in_progress: Zap, completed: CheckCircle, declined: XCircle };
const ACTION_COLORS = ["hsl(210, 75%, 38%)", "hsl(185, 70%, 35%)", "hsl(25, 75%, 42%)"];

export default function PrescriptiveAnalytics() {
  const { data: recs, isLoading } = useQuery<any[]>({ queryKey: ["/api/recommendations"] });
  const { toast } = useToast();

  const updateMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const res = await apiRequest("PATCH", `/api/recommendations/${id}`, { status, executedAt: status === "completed" ? new Date().toISOString() : undefined });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/recommendations"] });
      toast({ title: "Action updated successfully" });
    },
  });

  if (isLoading) return <div className="p-6"><Skeleton className="h-[600px]" /></div>;

  const allRecs = recs || [];
  const pending = allRecs.filter(r => r.status === "pending");
  const inProgress = allRecs.filter(r => r.status === "in_progress");
  const completed = allRecs.filter(r => r.status === "completed");
  const totalImpact = allRecs.reduce((s, r) => s + (r.estimatedImpact || 0), 0);
  const totalCost = allRecs.reduce((s, r) => s + (r.estimatedCost || 0), 0);
  const retainedCount = completed.filter(r => r.outcome === "retained").length;

  const actionTypeCounts = ["Save", "Migrate", "Remediate"].map(t => ({
    name: t,
    count: allRecs.filter(r => r.actionType === t).length,
    impact: allRecs.filter(r => r.actionType === t).reduce((s, r) => s + (r.estimatedImpact || 0), 0),
  }));

  const priorityCounts = ["Critical", "High", "Medium"].map(p => ({
    name: p,
    count: allRecs.filter(r => r.priority === p).length,
  }));

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto" data-testid="prescriptive-page">
      <div>
        <h1 className="text-2xl font-bold">Prescriptive Analytics</h1>
        <p className="text-sm text-muted-foreground mt-1">Next best action recommendations, intervention tracking, and ROI measurement</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Total Actions" value={allRecs.length} subtitle={`${pending.length} pending`} icon={Target} variant="default" />
        <KPICard title="Revenue Protected" value={`$${(totalImpact / 1000).toFixed(0)}K`} subtitle="Estimated annual impact" icon={DollarSign} variant="success" />
        <KPICard title="Action Cost" value={`$${(totalCost / 1000).toFixed(0)}K`} subtitle={`ROI: ${totalCost > 0 ? (totalImpact / totalCost).toFixed(1) : 0}x`} icon={TrendingUp} variant="default" />
        <KPICard title="Retention Success" value={completed.length > 0 ? `${((retainedCount / completed.length) * 100).toFixed(0)}%` : "N/A"} subtitle={`${retainedCount} of ${completed.length} retained`} icon={Shield} variant="success" />
      </div>

      <Tabs defaultValue="actions" className="space-y-4">
        <TabsList>
          <TabsTrigger value="actions" data-testid="tab-actions">Action Queue</TabsTrigger>
          <TabsTrigger value="tracking" data-testid="tab-tracking">Intervention Tracker</TabsTrigger>
          <TabsTrigger value="roi" data-testid="tab-roi">ROI Analysis</TabsTrigger>
        </TabsList>

        <TabsContent value="actions" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">By Action Type</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={actionTypeCounts} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={70} innerRadius={35} strokeWidth={2}>
                      {actionTypeCounts.map((_, i) => <Cell key={i} fill={ACTION_COLORS[i]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-1.5 mt-2">
                  {actionTypeCounts.map((at, i) => (
                    <div key={at.name} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: ACTION_COLORS[i] }} />
                        <span className="text-xs">{at.name}</span>
                      </div>
                      <span className="text-xs font-medium">{at.count}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Priority Distribution & Impact</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={actionTypeCounts}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11 }} tickFormatter={(v) => `$${(v/1000).toFixed(0)}K`} />
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                    <Bar yAxisId="left" dataKey="count" fill="hsl(210, 75%, 38%)" name="Count" radius={[3, 3, 0, 0]} />
                    <Bar yAxisId="right" dataKey="impact" fill="hsl(25, 75%, 42%)" name="Impact $" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Pending Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[350px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Customer ID</TableHead>
                      <TableHead className="text-xs">Action Type</TableHead>
                      <TableHead className="text-xs">Description</TableHead>
                      <TableHead className="text-xs">Priority</TableHead>
                      <TableHead className="text-xs">Est. Impact</TableHead>
                      <TableHead className="text-xs">Est. Cost</TableHead>
                      <TableHead className="text-xs">Status</TableHead>
                      <TableHead className="text-xs">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pending.slice(0, 30).map((rec: any) => {
                      const StatusIcon = STATUS_ICONS[rec.status] || Clock;
                      return (
                        <TableRow key={rec.id} data-testid={`row-action-${rec.id}`}>
                          <TableCell className="text-xs font-mono">#{rec.customerId}</TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-[10px]">{rec.actionType}</Badge>
                          </TableCell>
                          <TableCell className="text-xs max-w-[200px] truncate">{rec.description}</TableCell>
                          <TableCell>
                            <Badge variant={rec.priority === "Critical" ? "destructive" : "secondary"} className="text-[10px]">{rec.priority}</Badge>
                          </TableCell>
                          <TableCell className="text-xs">${(rec.estimatedImpact || 0).toFixed(0)}</TableCell>
                          <TableCell className="text-xs">${(rec.estimatedCost || 0).toFixed(0)}</TableCell>
                          <TableCell>
                            <Badge className={STATUS_COLORS[rec.status]} variant="secondary">
                              <StatusIcon className="w-3 h-3 mr-1" />
                              {rec.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button size="sm" variant="default" onClick={() => updateMutation.mutate({ id: rec.id, status: "in_progress" })} data-testid={`button-start-${rec.id}`}>
                                Start
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tracking" className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Intervention Tracker - All Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-4 gap-3 mb-4">
                {[
                  { label: "Pending", count: pending.length, color: "text-amber-500" },
                  { label: "In Progress", count: inProgress.length, color: "text-blue-500" },
                  { label: "Completed", count: completed.length, color: "text-emerald-500" },
                  { label: "Declined", count: allRecs.filter(r => r.status === "declined").length, color: "text-red-500" },
                ].map(s => (
                  <div key={s.label} className="text-center p-3 rounded-md bg-muted/50">
                    <p className={`text-2xl font-bold ${s.color}`}>{s.count}</p>
                    <p className="text-xs text-muted-foreground">{s.label}</p>
                  </div>
                ))}
              </div>

              <ScrollArea className="h-[350px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">ID</TableHead>
                      <TableHead className="text-xs">Type</TableHead>
                      <TableHead className="text-xs">Description</TableHead>
                      <TableHead className="text-xs">Priority</TableHead>
                      <TableHead className="text-xs">Status</TableHead>
                      <TableHead className="text-xs">Outcome</TableHead>
                      <TableHead className="text-xs">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allRecs.slice(0, 40).map((rec: any) => (
                      <TableRow key={rec.id}>
                        <TableCell className="text-xs">#{rec.id}</TableCell>
                        <TableCell><Badge variant="secondary" className="text-[10px]">{rec.actionType}</Badge></TableCell>
                        <TableCell className="text-xs max-w-[200px] truncate">{rec.description}</TableCell>
                        <TableCell><Badge variant={rec.priority === "Critical" ? "destructive" : "secondary"} className="text-[10px]">{rec.priority}</Badge></TableCell>
                        <TableCell><Badge className={STATUS_COLORS[rec.status]} variant="secondary">{rec.status}</Badge></TableCell>
                        <TableCell className="text-xs">{rec.outcome || "-"}</TableCell>
                        <TableCell>
                          {rec.status === "pending" && (
                            <Button size="sm" onClick={() => updateMutation.mutate({ id: rec.id, status: "in_progress" })}>Start</Button>
                          )}
                          {rec.status === "in_progress" && (
                            <Button size="sm" variant="secondary" onClick={() => updateMutation.mutate({ id: rec.id, status: "completed" })}>Complete</Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="roi" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Investment</p>
                <p className="text-3xl font-bold mt-2">${(totalCost / 1000).toFixed(0)}K</p>
                <p className="text-xs text-muted-foreground mt-1">Across all interventions</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Revenue Protected</p>
                <p className="text-3xl font-bold mt-2 text-emerald-500">${(totalImpact / 1000).toFixed(0)}K</p>
                <p className="text-xs text-muted-foreground mt-1">Estimated annual value</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">ROI Multiple</p>
                <p className="text-3xl font-bold mt-2 text-primary">{totalCost > 0 ? (totalImpact / totalCost).toFixed(1) : 0}x</p>
                <p className="text-xs text-muted-foreground mt-1">Return on intervention spend</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">ROI by Action Type</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={actionTypeCounts.map(a => ({
                  ...a,
                  cost: allRecs.filter(r => r.actionType === a.name).reduce((s, r) => s + (r.estimatedCost || 0), 0),
                  roi: (() => {
                    const cost = allRecs.filter(r => r.actionType === a.name).reduce((s, r) => s + (r.estimatedCost || 0), 0);
                    return cost > 0 ? parseFloat((a.impact / cost).toFixed(1)) : 0;
                  })(),
                }))}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                  <Bar dataKey="roi" fill="hsl(140, 60%, 35%)" name="ROI Multiple" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
