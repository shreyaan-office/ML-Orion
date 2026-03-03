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
import { Switch } from "@/components/ui/switch";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { GitBranch, RefreshCw, Sparkles, Check, X } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";

export default function MLFeatures() {
  const [selectedDataset, setSelectedDataset] = useState<string>("");
  const { data: datasets } = useQuery<any[]>({ queryKey: ["/api/datasets"] });
  const { data: dataset } = useQuery<any>({
    queryKey: ["/api/datasets", selectedDataset],
    enabled: !!selectedDataset,
  });
  const { toast } = useToast();

  const featureMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/datasets/${id}/feature-selection`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/datasets", selectedDataset] });
      toast({ title: "Feature selection completed" });
    },
  });

  const report = dataset?.featureReport;

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto" data-testid="ml-features-page">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">Feature Selection</h1>
          <p className="text-sm text-muted-foreground mt-1">Identify most predictive features and recommended engineering transformations</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={selectedDataset} onValueChange={setSelectedDataset}>
            <SelectTrigger className="w-56" data-testid="select-dataset-features">
              <SelectValue placeholder="Select dataset" />
            </SelectTrigger>
            <SelectContent>
              {(datasets || []).map((ds: any) => (
                <SelectItem key={ds.id} value={String(ds.id)}>{ds.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={() => featureMutation.mutate(selectedDataset)} disabled={!selectedDataset || featureMutation.isPending} data-testid="button-run-features">
            <RefreshCw className={`w-4 h-4 mr-1 ${featureMutation.isPending ? "animate-spin" : ""}`} />
            Analyze Features
          </Button>
        </div>
      </div>

      {!report && (
        <Card>
          <CardContent className="p-12 text-center">
            <GitBranch className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold">Select a Dataset</h3>
            <p className="text-sm text-muted-foreground mt-1">Choose a dataset with EDA completed to analyze features</p>
          </CardContent>
        </Card>
      )}

      {report && (
        <>
          <div className="grid grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Features</p>
                <p className="text-2xl font-bold mt-1">{report.totalFeatures}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Selected Features</p>
                <p className="text-2xl font-bold mt-1 text-emerald-500">{report.selectedFeatures}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Dropped Features</p>
                <p className="text-2xl font-bold mt-1 text-muted-foreground">{report.totalFeatures - report.selectedFeatures}</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Feature Importance Ranking</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={(report.featureScores || []).slice(0, 15)} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis type="number" tick={{ fontSize: 11 }} domain={[0, 100]} />
                    <YAxis dataKey="feature" type="category" tick={{ fontSize: 9 }} width={120} />
                    <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                    <Bar dataKey="importance" name="Importance Score" radius={[0, 3, 3, 0]} fill="hsl(210, 75%, 38%)" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Feature Details</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[400px]">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">Feature</TableHead>
                        <TableHead className="text-xs">Type</TableHead>
                        <TableHead className="text-xs">Score</TableHead>
                        <TableHead className="text-xs">Selected</TableHead>
                        <TableHead className="text-xs">Reason</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(report.featureScores || []).map((f: any) => (
                        <TableRow key={f.feature}>
                          <TableCell className="text-xs font-medium">{f.feature}</TableCell>
                          <TableCell><Badge variant="outline" className="text-[10px]">{f.type}</Badge></TableCell>
                          <TableCell className="text-xs">
                            <div className="flex items-center gap-2">
                              <Progress value={f.importance} className="h-1.5 w-12" />
                              <span>{f.importance}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            {f.selected ? <Check className="w-4 h-4 text-emerald-500" /> : <X className="w-4 h-4 text-muted-foreground" />}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">{f.reason}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-500" />
                Recommended Feature Engineering
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {(report.engineeringRecommendations || []).map((rec: any) => (
                  <div key={rec.name} className="p-3 rounded-md bg-muted/50 space-y-1">
                    <p className="text-sm font-semibold">{rec.name}</p>
                    <p className="text-xs font-mono text-primary">{rec.formula}</p>
                    <p className="text-xs text-muted-foreground">{rec.rationale}</p>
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
