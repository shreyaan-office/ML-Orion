import { useState } from "react";
import { useLocation } from "wouter";
import { INDUSTRIES } from "@/data/use-cases";
import {
  ShoppingCart, Store, Wifi, Building2, ChevronRight,
  Zap, BarChart3, TrendingUp, ArrowRight, Sparkles,
  Lock, CheckCircle2, Globe
} from "lucide-react";

const INDUSTRY_ICONS: Record<string, any> = {
  cpg: ShoppingCart,
  retail: Store,
  tmt: Wifi,
  bfsi: Building2,
};

const TAG_COLORS: Record<string, string> = {
  RGM: "bg-green-500/15 text-green-400 border-green-500/30",
  Operations: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  Distribution: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
  Marketing: "bg-pink-500/15 text-pink-400 border-pink-500/30",
  Retention: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  Inventory: "bg-teal-500/15 text-teal-400 border-teal-500/30",
  Revenue: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  Analytics: "bg-violet-500/15 text-violet-400 border-violet-500/30",
  Risk: "bg-red-500/15 text-red-400 border-red-500/30",
  Insurance: "bg-indigo-500/15 text-indigo-400 border-indigo-500/30",
};

const INDUSTRY_GRADIENT: Record<string, string> = {
  cpg: "from-green-500/10 to-transparent border-green-500/20 hover:border-green-500/50",
  retail: "from-blue-500/10 to-transparent border-blue-500/20 hover:border-blue-500/50",
  tmt: "from-yellow-500/10 to-transparent border-yellow-500/20 hover:border-yellow-500/50",
  bfsi: "from-purple-500/10 to-transparent border-purple-500/20 hover:border-purple-500/50",
};

const STAT_ROWS = [
  { value: "4", label: "Industries" },
  { value: "21", label: "Use Cases" },
  { value: "1", label: "Live Model" },
  { value: "500+", label: "ML Features" },
];

