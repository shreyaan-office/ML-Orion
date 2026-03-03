import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import DescriptiveAnalytics from "@/pages/descriptive";
import PredictiveAnalytics from "@/pages/predictive";
import PrescriptiveAnalytics from "@/pages/prescriptive";
import MLUpload from "@/pages/ml-upload";
import MLQuality from "@/pages/ml-quality";
import MLEDA from "@/pages/ml-eda";
import MLFeatures from "@/pages/ml-features";
import MLModelling from "@/pages/ml-modelling";
import MLOps from "@/pages/ml-ops";
import { ScrollArea } from "@/components/ui/scroll-area";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/descriptive" component={DescriptiveAnalytics} />
      <Route path="/predictive" component={PredictiveAnalytics} />
      <Route path="/prescriptive" component={PrescriptiveAnalytics} />
      <Route path="/ml/upload" component={MLUpload} />
      <Route path="/ml/quality" component={MLQuality} />
      <Route path="/ml/eda" component={MLEDA} />
      <Route path="/ml/features" component={MLFeatures} />
      <Route path="/ml/modelling" component={MLModelling} />
      <Route path="/ml/ops" component={MLOps} />
      <Route component={NotFound} />
    </Switch>
  );
}

const sidebarStyle = {
  "--sidebar-width": "16rem",
  "--sidebar-width-icon": "3rem",
};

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
                <span className="text-xs text-muted-foreground">Copper Churn Intelligence Platform</span>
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
