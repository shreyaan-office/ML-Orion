import { useQuery } from "@tanstack/react-query";
import { OrionLayout, KpiCard, StatusBadge } from "@/components/orion-layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";

type GovData = {
  registry: any[];
  auditLog: any[];
  summary: { totalModels: number; deployed: number; datasets: number; totalPredictions: number; compliant: number };
};

export default function OrionGovernance() {
  const { data, isLoading } = useQuery<GovData>({ queryKey: ["/api/orion/governance"] });
  const { data: datasets = [] } = useQuery<any[]>({ queryKey: ["/api/datasets"] });

  const summary = data?.summary || { totalModels: 0, deployed: 0, datasets: 0, totalPredictions: 0, compliant: 0 };
  const registry = data?.registry || [];
  const auditLog = data?.auditLog || [];

  const complianceIcon = (v: boolean) => v
    ? <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
    : <XCircle className="w-3.5 h-3.5 text-red-400" />;

  const auditTypeColor: Record<string, string> = {
    model_trained: "bg-blue-100 text-blue-700",
    model_deployed: "bg-green-100 text-green-700",
    dataset_ingested: "bg-purple-100 text-purple-700",
    prediction_run: "bg-amber-100 text-amber-700",
  };

  return (
    <OrionLayout title="Governance & Audit" subtitle="Model registry, compliance tracking, and full audit trail" isLoading={isLoading}>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        <KpiCard label="Total Models" value={summary.totalModels} />
        <KpiCard label="Deployed" value={summary.deployed} />
        <KpiCard label="Datasets" value={summary.datasets} />
        <KpiCard label="Total Predictions" value={summary.totalPredictions.toLocaleString()} />
        <KpiCard label="Fully Compliant" value={`${summary.compliant}/${summary.totalModels}`} />
      </div>

      <Tabs defaultValue="registry">
        <TabsList className="mb-4">
          <TabsTrigger value="registry" data-testid="tab-registry">Model Registry</TabsTrigger>
          <TabsTrigger value="audit" data-testid="tab-audit">Audit Log</TabsTrigger>
          <TabsTrigger value="lineage" data-testid="tab-lineage">Data Lineage</TabsTrigger>
          <TabsTrigger value="compliance" data-testid="tab-compliance">Compliance</TabsTrigger>
        </TabsList>

        <TabsContent value="registry">
          <div className="border rounded-lg bg-card overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-muted/50">
                <tr>{["Model Name", "Algorithm", "Status", "AUC", "Accuracy", "Training Data", "Rows", "Predictions", "Trained At", "Deployed At"].map(h => <th key={h} className="text-left p-3 font-medium text-muted-foreground whitespace-nowrap">{h}</th>)}</tr>
              </thead>
              <tbody>
                {registry.length === 0 && <tr><td colSpan={10} className="p-8 text-center text-muted-foreground">No models in registry. Train your first model in Experiment Lab.</td></tr>}
                {registry.map((m: any) => (
                  <tr key={m.id} className="border-t hover:bg-muted/20" data-testid={`row-governance-${m.id}`}>
                    <td className="p-3 font-medium max-w-[180px] truncate" title={m.name}>{m.name}</td>
                    <td className="p-3">{m.algorithm}</td>
                    <td className="p-3"><StatusBadge status={m.isDeployed ? "Production" : m.status} /></td>
                    <td className="p-3 font-semibold text-blue-600">{m.auc ? `${(m.auc * 100).toFixed(1)}%` : "—"}</td>
                    <td className="p-3">{m.accuracy ? `${(m.accuracy * 100).toFixed(1)}%` : "—"}</td>
                    <td className="p-3 max-w-[140px] truncate text-muted-foreground" title={m.datasetName}>{m.datasetName}</td>
                    <td className="p-3">{m.datasetRows?.toLocaleString() || "—"}</td>
                    <td className="p-3">{m.predictionCount.toLocaleString()}</td>
                    <td className="p-3 text-muted-foreground whitespace-nowrap">{m.trainedAt ? new Date(m.trainedAt).toLocaleDateString() : "—"}</td>
                    <td className="p-3 text-muted-foreground whitespace-nowrap">{m.deployedAt ? new Date(m.deployedAt).toLocaleDateString() : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="audit">
          <div className="border rounded-lg bg-card">
            <div className="p-4 border-b">
              <h3 className="text-sm font-semibold">Audit Trail</h3>
              <p className="text-xs text-muted-foreground mt-1">Chronological record of all model and dataset operations</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted/50"><tr>{["Timestamp", "Event Type", "Entity", "Detail", "Status"].map(h => <th key={h} className="text-left p-3 font-medium text-muted-foreground">{h}</th>)}</tr></thead>
                <tbody>
                  {auditLog.length === 0 && <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">No audit events yet.</td></tr>}
                  {auditLog.map((entry: any, i: number) => (
                    <tr key={i} className="border-t hover:bg-muted/20" data-testid={`row-audit-${i}`}>
                      <td className="p-3 font-mono text-muted-foreground whitespace-nowrap">
                        {entry.timestamp ? new Date(entry.timestamp).toLocaleString() : "—"}
                      </td>
                      <td className="p-3">
                        <Badge className={auditTypeColor[entry.type] || "bg-muted text-muted-foreground"}>
                          {entry.type?.replace(/_/g, " ")}
                        </Badge>
                      </td>
                      <td className="p-3 font-medium max-w-[160px] truncate" title={entry.entity}>{entry.entity}</td>
                      <td className="p-3 text-muted-foreground max-w-[300px] truncate" title={entry.detail}>{entry.detail}</td>
                      <td className="p-3">
                        <span className={`flex items-center gap-1 ${entry.status === "success" ? "text-green-600" : "text-red-500"}`}>
                          {entry.status === "success" ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                          {entry.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="lineage">
          <div className="space-y-4">
            {(datasets as any[]).length === 0 && registry.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-10">No data lineage yet. Upload datasets and train models to see lineage.</p>
            ) : null}
            {(datasets as any[]).map((ds: any) => {
              const modelsFromDs = registry.filter(m => m.datasetName === ds.name || String(m.id).includes(String(ds.id)));
              return (
                <div key={ds.id} className="border rounded-lg p-4 bg-card">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-2 h-2 rounded-full bg-purple-500" />
                    <span className="text-sm font-semibold">Dataset: {ds.name}</span>
                    <Badge variant="outline" className="text-xs">{ds.rowCount?.toLocaleString()} rows · {ds.columnCount} cols</Badge>
                    <StatusBadge status={ds.status?.replace(/_/g, " ")} />
                  </div>
                  <div className="ml-4 border-l-2 border-purple-200 pl-4">
                    {ds.qualityReport && <div className="text-xs text-muted-foreground mb-1">✓ Quality Score: {ds.qualityReport.overallScore}/100 · {ds.qualityReport.totalIssues} issues</div>}
                    {ds.edaReport && <div className="text-xs text-muted-foreground mb-1">✓ EDA: {ds.edaReport.numericFeatures} numeric, {ds.edaReport.categoricalFeatures} categorical features analyzed</div>}
                    {ds.featureReport && <div className="text-xs text-muted-foreground mb-1">✓ Features: {ds.featureReport.selectedFeatures}/{ds.featureReport.totalFeatures} selected for training</div>}
                    {modelsFromDs.length > 0 && (
                      <div className="mt-2">
                        <div className="text-xs font-medium text-muted-foreground mb-1">Models trained from this dataset:</div>
                        {modelsFromDs.map((m: any) => (
                          <div key={m.id} className="flex items-center gap-2 text-xs mb-1 ml-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                            <span>{m.name}</span>
                            <Badge variant="outline">{m.algorithm}</Badge>
                            {m.isDeployed && <Badge className="bg-green-100 text-green-700 text-[10px]">Production</Badge>}
                            {m.predictionCount > 0 && <span className="text-muted-foreground">→ {m.predictionCount} predictions</span>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {registry.filter(m => !(datasets as any[]).some((d: any) => m.datasetName === d.name)).map((m: any) => (
              <div key={m.id} className="border rounded-lg p-4 bg-card">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-2 h-2 rounded-full bg-blue-500" />
                  <span className="text-sm font-semibold">Model: {m.name}</span>
                  <StatusBadge status={m.isDeployed ? "Production" : m.status} />
                </div>
                <div className="ml-4 text-xs text-muted-foreground">
                  <div>Training data: {m.datasetName} ({m.datasetRows?.toLocaleString()} rows)</div>
                  <div>Metrics: AUC {m.auc ? `${(m.auc * 100).toFixed(1)}%` : "—"} · Accuracy {m.accuracy ? `${(m.accuracy * 100).toFixed(1)}%` : "—"}</div>
                  <div>Predictions generated: {m.predictionCount}</div>
                </div>
              </div>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="compliance">
          <div className="border rounded-lg bg-card overflow-x-auto">
            <div className="p-4 border-b">
              <h3 className="text-sm font-semibold">Model Compliance Checklist</h3>
              <p className="text-xs text-muted-foreground mt-1">All models must pass these checks before production deployment</p>
            </div>
            <table className="w-full text-xs">
              <thead className="bg-muted/50">
                <tr>{["Model", "Algorithm", "Data Lineage", "Metrics Recorded", "Features Documented", "Hyperparams Logged", "Overall"].map(h => <th key={h} className="text-left p-3 font-medium text-muted-foreground">{h}</th>)}</tr>
              </thead>
              <tbody>
                {registry.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">No models to assess.</td></tr>}
                {registry.map((m: any) => {
                  const checks = m.complianceChecks || {};
                  const allPass = Object.values(checks).every(Boolean);
                  return (
                    <tr key={m.id} className="border-t">
                      <td className="p-3 font-medium max-w-[180px] truncate" title={m.name}>{m.name}</td>
                      <td className="p-3">{m.algorithm}</td>
                      <td className="p-3">{complianceIcon(checks.dataLineage)}</td>
                      <td className="p-3">{complianceIcon(checks.metricsRecorded)}</td>
                      <td className="p-3">{complianceIcon(checks.featureDocumented)}</td>
                      <td className="p-3">{complianceIcon(checks.hyperparamsLogged)}</td>
                      <td className="p-3">
                        {allPass
                          ? <Badge className="bg-green-100 text-green-700">Compliant</Badge>
                          : <Badge className="bg-amber-100 text-amber-700">Partial</Badge>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-4 border rounded-lg p-4 bg-card">
            <h3 className="text-sm font-semibold mb-2">Compliance Standards</h3>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li className="flex items-start gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-green-500 mt-0.5 shrink-0" />All models must have traceable training data with documented row counts and schema</li>
              <li className="flex items-start gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-green-500 mt-0.5 shrink-0" />Performance metrics (accuracy, AUC, F1, precision, recall) must be recorded at training time</li>
              <li className="flex items-start gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-green-500 mt-0.5 shrink-0" />Feature importance scores must be computed and stored for model interpretability</li>
              <li className="flex items-start gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-green-500 mt-0.5 shrink-0" />Hyperparameter configurations must be logged to enable reproducibility</li>
              <li className="flex items-start gap-2"><AlertTriangle className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" />Models with AUC below 0.75 require approval before production deployment</li>
            </ul>
          </div>
        </TabsContent>
      </Tabs>
    </OrionLayout>
  );
}
