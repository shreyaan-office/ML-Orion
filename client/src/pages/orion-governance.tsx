import { useQuery } from "@tanstack/react-query";
import { OrionLayout, KpiCard, StatusBadge } from "@/components/orion-layout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Clock, XCircle, Shield, ScrollText, FileCheck } from "lucide-react";

export default function OrionGovernance() {
  const { data, isLoading } = useQuery<any>({ queryKey: ["/api/orion/governance"] });
  const summary = data?.summary ?? {};
  const auditLog = data?.auditLog ?? [];
  const approvals = data?.approvals ?? [];
  const policies = data?.policies ?? [];

  return (
    <OrionLayout page="Governance & Audit" pageNumber={14}>
      <div className="p-6 space-y-6">
        <div className="grid grid-cols-5 gap-4">
          {isLoading ? Array(5).fill(0).map((_, i) => <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />) : <>
            <KpiCard label="Total Models" value={summary.totalModels ?? 0} />
            <KpiCard label="Approved" value={summary.approvedModels ?? 0} color="green" />
            <KpiCard label="Pending Approval" value={summary.pendingApproval ?? 0} color="amber" />
            <KpiCard label="Expired Reviews" value={summary.expiredReviews ?? 0} color="red" />
            <KpiCard label="Compliance Score" value={`${summary.complianceScore ?? 0}%`} color="blue" />
          </>}
        </div>

        <Tabs defaultValue="audit">
          <TabsList className="h-8">
            <TabsTrigger value="audit" className="text-xs gap-1.5" data-testid="tab-audit"><ScrollText className="w-3 h-3" />Audit Log</TabsTrigger>
            <TabsTrigger value="approvals" className="text-xs gap-1.5" data-testid="tab-approvals"><FileCheck className="w-3 h-3" />Approvals</TabsTrigger>
            <TabsTrigger value="policies" className="text-xs gap-1.5" data-testid="tab-policies"><Shield className="w-3 h-3" />Policies</TabsTrigger>
          </TabsList>

          <TabsContent value="audit" className="mt-4">
            <div className="border rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b bg-muted/30 flex items-center justify-between">
                <span className="text-xs font-medium">System Audit Trail</span>
                <Button variant="outline" size="sm" className="h-6 text-[10px]" data-testid="button-export-audit">Export</Button>
              </div>
              <div className="overflow-auto max-h-[420px]">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-muted/80">
                    <tr>{["Timestamp", "Action", "Model / Entity", "User", "Status"].map(h => (
                      <th key={h} className="text-left px-4 py-2.5 font-medium text-muted-foreground whitespace-nowrap">{h}</th>
                    ))}</tr>
                  </thead>
                  <tbody>
                    {isLoading ? <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">Loading...</td></tr> :
                      auditLog.map((entry: any) => (
                        <tr key={entry.id} className="border-t hover:bg-muted/20" data-testid={`row-audit-${entry.id}`}>
                          <td className="px-4 py-2.5 font-mono text-muted-foreground whitespace-nowrap">{entry.timestamp}</td>
                          <td className="px-4 py-2.5 font-medium">{entry.action}</td>
                          <td className="px-4 py-2.5 font-mono">{entry.model}</td>
                          <td className="px-4 py-2.5 text-muted-foreground">{entry.user}</td>
                          <td className="px-4 py-2.5"><StatusBadge status={entry.status} /></td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="approvals" className="mt-4 space-y-4">
            {isLoading ? <div className="h-48 bg-muted animate-pulse rounded-lg" /> :
              approvals.map((a: any) => (
                <div key={a.id} className="border rounded-lg p-5" data-testid={`card-approval-${a.id}`}>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="text-sm font-semibold">{a.model}</h3>
                      <p className="text-xs text-muted-foreground">{a.type} · {a.date}</p>
                    </div>
                    <StatusBadge status={a.status} />
                  </div>
                  <div className="flex items-center gap-6">
                    {[
                      { label: "DS Sign-off", done: a.dsSignoff },
                      { label: "Business Sign-off", done: a.bizSignoff },
                      { label: "Compliance Review", done: a.complianceReview },
                    ].map(step => (
                      <div key={step.label} className="flex items-center gap-1.5">
                        {step.done ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <Clock className="w-4 h-4 text-amber-500" />}
                        <span className={`text-xs ${step.done ? "text-foreground" : "text-muted-foreground"}`}>{step.label}</span>
                      </div>
                    ))}
                  </div>
                  {a.status === "Pending" && (
                    <div className="mt-3 flex gap-2">
                      <Button size="sm" className="h-7 text-xs" data-testid={`button-approve-${a.id}`}>Approve</Button>
                      <Button variant="outline" size="sm" className="h-7 text-xs" data-testid={`button-reject-${a.id}`}>Reject</Button>
                    </div>
                  )}
                </div>
              ))}
          </TabsContent>

          <TabsContent value="policies" className="mt-4">
            <div className="border rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b bg-muted/30 flex items-center justify-between">
                <span className="text-xs font-medium">Governance Policies</span>
                <Button size="sm" className="h-6 text-[10px] gap-1" data-testid="button-add-policy"><Shield className="w-3 h-3" />Add Policy</Button>
              </div>
              <div className="divide-y">
                {isLoading ? <div className="h-40 bg-muted animate-pulse m-4 rounded" /> :
                  policies.map((p: any) => (
                    <div key={p.id} className="px-4 py-4 flex items-center justify-between" data-testid={`row-policy-${p.id}`}>
                      <div>
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className="text-xs font-semibold">{p.name}</p>
                          <span className="text-[10px] font-mono text-muted-foreground">{p.version}</span>
                        </div>
                        <p className="text-[10px] text-muted-foreground">Last review: {p.lastReview} · Next: {p.nextReview}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge status={p.status} />
                        <Button variant="ghost" size="sm" className="h-6 text-[10px]" data-testid={`button-view-policy-${p.id}`}>View</Button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </OrionLayout>
  );
}
