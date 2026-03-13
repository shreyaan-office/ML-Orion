import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { OrionLayout, KpiCard, StatusBadge } from "@/components/orion-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { FlaskConical, Database, Upload, CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const ALGORITHMS = [
  { value: "Random Forest", label: "Random Forest", desc: "Ensemble of decision trees — robust and interpretable" },
  { value: "Gradient Boosting", label: "Gradient Boosting", desc: "Sequential boosting for high accuracy" },
  { value: "XGBoost", label: "XGBoost", desc: "Optimized gradient boosting — industry standard" },
  { value: "Logistic Regression", label: "Logistic Regression", desc: "Linear baseline — fast and explainable" },
  { value: "Neural Network", label: "Neural Network", desc: "Deep learning for complex non-linear patterns" },
  { value: "SVM", label: "SVM", desc: "Support vector machine — effective in high dimensions" },
];

type ModelType = {
  id: number; name: string; algorithm: string; status: string; accuracy: number;
  precision: number; recall: number; f1Score: number; auc: number; isDeployed: boolean;
  featureImportance: any[]; confusionMatrix: any; hyperparameters: any; trainedAt: string;
};

export default function OrionExperiments() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [source, setSource] = useState<"live" | "dataset">("live");
  const [algorithm, setAlgorithm] = useState("Random Forest");
  const [name, setName] = useState("");
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>("");
  const [progress, setProgress] = useState(0);
  const [isTraining, setIsTraining] = useState(false);
  const [selectedModel, setSelectedModel] = useState<ModelType | null>(null);
  const [showHyperparams, setShowHyperparams] = useState(false);
  const [nEstimators, setNEstimators] = useState(200);
  const [maxDepth, setMaxDepth] = useState(8);
  const [learningRate, setLearningRate] = useState(10);

  const { data: models = [] } = useQuery<ModelType[]>({ queryKey: ["/api/models"] });
  const { data: datasets = [] } = useQuery<any[]>({ queryKey: ["/api/datasets"] });
  const { data: customerDs } = useQuery<any>({ queryKey: ["/api/orion/customer-dataset"] });

  const trainFromDatasetMut = useMutation({
    mutationFn: (body: any) => apiRequest("POST", "/api/models/train", body),
    onSuccess: (m: any) => {
      qc.invalidateQueries({ queryKey: ["/api/models"] });
      qc.invalidateQueries({ queryKey: ["/api/orion/overview"] });
      setSelectedModel(m as any);
      toast({ title: "Training complete!", description: `${m.algorithm} AUC ${(m.auc * 100).toFixed(1)}%` });
    },
    onError: (e: any) => toast({ title: "Training failed", description: e.message, variant: "destructive" }),
  });

  const trainLiveMut = useMutation({
    mutationFn: (body: any) => apiRequest("POST", "/api/models/train-live", body),
    onSuccess: (m: any) => {
      qc.invalidateQueries({ queryKey: ["/api/models"] });
      qc.invalidateQueries({ queryKey: ["/api/orion/overview"] });
      setSelectedModel(m as any);
      toast({ title: "Training complete!", description: `${m.algorithm} AUC ${(m.auc * 100).toFixed(1)}%` });
    },
    onError: (e: any) => toast({ title: "Training failed", description: e.message, variant: "destructive" }),
  });

  const handleTrain = async () => {
    if (!algorithm) return toast({ title: "Select an algorithm", variant: "destructive" });
    if (source === "dataset" && !selectedDatasetId) return toast({ title: "Select a dataset", variant: "destructive" });
    if (source === "dataset") {
      const ds = datasets.find((d: any) => d.id === Number(selectedDatasetId));
      if (!ds?.qualityReport) return toast({ title: "Run quality check on this dataset first (Data Hub)", variant: "destructive" });
    }

    setIsTraining(true); setProgress(0);
    const iv = setInterval(() => setProgress(p => p >= 92 ? (clearInterval(iv), p) : p + Math.random() * 12), 200);
    try {
      const mName = name || `${algorithm} (${source === "live" ? "Live DB" : "Dataset"}) – ${new Date().toLocaleDateString()}`;
      if (source === "live") {
        await trainLiveMut.mutateAsync({ algorithm, name: mName, hyperparameters: { n_estimators: nEstimators, max_depth: maxDepth, learning_rate: learningRate / 100 } });
      } else {
        await trainFromDatasetMut.mutateAsync({ datasetId: Number(selectedDatasetId), algorithm, name: mName });
      }
    } finally {
      clearInterval(iv); setProgress(100);
      setTimeout(() => { setIsTraining(false); setProgress(0); }, 800);
    }
  };

  const trainableDatasets = datasets.filter((d: any) => d.qualityReport);
  const algInfo = ALGORITHMS.find(a => a.value === algorithm);
  const featureData = selectedModel ? ((selectedModel.featureImportance as any[]) || []).slice(0, 10).map(f => ({ feature: f.name.replace(/_/g, " "), importance: parseFloat((f.importance * 100).toFixed(1)) })) : [];
  const comparisonData = (models as ModelType[]).slice(0, 8).map((m) => ({
    name: m.algorithm.split(" ").slice(-1)[0],
    Accuracy: parseFloat(((m.accuracy || 0) * 100).toFixed(1)),
    AUC: parseFloat(((m.auc || 0) * 100).toFixed(1)),
    F1: parseFloat(((m.f1Score || 0) * 100).toFixed(1)),
  }));
  const cm = selectedModel?.confusionMatrix as any;

  return (
    <OrionLayout title="Experiment Lab" subtitle="Train, compare, and validate churn prediction models">
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <div className="border rounded-lg p-4 bg-card">
            <h3 className="text-sm font-semibold mb-4 flex items-center gap-2"><FlaskConical className="w-4 h-4" />New Experiment</h3>
            <div className="space-y-4">
              <div>
                <Label className="text-xs font-medium">Experiment Name</Label>
                <Input className="mt-1 h-8 text-xs" placeholder="e.g. XGBoost v3 Q1 2026" value={name} onChange={e => setName(e.target.value)} data-testid="input-experiment-name" />
              </div>
              <div>
                <Label className="text-xs font-medium">Training Data Source</Label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <button onClick={() => setSource("live")} className={`p-3 rounded-lg border text-left transition-all ${source === "live" ? "border-primary bg-primary/5" : "hover:border-primary/40"}`} data-testid="button-source-live">
                    <Database className="w-4 h-4 mb-1 text-primary" />
                    <div className="text-xs font-medium">Live Customer DB</div>
                    <div className="text-[10px] text-muted-foreground">{customerDs?.rowCount?.toLocaleString() || "500"} records</div>
                  </button>
                  <button onClick={() => setSource("dataset")} className={`p-3 rounded-lg border text-left transition-all ${source === "dataset" ? "border-primary bg-primary/5" : "hover:border-primary/40"}`} data-testid="button-source-dataset">
                    <Upload className="w-4 h-4 mb-1 text-primary" />
                    <div className="text-xs font-medium">Uploaded Dataset</div>
                    <div className="text-[10px] text-muted-foreground">{trainableDatasets.length} ready</div>
                  </button>
                </div>
              </div>
              {source === "live" && customerDs && (
                <div className="bg-muted/40 rounded-lg p-3 text-xs space-y-1">
                  <div className="font-medium">Live Customer Database</div>
                  <div className="text-muted-foreground">{customerDs.rowCount?.toLocaleString()} rows · {customerDs.columnCount} features</div>
                  <div className="text-muted-foreground">Target: <span className="font-mono">is_churned</span> — churn rate {customerDs.targetDistribution?.churnRate}%</div>
                  <div className="text-muted-foreground">Quality score: {customerDs.qualityScore}/100</div>
                  <div className="text-muted-foreground">Avg revenue: ${customerDs.stats?.avgRevenue?.toFixed(0)} · Avg tenure: {customerDs.stats?.avgTenure?.toFixed(0)} mo</div>
                </div>
              )}
              {source === "dataset" && (
                <div>
                  <Label className="text-xs font-medium">Select Dataset</Label>
                  <Select value={selectedDatasetId} onValueChange={setSelectedDatasetId}>
                    <SelectTrigger className="mt-1 h-8 text-xs" data-testid="select-dataset-train"><SelectValue placeholder="Choose dataset…" /></SelectTrigger>
                    <SelectContent>
                      {trainableDatasets.length === 0 && <SelectItem value="_none" disabled>No quality-checked datasets</SelectItem>}
                      {trainableDatasets.map((d: any) => <SelectItem key={d.id} value={String(d.id)}>{d.name} ({d.rowCount?.toLocaleString()} rows)</SelectItem>)}
                    </SelectContent>
                  </Select>
                  {trainableDatasets.length === 0 && <p className="text-xs text-amber-600 mt-1">Upload a dataset in Data Hub and run quality check first.</p>}
                </div>
              )}
              <div>
                <Label className="text-xs font-medium">Algorithm</Label>
                <Select value={algorithm} onValueChange={setAlgorithm}>
                  <SelectTrigger className="mt-1 h-8 text-xs" data-testid="select-algorithm"><SelectValue /></SelectTrigger>
                  <SelectContent>{ALGORITHMS.map(a => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}</SelectContent>
                </Select>
                {algInfo && <p className="text-[10px] text-muted-foreground mt-1">{algInfo.desc}</p>}
              </div>
              <div>
                <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground" onClick={() => setShowHyperparams(!showHyperparams)}>
                  {showHyperparams ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />} Hyperparameters
                </button>
                {showHyperparams && (
                  <div className="mt-3 space-y-3 border rounded-lg p-3 bg-muted/20">
                    <div>
                      <div className="flex justify-between text-xs mb-1"><span>n_estimators</span><span className="font-mono">{nEstimators}</span></div>
                      <Slider value={[nEstimators]} onValueChange={([v]) => setNEstimators(v)} min={50} max={500} step={50} data-testid="slider-n-estimators" />
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1"><span>max_depth</span><span className="font-mono">{maxDepth}</span></div>
                      <Slider value={[maxDepth]} onValueChange={([v]) => setMaxDepth(v)} min={2} max={20} step={1} data-testid="slider-max-depth" />
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1"><span>learning_rate</span><span className="font-mono">{learningRate / 100}</span></div>
                      <Slider value={[learningRate]} onValueChange={([v]) => setLearningRate(v)} min={1} max={50} step={1} data-testid="slider-learning-rate" />
                    </div>
                  </div>
                )}
              </div>
              {isTraining && (
                <div>
                  <div className="flex justify-between text-xs mb-1"><span className="animate-pulse">Training {algorithm}…</span><span>{Math.min(100, Math.round(progress))}%</span></div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden"><div className="h-full bg-primary transition-all duration-300 rounded-full" style={{ width: `${Math.min(100, progress)}%` }} /></div>
                </div>
              )}
              <Button className="w-full" onClick={handleTrain} disabled={isTraining} data-testid="button-train">
                {isTraining ? "Training…" : "Train Model"}
              </Button>
            </div>
          </div>

          {selectedModel && (
            <div className="border rounded-lg p-4 bg-card">
              <h3 className="text-sm font-semibold mb-3">Result: {selectedModel.algorithm}</h3>
              <div className="grid grid-cols-2 gap-2 mb-3">
                {[{ label: "Accuracy", v: selectedModel.accuracy }, { label: "AUC-ROC", v: selectedModel.auc }, { label: "F1 Score", v: selectedModel.f1Score }, { label: "Precision", v: selectedModel.precision }, { label: "Recall", v: selectedModel.recall }].map(m => (
                  <div key={m.label} className="bg-muted/30 rounded p-2 text-center">
                    <div className="text-[10px] text-muted-foreground">{m.label}</div>
                    <div className="text-sm font-bold text-primary">{m.v ? `${(m.v * 100).toFixed(1)}%` : "—"}</div>
                  </div>
                ))}
                <div className="bg-green-50 rounded p-2 text-center border border-green-200">
                  <div className="text-[10px] text-green-700">Status</div>
                  <div className="text-xs font-bold text-green-700">Trained ✓</div>
                </div>
              </div>
              {cm && (
                <div>
                  <div className="text-xs font-medium mb-2">Confusion Matrix (test set)</div>
                  <div className="grid grid-cols-2 gap-1 max-w-[160px]">
                    {[{ label: "TP", value: cm.tp, cls: "bg-green-100 text-green-700" }, { label: "FP", value: cm.fp, cls: "bg-red-100 text-red-700" }, { label: "FN", value: cm.fn, cls: "bg-amber-100 text-amber-700" }, { label: "TN", value: cm.tn, cls: "bg-green-100 text-green-700" }].map(c => (
                      <div key={c.label} className={`rounded p-2 text-center text-xs font-semibold ${c.cls}`}>{c.label}: {c.value}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="lg:col-span-3 space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <KpiCard label="Experiments" value={(models as ModelType[]).length} />
            <KpiCard label="Best AUC" value={(models as ModelType[]).length > 0 ? `${(Math.max(...(models as ModelType[]).map(m => m.auc || 0)) * 100).toFixed(1)}%` : "—"} />
            <KpiCard label="Best Algorithm" value={(models as ModelType[]).length > 0 ? (models as ModelType[]).reduce((b, m) => (m.auc || 0) > (b.auc || 0) ? m : b).algorithm.split(" ")[0] : "—"} />
            <KpiCard label="Deployed" value={(models as ModelType[]).filter(m => m.isDeployed).length} />
          </div>

          <div className="border rounded-lg p-4 bg-card">
            <h3 className="text-sm font-semibold mb-3">Model Comparison</h3>
            {(models as ModelType[]).length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">Train your first model to see comparisons.</p>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={comparisonData} margin={{ left: -10 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis domain={[60, 100]} tick={{ fontSize: 10 }} unit="%" />
                  <Tooltip formatter={(v: any) => `${v}%`} />
                  <Bar dataKey="Accuracy" fill="#3b82f6" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="AUC" fill="#8b5cf6" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="F1" fill="#10b981" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          {featureData.length > 0 && (
            <div className="border rounded-lg p-4 bg-card">
              <h3 className="text-sm font-semibold mb-3">Feature Importance — {selectedModel?.algorithm}</h3>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={featureData} layout="vertical" margin={{ left: 110 }}>
                  <XAxis type="number" tick={{ fontSize: 10 }} unit="%" />
                  <YAxis type="category" dataKey="feature" tick={{ fontSize: 10 }} width={110} />
                  <Tooltip formatter={(v: any) => `${v}%`} />
                  <Bar dataKey="importance" fill="#8b5cf6" radius={[0, 2, 2, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="border rounded-lg bg-card">
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="text-sm font-semibold">All Experiments</h3>
              <Badge variant="outline">{(models as ModelType[]).length} total</Badge>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/50"><tr>{["Model", "Algorithm", "Accuracy", "AUC", "F1", "Precision", "Recall", "Status"].map(h => <th key={h} className="text-left p-3 font-medium text-muted-foreground">{h}</th>)}</tr></thead>
                <tbody>
                  {(models as ModelType[]).length === 0 && <tr><td colSpan={8} className="p-6 text-center text-muted-foreground">No experiments yet. Train your first model above.</td></tr>}
                  {(models as ModelType[]).map(m => (
                    <tr key={m.id} className={`border-t cursor-pointer transition-colors ${selectedModel?.id === m.id ? "bg-primary/5" : "hover:bg-muted/30"}`} onClick={() => setSelectedModel(m)} data-testid={`row-experiment-${m.id}`}>
                      <td className="p-3 font-medium max-w-[160px] truncate" title={m.name}>{m.name}</td>
                      <td className="p-3">{m.algorithm}</td>
                      <td className="p-3">{m.accuracy ? `${(m.accuracy * 100).toFixed(1)}%` : "—"}</td>
                      <td className="p-3 font-semibold text-blue-600">{m.auc ? `${(m.auc * 100).toFixed(1)}%` : "—"}</td>
                      <td className="p-3">{m.f1Score ? `${(m.f1Score * 100).toFixed(1)}%` : "—"}</td>
                      <td className="p-3">{m.precision ? `${(m.precision * 100).toFixed(1)}%` : "—"}</td>
                      <td className="p-3">{m.recall ? `${(m.recall * 100).toFixed(1)}%` : "—"}</td>
                      <td className="p-3"><StatusBadge status={m.isDeployed ? "Production" : m.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </OrionLayout>
  );
}
