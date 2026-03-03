import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { BarChart3, RefreshCw, Lightbulb } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ScatterChart, Scatter, ZAxis
} from "recharts";

const COLORS = ["hsl(210, 75%, 38%)", "hsl(185, 70%, 35%)", "hsl(25, 75%, 42%)", "hsl(280, 65%, 38%)", "hsl(140, 60%, 35%)"];

export default function MLEDA() {
  const [selectedDataset, setSelectedDataset] = useState<string>("");
  const { data: datasets } = useQuery<any[]>({ queryKey: ["/api/datasets"] });
  const { data: dataset } = useQuery<any>({
    queryKey: ["/api/datasets", selectedDataset],
    enabled: !!selectedDataset,
  });
  const { toast } = useToast();

  const edaMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/datasets/${id}/eda`, { targetColumn: "is_churned" });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/datasets", selectedDataset] });
      toast({ title: "EDA completed" });
    },
  });

  const report = dataset?.edaReport;

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto" data-testid="ml-eda-page">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">Exploratory Data Analysis</h1>
          <p className="text-sm text-muted-foreground mt-1">Discover patterns, correlations, and relationships in your data</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={selectedDataset} onValueChange={setSelectedDataset}>
            <SelectTrigger className="w-56" data-testid="select-dataset-eda">
              <SelectValue placeholder="Select dataset" />
            </SelectTrigger>
            <SelectContent>
              {(datasets || []).map((ds: any) => (
                <SelectItem key={ds.id} value={String(ds.id)}>{ds.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={() => edaMutation.mutate(selectedDataset)} disabled={!selectedDataset || edaMutation.isPending} data-testid="button-run-eda">
            <RefreshCw className={`w-4 h-4 mr-1 ${edaMutation.isPending ? "animate-spin" : ""}`} />
            Run EDA
          </Button>
        </div>
      </div>

      {!report && !selectedDataset && (
        <Card>
          <CardContent className="p-12 text-center">
            <BarChart3 className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold">Select a Dataset</h3>
            <p className="text-sm text-muted-foreground mt-1">Choose a dataset with quality check completed to run EDA</p>
          </CardContent>
        </Card>
      )}

      {report && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Records</p>
                <p className="text-2xl font-bold mt-1">{report.rowCount?.toLocaleString()}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Numeric Features</p>
                <p className="text-2xl font-bold mt-1">{report.numericFeatures}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Categorical Features</p>
                <p className="text-2xl font-bold mt-1">{report.categoricalFeatures}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Target Column</p>
                <p className="text-2xl font-bold mt-1 text-xs">{report.targetColumn}</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Feature Correlations with Target</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={350}>
                  <BarChart data={(report.correlations || []).slice(0, 15)} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis type="number" tick={{ fontSize: 11 }} domain={[-1, 1]} />
                    <YAxis dataKey="feature" type="category" tick={{ fontSize: 9 }} width={120} />
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                    <Bar dataKey="correlation" name="Correlation" radius={[0, 3, 3, 0]} fill="hsl(210, 75%, 38%)" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Feature Distributions</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[350px]">
                  <div className="space-y-3">
                    {(report.distributions || []).map((dist: any) => (
                      <div key={dist.feature} className="p-3 rounded-md bg-muted/30">
                        <p className="text-xs font-semibold mb-2">{dist.feature}</p>
                        <div className="grid grid-cols-3 gap-2 text-xs">
                          <div><span className="text-muted-foreground">Mean:</span> <span className="font-medium">{dist.mean}</span></div>
                          <div><span className="text-muted-foreground">Median:</span> <span className="font-medium">{dist.median}</span></div>
                          <div><span className="text-muted-foreground">Std Dev:</span> <span className="font-medium">{dist.stdDev}</span></div>
                          <div><span className="text-muted-foreground">Min:</span> <span className="font-medium">{dist.min}</span></div>
                          <div><span className="text-muted-foreground">Max:</span> <span className="font-medium">{dist.max}</span></div>
                          <div><span className="text-muted-foreground">Skewness:</span> <span className="font-medium">{dist.skewness}</span></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>

          {report.categoryBreakdowns && report.categoryBreakdowns.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Categorical Feature Distributions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {report.categoryBreakdowns.slice(0, 6).map((cat: any) => (
                    <div key={cat.feature} className="space-y-2">
                      <p className="text-xs font-semibold">{cat.feature}</p>
                      {(cat.categories || []).slice(0, 5).map((c: any) => (
                        <div key={c.category} className="flex items-center justify-between gap-2 text-xs">
                          <span className="truncate max-w-[120px]">{c.category}</span>
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <div className="flex-1 h-1.5 bg-muted rounded-full">
                              <div className="h-1.5 rounded-full bg-primary" style={{ width: `${c.percent}%` }} />
                            </div>
                            <span className="text-muted-foreground shrink-0">{c.percent}%</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-amber-500" />
                Key Insights
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {(report.insights || []).map((insight: string, i: number) => (
                  <div key={i} className="p-3 rounded-md bg-amber-500/5 flex gap-3">
                    <div className="w-5 h-5 rounded-full bg-amber-500/10 flex items-center justify-center text-[10px] font-bold text-amber-600 shrink-0">{i + 1}</div>
                    <p className="text-sm">{insight}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