export default function LandingPage() {
  const [, navigate] = useLocation();
  const [activeIndustry, setActiveIndustry] = useState<string | null>(null);

  function handleUseCase(industryId: string, useCaseId: string, route?: string) {
    if (route) {
      navigate(route);
    } else {
      navigate(`/demo/${industryId}/${useCaseId}`);
    }
  }

  return (
    <div className="min-h-screen bg-[#09090b] text-white">
      {/* ── HERO ── */}
      <div className="border-b border-white/8 bg-gradient-to-br from-[#FFD822]/5 via-transparent to-transparent">
        <div className="max-w-7xl mx-auto px-6 py-14">
          <div className="flex items-start justify-between gap-8">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: "#FFD822" }}>
                  <Sparkles className="w-4 h-4 text-black" />
                </div>
                <span className="text-xs font-semibold tracking-[0.2em] uppercase text-[#FFD822]">Decision Intelligence Platform</span>
              </div>
              <h1 className="text-4xl font-bold tracking-tight leading-tight mb-4">
                AI-Powered Analytics<br />
                <span style={{ color: "#FFD822" }}>Across Every Industry</span>
              </h1>
              <p className="text-white/60 text-base leading-relaxed mb-8 max-w-xl">
                Enterprise ML platform for business decision-making. From customer churn to revenue growth management — select your industry and use case to explore predictive intelligence at scale.
              </p>
              <div className="flex items-center gap-6">
                {STAT_ROWS.map(s => (
                  <div key={s.label} className="text-center">
                    <div className="text-2xl font-bold" style={{ color: "#FFD822" }}>{s.value}</div>
                    <div className="text-[10px] text-white/40 uppercase tracking-wider">{s.label}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="hidden lg:flex flex-col gap-2 items-end">
              <div className="flex items-center gap-2 text-xs text-white/40">
                <CheckCircle2 className="w-3 h-3 text-green-400" />
                <span>Real ML training on live data</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-white/40">
                <CheckCircle2 className="w-3 h-3 text-green-400" />
                <span>Palantir/McKinsey decision layer</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-white/40">
                <CheckCircle2 className="w-3 h-3 text-green-400" />
                <span>End-to-end ML factory (Orion)</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-white/40">
                <CheckCircle2 className="w-3 h-3 text-green-400" />
                <span>4 industries · 21 use cases</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── INDUSTRY GRID ── */}
      <div className="max-w-7xl mx-auto px-6 py-10">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-sm font-semibold text-white/80 uppercase tracking-widest">Select Industry & Use Case</h2>
            <p className="text-xs text-white/40 mt-0.5">Click an industry to expand, then choose a use case to explore</p>
          </div>
          <div className="flex items-center gap-2 text-[10px] text-white/40">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span>Customer Churn (TMT) — Live</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {INDUSTRIES.map(industry => {
            const Icon = INDUSTRY_ICONS[industry.id];
            const isOpen = activeIndustry === industry.id;
            return (
              <div
                key={industry.id}
                className={`rounded-xl border bg-gradient-to-br transition-all duration-200 ${INDUSTRY_GRADIENT[industry.id]}`}
              >
                {/* Industry Header */}
                <button
                  className="w-full text-left p-5 flex items-center justify-between"
                  onClick={() => setActiveIndustry(isOpen ? null : industry.id)}
                  data-testid={`industry-card-${industry.id}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg flex items-center justify-center border border-white/10"
                      style={{ backgroundColor: `${industry.color}20`, borderColor: `${industry.color}40` }}>
                      <Icon className="w-5 h-5" style={{ color: industry.color }} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold" style={{ color: industry.color }}>{industry.name}</span>
                        <span className="text-[10px] font-medium text-white/50 border border-white/10 rounded px-1.5 py-0.5">{industry.useCases.length} use cases</span>
                      </div>
                      <p className="text-xs text-white/50 mt-0.5">{industry.fullName}</p>
                    </div>
                  </div>
                  <ChevronRight className={`w-4 h-4 text-white/40 transition-transform ${isOpen ? "rotate-90" : ""}`} />
                </button>
                <p className="px-5 pb-3 text-[11px] text-white/40 -mt-2">{industry.description}</p>

                {/* Use Case List */}
                {isOpen && (
                  <div className="border-t border-white/8 divide-y divide-white/5">
                    {industry.useCases.map(uc => {
                      const tagCls = TAG_COLORS[uc.tag] ?? "bg-white/10 text-white/60 border-white/20";
                      return (
                        <button
                          key={uc.id}
                          className="w-full text-left px-5 py-3.5 flex items-center justify-between hover:bg-white/5 transition-colors group"
                          onClick={() => handleUseCase(industry.id, uc.id, uc.route)}
                          data-testid={`usecase-${industry.id}-${uc.id}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex items-center gap-2">
                              {uc.isLive ? (
                                <div className="flex items-center gap-1.5 bg-green-500/15 border border-green-500/30 rounded-full px-2 py-0.5">
                                  <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                                  <span className="text-[9px] font-bold text-green-400 uppercase tracking-wider">Live</span>
                                </div>
                              ) : (
                                <Lock className="w-2.5 h-2.5 text-white/20" />
                              )}
                            </div>
                            <div>
                              <div className="text-xs font-medium text-white/90 group-hover:text-white transition-colors">{uc.name}</div>
                              <div className="text-[10px] text-white/40 mt-0.5 line-clamp-1 max-w-xs">{uc.description}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0 ml-3">
                            <span className={`text-[9px] font-semibold px-1.5 py-0.5 rounded border uppercase tracking-wide ${tagCls}`}>{uc.tag}</span>
                            <ArrowRight className="w-3 h-3 text-white/30 group-hover:text-white/70 group-hover:translate-x-0.5 transition-all" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* ── PLATFORM CAPABILITIES ── */}
        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              icon: BarChart3,
              color: "#FFD822",
              title: "Business Analytics Layer",
              desc: "Palantir-style decision intelligence with churn diagnostics, risk intel, retention actions, and business impact dashboards — tailored per use case.",
            },
            {
              icon: Zap,
              color: "#22c55e",
              title: "ML Orion Factory",
              desc: "End-to-end ML lifecycle: data ingestion, EDA, experiment lab, model governance, deployment & scoring — all in a unified 6-page decision model factory.",
            },
            {
              icon: Globe,
              color: "#3b82f6",
              title: "Multi-Industry Intelligence",
              desc: "CPG, Retail, TMT & BFSI — each with dedicated use cases, domain-specific features, target variables and evaluation frameworks.",
            },
            {
              icon: TrendingUp,
              color: "#a855f7",
              title: "Real ML Training",
              desc: "Customer Churn is fully live with real ML models trained on actual customer data using Random Forest, Gradient Boosting, SVM and Neural Networks.",
            },
          ].map(cap => (
            <div key={cap.title} className="rounded-xl border border-white/8 bg-white/3 p-5">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-3" style={{ backgroundColor: `${cap.color}20` }}>
                <cap.icon className="w-4 h-4" style={{ color: cap.color }} />
              </div>
              <h3 className="text-xs font-semibold text-white mb-1.5">{cap.title}</h3>
              <p className="text-[11px] text-white/40 leading-relaxed">{cap.desc}</p>
            </div>
          ))}
          {/* Quick start CTA */}
          <div className="rounded-xl border p-5 flex flex-col items-start justify-between"
            style={{ borderColor: "#FFD822" + "40", backgroundColor: "#FFD822" + "08" }}>
            <div>
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse mb-3" />
              <h3 className="text-xs font-semibold text-white mb-1">Start with Customer Churn</h3>
              <p className="text-[11px] text-white/40 leading-relaxed">The only fully live use case — real ML scoring, 500 customers, end-to-end workflow.</p>
            </div>
            <button
              onClick={() => navigate("/")}
              data-testid="cta-customer-churn"
              className="mt-4 flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-lg transition-colors"
              style={{ backgroundColor: "#FFD822", color: "#000" }}
            >
              Open Live Platform <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
