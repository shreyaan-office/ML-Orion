import { OrionLayout, KpiCard, StatusBadge } from "@/components/orion-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery } from "@tanstack/react-query";
import { Upload, Database, Wifi, CheckCircle2, FileText, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useState, useRef } from "react";
import { useToast } from "@/hooks/use-toast";

export default function OrionOnboarding() {
  const { data, isLoading } = useQuery<any>({ queryKey: ["/api/orion/onboarding"] });
  const [dragOver, setDragOver] = useState(false);
  const [uploaded, setUploaded] = useState<any>(null);
  const [dbHost, setDbHost] = useState(""); const [dbName, setDbName] = useState(""); const [dbUser, setDbUser] = useState("");
  const [apiEndpoint, setApiEndpoint] = useState(""); const [apiKey, setApiKey] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  function handleFile(file: File) {
    setUploaded({ name: file.name, size: `${(file.size / 1024).toFixed(1)} KB`, type: file.type });
    toast({ title: "File received", description: `${file.name} ready for processing` });
  }

  return (
    <OrionLayout page="Data Onboarding" pageNumber={3}>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-4 gap-4">
          {isLoading ? Array(4).fill(0).map((_, i) => <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />) : <>
            <KpiCard label="Recent Uploads" value={data?.recentUploads?.length ?? 0} />
            <KpiCard label="DB Connections" value={data?.databaseConnections?.length ?? 0} color="blue" sub={`${data?.databaseConnections?.filter((d: any) => d.status === "Connected").length ?? 0} connected`} />
            <KpiCard label="Live Streams" value={data?.liveConnections?.length ?? 0} color="green" sub="Active feeds" />
            <KpiCard label="Errors" value={data?.databaseConnections?.filter((d: any) => d.status === "Error").length ?? 0} color="red" />
          </>}
        </div>

        <Tabs defaultValue="upload">
          <TabsList className="h-8">
            <TabsTrigger value="upload" className="text-xs gap-1.5 data-testid-upload" data-testid="tab-upload"><Upload className="w-3 h-3" />File Upload</TabsTrigger>
            <TabsTrigger value="database" className="text-xs gap-1.5" data-testid="tab-database"><Database className="w-3 h-3" />Database Import</TabsTrigger>
            <TabsTrigger value="live" className="text-xs gap-1.5" data-testid="tab-live"><Wifi className="w-3 h-3" />Live Connection</TabsTrigger>
          </TabsList>

          {/* ── FILE UPLOAD ── */}
          <TabsContent value="upload" className="mt-4 space-y-4">
            <div
              onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              className={`border-2 border-dashed rounded-xl p-12 text-center transition-colors ${dragOver ? "border-primary bg-primary/5" : "border-muted-foreground/30"}`}
              data-testid="dropzone-upload"
            >
              <Upload className="w-8 h-8 mx-auto mb-3 text-muted-foreground" />
              <p className="text-sm font-medium mb-1">Drop your CSV or Parquet file here</p>
              <p className="text-xs text-muted-foreground mb-4">Supports .csv, .parquet, .xlsx — max 500 MB</p>
              <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} data-testid="button-browse-file">Browse Files</Button>
              <input ref={fileRef} type="file" className="hidden" accept=".csv,.parquet,.xlsx" onChange={e => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }} />
            </div>
            {uploaded && (
              <div className="border rounded-lg p-4 flex items-center gap-3 bg-emerald-50 dark:bg-emerald-950/30">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                <div className="flex-1"><p className="text-sm font-medium">{uploaded.name}</p><p className="text-xs text-muted-foreground">{uploaded.size}</p></div>
                <Button size="sm" className="text-xs h-7" data-testid="button-process-upload">Process File</Button>
              </div>
            )}
            <div className="border rounded-lg overflow-hidden">
              <div className="px-4 py-2 border-b bg-muted/30 text-xs font-medium">Recent Uploads</div>
              <div className="overflow-auto max-h-[260px]">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-muted/80">
                    <tr>{["Name", "Rows", "Cols", "Size", "Uploaded At", "Status", "Mode"].map(h => <th key={h} className="text-left px-4 py-2 font-medium text-muted-foreground">{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {(data?.recentUploads ?? []).map((u: any) => (
                      <tr key={u.id} className="border-t hover:bg-muted/20" data-testid={`row-upload-${u.id}`}>
                        <td className="px-4 py-2.5 font-medium flex items-center gap-1.5"><FileText className="w-3 h-3 text-muted-foreground" />{u.name}</td>
                        <td className="px-4 py-2.5 font-mono">{u.rows?.toLocaleString()}</td>
                        <td className="px-4 py-2.5 font-mono">{u.cols}</td>
                        <td className="px-4 py-2.5">{u.size}</td>
                        <td className="px-4 py-2.5 text-muted-foreground whitespace-nowrap">{u.uploadedAt}</td>
                        <td className="px-4 py-2.5"><StatusBadge status={u.status} /></td>
                        <td className="px-4 py-2.5 text-muted-foreground">{u.mode}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>

          {/* ── DATABASE IMPORT ── */}
          <TabsContent value="database" className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-6">
              <div className="border rounded-lg p-5 space-y-4">
                <h3 className="text-sm font-semibold">New Database Connection</h3>
                <div className="space-y-3">
                  <div className="space-y-1"><Label className="text-xs">Host / Connection String</Label><Input value={dbHost} onChange={e => setDbHost(e.target.value)} placeholder="db-prod.internal:5432" className="h-8 text-xs" data-testid="input-db-host" /></div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1"><Label className="text-xs">Database</Label><Input value={dbName} onChange={e => setDbName(e.target.value)} placeholder="customers" className="h-8 text-xs" data-testid="input-db-name" /></div>
                    <div className="space-y-1"><Label className="text-xs">Username</Label><Input value={dbUser} onChange={e => setDbUser(e.target.value)} placeholder="readonly_user" className="h-8 text-xs" data-testid="input-db-user" /></div>
                  </div>
                  <div className="space-y-1"><Label className="text-xs">Password</Label><Input type="password" placeholder="••••••••" className="h-8 text-xs" data-testid="input-db-password" /></div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="text-xs h-7 flex-1" data-testid="button-test-connection">Test Connection</Button>
                    <Button size="sm" className="text-xs h-7 flex-1" data-testid="button-save-connection">Save Connection</Button>
                  </div>
                </div>
              </div>
              <div className="border rounded-lg overflow-hidden">
                <div className="px-4 py-2 border-b bg-muted/30 flex items-center justify-between">
                  <span className="text-xs font-medium">Active DB Connections</span>
                  <Button variant="ghost" size="icon" className="h-6 w-6"><RefreshCw className="w-3 h-3" /></Button>
                </div>
                <div className="divide-y">
                  {(data?.databaseConnections ?? []).map((db: any) => (
                    <div key={db.id} className="p-4" data-testid={`card-db-${db.id}`}>
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-xs font-semibold">{db.name}</p>
                        <StatusBadge status={db.status} />
                      </div>
                      <p className="text-[10px] text-muted-foreground">{db.host} · {db.tables} tables</p>
                      <p className="text-[10px] text-muted-foreground">Last sync: {db.lastSync}</p>
                      <div className="flex gap-2 mt-2">
                        <Button variant="outline" size="sm" className="h-6 text-[10px]" data-testid={`button-import-${db.id}`}>Import Table</Button>
                        <Button variant="ghost" size="icon" className="h-6 w-6" data-testid={`button-delete-db-${db.id}`}><Trash2 className="w-3 h-3 text-red-400" /></Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>

          {/* ── LIVE CONNECTION ── */}
          <TabsContent value="live" className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-6">
              <div className="border rounded-lg p-5 space-y-4">
                <h3 className="text-sm font-semibold">New Live Connection</h3>
                <div className="space-y-3">
                  <div className="space-y-1"><Label className="text-xs">Connection Type</Label>
                    <select className="w-full h-8 text-xs border rounded px-2 bg-background" data-testid="select-live-type">
                      <option>Kafka Topic</option><option>REST API Webhook</option><option>WebSocket Feed</option><option>gRPC Stream</option>
                    </select>
                  </div>
                  <div className="space-y-1"><Label className="text-xs">Endpoint / Topic</Label><Input value={apiEndpoint} onChange={e => setApiEndpoint(e.target.value)} placeholder="customer-events or https://api.example.com/feed" className="h-8 text-xs" data-testid="input-live-endpoint" /></div>
                  <div className="space-y-1"><Label className="text-xs">API Key / Auth Token</Label><Input type="password" value={apiKey} onChange={e => setApiKey(e.target.value)} placeholder="••••••••" className="h-8 text-xs" data-testid="input-live-key" /></div>
                  <div className="space-y-1"><Label className="text-xs">Schema (JSON)</Label>
                    <textarea rows={3} className="w-full text-xs border rounded p-2 font-mono bg-background resize-none" placeholder='{"customer_id": "string", "event": "string", "timestamp": "datetime"}' data-testid="input-live-schema" />
                  </div>
                  <Button size="sm" className="w-full text-xs h-7 gap-1" data-testid="button-connect-live"><Wifi className="w-3 h-3" />Connect Stream</Button>
                </div>
              </div>
              <div className="border rounded-lg overflow-hidden">
                <div className="px-4 py-2 border-b bg-muted/30 text-xs font-medium">Active Live Connections</div>
                <div className="divide-y">
                  {(data?.liveConnections ?? []).map((lc: any) => (
                    <div key={lc.id} className="p-4" data-testid={`card-live-${lc.id}`}>
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-xs font-semibold">{lc.name}</p>
                        <StatusBadge status={lc.status} />
                      </div>
                      <p className="text-[10px] text-muted-foreground">{lc.type} · {lc.topic ?? lc.endpoint}</p>
                      <div className="flex gap-4 mt-1.5 text-[10px]">
                        <span className="text-muted-foreground">Rate: <span className="text-foreground font-mono">{lc.rate}</span></span>
                        <span className="text-muted-foreground">Latency: <span className="text-foreground font-mono">{lc.latency}</span></span>
                      </div>
                      <div className="flex gap-2 mt-2">
                        <Button variant="outline" size="sm" className="h-6 text-[10px]" data-testid={`button-pause-${lc.id}`}>Pause</Button>
                        <Button variant="ghost" size="sm" className="h-6 text-[10px] text-red-400" data-testid={`button-disconnect-${lc.id}`}>Disconnect</Button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="p-4 border-t">
                  <Button variant="outline" size="sm" className="w-full text-xs h-7 gap-1" data-testid="button-add-live"><Plus className="w-3 h-3" />Add Connection</Button>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </OrionLayout>
  );
}
