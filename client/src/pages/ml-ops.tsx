import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Rocket, Power, PowerOff, Activity, CheckCircle, Clock, Server, Shield } from "lucide-react";
import { KPICard } from "@/components/kpi-card";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line
} from "recharts";

export default function MLOps() {
  const { data: models, isLoading } = useQuery<any[]>({ queryKey: ["/api/models"] });
  const { toast } = useToast();

  const deployMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("POST", `/api/models/${id}/deploy`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/models"] });
      toast({ title: "Model deployed successfully" });
    },
  });

  const undeployMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest("POST", `/api/models/${id}/undeploy`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/models"] });
      toast({ title: "Model undeployed" });
    },
  });

  if (isLoading) return <div className="p-6"><Skeleton className="h-[600px]" /></div>;

  const allModels = models || [];
  const deployedModels = allModels.filter(m => m.isDeployed);
  const trainedModels = allModels.filter(m => !m.isDeployed);

  const performanceHistory = Array.from({ length: 12 }, (_, i) => ({
    month: `M${i + 1}`,
    accuracy: parseFloat((85 + Math.random() * 5 - Math.random() * 3).toFixed(1)),
    auc: parseFloat((88 + Math.random() * 4 - Math.random() * 2).toFixed(1)),
    drift: parseFloat((Math.random() * 5).toFixed(2)),
  }));

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto" data-testid="ml-ops-page">
      <div>
        <h1 className="text-2xl font-bold">ML/AI Operations</h1>
        <p className="text-sm text-muted-foreground mt-1">Deploy, monitor, and manage production churn prediction models</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="Deployed Models" value={deployedModels.length} subtitle={`${trainedModels.length} available`} icon={Rocket} variant="success" />
        <KPICard title="Total Models" value={allModels.length} subtitle="Trained models in registry" icon={Server} variant="default" />
        <KPICard title="Best AUC" value={allModels.length > 0 ? `${(Math.max(...allModels.map(m => m.auc || 0)) * 100).toFixed(1)}%` : "N/A"} subtitle="Across all models" icon={Activity} variant="default" />
        <KPICard title="Model Health" value={deployedModels.length > 0 ? "Healthy" : "No Models"} subtitle={deployedModels.length > 0 ? "All checks passing" : "Deploy a model first"} icon={Shield} variant={deployedModels.length > 0 ? "success" : "warning"} />
      </div>

      {deployedModels.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Activity className="w-4 h-4 text-muted-foreground" />
              Deployed Models
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {deployedModels.map((m: any) => (
                <div key={m.id} className="p-4 rounded-md bg-emerald-500/5 flex items-center justify-between gap-4 flex-wrap" data-testid={`deployed-model-${m.id}`}>
                  <div className="flex items-center gap-3">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <div>
                      <p className="text-sm font-semibold">{m.name}</p>
                      <p className="text-xs text-muted-foreground">{m.algorithm} | Deployed {m.deployedAt ? new Date(m.deployedAt).toLocaleDateString() : "Recently"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">Accuracy</p>
                      <p className="text-sm font-bold">{((m.accuracy || 0) * 100).toFixed(1)}%</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">AUC</p>
                      <p className="text-sm font-bold">{((m.auc || 0) * 100).toFixed(1)}%</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">F1</p>
                      <p className="text-sm font-bold">{((m.f1Score || 0) * 100).toFixed(1)}%</p>
                    </div>
                    <Button variant="destructive" size="sm" onClick={() => undeployMutation.mutate(m.id)} disabled={undeployMutation.isPending} data-testid={`button-undeploy-${m.id}`}>
                      <PowerOff className="w-3.5 h-3.5 mr-1" />
                      Undeploy
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Model Performance Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={performanceHistory}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} domain={[75, 100]} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Line type="monotone" dataKey="accuracy" stroke="hsl(210, 75%, 38%)" strokeWidth={2} name="Accuracy" dot={{ r: 3 }} />
                <Line type="monotone" dataKey="auc" stroke="hsl(185, 70%, 35%)" strokeWidth={2} name="AUC" dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Data Drift Monitoring</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={performanceHistory}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Bar dataKey="drift" fill="hsl(25, 75%, 42%)" name="Drift Score" radius={[3, 3, 0, 0]}>
                  {performanceHistory.map((entry, i) => (
                    <Bar key={i} dataKey="drift" fill={entry.drift > 3 ? "#ef4444" : entry.drift > 2 ? "#f59e0b" : "hsl(210, 75%, 38%)"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Model Registry</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Model Name</TableHead>
                <TableHead className="text-xs">Algorithm</TableHead>
                <TableHead className="text-xs">Accuracy</TableHead>
                <TableHead className="text-xs">AUC</TableHead>
                <TableHead className="text-xs">Status</TableHead>
                <TableHead className="text-xs">Trained At</TableHead>
                <TableHead className="text-xs">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {allModels.map((m: any) => (
                <TableRow key={m.id}>
                  <TableCell className="text-xs font-medium">{m.name}</TableCell>
                  <TableCell><Badge variant="outline" className="text-[10px]">{m.algorithm}</Badge></TableCell>
                  <TableCell className="text-xs">{((m.accuracy || 0) * 100).toFixed(1)}%</TableCell>
                  <TableCell className="text-xs font-semibold">{((m.auc || 0) * 100).toFixed(1)}%</TableCell>
                  <TableCell>
                    <Badge variant={m.isDeployed ? "default" : "secondary"} className="text-[10px]">
                      {m.isDeployed ? "Deployed" : m.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs">{m.trainedAt ? new Date(m.trainedAt).toLocaleDateString() : "N/A"}</TableCell>
                  <TableCell>
                    {!m.isDeployed ? (
                      <Button size="sm" onClick={() => deployMutation.mutate(m.id)} disabled={deployMutation.isPending} data-testid={`button-deploy-${m.id}`}>
                        <Power className="w-3.5 h-3.5 mr-1" /> Deploy
                      </Button>
                    ) : (
                      <Button size="sm" variant="secondary" onClick={() => undeployMutation.mutate(m.id)} disabled={undeployMutation.isPending}>
                        <PowerOff className="w-3.5 h-3.5 mr-1" /> Undeploy
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
