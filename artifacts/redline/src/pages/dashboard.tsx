import { 
  useGetDashboardStats, 
  useGetDashboardActivity 
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { 
  ShieldAlert, 
  ShieldCheck, 
  FileText, 
  AlertCircle, 
  FileSearch,
  ActivitySquare,
  BookOpen
} from "lucide-react";
import { StatusBadge } from "@/components/ui/status-badge";

export default function DashboardPage() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: activities, isLoading: activityLoading } = useGetDashboardActivity();

  if (statsLoading || activityLoading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-48 bg-muted animate-pulse rounded"></div>
        <div className="grid grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => <div key={i} className="h-32 bg-muted animate-pulse rounded-lg"></div>)}
        </div>
      </div>
    );
  }

  const { complianceBreakdown: cb } = stats || { complianceBreakdown: { compliant: 0, at_risk: 0, non_compliant: 0, needs_clarification: 0 } };
  const totalAnalyzed = (cb?.compliant || 0) + (cb?.at_risk || 0) + (cb?.non_compliant || 0) + (cb?.needs_clarification || 0);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Compliance Health</h1>
          <p className="text-muted-foreground mt-1 text-sm">System overview and regulatory posture.</p>
        </div>
        <div className="flex gap-3">
          <Button asChild variant="outline">
            <Link href="/policies">
              <FileText className="h-4 w-4 mr-2" />
              Add Policy
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/regulations">
              <BookOpen className="h-4 w-4 mr-2" />
              New Regulation
            </Link>
          </Button>
          <Button asChild>
            <Link href="/audit">
              <ActivitySquare className="h-4 w-4 mr-2" />
              Run Global Audit
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-emerald-500/20 bg-emerald-500/5">
          <CardContent className="p-6 flex flex-col justify-center">
            <div className="flex items-center justify-between space-x-2">
              <h3 className="text-sm font-medium text-emerald-900 dark:text-emerald-400 uppercase tracking-wider font-mono">Compliant</h3>
              <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-500" />
            </div>
            <div className="mt-4 flex items-baseline text-4xl font-bold text-emerald-700 dark:text-emerald-400">
              {cb?.compliant || 0}
            </div>
          </CardContent>
        </Card>

        <Card className="border-amber-500/20 bg-amber-500/5">
          <CardContent className="p-6 flex flex-col justify-center">
            <div className="flex items-center justify-between space-x-2">
              <h3 className="text-sm font-medium text-amber-900 dark:text-amber-400 uppercase tracking-wider font-mono">At Risk</h3>
              <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-500" />
            </div>
            <div className="mt-4 flex items-baseline text-4xl font-bold text-amber-700 dark:text-amber-400">
              {cb?.at_risk || 0}
            </div>
          </CardContent>
        </Card>

        <Card className="border-rose-500/20 bg-rose-500/5">
          <CardContent className="p-6 flex flex-col justify-center">
            <div className="flex items-center justify-between space-x-2">
              <h3 className="text-sm font-medium text-rose-900 dark:text-rose-400 uppercase tracking-wider font-mono">Non-Compliant</h3>
              <ShieldAlert className="h-5 w-5 text-rose-600 dark:text-rose-500" />
            </div>
            <div className="mt-4 flex items-baseline text-4xl font-bold text-rose-700 dark:text-rose-400">
              {cb?.non_compliant || 0}
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-500/20 bg-slate-500/5">
          <CardContent className="p-6 flex flex-col justify-center">
            <div className="flex items-center justify-between space-x-2">
              <h3 className="text-sm font-medium text-slate-700 dark:text-slate-400 uppercase tracking-wider font-mono">Needs Clarification</h3>
              <FileSearch className="h-5 w-5 text-slate-600 dark:text-slate-500" />
            </div>
            <div className="mt-4 flex items-baseline text-4xl font-bold text-slate-800 dark:text-slate-300">
              {cb?.needs_clarification || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-6">
                <div className="text-sm text-muted-foreground uppercase tracking-wider font-mono">Total Policies</div>
                <div className="text-3xl font-bold mt-2">{stats?.totalPolicies}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="text-sm text-muted-foreground uppercase tracking-wider font-mono">Active Rules</div>
                <div className="text-3xl font-bold mt-2">{stats?.totalRules}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6">
                <div className="text-sm text-muted-foreground uppercase tracking-wider font-mono">Pending Regs</div>
                <div className="text-3xl font-bold mt-2 text-primary">{stats?.pendingRegulations}</div>
              </CardContent>
            </Card>
          </div>

          <Card className="col-span-2">
            <CardHeader>
              <CardTitle className="text-base font-medium">System Activity</CardTitle>
              <CardDescription>Recent audits, regulation updates, and policy changes.</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {activities?.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No recent activity.</p>
                ) : (
                  activities?.map((activity) => (
                    <div key={activity.id} className="flex items-start pb-4 border-b border-border last:border-0 last:pb-0">
                      <div className="w-2 h-2 mt-2 rounded-full bg-primary shrink-0 mr-4"></div>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium">{activity.title}</p>
                          <span className="text-xs text-muted-foreground font-mono">
                            {formatDateTime(activity.timestamp)}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2">{activity.description}</p>
                        {activity.status && (
                          <div className="pt-1">
                            <StatusBadge status={activity.status} />
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base font-medium">Coverage Ratio</CardTitle>
            <CardDescription>Percentage of policies fully compliant.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center py-8">
            <div className="relative w-48 h-48 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="40" className="stroke-muted fill-none stroke-[8]"></circle>
                {totalAnalyzed > 0 && (
                  <circle 
                    cx="50" cy="50" r="40" 
                    className="stroke-emerald-500 fill-none stroke-[8] transition-all duration-1000 ease-in-out"
                    strokeDasharray={`${(cb!.compliant / totalAnalyzed) * 251.2} 251.2`}
                  ></circle>
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-bold tracking-tighter">
                  {totalAnalyzed > 0 ? Math.round((cb!.compliant / totalAnalyzed) * 100) : 0}%
                </span>
                <span className="text-xs text-muted-foreground font-mono uppercase tracking-widest mt-1">Compliant</span>
              </div>
            </div>
            
            <div className="w-full mt-8 space-y-3">
              <div className="flex justify-between text-sm font-mono border-b border-border pb-2">
                <span className="text-muted-foreground">Total Analyzed</span>
                <span className="font-medium">{totalAnalyzed}</span>
              </div>
              <div className="flex justify-between text-sm font-mono border-b border-border pb-2">
                <span className="text-rose-500">Violations Found</span>
                <span className="font-medium text-rose-700 dark:text-rose-400">{cb?.non_compliant || 0}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
