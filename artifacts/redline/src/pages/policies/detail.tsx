import { useGetPolicy, useListReports, useAnalyzePolicy, getListReportsQueryKey } from "@workspace/api-client-react";
import { useParams } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate } from "@/lib/utils";
import { FileSearch, Loader2, ArrowLeft, ShieldAlert, CheckCircle2 } from "lucide-react";
import { Link } from "wouter";
import { useToast } from "@/hooks/use-toast";

export default function PolicyDetailPage() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: policy, isLoading: isPolicyLoading } = useGetPolicy(id, { query: { enabled: !!id } as never });
  const { data: reports, isLoading: isReportsLoading } = useListReports();
  const analyzePolicy = useAnalyzePolicy();

  if (isPolicyLoading || isReportsLoading) {
    return <div className="p-8 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  }

  if (!policy) {
    return <div>Policy not found</div>;
  }

  const policyReports = reports?.filter(r => r.policyId === id) || [];
  const latestReport = policyReports.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];

  const handleAnalyze = () => {
    analyzePolicy.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Analysis complete" });
        queryClient.invalidateQueries({ queryKey: getListReportsQueryKey() });
      },
      onError: () => {
        toast({ title: "Analysis failed", variant: "destructive" });
      }
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-5xl">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-4 -ml-3 text-muted-foreground">
          <Link href="/policies">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Policies
          </Link>
        </Button>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">{policy.name}</h1>
            <div className="flex items-center gap-3 mt-3">
              <span className="text-sm font-mono text-muted-foreground border-r border-border pr-3">ID: POL-{id.toString().padStart(4, '0')}</span>
              <span className="text-sm text-muted-foreground">Added {formatDate(policy.createdAt)}</span>
              {latestReport && (
                <>
                  <span className="text-border mx-1">•</span>
                  <StatusBadge status={latestReport.overallStatus} />
                </>
              )}
            </div>
          </div>
          <Button 
            onClick={handleAnalyze} 
            disabled={analyzePolicy.isPending}
            className="shadow-sm"
          >
            {analyzePolicy.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <FileSearch className="h-4 w-4 mr-2" />
            )}
            Run Audit Now
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-base">Policy Document</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="bg-muted/30 p-6 rounded border font-mono text-sm leading-relaxed whitespace-pre-wrap h-[600px] overflow-y-auto">
                {policy.content}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-base flex items-center justify-between">
                Latest Findings
                {latestReport && <span className="text-xs font-mono text-muted-foreground font-normal">{formatDate(latestReport.createdAt)}</span>}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 p-0">
              {!latestReport ? (
                <div className="p-6 text-sm text-muted-foreground text-center">
                  This policy has not been analyzed yet. Run an audit to generate findings.
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {latestReport.findings.length === 0 ? (
                    <div className="p-6 text-sm text-emerald-600 flex items-center justify-center gap-2">
                      <CheckCircle2 className="h-4 w-4" /> No violations found.
                    </div>
                  ) : (
                    latestReport.findings.map((finding, idx) => (
                      <div key={idx} className="p-4 space-y-3">
                        <div className="flex items-start justify-between">
                          <div className="font-mono text-xs font-bold px-1.5 py-0.5 bg-muted rounded border">Rule {finding.ruleId}</div>
                          <StatusBadge status={finding.status} />
                        </div>
                        <p className="text-sm text-foreground">{finding.reasoning}</p>
                        {finding.suggestedChange && (
                          <div className="bg-amber-500/10 border border-amber-500/20 p-3 rounded-md mt-2">
                            <h4 className="text-xs font-bold text-amber-900 dark:text-amber-500 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                              <ShieldAlert className="h-3 w-3" /> Suggested Remediation
                            </h4>
                            <p className="text-sm text-amber-950 dark:text-amber-200">{finding.suggestedChange}</p>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                  {latestReport.recommendedActions && latestReport.recommendedActions.length > 0 && (
                    <div className="p-4 bg-muted/20">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">Action Plan</h4>
                      <ul className="space-y-2">
                        {latestReport.recommendedActions.map((action, i) => (
                          <li key={i} className="text-sm flex items-start gap-2">
                            <span className="text-primary mt-0.5">•</span>
                            <span className="leading-snug">{action}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
