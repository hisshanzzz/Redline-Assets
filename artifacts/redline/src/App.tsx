import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Route, Switch, Router as WouterRouter } from 'wouter';

import { Shell } from '@/components/layout/Shell';
import DashboardPage from '@/pages/dashboard';
import PoliciesListPage from '@/pages/policies/list';
import PolicyDetailPage from '@/pages/policies/detail';
import RulesListPage from '@/pages/rules/list';
import ReportsListPage from '@/pages/reports/list';
import ReportDetailPage from '@/pages/reports/detail';
import RegulationsListPage from '@/pages/regulations/list';
import AuditPage from '@/pages/audit/run';
import NotFound from '@/pages/not-found';

const queryClient = new QueryClient();

function Router() {
  return (
    <Shell>
      <Switch>
        <Route path="/" component={DashboardPage} />
        <Route path="/policies" component={PoliciesListPage} />
        <Route path="/policies/:id" component={PolicyDetailPage} />
        <Route path="/rules" component={RulesListPage} />
        <Route path="/reports" component={ReportsListPage} />
        <Route path="/reports/:id" component={ReportDetailPage} />
        <Route path="/regulations" component={RegulationsListPage} />
        <Route path="/audit" component={AuditPage} />
        <Route component={NotFound} />
      </Switch>
    </Shell>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
