import { useRunAudit, getListReportsQueryKey, getGetDashboardStatsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { ActivitySquare, Loader2, ShieldCheck, CheckCircle2 } from "lucide-react";
import { Link } from "wouter";

export default function AuditPage() {
  const runAudit = useRunAudit();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleRunAudit = () => {
    runAudit.mutate(undefined, {
      onSuccess: (data) => {
        toast({ title: "Global audit complete", description: `Analyzed ${data.totalPolicies} policies.` });
        queryClient.invalidateQueries({ queryKey: getListReportsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
      },
      onError: () => {
        toast({ title: "Audit failed", variant: "destructive" });
      }
    });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-3xl mx-auto py-12">
      <div className="text-center space-y-4">
        <div className="w-20 h-20 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-primary/20">
          <ActivitySquare className="h-10 w-10 text-primary" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight text-foreground">Global Compliance Audit</h1>
        <p className="text-muted-foreground text-lg max-w-xl mx-auto">
          Execute a deep Claude-powered analysis across all active company policies against the entire PDPA rule database.
        </p>
      </div>

      {runAudit.isPending ? (
        <Card className="border-primary/50 shadow-lg relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-muted">
            <div className="h-full bg-primary animate-[pulse_2s_ease-in-out_infinite]" style={{ width: '100%' }}></div>
          </div>
          <CardContent className="p-12 text-center space-y-6">
            <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
            <div className="space-y-2">
              <h3 className="text-xl font-bold">Audit in Progress</h3>
              <p className="text-muted-foreground font-mono text-sm">Evaluating policy cross-references and semantic rule compliance...</p>
            </div>
            <div className="w-full bg-muted rounded-full h-2 mt-4 overflow-hidden">
              <div className="bg-primary h-2 rounded-full w-2/3 animate-[pulse_1s_ease-in-out_infinite]"></div>
            </div>
          </CardContent>
        </Card>
      ) : runAudit.isSuccess && runAudit.data ? (
        <Card className="border-emerald-500/30 shadow-lg bg-emerald-500/5">
          <CardContent className="p-12 text-center space-y-6">
            <CheckCircle2 className="h-16 w-16 mx-auto text-emerald-500" />
            <div className="space-y-2">
              <h3 className="text-2xl font-bold text-emerald-900 dark:text-emerald-400">Audit Complete</h3>
              <p className="text-emerald-700 dark:text-emerald-500">Successfully evaluated {runAudit.data.totalPolicies} policies.</p>
            </div>
            <div className="flex justify-center gap-4 pt-4">
              <Button asChild variant="outline" className="border-emerald-500/50 hover:bg-emerald-500/10">
                <Link href="/">View Dashboard</Link>
              </Button>
              <Button asChild className="bg-emerald-600 hover:bg-emerald-700 text-white">
                <Link href="/reports">View Generated Reports</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border-border shadow-sm">
          <CardContent className="p-12 text-center space-y-8">
            <div className="grid grid-cols-3 gap-6 text-left border-b pb-8">
              <div>
                <ShieldCheck className="h-5 w-5 text-primary mb-2" />
                <h4 className="font-bold text-sm mb-1">Deep Semantic Check</h4>
                <p className="text-xs text-muted-foreground">Goes beyond keyword matching to understand legal intent.</p>
              </div>
              <div>
                <ActivitySquare className="h-5 w-5 text-primary mb-2" />
                <h4 className="font-bold text-sm mb-1">Gap Analysis</h4>
                <p className="text-xs text-muted-foreground">Identifies missing clauses required by recent regulations.</p>
              </div>
              <div>
                <CheckCircle2 className="h-5 w-5 text-primary mb-2" />
                <h4 className="font-bold text-sm mb-1">Actionable Reports</h4>
                <p className="text-xs text-muted-foreground">Generates specific rewriting suggestions for failing policies.</p>
              </div>
            </div>

            <Button 
              size="lg" 
              className="w-full text-lg h-16 font-bold tracking-wide uppercase"
              onClick={handleRunAudit}
            >
              Initialize Global Audit
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
