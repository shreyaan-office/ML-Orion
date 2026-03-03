import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Search, Eye, AlertTriangle, TrendingDown, Users, DollarSign } from "lucide-react";
import { KPICard } from "@/components/kpi-card";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from "recharts";

const RISK_COLORS: Record<string, string> = { High: "#ef4444", Medium: "#f59e0b", Low: "#22c55e" };
const RISK_BG: Record<string, string> = { High: "bg-red-500/10 text-red-600 dark:text-red-400", Medium: "bg-amber-500/10 text-amber-600 dark:text-amber-400", Low: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" };

export default function PredictiveAnalytics() {
  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState("all");
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);

  const { data: customersData, isLoading } = useQuery<any>({ queryKey: ["/api/customers", "?churned=false&limit=500"] });
  const { data: analytics } = useQuery<any>({ queryKey: ["/api/dashboard"] });

  if (isLoading) return <div className="p-6"><Skeleton className="h-[600px]" /></div>;

  const customersList = customersData?.data || [];
  const filtered = customersList.filter((c: any) => {
    const matchSearch = !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.accountNumber.toLowerCase().includes(search.toLowerCase());
    const matchRisk = riskFilter === "all" || c.churnRiskCategory === riskFilter;
    return matchSearch && matchRisk;
  });

  const highRisk = customersList.filter((c: any) => c.churnRiskCategory === "High");
  const totalRevenueAtRisk = highRisk.reduce((sum: number, c: any) => sum + (c.monthlyRevenue || 0), 0);

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto" data-testid="predictive-page">
      <div>
        <h1 className="text-2xl font-bold">Predictive Analytics</h1>
        <p className="text-sm text-muted-foreground mt-1">Customer-level churn risk scoring, predictions, and driver analysis</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard title="High Risk Customers" value={highRisk.length} subtitle="Churn probability > 70%" icon={AlertTriangle} variant="danger" />
        <KPICard title="Revenue at Risk" value={`$${(totalRevenueAtRisk / 1000).toFixed(0)}K/mo`} subtitle="From high-risk accounts" icon={DollarSign} variant="warning" />
        <KPICard title="Active Monitored" value={customersList.length} subtitle="With risk scores" icon={Users} variant="default" />
        <KPICard title="Avg Risk Score" value={`${(customersList.reduce((s: number, c: any) => s + (c.churnRiskScore || 0), 0) / Math.max(customersList.length, 1) * 100).toFixed(0)}%`} subtitle="Across all active accounts" icon={TrendingDown} variant="default" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Risk Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={["High", "Medium", "Low"].map(cat => ({
                    name: cat,
                    value: customersList.filter((c: any) => c.churnRiskCategory === cat).length
                  }))}
                  dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75} innerRadius={40} strokeWidth={2}
                >
                  {["High", "Medium", "Low"].map((cat) => (
                    <Cell key={cat} fill={RISK_COLORS[cat]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2 mt-2">
              {["High", "Medium", "Low"].map(cat => {
                const cnt = customersList.filter((c: any) => c.churnRiskCategory === cat).length;
                return (
                  <div key={cat} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: RISK_COLORS[cat] }} />
                      <span className="text-sm">{cat}</span>
                    </div>
                    <span className="text-sm font-medium">{cnt}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Risk Score Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={(() => {
                const buckets = Array.from({ length: 10 }, (_, i) => ({ range: `${i * 10}-${(i + 1) * 10}%`, count: 0 }));
                customersList.forEach((c: any) => {
                  const idx = Math.min(Math.floor((c.churnRiskScore || 0) * 10), 9);
                  buckets[idx].count++;
                });
                return buckets;
              })()}>
                <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                <XAxis dataKey="range" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
                <Bar dataKey="count" name="Customers" radius={[3, 3, 0, 0]}>
                  {Array.from({ length: 10 }, (_, i) => (
                    <Cell key={i} fill={i >= 7 ? "#ef4444" : i >= 4 ? "#f59e0b" : "#22c55e"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <CardTitle className="text-sm font-semibold">Customer Risk Table</CardTitle>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search customers..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8 w-56" data-testid="input-search-customers" />
              </div>
              <Select value={riskFilter} onValueChange={setRiskFilter}>
                <SelectTrigger className="w-36" data-testid="select-risk-filter">
                  <SelectValue placeholder="All Risks" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Risks</SelectItem>
                  <SelectItem value="High">High Risk</SelectItem>
                  <SelectItem value="Medium">Medium Risk</SelectItem>
                  <SelectItem value="Low">Low Risk</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[400px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs">Account</TableHead>
                  <TableHead className="text-xs">Customer</TableHead>
                  <TableHead className="text-xs">Region</TableHead>
                  <TableHead className="text-xs">Revenue</TableHead>
                  <TableHead className="text-xs">Risk Score</TableHead>
                  <TableHead className="text-xs">Risk Level</TableHead>
                  <TableHead className="text-xs">Key Driver</TableHead>
                  <TableHead className="text-xs">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.slice(0, 50).map((c: any) => (
                  <TableRow key={c.id} data-testid={`row-customer-${c.id}`}>
                    <TableCell className="text-xs font-mono">{c.accountNumber}</TableCell>
                    <TableCell className="text-xs font-medium">{c.name}</TableCell>
                    <TableCell className="text-xs">{c.region}</TableCell>
                    <TableCell className="text-xs">${c.monthlyRevenue?.toFixed(0)}/mo</TableCell>
                    <TableCell className="text-xs">
                      <div className="flex items-center gap-2">
                        <Progress value={(c.churnRiskScore || 0) * 100} className="h-1.5 w-16" />
                        <span>{((c.churnRiskScore || 0) * 100).toFixed(0)}%</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge className={RISK_BG[c.churnRiskCategory || "Low"]} variant="secondary">
                        {c.churnRiskCategory}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {c.fiberAvailable ? "Fiber available" : c.outageCount > 3 ? "High outages" : c.competitorAvailable ? "Competitor" : "General"}
                    </TableCell>
                    <TableCell>
                      <CustomerDetailDialog customer={c} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}

function CustomerDetailDialog({ customer }: { customer: any }) {
  const { data: detail } = useQuery<any>({
    queryKey: ["/api/customers", customer.id],
    enabled: false,
  });

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" data-testid={`button-view-${customer.id}`}>
          <Eye className="w-3.5 h-3.5 mr-1" />
          View
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {customer.name}
            <Badge className={RISK_BG[customer.churnRiskCategory || "Low"]} variant="secondary">
              {customer.churnRiskCategory} Risk
            </Badge>
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <InfoItem label="Account" value={customer.accountNumber} />
            <InfoItem label="Region" value={`${customer.state}, ${customer.region}`} />
            <InfoItem label="Tenure" value={`${customer.tenureMonths} months`} />
            <InfoItem label="Revenue" value={`$${customer.monthlyRevenue?.toFixed(2)}/mo`} />
            <InfoItem label="Speed" value={`${customer.actualSpeed}/${customer.provisionedSpeed} Mbps`} />
            <InfoItem label="Outages" value={String(customer.outageCount)} />
            <InfoItem label="NPS" value={String(customer.npsScore)} />
            <InfoItem label="Contract" value={customer.contractStatus} />
          </div>

          <div>
            <h4 className="text-sm font-semibold mb-2">Churn Risk Calculation</h4>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Overall Risk Score:</span>
                <div className="flex-1">
                  <Progress value={(customer.churnRiskScore || 0) * 100} className="h-3" />
                </div>
                <span className="text-sm font-bold">{((customer.churnRiskScore || 0) * 100).toFixed(0)}%</span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold mb-2">Risk Drivers</h4>
            <div className="space-y-1.5">
              {[
                { driver: "Fiber Available", active: customer.fiberAvailable, impact: "+15%" },
                { driver: "Competitor Present", active: customer.competitorAvailable, impact: "+12%" },
                { driver: "High Outages", active: customer.outageCount > 4, impact: "+15%" },
                { driver: "Low NPS", active: customer.npsScore < 30, impact: "+12%" },
                { driver: "Speed Gap", active: customer.actualSpeed / customer.provisionedSpeed < 0.6, impact: "+10%" },
                { driver: "Short Tenure", active: customer.tenureMonths < 12, impact: "+8%" },
              ].filter(d => d.active).map((d) => (
                <div key={d.driver} className="flex items-center justify-between gap-2 p-2 rounded-md bg-red-500/5">
                  <span className="text-sm">{d.driver}</span>
                  <Badge variant="destructive" className="text-[10px]">{d.impact}</Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</p>
      <p className="text-sm font-medium">{value}</p>
    </div>
  );
}
