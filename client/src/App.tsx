import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import ChurnDiagnostics from "@/pages/churn-diagnostics";
import RiskIntelligence from "@/pages/risk-intelligence";
import RetentionCenter from "@/pages/retention-center";
import BusinessImpact from "@/pages/business-impact";
import StrategyInsights from "@/pages/strategy-insights";
import OrionOverview from "@/pages/orion-overview";
import OrionData from "@/pages/orion-data";
import OrionExperiments from "@/pages/orion-experiments";
import OrionDeploy from "@/pages/orion-deploy";
import OrionOutcomes from "@/pages/orion-outcomes";
import OrionGovernance from "@/pages/orion-governance";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/churn-diagnostics/:tab?" component={ChurnDiagnostics} />
      <Route path="/risk-intelligence/:tab?" component={RiskIntelligence} />
      <Route path="/retention/:tab?" component={RetentionCenter} />
      <Route path="/business-impact/:tab?" component={BusinessImpact} />
      <Route path="/strategy/:tab?" component={StrategyInsights} />
      <Route path="/orion/overview" component={OrionOverview} />
      <Route path="/orion/data" component={OrionData} />
      <Route path="/orion/experiments" component={OrionExperiments} />
      <Route path="/orion/deploy" component={OrionDeploy} />
      <Route path="/orion/outcomes" component={OrionOutcomes} />
      <Route path="/orion/governance" component={OrionGovernance} />
      <Route component={NotFound} />
    </Switch>
  );
}

const sidebarStyle = { "--sidebar-width": "17rem", "--sidebar-width-icon": "3rem" };

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <SidebarProvider style={sidebarStyle as React.CSSProperties}>
          <div className="flex h-screen w-full">
            <AppSidebar />
            <div className="flex flex-col flex-1 min-w-0">
              <header className="flex items-center gap-2 p-2 border-b shrink-0">
                <SidebarTrigger data-testid="button-sidebar-toggle" />
                <span className="text-xs text-muted-foreground">Customer Churn Intelligence Platform</span>
              </header>
              <main className="flex-1 overflow-auto">
                <Router />
              </main>
            </div>
          </div>
        </SidebarProvider>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
