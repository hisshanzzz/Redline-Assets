import { useState } from "react";
import { Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { 
  useListPolicies, 
  useCreatePolicy, 
  useDeletePolicy,
  useAnalyzePolicy,
  useListReports
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { getListPoliciesQueryKey, getListReportsQueryKey } from "@workspace/api-client-react";

import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate } from "@/lib/utils";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Trash2, FileSearch, Eye, Plus, Loader2 } from "lucide-react";

const policySchema = z.object({
  name: z.string().min(1, "Policy name is required"),
  content: z.string().min(10, "Policy content is required"),
});

export default function PoliciesListPage() {
  const { data: policies, isLoading } = useListPolicies();
  const { data: reports } = useListReports();
  const createPolicy = useCreatePolicy();
  const deletePolicy = useDeletePolicy();
  const analyzePolicy = useAnalyzePolicy();
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [analyzingId, setAnalyzingId] = useState<number | null>(null);

  const form = useForm<z.infer<typeof policySchema>>({
    resolver: zodResolver(policySchema),
    defaultValues: {
      name: "",
      content: "",
    },
  });

  const getLatestReportForPolicy = (policyId: number) => {
    if (!reports) return null;
    const policyReports = reports.filter(r => r.policyId === policyId);
    if (policyReports.length === 0) return null;
    return policyReports.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
  };

  const onSubmit = (values: z.infer<typeof policySchema>) => {
    createPolicy.mutate({ data: values }, {
      onSuccess: () => {
        toast({ title: "Policy created successfully" });
        setIsCreateOpen(false);
        form.reset();
        queryClient.invalidateQueries({ queryKey: getListPoliciesQueryKey() });
      },
      onError: () => {
        toast({ title: "Failed to create policy", variant: "destructive" });
      }
    });
  };

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to delete this policy? All associated reports will be lost.")) {
      deletePolicy.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "Policy deleted" });
          queryClient.invalidateQueries({ queryKey: getListPoliciesQueryKey() });
        }
      });
    }
  };

  const handleAnalyze = (id: number) => {
    setAnalyzingId(id);
    analyzePolicy.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Analysis complete" });
        queryClient.invalidateQueries({ queryKey: getListReportsQueryKey() });
      },
      onError: () => {
        toast({ title: "Analysis failed", variant: "destructive" });
      },
      onSettled: () => {
        setAnalyzingId(null);
      }
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Policies</h1>
          <p className="text-muted-foreground mt-1 text-sm">Manage internal company policies and monitor their compliance status.</p>
        </div>
        
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Policy
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[700px]">
            <DialogHeader>
              <DialogTitle>Add New Policy</DialogTitle>
              <DialogDescription>
                Paste the policy text below. It will be added to the registry for compliance auditing.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Policy Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Employee Data Retention Policy" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="content"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Policy Text</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Paste policy content here..." 
                          className="min-h-[300px] font-mono text-xs" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit" disabled={createPolicy.isPending}>
                    {createPolicy.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Policy
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="border rounded-md bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Policy Name</TableHead>
              <TableHead>Latest Status</TableHead>
              <TableHead>Last Analyzed</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                  <Loader2 className="h-6 w-6 animate-spin mx-auto" />
                </TableCell>
              </TableRow>
            ) : !policies || policies.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                  No policies found. Add one to get started.
                </TableCell>
              </TableRow>
            ) : (
              policies.map((policy) => {
                const report = getLatestReportForPolicy(policy.id);
                return (
                  <TableRow key={policy.id} className="group">
                    <TableCell className="font-medium">
                      <Link href={`/policies/${policy.id}`} className="hover:underline decoration-primary">
                        {policy.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      {report ? (
                        <StatusBadge status={report.overallStatus} />
                      ) : (
                        <span className="text-xs text-muted-foreground font-mono bg-muted px-2 py-1 rounded">UNTESTED</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm font-mono text-muted-foreground">
                      {report ? formatDate(report.createdAt) : "Never"}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handleAnalyze(policy.id)}
                          disabled={analyzingId === policy.id}
                        >
                          {analyzingId === policy.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              <FileSearch className="h-4 w-4 mr-1.5" />
                              Analyze
                            </>
                          )}
                        </Button>
                        <Button variant="ghost" size="sm" asChild>
                          <Link href={`/policies/${policy.id}`}>
                            <Eye className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDelete(policy.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
