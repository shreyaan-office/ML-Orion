import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Cpu, Play, Eye, Check, Trophy } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend
} from "recharts";

const ALGORITHMS = ["Random Forest", "Gradient Boosting", "XGBoost", "Logistic Regression", "Neural Network", "SVM"];
const COLORS = ["hsl(210, 75%, 38%)", "hsl(185, 70%, 35%)", "hsl(25, 75%, 42%)", "hsl(280, 65%, 38%)", "hsl(140, 60%, 35%)", "#6366f1"];

export default function MLModelling() {
  const [selectedDataset, setSelectedDataset] = useState<string>("");
  const [selectedAlgo, setSelectedAlgo] = useState<string>("");
  const { data: datasets } = useQuery<any[]>({ queryKey: ["/api/datasets"] });
  const { data: models, isLoading } = useQuery<any[]>({ queryKey: ["/api/models"] });
  const { toast } = useToast();

  const trainMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/models/train", {
        datasetId: parseInt(selectedDataset),
        algorithm: selectedAlgo,
        name: `${selectedAlgo} Model`,
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/models"] });
      toast({ title: "Model trained successfully" });
    },
  });

  const allModels = models || [];
  const bestModel = allModels.length > 0 ? allModels.reduce((best, m) => (m.auc || 0) > (best.auc || 0) ? m : best, allModels[0]) : null;

  const comparisonData = allModels.map(m => ({
    name: m.algorithm,
    Accuracy: ((m.accuracy || 0) * 100).toFixed(1),
    Precision: ((m.precision || 0) * 100).toFixed(1),
    Recall: ((m.recall || 0) * 100).toFixed(1),
    F1: ((m.f1Score || 0) * 100).toFixed(1),
    AUC: ((m.auc || 0) * 100).toFixed(1),
  }));

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto" data-testid="ml-modelling-page">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">Model Training & Evaluation</h1>
          <p className="text-sm text-muted-foreground mt-1">Train, evaluate, and compare churn prediction models</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={selectedDataset} onValueChange={setSelectedDataset}>
            <SelectTrigger className="w-48" data-testid="select-dataset-model">
              <SelectValue placeholder="Select dataset" />
            </SelectTrigger>
            <SelectContent>
              {(datasets || []).map((ds: any) => (
                <SelectItem key={ds.id} value={String(ds.id)}>{ds.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedAlgo} onValueChange={setSelectedAlgo}>
            <SelectTrigger className="w-48" data-testid="select-algorithm">
              <SelectValue placeholder="Select algorithm" />
            </SelectTrigger>
            <SelectContent>
              {ALGORITHMS.map(algo => (
                <SelectItem key={algo} value={algo}>{algo}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={() => trainMutation.mutate()} disabled={!selectedDataset || !selectedAlgo || trainMutation.isPending} data-testid="button-train-model">
            <Play className="w-4 h-4 mr-1" />
            {trainMutation.isPending ? "Training..." : "Train Model"}
          </Button>
        </div>
      </div>

      {allModels.length === 0 && (
        <Card>
          <CardContent className="p-12 text-center">
            <Cpu className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold">No Models Trained Yet</h3>
            <p className="text-sm text-muted-foreground mt-1">Select a dataset and algorithm to train your first model</p>
            <div className="mt-4 flex flex-wrap gap-2 justify-center">
              {ALGORITHMS.map(algo => (
                <Badge key={algo} variant="outline">{algo}</Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {allModels.length > 0 && (
        <>
          {bestModel && (
            <Card className="bg-primary/5">
              <CardContent className="p-4">
                <div className="flex items-center gap-3 flex-wrap">
                  <Trophy className="w-5 h-5 text-amber-500" />
                  <div>
                    <p className="text-sm font-semibold">Best Model: {bestModel.algorithm}</p>
                    <p className="text-xs text-muted-foreground">
                      AUC: {((bestModel.auc || 0) * 100).toFixed(1)}% | Accuracy: {((bestModel.accuracy || 0) * 100).toFixed(1)}% | F1: {((bestModel.f1Score || 0) * 100).toFixed(1)}%
                    </p>
                  </div>
                  {!bestModel.isDeployed && <Badge variant="secondary" className="ml-auto">Recommended for deployment</Badge>}
                  {bestModel.isDeployed && <Badge className="ml-auto bg-emerald-500/10 text-emerald-600">Deployed</Badge>}
                </div>
              </CardContent>
            </Card>
          )}

          <Tabs defaultValue="comparison" className="space-y-4">
            <TabsList>
              <TabsTrigger value="comparison" data-testid="tab-comparison">Model Comparison</TabsTrigger>
              <TabsTrigger value="details" data-testid="tab-model-details">Model Details</TabsTrigger>
            </TabsList>

            <TabsContent value="comparison" className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-semibold">Performance Comparison</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={350}>
                      <BarChart data={comparisonData}>
                        <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                        <XAxis dataKey="name" tick={{ fontSize: 9 }} />
                        <YAxis tick={{ fontSize: 11 }} domain={[0, 100]} />
                        <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                        <Legend wrapperStyle={{ fontSize: 10 }} />
                        <Bar dataKey="Accuracy" fill={COLORS[0]} radius={[2, 2, 0, 0]} />
                        <Bar dataKey="AUC" fill={COLORS[1]} radius={[2, 2, 0, 0]} />
                        <Bar dataKey="F1" fill={COLORS[2]} radius={[2, 2, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-semibold">Radar Comparison</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={350}>
                      <RadarChart data={["Accuracy", "Precision", "Recall", "F1", "AUC"].map(metric => {
                        const point: any = { metric };
                        allModels.forEach((m, i) => {
                          point[m.algorithm] = ((m[metric.toLowerCase() === "f1" ? "f1Score" : metric.toLowerCase()] || 0) * 100).toFixed(1);
                        });
                        return point;
                      })}>
                        <PolarGrid className="opacity-30" />
                        <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10 }} />
                        <PolarRadiusAxis tick={{ fontSize: 9 }} domain={[0, 100]} />
                        {allModels.slice(0, 4).map((m, i) => (
                          <Radar key={m.id} name={m.algorithm} dataKey={m.algorithm} stroke={COLORS[i]} fill={COLORS[i]} fillOpacity={0.1} />
                        ))}
                        <Legend wrapperStyle={{ fontSize: 10 }} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="details" className="space-y-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-semibold">Trained Models</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">Model</TableHead>
                        <TableHead className="text-xs">Algorithm</TableHead>
                        <TableHead className="text-xs">Accuracy</TableHead>
                        <TableHead className="text-xs">Precision</TableHead>
                        <TableHead className="text-xs">Recall</TableHead>
                        <TableHead className="text-xs">F1 Score</TableHead>
                        <TableHead className="text-xs">AUC</TableHead>
                        <TableHead className="text-xs">Status</TableHead>
                        <TableHead className="text-xs">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {allModels.map((m: any) => (
                        <TableRow key={m.id} data-testid={`row-model-${m.id}`}>
                          <TableCell className="text-xs font-medium">{m.name}</TableCell>
                          <TableCell><Badge variant="outline" className="text-[10px]">{m.algorithm}</Badge></TableCell>
                          <TableCell className="text-xs">{((m.accuracy || 0) * 100).toFixed(1)}%</TableCell>
                          <TableCell className="text-xs">{((m.precision || 0) * 100).toFixed(1)}%</TableCell>
                          <TableCell className="text-xs">{((m.recall || 0) * 100).toFixed(1)}%</TableCell>
                          <TableCell className="text-xs">{((m.f1Score || 0) * 100).toFixed(1)}%</TableCell>
                          <TableCell className="text-xs font-semibold">{((m.auc || 0) * 100).toFixed(1)}%</TableCell>
                          <TableCell>
                            <Badge variant={m.isDeployed ? "default" : "secondary"} className="text-[10px]">
                              {m.isDeployed ? "Deployed" : m.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <ModelDetailDialog model={m} />
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}

function ModelDetailDialog({ model }: { model: any }) {
  const cm = model.confusionMatrix || {};
  const features = model.featureImportance || [];
  const hp = model.hyperparameters || {};

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" data-testid={`button-model-detail-${model.id}`}>
          <Eye className="w-3.5 h-3.5 mr-1" /> Details
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{model.name} - {model.algorithm}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-5 gap-3">
            {[
              { label: "Accuracy", value: ((model.accuracy || 0) * 100).toFixed(1) + "%" },
              { label: "Precision", value: ((model.precision || 0) * 100).toFixed(1) + "%" },
              { label: "Recall", value: ((model.recall || 0) * 100).toFixed(1) + "%" },
              { label: "F1 Score", value: ((model.f1Score || 0) * 100).toFixed(1) + "%" },
              { label: "AUC", value: ((model.auc || 0) * 100).toFixed(1) + "%" },
            ].map(m => (
              <div key={m.label} className="text-center p-2 rounded-md bg-muted/50">
                <p className="text-xs text-muted-foreground">{m.label}</p>
                <p className="text-lg font-bold">{m.value}</p>
              </div>
            ))}
          </div>

          <div>
            <h4 className="text-sm font-semibold mb-2">Confusion Matrix</h4>
            <div className="grid grid-cols-2 gap-2 max-w-xs">
              <div className="p-3 text-center rounded-md bg-emerald-500/10">
                <p className="text-xs text-muted-foreground">True Negative</p>
                <p className="text-lg font-bold">{cm.tn || 0}</p>
              </div>
              <div className="p-3 text-center rounded-md bg-red-500/10">
                <p className="text-xs text-muted-foreground">False Positive</p>
                <p className="text-lg font-bold">{cm.fp || 0}</p>
              </div>
              <div className="p-3 text-center rounded-md bg-amber-500/10">
                <p className="text-xs text-muted-foreground">False Negative</p>
                <p className="text-lg font-bold">{cm.fn || 0}</p>
              </div>
              <div className="p-3 text-center rounded-md bg-emerald-500/10">
                <p className="text-xs text-muted-foreground">True Positive</p>
                <p className="text-lg font-bold">{cm.tp || 0}</p>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold mb-2">Feature Importance</h4>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={features.slice(0, 10)} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="name" type="category" tick={{ fontSize: 9 }} width={120} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Bar dataKey="importance" fill="hsl(210, 75%, 38%)" radius={[0, 3, 3, 0]} name="Importance" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div>
            <h4 className="text-sm font-semibold mb-2">Hyperparameters</h4>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(hp).map(([key, val]) => (
                <div key={key} className="flex items-center justify-between gap-2 p-2 rounded-md bg-muted/30">
                  <span className="text-xs text-muted-foreground">{key}</span>
                  <span className="text-xs font-mono font-medium">{String(val)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
