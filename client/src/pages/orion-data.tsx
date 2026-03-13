import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { OrionLayout, KpiCard, StatusBadge } from "@/components/orion-layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Upload, Database, Wifi, CheckCircle2, AlertTriangle, ChevronRight } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

type Dataset = {
  id: number; name: string; fileName: string; rowCount: number; columnCount: number;
  status: string; uploadedAt: string; qualityReport: any; edaReport: any; featureReport: any; columns: any[];
};

const COLORS = ["#3b82f6", "#8b5cf6", "#10b981", "#f59e0b", "#ef4444", "#06b6d4", "#ec4899"];

const STATUS_STEPS: Record<string, number> = {
  uploaded: 1, quality_checked: 2, eda_complete: 3, features_selected: 4,
};

export default function OrionData() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [analysisTab, setAnalysisTab] = useState("quality");
  const [dbForm, setDbForm] = useState({ host: "", port: "5432", dbname: "", user: "", password: "" });
  const [uploadName, setUploadName] = useState("");
  const [dragOver, setDragOver] = useState(false);

  const { data: datasets = [], isLoading } = useQuery<Dataset[]>({ queryKey: ["/api/datasets"] });
  const selected = datasets.find(d => d.id === selectedId) || datasets[0] || null;

  const uploadMut = useMutation({
    mutationFn: async (file: File) => {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("name", uploadName || file.name.replace(".csv", ""));
      const r = await fetch("/api/datasets/upload", { method: "POST", body: fd });
      if (!r.ok) throw new Error(await r.text());
      return r.json();
    },
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: ["/api/datasets"] });
      setSelectedId(d.id);
      toast({ title: "Dataset uploaded", description: `${d.rowCount.toLocaleString()} rows ingested` });
    },
    onError: (e: any) => toast({ title: "Upload failed", description: e.message, variant: "destructive" }),
  });

  const qualityMut = useMutation({
    mutationFn: (id: number) => apiRequest("POST", `/api/datasets/${id}/quality-check`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["/api/datasets"] }); toast({ title: "Quality check complete" }); },
  });
  const edaMut = useMutation({
    mutationFn: (id: number) => apiRequest("POST", `/api/datasets/${id}/eda`, { targetColumn: "is_churned" }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["/api/datasets"] }); setAnalysisTab("eda"); toast({ title: "EDA complete" }); },
  });
  const featureMut = useMutation({
    mutationFn: (id: number) => apiRequest("POST", `/api/datasets/${id}/feature-selection`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["/api/datasets"] }); setAnalysisTab("features"); toast({ title: "Feature selection complete" }); },
  });

  const handleFileDrop = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    if (!file.name.endsWith(".csv")) { toast({ title: "CSV files only", variant: "destructive" }); return; }
    uploadMut.mutate(file);
  };

  const stepNum = selected ? (STATUS_STEPS[selected.status] || 0) : 0;

  const qualityReport = selected?.qualityReport as any;
  const edaReport = selected?.edaReport as any;
  const featureReport = selected?.featureReport as any;

  const corrData = (edaReport?.correlations || []).slice(0, 10).map((c: any) => ({
    feature: c.feature, value: parseFloat((Math.abs(c.correlation) * 100).toFixed(1)),
    correlation: c.correlation,
  }));

  const featureData = (featureReport?.featureScores || []).slice(0, 12).map((f: any) => ({
    feature: f.feature, importance: parseFloat(f.normalizedScore.toFixed(1)), selected: f.selected,
  }));

  return (
    <OrionLayout title="Data Hub" subtitle="Ingest, profile, and prepare datasets for model training" isLoading={isLoading}>
      <Tabs defaultValue="ingest">
        <TabsList className="mb-4">
          <TabsTrigger value="ingest" data-testid="tab-ingest">Ingest</TabsTrigger>
          <TabsTrigger value="registry" data-testid="tab-registry">Dataset Registry</TabsTrigger>
          <TabsTrigger value="analysis" data-testid="tab-analysis">Quality & Analysis</TabsTrigger>
        </TabsList>

        {/* ── INGEST ── */}
        <TabsContent value="ingest">
          <Tabs defaultValue="file">
            <TabsList className="mb-4">
              <TabsTrigger value="file" data-testid="tab-file-upload"><Upload className="w-3 h-3 mr-1" />File Upload</TabsTrigger>
              <TabsTrigger value="db" data-testid="tab-db-connect"><Database className="w-3 h-3 mr-1" />Database Connect</TabsTrigger>
              <TabsTrigger value="live" data-testid="tab-live-feed"><Wifi className="w-3 h-3 mr-1" />Live Feed</TabsTrigger>
            </TabsList>

            <TabsContent value="file">
              <div className="max-w-xl">
                <div className="mb-3">
                  <Label htmlFor="dataset-name">Dataset Name (optional)</Label>
                  <Input id="dataset-name" className="mt-1" placeholder="e.g. Copper Churn Q1 2026" value={uploadName} onChange={e => setUploadName(e.target.value)} data-testid="input-dataset-name" />
                </div>
                <div
                  className={`border-2 border-dashed rounded-lg p-10 text-center transition-colors cursor-pointer ${dragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}
                  onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={e => { e.preventDefault(); setDragOver(false); handleFileDrop(e.dataTransfer.files); }}
                  onClick={() => fileRef.current?.click()}
                  data-testid="dropzone-upload"
                >
                  <Upload className="w-10 h-10 mx-auto mb-3 text-muted-foreground" />
                  <p className="text-sm font-medium">Drop CSV file here or click to browse</p>
                  <p className="text-xs text-muted-foreground mt-1">Supports CSV up to 50MB. Must include target column (is_churned).</p>
                  <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={e => handleFileDrop(e.target.files)} data-testid="input-file" />
                </div>
                {uploadMut.isPending && (
                  <div className="mt-3 text-sm text-muted-foreground animate-pulse text-center">Parsing and ingesting data…</div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="db">
              <div className="max-w-xl border rounded-lg p-5 bg-card space-y-3">
                <h3 className="text-sm font-semibold flex items-center gap-2"><Database className="w-4 h-4" />Database Connection</h3>
                <p className="text-xs text-muted-foreground">Connect to an external PostgreSQL, MySQL, or Snowflake database to pull training data.</p>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs">Host</Label><Input className="mt-1 h-8 text-xs" placeholder="db.example.com" value={dbForm.host} onChange={e => setDbForm(p => ({ ...p, host: e.target.value }))} data-testid="input-db-host" /></div>
                  <div><Label className="text-xs">Port</Label><Input className="mt-1 h-8 text-xs" value={dbForm.port} onChange={e => setDbForm(p => ({ ...p, port: e.target.value }))} data-testid="input-db-port" /></div>
                  <div><Label className="text-xs">Database</Label><Input className="mt-1 h-8 text-xs" placeholder="churn_db" value={dbForm.dbname} onChange={e => setDbForm(p => ({ ...p, dbname: e.target.value }))} data-testid="input-db-name" /></div>
                  <div><Label className="text-xs">Username</Label><Input className="mt-1 h-8 text-xs" value={dbForm.user} onChange={e => setDbForm(p => ({ ...p, user: e.target.value }))} data-testid="input-db-user" /></div>
                  <div className="col-span-2"><Label className="text-xs">Password</Label><Input type="password" className="mt-1 h-8 text-xs" value={dbForm.password} onChange={e => setDbForm(p => ({ ...p, password: e.target.value }))} data-testid="input-db-password" /></div>
                </div>
                <div className="flex gap-2 pt-1">
                  <Button size="sm" variant="outline" className="text-xs" data-testid="button-test-connection">Test Connection</Button>
                  <Button size="sm" className="text-xs" disabled={!dbForm.host || !dbForm.dbname} data-testid="button-import-db">Import Schema</Button>
                </div>
                <p className="text-xs text-muted-foreground">Note: For live Orion DB training, use the Experiment Lab's "Live Customer DB" option which connects directly to the platform database.</p>
              </div>
            </TabsContent>

            <TabsContent value="live">
              <div className="max-w-xl border rounded-lg p-5 bg-card space-y-3">
                <h3 className="text-sm font-semibold flex items-center gap-2"><Wifi className="w-4 h-4" />Live Data Feed</h3>
                <p className="text-xs text-muted-foreground">Configure a streaming connection for continuous model retraining on fresh data.</p>
                <div className="space-y-3">
                  <div>
                    <Label className="text-xs">Feed Type</Label>
                    <Select defaultValue="kafka">
                      <SelectTrigger className="mt-1 h-8 text-xs" data-testid="select-feed-type"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="kafka">Apache Kafka</SelectItem>
                        <SelectItem value="rest">REST Webhook</SelectItem>
                        <SelectItem value="ws">WebSocket</SelectItem>
                        <SelectItem value="kinesis">AWS Kinesis</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div><Label className="text-xs">Endpoint / Broker URL</Label><Input className="mt-1 h-8 text-xs" placeholder="kafka://broker:9092/churn-events" data-testid="input-feed-url" /></div>
                  <div><Label className="text-xs">Topic / Path</Label><Input className="mt-1 h-8 text-xs" placeholder="churn-events" data-testid="input-feed-topic" /></div>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                    <span className="text-xs text-muted-foreground">Not connected — configure connection above</span>
                  </div>
                  <Button size="sm" className="text-xs" data-testid="button-connect-feed">Connect Feed</Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </TabsContent>

        {/* ── REGISTRY ── */}
        <TabsContent value="registry">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <KpiCard label="Total Datasets" value={datasets.length} />
            <KpiCard label="Ready for Training" value={datasets.filter(d => d.status === "features_selected").length} />
            <KpiCard label="Total Rows" value={datasets.reduce((s, d) => s + d.rowCount, 0).toLocaleString()} />
            <KpiCard label="Quality Checked" value={datasets.filter(d => d.qualityReport).length} />
          </div>
          <div className="border rounded-lg bg-card overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted/50">
                <tr>{["Name", "File", "Rows", "Columns", "Status", "Quality Score", "Uploaded", "Action"].map(h => (
                  <th key={h} className="text-left p-3 font-medium text-muted-foreground">{h}</th>
                ))}</tr>
              </thead>
              <tbody>
                {datasets.length === 0 && (
                  <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">No datasets yet. Upload a CSV in the Ingest tab.</td></tr>
                )}
                {datasets.map(d => (
                  <tr key={d.id} className="border-t hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => setSelectedId(d.id)} data-testid={`row-dataset-${d.id}`}>
                    <td className="p-3 font-medium">{d.name}</td>
                    <td className="p-3 text-muted-foreground">{d.fileName}</td>
                    <td className="p-3">{d.rowCount.toLocaleString()}</td>
                    <td className="p-3">{d.columnCount}</td>
                    <td className="p-3"><StatusBadge status={d.status.replace("_", " ")} /></td>
                    <td className="p-3">{d.qualityReport ? <span className={`font-semibold ${(d.qualityReport as any).overallScore >= 80 ? "text-green-600" : "text-amber-600"}`}>{(d.qualityReport as any).overallScore}/100</span> : <span className="text-muted-foreground">—</span>}</td>
                    <td className="p-3 text-muted-foreground">{new Date(d.uploadedAt).toLocaleDateString()}</td>
                    <td className="p-3"><Button size="sm" variant="outline" className="h-6 text-xs" onClick={e => { e.stopPropagation(); setSelectedId(d.id); }}>Analyze <ChevronRight className="w-3 h-3 ml-1" /></Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>

        {/* ── ANALYSIS ── */}
        <TabsContent value="analysis">
          {datasets.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-10">Upload a dataset first.</p>
          ) : (
            <div>
              <div className="flex items-center gap-3 mb-4">
                <Label className="text-xs font-medium whitespace-nowrap">Dataset:</Label>
                <Select value={String(selected?.id || "")} onValueChange={v => setSelectedId(Number(v))}>
                  <SelectTrigger className="h-8 text-xs w-72" data-testid="select-dataset">
                    <SelectValue placeholder="Select dataset" />
                  </SelectTrigger>
                  <SelectContent>
                    {datasets.map(d => <SelectItem key={d.id} value={String(d.id)}>{d.name} ({d.rowCount.toLocaleString()} rows)</SelectItem>)}
                  </SelectContent>
                </Select>
                {selected && (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    {[{ label: "Uploaded", done: stepNum >= 1 }, { label: "Quality", done: stepNum >= 2 }, { label: "EDA", done: stepNum >= 3 }, { label: "Features", done: stepNum >= 4 }].map((s, i) => (
                      <span key={s.label} className="flex items-center gap-1">
                        {i > 0 && <ChevronRight className="w-3 h-3" />}
                        <span className={s.done ? "text-green-600 font-medium" : "text-muted-foreground"}>
                          {s.done && <CheckCircle2 className="w-3 h-3 inline mr-0.5" />}{s.label}
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {selected && (
                <Tabs value={analysisTab} onValueChange={setAnalysisTab}>
                  <TabsList className="mb-4">
                    <TabsTrigger value="quality">Quality Check</TabsTrigger>
                    <TabsTrigger value="eda">Exploratory Analysis</TabsTrigger>
                    <TabsTrigger value="features">Feature Selection</TabsTrigger>
                    <TabsTrigger value="preview">Data Preview</TabsTrigger>
                  </TabsList>

                  <TabsContent value="quality">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                      <KpiCard label="Rows" value={selected.rowCount.toLocaleString()} />
                      <KpiCard label="Columns" value={selected.columnCount} />
                      <KpiCard label="Quality Score" value={qualityReport ? `${qualityReport.overallScore}/100` : "Run check"} />
                      <KpiCard label="Issues Found" value={qualityReport ? qualityReport.totalIssues : "—"} />
                    </div>
                    {!qualityReport ? (
                      <div className="text-center py-8">
                        <p className="text-sm text-muted-foreground mb-4">Run quality analysis to detect missing values, outliers, and data issues.</p>
                        <Button onClick={() => qualityMut.mutate(selected.id)} disabled={qualityMut.isPending} data-testid="button-run-quality">
                          {qualityMut.isPending ? "Analyzing…" : "Run Quality Check"}
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div className="flex gap-2 mb-4">
                          {[{ label: "High", count: qualityReport.highSeverity, cls: "bg-red-100 text-red-700" }, { label: "Medium", count: qualityReport.mediumSeverity, cls: "bg-amber-100 text-amber-700" }, { label: "Low", count: qualityReport.lowSeverity, cls: "bg-blue-100 text-blue-700" }].map(s => (
                            <Badge key={s.label} className={s.cls}>{s.label}: {s.count}</Badge>
                          ))}
                        </div>
                        {qualityReport.qualityIssues?.length > 0 ? (
                          <div className="border rounded-lg overflow-x-auto">
                            <table className="w-full text-xs">
                              <thead className="bg-muted/50"><tr>{["Column", "Issue", "Severity", "Recommendation"].map(h => <th key={h} className="text-left p-3 font-medium text-muted-foreground">{h}</th>)}</tr></thead>
                              <tbody>
                                {qualityReport.qualityIssues.map((issue: any, i: number) => (
                                  <tr key={i} className="border-t">
                                    <td className="p-3 font-mono">{issue.column}</td>
                                    <td className="p-3">{issue.description}</td>
                                    <td className="p-3"><Badge className={issue.severity === "high" ? "bg-red-100 text-red-700" : issue.severity === "medium" ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"}>{issue.severity}</Badge></td>
                                    <td className="p-3 text-muted-foreground">{issue.recommendation}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-green-600 text-sm"><CheckCircle2 className="w-4 h-4" /> No quality issues detected — data looks good!</div>
                        )}
                        <div className="flex gap-2 mt-4">
                          <Button size="sm" onClick={() => edaMut.mutate(selected.id)} disabled={edaMut.isPending} data-testid="button-run-eda">
                            {edaMut.isPending ? "Running EDA…" : "Proceed to EDA →"}
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => qualityMut.mutate(selected.id)} disabled={qualityMut.isPending}>Re-run</Button>
                        </div>
                      </>
                    )}
                  </TabsContent>

                  <TabsContent value="eda">
                    {!edaReport ? (
                      <div className="text-center py-8">
                        <p className="text-sm text-muted-foreground mb-4">Run quality check first, then proceed to EDA.</p>
                        <Button onClick={() => edaMut.mutate(selected.id)} disabled={edaMut.isPending || !qualityReport} data-testid="button-run-eda-direct">
                          {edaMut.isPending ? "Running EDA…" : qualityReport ? "Run Exploratory Analysis" : "Run Quality Check First"}
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                          <KpiCard label="Target Column" value={edaReport.targetColumn} />
                          <KpiCard label="Numeric Features" value={edaReport.numericFeatures} />
                          <KpiCard label="Categorical Features" value={edaReport.categoricalFeatures} />
                          <KpiCard label="Top Correlations" value={edaReport.correlations?.length || 0} />
                        </div>
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
                          <div className="border rounded-lg p-4 bg-card">
                            <h3 className="text-sm font-semibold mb-3">Feature Correlations with Target</h3>
                            <ResponsiveContainer width="100%" height={220}>
                              <BarChart data={corrData} layout="vertical" margin={{ left: 80 }}>
                                <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10 }} unit="%" />
                                <YAxis type="category" dataKey="feature" tick={{ fontSize: 10 }} width={80} />
                                <Tooltip formatter={(v: any) => `${v}%`} />
                                <Bar dataKey="value" name="Correlation %" radius={[0, 2, 2, 0]}>
                                  {corrData.map((c: any, i: number) => <Cell key={i} fill={c.correlation > 0 ? "#3b82f6" : "#ef4444"} />)}
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                          <div className="border rounded-lg p-4 bg-card">
                            <h3 className="text-sm font-semibold mb-3">Key Insights</h3>
                            <ul className="space-y-2">
                              {(edaReport.insights || []).map((insight: string, i: number) => (
                                <li key={i} className="flex items-start gap-2 text-xs">
                                  <span className="text-blue-500 mt-0.5">•</span>
                                  <span className="text-muted-foreground">{insight}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                        <Button size="sm" onClick={() => featureMut.mutate(selected.id)} disabled={featureMut.isPending} data-testid="button-run-features">
                          {featureMut.isPending ? "Selecting features…" : "Proceed to Feature Selection →"}
                        </Button>
                      </>
                    )}
                  </TabsContent>

                  <TabsContent value="features">
                    {!featureReport ? (
                      <div className="text-center py-8">
                        <p className="text-sm text-muted-foreground mb-4">Run EDA first, then select features for training.</p>
                        <Button onClick={() => featureMut.mutate(selected.id)} disabled={featureMut.isPending || !edaReport} data-testid="button-run-features-direct">
                          {featureMut.isPending ? "Selecting…" : edaReport ? "Run Feature Selection" : "Run EDA First"}
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                          <KpiCard label="Total Features" value={featureReport.totalFeatures} />
                          <KpiCard label="Selected" value={featureReport.selectedFeatures} />
                          <KpiCard label="Excluded" value={featureReport.totalFeatures - featureReport.selectedFeatures} />
                          <KpiCard label="Ready to Train" value="Yes" />
                        </div>
                        <div className="border rounded-lg p-4 bg-card mb-4">
                          <h3 className="text-sm font-semibold mb-3">Feature Importance Scores</h3>
                          <ResponsiveContainer width="100%" height={250}>
                            <BarChart data={featureData} layout="vertical" margin={{ left: 110 }}>
                              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10 }} unit="" />
                              <YAxis type="category" dataKey="feature" tick={{ fontSize: 10 }} width={110} />
                              <Tooltip />
                              <Bar dataKey="importance" name="Importance Score" radius={[0, 2, 2, 0]}>
                                {featureData.map((f: any, i: number) => <Cell key={i} fill={f.selected ? COLORS[i % COLORS.length] : "#9ca3af"} />)}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                        <div className="border rounded-lg overflow-x-auto">
                          <table className="w-full text-xs">
                            <thead className="bg-muted/50"><tr>{["Feature", "Type", "Score", "Selected", "Reason"].map(h => <th key={h} className="text-left p-3 font-medium text-muted-foreground">{h}</th>)}</tr></thead>
                            <tbody>
                              {(featureReport.featureScores || []).map((f: any, i: number) => (
                                <tr key={i} className="border-t">
                                  <td className="p-3 font-mono">{f.feature}</td>
                                  <td className="p-3 text-muted-foreground">{f.type}</td>
                                  <td className="p-3 font-semibold">{f.normalizedScore?.toFixed(1)}</td>
                                  <td className="p-3">{f.selected ? <Badge className="bg-green-100 text-green-700">Selected</Badge> : <Badge variant="outline">Excluded</Badge>}</td>
                                  <td className="p-3 text-muted-foreground">{f.reason}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <p className="text-xs text-muted-foreground mt-3 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-green-500" />
                          Dataset is ready for training. Go to the Experiment Lab to train a model.
                        </p>
                      </>
                    )}
                  </TabsContent>

                  <TabsContent value="preview">
                    <div className="border rounded-lg overflow-x-auto">
                      {(() => {
                        const cols = (selected.columns as any[] || []);
                        const preview = (selected as any).dataPreview?.preview || [];
                        return (
                          <table className="w-full text-xs">
                            <thead className="bg-muted/50"><tr>{cols.map((c: any) => <th key={c.name} className="text-left p-2 font-medium text-muted-foreground whitespace-nowrap">{c.name}</th>)}</tr></thead>
                            <tbody>
                              {preview.length === 0 ? (
                                <tr><td colSpan={cols.length} className="p-4 text-center text-muted-foreground">Preview not available for this dataset type.</td></tr>
                              ) : preview.slice(0, 10).map((row: any, i: number) => (
                                <tr key={i} className="border-t hover:bg-muted/20">
                                  {cols.map((c: any) => <td key={c.name} className="p-2 whitespace-nowrap">{String(row[c.name] ?? "—").substring(0, 30)}</td>)}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        );
                      })()}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">Showing first 10 rows. Full dataset: {selected.rowCount.toLocaleString()} rows × {selected.columnCount} columns.</p>
                  </TabsContent>
                </Tabs>
              )}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </OrionLayout>
  );
}
