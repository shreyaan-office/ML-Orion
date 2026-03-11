import { useLocation, Link } from "wouter";
import {
  LayoutDashboard, TrendingDown, Brain, Target, Upload, ClipboardCheck,
  BarChart3, GitBranch, Cpu, Rocket, ChevronDown, Activity, Search,
  AlertTriangle, Shield, Users, Zap, DollarSign, PieChart, ArrowRightLeft,
  Globe, Wifi, LineChart, Layers, Eye, Crosshair, BriefcaseBusiness
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  SidebarHeader, SidebarFooter
} from "@/components/ui/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";

const commandCenterItem = { title: "Command Center", url: "/", icon: LayoutDashboard };

const churnDiagnosticsItems = [
  { title: "Pattern Explorer", url: "/churn-diagnostics/patterns", icon: LineChart },
  { title: "Segment Intelligence", url: "/churn-diagnostics/segments", icon: Layers },
  { title: "Driver Analysis", url: "/churn-diagnostics/drivers", icon: Activity },
  { title: "Financial Impact", url: "/churn-diagnostics/financial", icon: DollarSign },
];

const riskIntelligenceItems = [
  { title: "Risk Overview", url: "/risk-intelligence/overview", icon: Shield },
  { title: "Customer Risk Explorer", url: "/risk-intelligence/explorer", icon: Search },
  { title: "Early Warning Signals", url: "/risk-intelligence/warnings", icon: AlertTriangle },
];

const retentionItems = [
  { title: "Recommended Actions", url: "/retention/actions", icon: Target },
  { title: "Intervention Queue", url: "/retention/queue", icon: Zap },
  { title: "Execution Tracker", url: "/retention/tracker", icon: Eye },
];

const businessImpactItems = [
  { title: "Revenue Protection", url: "/business-impact/revenue", icon: DollarSign },
  { title: "ROI Analysis", url: "/business-impact/roi", icon: PieChart },
  { title: "Migration Economics", url: "/business-impact/migration", icon: ArrowRightLeft },
];

const strategyItems = [
  { title: "Competitive Landscape", url: "/strategy/competitive", icon: Globe },
  { title: "Network Health Impact", url: "/strategy/network", icon: Wifi },
  { title: "Migration Intelligence", url: "/strategy/migration", icon: ArrowRightLeft },
];

const mlItems = [
  { title: "Data Upload", url: "/ml/upload", icon: Upload },
  { title: "Data Quality", url: "/ml/quality", icon: ClipboardCheck },
  { title: "Exploratory Analysis", url: "/ml/eda", icon: BarChart3 },
  { title: "Feature Selection", url: "/ml/features", icon: GitBranch },
  { title: "Modelling", url: "/ml/modelling", icon: Cpu },
  { title: "ML/AI Ops", url: "/ml/ops", icon: Rocket },
];

interface NavItem {
  title: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
}

function NavGroup({
  label,
  items,
  location,
  defaultOpen = true,
}: {
  label: string;
  items: NavItem[];
  location: string;
  defaultOpen?: boolean;
}) {
  const isActive = items.some((item) => location === item.url || location.startsWith(item.url + "/"));

  return (
    <Collapsible defaultOpen={defaultOpen || isActive}>
      <SidebarGroup>
        <CollapsibleTrigger className="flex items-center justify-between gap-1 w-full">
          <SidebarGroupLabel className="flex-1 text-left">{label}</SidebarGroupLabel>
          <ChevronDown className="w-3 h-3 text-muted-foreground mr-2" />
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    data-active={location === item.url}
                    data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <Link href={item.url}>
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </CollapsibleContent>
      </SidebarGroup>
    </Collapsible>
  );
}

export function AppSidebar() {
  const [location] = useLocation();

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
            <TrendingDown className="w-4 h-4 text-primary-foreground" />
          </div>
          <div>
            <h2 className="text-sm font-semibold leading-tight">Copper Churn</h2>
            <p className="text-xs text-muted-foreground">Intelligence Platform</p>
          </div>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  asChild
                  data-active={location === "/"}
                  data-testid="nav-command-center"
                >
                  <Link href="/">
                    <LayoutDashboard className="w-4 h-4" />
                    <span>Command Center</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <NavGroup label="Churn Diagnostics" items={churnDiagnosticsItems} location={location} />
        <NavGroup label="Customer Risk Intelligence" items={riskIntelligenceItems} location={location} />
        <NavGroup label="Retention Action Center" items={retentionItems} location={location} />
        <NavGroup label="Business Impact" items={businessImpactItems} location={location} />
        <NavGroup label="Strategy Insights" items={strategyItems} location={location} />

        <Collapsible defaultOpen={location.startsWith("/ml/")}>
          <SidebarGroup>
            <CollapsibleTrigger className="flex items-center justify-between gap-1 w-full">
              <SidebarGroupLabel className="flex-1 text-left">ML Workflow</SidebarGroupLabel>
              <ChevronDown className="w-3 h-3 text-muted-foreground mr-2" />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>
                  {mlItems.map((item, idx) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        data-active={location === item.url}
                        data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, '-')}`}
                      >
                        <Link href={item.url}>
                          <item.icon className="w-4 h-4" />
                          <span>{item.title}</span>
                          <Badge variant="outline" className="ml-auto text-[10px] px-1.5">{idx + 1}</Badge>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </CollapsibleContent>
          </SidebarGroup>
        </Collapsible>
      </SidebarContent>
      <SidebarFooter className="p-3">
        <div className="text-[10px] text-muted-foreground text-center">
          Copper Churn Intelligence v1.0
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}
