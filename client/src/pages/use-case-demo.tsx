import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { getIndustry, getUseCase } from "@/data/use-cases";
import {
  BarChart, Bar, LineChart, Line, AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import {
  ArrowLeft, TrendingUp, TrendingDown, Activity, Layers,
  Database, FlaskConical, Cpu, ShieldCheck, BarChart3,
  ChevronRight, Info, Lightbulb, Target, Zap,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const INDUSTRY_ICONS: Record<string, any> = {
  cpg: { color: "#22c55e", label: "Consumer Packaged Goods" },
  retail: { color: "#3b82f6", label: "Retail & E-commerce" },
  tmt: { color: "#FFD822", label: "Telecom, Media & Technology" },
  bfsi: { color: "#a855f7", label: "Banking, Financial Services & Insurance" },
};

const KPI_ICON: Record<string, any> = {
  green: { bg: "bg-green-500/10", text: "text-green-400", border: "border-green-500/20" },
  red: { bg: "bg-red-500/10", text: "text-red-400", border: "border-red-500/20" },
  amber: { bg: "bg-amber-500/10", text: "text-amber-400", border: "border-amber-500/20" },
  blue: { bg: "bg-blue-500/10", text: "text-blue-400", border: "border-blue-500/20" },
};

const CHART_COLORS = ["#FFD822", "#22c55e", "#3b82f6", "#a855f7", "#f97316", "#06b6d4"];

function DemoChart({ tab, color }: { tab: any; color: string }) {
  const data = tab.chartData;
  const keys = data.length > 0 ? Object.keys(data[0]).filter(k => k !== "name") : [];

  if (tab.chartType === "line") {
    return (
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
          <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#ffffff60" }} />
          <YAxis tick={{ fontSize: 10, fill: "#ffffff60" }} />
          <Tooltip contentStyle={{ background: "#1c1c1e", border: "1px solid #ffffff20", borderRadius: 6, fontSize: 11 }} />
          {keys.length > 1 && <Legend wrapperStyle={{ fontSize: 10 }} />}
          {keys.map((k, i) => (
            <Line key={k} type="monotone" dataKey={k} stroke={CHART_COLORS[i % CHART_COLORS.length]} strokeWidth={2} dot={false} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    );
  }

  if (tab.chartType === "area") {
    return (
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -8 }}>
          <defs>
            {keys.map((k, i) => (
              <linearGradient key={k} id={`grad-${k}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={CHART_COLORS[i]} stopOpacity={0.3} />
                <stop offset="95%" stopColor={CHART_COLORS[i]} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
          <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#ffffff60" }} />
          <YAxis tick={{ fontSize: 10, fill: "#ffffff60" }} />
          <Tooltip contentStyle={{ background: "#1c1c1e", border: "1px solid #ffffff20", borderRadius: 6, fontSize: 11 }} />
          {keys.map((k, i) => (
            <Area key={k} type="monotone" dataKey={k} stroke={CHART_COLORS[i]} fill={`url(#grad-${k})`} strokeWidth={2} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: -8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
        <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#ffffff60" }} />
        <YAxis tick={{ fontSize: 10, fill: "#ffffff60" }} />
        <Tooltip contentStyle={{ background: "#1c1c1e", border: "1px solid #ffffff20", borderRadius: 6, fontSize: 11 }} />
        {keys.length > 1 && <Legend wrapperStyle={{ fontSize: 10 }} />}
        {keys.map((k, i) => (
          <Bar key={k} dataKey={k} fill={CHART_COLORS[i % CHART_COLORS.length]} radius={[3, 3, 0, 0]} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

export default function UseCaseDemo() {
  const { industry: industryId, useCase: useCaseId } = useParams<{ industry: string; useCase: string }>();
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState<string>("");

  const industry = getIndustry(industryId ?? "");
  const useCase = getUseCase(industryId ?? "", useCaseId ?? "");
  const industryMeta = INDUSTRY_ICONS[industryId ?? ""] ?? { color: "#FFD822", label: "" };

  if (!industry || !useCase) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 text-muted-foreground">
        <Info className="w-8 h-8" />
        <p className="text-sm">Use case not found.</p>
        <Button variant="outline" size="sm" onClick={() => navigate("/home")}>Back to Platform</Button>
      </div>
    );
  }

  const firstTab = useCase.businessTabs[0]?.label ?? "";
  const currentTab = activeTab || firstTab;

  return (
    <div className="p-6 space-y-5 max-w-[1400px] mx-auto" data-testid="use-case-demo-page">
      {/* ── HEADER ── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
            <button onClick={() => navigate("/home")} className="hover:text-foreground flex items-center gap-1">
              <ArrowLeft className="w-3 h-3" /> Platform Home
            </button>
            <ChevronRight className="w-3 h-3" />
            <span style={{ color: industryMeta.color }}>{industry.name}</span>
            <ChevronRight className="w-3 h-3" />
            <span>{useCase.name}</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold">{useCase.name}</h1>
            <Badge variant="outline" className="text-[9px] uppercase tracking-wider border-amber-500/40 text-amber-400 bg-amber-500/10">
              Demo Preview
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1 max-w-xl">{useCase.description}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="text-right">
            <div className="text-[10px] text-muted-foreground uppercase tracking-wider">{industry.fullName}</div>
            <div className="text-xs font-semibold mt-0.5" style={{ color: industryMeta.color }}>{industry.name} Industry</div>
          </div>
          <div className="w-10 h-10 rounded-xl flex items-center justify-center border" style={{ backgroundColor: `${industryMeta.color}18`, borderColor: `${industryMeta.color}40` }}>
            <Target className="w-5 h-5" style={{ color: industryMeta.color }} />
          </div>
        </div>
      </div>

      {/* ── KPI ROW ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {useCase.kpis.map(kpi => {
          const c = KPI_ICON[kpi.color];
          return (
            <div key={kpi.label} className={`rounded-xl border p-4 ${c.bg} ${c.border}`} data-testid={`kpi-${kpi.label.toLowerCase().replace(/\s+/g, "-")}`}>
              <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">{kpi.label}</div>
              <div className={`text-2xl font-bold ${c.text}`}>{kpi.value}</div>
              <div className="flex items-center gap-1 mt-1">
                {kpi.up ? <TrendingUp className="w-3 h-3 text-green-400" /> : <TrendingDown className="w-3 h-3 text-red-400" />}
                <span className="text-[10px] text-muted-foreground">{kpi.trend}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── BUSINESS ANALYTICS ── */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <BarChart3 className="w-4 h-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">Business Analytics</h2>
          <Badge variant="outline" className="text-[9px] ml-1">{useCase.businessTabs.length} views</Badge>
        </div>

        <Tabs value={currentTab} onValueChange={setActiveTab}>
          <TabsList className="h-8 mb-4">
            {useCase.businessTabs.map(t => (
              <TabsTrigger key={t.label} value={t.label} className="text-xs px-3" data-testid={`tab-${t.label.toLowerCase().replace(/\s+/g, "-")}`}>
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {useCase.businessTabs.map(tab => (
            <TabsContent key={tab.label} value={tab.label} className="mt-0">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Chart */}
                <Card className="lg:col-span-2">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <Activity className="w-4 h-4 text-muted-foreground" />
                      {tab.label}
                    </CardTitle>
                    <p className="text-[11px] text-muted-foreground">{tab.description}</p>
                  </CardHeader>
                  <CardContent>
                    <DemoChart tab={tab} color={industryMeta.color} />
                  </CardContent>
                </Card>

                {/* Insight Panel */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2">
                      <Lightbulb className="w-4 h-4 text-[#FFD822]" />
                      Key Insights
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2.5">
                    {tab.insightRows.map(row => (
                      <div key={row.label} className="border-b border-border/50 pb-2 last:border-0 last:pb-0">
                        <div className="text-[10px] text-muted-foreground uppercase tracking-wider">{row.label}</div>
                        <div className="text-xs font-semibold mt-0.5">{row.value}</div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>

      {/* ── ML ORION QUICK ACCESS ── */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Zap className="w-4 h-4" style={{ color: "#FFD822" }} />
          <h2 className="text-sm font-semibold">ML Orion — Model Intelligence</h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          {/* Context Card */}
          <div className="lg:col-span-2 rounded-xl border border-white/8 bg-white/3 p-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">Target Variable</div>
                <div className="text-xs font-mono bg-black/30 rounded px-2 py-1 inline-block" style={{ color: "#FFD822" }}>
                  {useCase.orionContext.targetVariable}
                </div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2 mt-3">Algorithms</div>
                <div className="flex flex-wrap gap-1">
                  {useCase.orionContext.algorithms.map(a => (
                    <span key={a} className="text-[9px] px-1.5 py-0.5 rounded border border-white/10 bg-white/5 text-white/60">{a}</span>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2">Key Features ({useCase.orionContext.features.length})</div>
                <div className="flex flex-wrap gap-1">
                  {useCase.orionContext.features.slice(0, 8).map(f => (
                    <span key={f} className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-blue-500/10 border border-blue-500/20 text-blue-400">{f}</span>
                  ))}
                </div>
                <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2 mt-3">EDA Highlights</div>
                <ul className="space-y-1">
                  {useCase.orionContext.edaHighlights.map(h => (
                    <li key={h} className="text-[10px] text-white/50 flex gap-1.5 items-start">
                      <span className="text-[#FFD822] mt-0.5 flex-shrink-0">·</span>{h}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div className="rounded-xl border border-white/8 bg-white/3 p-4">
            <div className="text-[10px] text-muted-foreground uppercase tracking-wider mb-3">Orion ML Factory</div>
            <div className="space-y-2">
              {[
                { icon: Database, label: "Data Hub", sub: "Datasets & quality", href: "/orion/data" },
                { icon: FlaskConical, label: "Experiment Lab", sub: "Model training", href: "/orion/experiments" },
                { icon: Cpu, label: "Deploy & Score", sub: "Production scoring", href: "/orion/deploy" },
                { icon: Layers, label: "Outcomes", sub: "Business results", href: "/orion/outcomes" },
                { icon: ShieldCheck, label: "Governance", sub: "Audit & compliance", href: "/orion/governance" },
              ].map(link => (
                <button
                  key={link.href}
                  onClick={() => navigate(link.href)}
                  data-testid={`orion-link-${link.label.toLowerCase().replace(/\s+/g, "-")}`}
                  className="w-full flex items-center gap-2.5 p-2 rounded-lg hover:bg-white/8 transition-colors group text-left"
                >
                  <div className="w-7 h-7 rounded-md flex items-center justify-center bg-white/5 group-hover:bg-white/10">
                    <link.icon className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground" />
                  </div>
                  <div>
                    <div className="text-[11px] font-medium text-white/80 group-hover:text-white">{link.label}</div>
                    <div className="text-[9px] text-white/40">{link.sub}</div>
                  </div>
                  <ChevronRight className="w-3 h-3 text-white/20 group-hover:text-white/50 ml-auto" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Demo Notice */}
      <div className="flex items-center gap-3 p-3 rounded-lg border border-amber-500/20 bg-amber-500/5">
        <Info className="w-4 h-4 text-amber-400 flex-shrink-0" />
        <p className="text-[11px] text-amber-300/80">
          <span className="font-semibold">Demo Preview Mode</span> — This use case is a design showcase with representative data. For a fully working end-to-end ML experience, explore the{" "}
          <button onClick={() => navigate("/")} className="underline font-medium hover:text-amber-300">Customer Churn (TMT)</button> platform.
        </p>
      </div>
    </div>
  );
}
