import { useQuery, useMutation } from "@tanstack/react-query";
import { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Upload, FileSpreadsheet, Check, AlertCircle, Database } from "lucide-react";

export default function MLUpload() {
  const [dragging, setDragging] = useState(false);
  const { data: datasets, isLoading } = useQuery<any[]>({ queryKey: ["/api/datasets"] });
  const { toast } = useToast();

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("name", file.name.replace(/\.[^/.]+$/, ""));
      const res = await fetch("/api/datasets/upload", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/datasets"] });
      toast({ title: "Dataset uploaded successfully" });
    },
    onError: (e) => {
      toast({ title: "Upload failed", description: e.message, variant: "destructive" });
    },
  });

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith(".csv")) {
      uploadMutation.mutate(file);
    } else {
      toast({ title: "Please upload a CSV file", variant: "destructive" });
    }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadMutation.mutate(file);
  };

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto" data-testid="ml-upload-page">
      <div>
        <h1 className="text-2xl font-bold">Data Upload</h1>
        <p className="text-sm text-muted-foreground mt-1">Upload customer datasets for churn analysis and model training</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardContent className="p-6">
              <div
                className={`border-2 border-dashed rounded-lg p-12 text-center transition-colors ${dragging ? "border-primary bg-primary/5" : "border-muted-foreground/25"}`}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                data-testid="drop-zone"
              >
                <Upload className="w-10 h-10 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-1">Drop your CSV file here</h3>
                <p className="text-sm text-muted-foreground mb-4">or click to browse files</p>
                <input type="file" accept=".csv" onChange={handleFileSelect} className="hidden" id="file-upload" data-testid="input-file-upload" />
                <label htmlFor="file-upload">
                  <Button asChild variant="default" disabled={uploadMutation.isPending}>
                    <span>{uploadMutation.isPending ? "Uploading..." : "Select CSV File"}</span>
                  </Button>
                </label>
              </div>
            </CardContent>
          </Card>

          {datasets && datasets.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Database className="w-4 h-4 text-muted-foreground" />
                  Uploaded Datasets
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-xs">Name</TableHead>
                      <TableHead className="text-xs">File</TableHead>
                      <TableHead className="text-xs">Rows</TableHead>
                      <TableHead className="text-xs">Columns</TableHead>
                      <TableHead className="text-xs">Status</TableHead>
                      <TableHead className="text-xs">Uploaded</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {datasets.map((ds: any) => (
                      <TableRow key={ds.id} data-testid={`row-dataset-${ds.id}`}>
                        <TableCell className="text-xs font-medium">{ds.name}</TableCell>
                        <TableCell className="text-xs font-mono">{ds.fileName}</TableCell>
                        <TableCell className="text-xs">{ds.rowCount?.toLocaleString()}</TableCell>
                        <TableCell className="text-xs">{ds.columnCount}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-[10px]">{ds.status}</Badge>
                        </TableCell>
                        <TableCell className="text-xs">{new Date(ds.uploadedAt).toLocaleDateString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Data Requirements</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                { cat: "Customer Master Data", items: ["Account number", "Tenure", "Service address", "Value tier", "Contract status"] },
                { cat: "Service & Network", items: ["Service type", "Provisioned speed", "Outage events", "Ticket volume"] },
                { cat: "Billing & Revenue", items: ["Monthly charges", "Payment history", "Bill shock events"] },
                { cat: "Historical Churn", items: ["Churn date", "Churn reason", "Churn type"] },
                { cat: "Competitive & Market", items: ["Fiber availability", "Competitor presence"] },
              ].map((cat) => (
                <div key={cat.cat}>
                  <p className="text-xs font-semibold mb-1">{cat.cat}</p>
                  <div className="flex flex-wrap gap-1">
                    {cat.items.map((item) => (
                      <Badge key={item} variant="outline" className="text-[10px]">{item}</Badge>
                    ))}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold">Workflow Steps</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                { step: 1, label: "Upload Data", desc: "CSV file with customer records", active: true },
                { step: 2, label: "Quality Check", desc: "Assess data completeness & integrity" },
                { step: 3, label: "EDA", desc: "Exploratory data analysis" },
                { step: 4, label: "Feature Selection", desc: "Select predictive features" },
                { step: 5, label: "Modelling", desc: "Train & evaluate models" },
                { step: 6, label: "Deploy", desc: "ML/AI Ops management" },
              ].map((s) => (
                <div key={s.step} className={`flex items-center gap-3 p-2 rounded-md ${s.active ? "bg-primary/10" : "bg-muted/30"}`}>
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${s.active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                    {s.step}
                  </div>
                  <div>
                    <p className="text-xs font-medium">{s.label}</p>
                    <p className="text-[10px] text-muted-foreground">{s.desc}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
