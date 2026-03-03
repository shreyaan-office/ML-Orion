import { useLocation, Link } from "wouter";
import {
  LayoutDashboard, TrendingDown, Brain, Target, Upload, ClipboardCheck,
  BarChart3, GitBranch, Cpu, Rocket, ChevronDown
} from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  SidebarHeader, SidebarFooter
} from "@/components/ui/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Badge } from "@/components/ui/badge";

const businessItems = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard },
  { title: "Descriptive Analytics", url: "/descriptive", icon: TrendingDown },
  { title: "Predictive Analytics", url: "/predictive", icon: Brain },
  { title: "Prescriptive Analytics", url: "/prescriptive", icon: Target },
];

const mlItems = [
  { title: "Data Upload", url: "/ml/upload", icon: Upload },
  { title: "Data Quality", url: "/ml/quality", icon: ClipboardCheck },
  { title: "Exploratory Analysis", url: "/ml/eda", icon: BarChart3 },
  { title: "Feature Selection", url: "/ml/features", icon: GitBranch },
  { title: "Modelling", url: "/ml/modelling", icon: Cpu },
  { title: "ML/AI Ops", url: "/ml/ops", icon: Rocket },
];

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
        <Collapsible defaultOpen>
          <SidebarGroup>
            <CollapsibleTrigger className="flex items-center justify-between gap-1 w-full">
              <SidebarGroupLabel className="flex-1 text-left">Business Analytics</SidebarGroupLabel>
              <ChevronDown className="w-3 h-3 text-muted-foreground mr-2" />
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarGroupContent>
                <SidebarMenu>
                  {businessItems.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton asChild data-active={location === item.url} data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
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

        <Collapsible defaultOpen>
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
                      <SidebarMenuButton asChild data-active={location === item.url} data-testid={`nav-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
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
