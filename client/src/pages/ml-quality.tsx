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
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, AlertTriangle, XCircle, ClipboardCheck, RefreshCw } from "lucide-react";

const SEVERITY_COLORS: Record<string, string> = { high: "destructive", medium: "secondary", low: "outline" };

export default function MLQuality() {
  const [selectedDataset, setSelectedDataset] = useState<string>("");
  const { data: datasets } = useQuery<any[]>({ queryKey: ["/api/datasets"] });
  const { data: dataset } = useQuery<any>({
    queryKey: ["/api/datasets", selectedDataset],
    enabled: !!selectedDataset,
  });
  const { toast } = useToast();

  const qualityMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("POST", `/api/datasets/${id}/quality-check`);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/datasets", selectedDataset] });
      toast({ title: "Quality check completed" });
    },
  });

  const report = dataset?.qualityReport;

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto" data-testid="ml-quality-page">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">Data Quality Assessment</h1>
          <p className="text-sm text-muted-foreground mt-1">Evaluate data completeness, integrity, and readiness for modeling</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={selectedDataset} onValueChange={setSelectedDataset}>
            <SelectTrigger className="w-56" data-testid="select-dataset">
              <SelectValue placeholder="Select dataset" />
            </SelectTrigger>
            <SelectContent>
              {(datasets || []).map((ds: any) => (
                <SelectItem key={ds.id} value={String(ds.id)}>{ds.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={() => qualityMutation.mutate(selectedDataset)} disabled={!selectedDataset || qualityMutation.isPending} data-testid="button-run-quality">
            <RefreshCw className={`w-4 h-4 mr-1 ${qualityMutation.isPending ? "animate-spin" : ""}`} />
            Run Check
          </Button>
        </div>
      </div>

      {!selectedDataset && (
        <Card>
          <CardContent className="p-12 text-center">
            <ClipboardCheck className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold">Select a Dataset</h3>
            <p className="text-sm text-muted-foreground mt-1">Choose an uploaded dataset to perform quality assessment</p>
          </CardContent>
        </Card>
      )}

      {report && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Quality Score</p>
                <p className="text-3xl font-bold mt-2" style={{ color: report.overallScore > 70 ? "#22c55e" : report.overallScore > 40 ? "#f59e0b" : "#ef4444" }}>
                  {report.overallScore}%
                </p>
                <Progress value={report.overallScore} className="h-2 mt-2" />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Total Issues</p>
                <p className="text-3xl font-bold mt-2">{report.totalIssues}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">High Severity</p>
                <p className="text-3xl font-bold mt-2 text-red-500">{report.highSeverity}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 text-center">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">Medium Severity</p>
                <p className="text-3xl font-bold mt-2 text-amber-500">{report.mediumSeverity}</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Quality Issues</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[350px]">
                  <div className="space-y-2">
                    {(report.qualityIssues || []).map((issue: any, i: number) => (
                      <div key={i} className="p-3 rounded-md bg-muted/50 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {issue.severity === "high" ? <XCircle className="w-4 h-4 text-red-500" /> : issue.severity === "medium" ? <AlertTriangle className="w-4 h-4 text-amber-500" /> : <CheckCircle className="w-4 h-4 text-emerald-500" />}
                            <span className="text-sm font-medium">{issue.column}</span>
                          </div>
                          <Badge variant={SEVERITY_COLORS[issue.severity] as any} className="text-[10px]">{issue.severity}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{issue.description}</p>
                        <p className="text-xs text-primary">{issue.recommendation}</p>
                      </div>
                    ))}
                    {(report.qualityIssues || []).length === 0 && (
                      <div className="text-center p-6">
                        <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
                        <p className="text-sm font-medium">No quality issues detected</p>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Fix Recommendations</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {(report.recommendations || []).map((rec: string, i: number) => (
                    <div key={i} className="p-3 rounded-md bg-primary/5 flex gap-3">
                      <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary shrink-0">{i + 1}</div>
                      <p className="text-sm">{rec}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Column-Level Analysis</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[300px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Column</TableHead>
                      <TableHead className="text-xs">Type</TableHead>
                      <TableHead className="text-xs">Issues</TableHead>
                      <TableHead className="text-xs">Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(report.columnReports || []).map((col: any) => (
                      <TableRow key={col.name}>
                        <TableCell className="text-xs font-medium">{col.name}</TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px]">{col.type}</Badge></TableCell>
                        <TableCell className="text-xs">{col.issues?.length || 0}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {col.issues?.map((i: any) => i.type).join(", ") || "Clean"}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
