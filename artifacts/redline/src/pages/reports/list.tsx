import { useListReports, useDeleteReport, getListReportsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDateTime } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Eye, Loader2, BarChart4 } from "lucide-react";

export default function ReportsListPage() {
  const { data: reports, isLoading } = useListReports();
  const deleteReport = useDeleteReport();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  const handleDelete = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    if (confirm("Delete this report?")) {
      deleteReport.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "Report deleted" });
          queryClient.invalidateQueries({ queryKey: getListReportsQueryKey() });
        }
      });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
          <BarChart4 className="h-7 w-7 text-primary" />
          Compliance Reports
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">Historical archive of AI-generated compliance audits.</p>
      </div>

      <div className="border rounded-md bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[100px]">ID</TableHead>
              <TableHead>Policy</TableHead>
              <TableHead>Result</TableHead>
              <TableHead>Date Generated</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={5} className="h-24 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" /></TableCell></TableRow>
            ) : !reports || reports.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="h-24 text-center text-muted-foreground">No reports generated yet.</TableCell></TableRow>
            ) : (
              reports.map((report) => (
                <TableRow 
                  key={report.id} 
                  className="group cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => setLocation(`/reports/${report.id}`)}
                >
                  <TableCell className="font-mono text-xs text-muted-foreground">RPT-{report.id.toString().padStart(4, '0')}</TableCell>
                  <TableCell className="font-medium">{report.policyName}</TableCell>
                  <TableCell>
                    <StatusBadge status={report.overallStatus} />
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground font-mono">
                    {formatDateTime(report.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon" asChild onClick={(e) => e.stopPropagation()}>
                        <Link href={`/reports/${report.id}`}>
                          <Eye className="h-4 w-4" />
                        </Link>
                      </Button>
                      <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={(e) => handleDelete(e, report.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
