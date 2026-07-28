import { useGetReport } from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDateTime } from "@/lib/utils";
import { Loader2, ArrowLeft, ShieldAlert, CheckCircle2, ShieldCheck, FileText, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ReportDetailPage() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);
  const { data: report, isLoading } = useGetReport(id, { query: { enabled: !!id } as never });

  if (isLoading) {
    return <div className="p-12 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>;
  }

  if (!report) {
    return <div>Report not found</div>;
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-4xl mx-auto">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-4 -ml-3 text-muted-foreground">
          <Link href="/reports">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Archive
          </Link>
        </Button>
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="font-mono text-xs font-bold tracking-widest text-primary uppercase bg-primary/10 px-2 py-1 rounded">
                RPT-{report.id.toString().padStart(4, '0')}
              </span>
              <span className="text-sm text-muted-foreground font-mono">{formatDateTime(report.createdAt)}</span>
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center">
              {report.policyName}
            </h1>
            <div className="mt-2 text-sm text-muted-foreground flex items-center gap-1">
              <FileText className="h-4 w-4" /> 
              Target: <Link href={`/policies/${report.policyId}`} className="hover:underline text-foreground">{report.policyName}</Link>
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs uppercase tracking-widest text-muted-foreground mb-1 font-mono">Final Verdict</div>
            <StatusBadge status={report.overallStatus} className="text-sm px-3 py-1" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-3 border-t-4 border-t-primary shadow-sm bg-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Executive Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm leading-relaxed text-foreground bg-muted/30 p-4 rounded border-l-2 border-l-primary">
              {report.reportSummary || report.policySummary}
            </div>
            
            {report.recommendedActions && report.recommendedActions.length > 0 && (
              <div className="mt-6">
                <h4 className="text-sm font-bold uppercase tracking-wider text-foreground mb-3 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" /> Remediation Plan
                </h4>
                <div className="grid gap-2">
                  {report.recommendedActions.map((action, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 bg-background border rounded-md shadow-sm">
                      <div className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0 font-mono text-xs font-bold mt-0.5">
                        {i + 1}
                      </div>
                      <span className="text-sm">{action}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="md:col-span-3 space-y-4">
          <h3 className="text-lg font-bold tracking-tight mt-4">Detailed Findings</h3>
          
          {report.findings.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center text-emerald-600">
                <CheckCircle2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="font-medium text-lg">No Violations Detected</p>
                <p className="text-sm opacity-80 mt-1">The policy fully complies with all active PDPA rules.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {report.findings.map((finding, idx) => (
                <Card key={idx} className={`overflow-hidden ${finding.status === 'non_compliant' ? 'border-rose-500/30' : finding.status === 'at_risk' ? 'border-amber-500/30' : ''}`}>
                  <div className={`h-1.5 w-full ${finding.status === 'non_compliant' ? 'bg-rose-500' : finding.status === 'at_risk' ? 'bg-amber-500' : finding.status === 'needs_clarification' ? 'bg-slate-500' : 'bg-emerald-500'}`} />
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-sm font-bold bg-muted px-2 py-1 rounded border">Rule {finding.ruleId}</span>
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                        <StatusBadge status={finding.status} />
                      </div>
                    </div>
                    
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Reasoning</h4>
                        <p className="text-sm text-foreground leading-relaxed">{finding.reasoning}</p>
                      </div>
                      
                      {finding.suggestedChange && (
                        <div className="bg-amber-500/5 border border-amber-500/20 p-4 rounded-md">
                          <h4 className="text-xs font-bold text-amber-900 dark:text-amber-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                            <ShieldAlert className="h-3.5 w-3.5" /> Proposed Amendment
                          </h4>
                          <p className="text-sm text-amber-950 dark:text-amber-200 font-mono leading-relaxed">{finding.suggestedChange}</p>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
