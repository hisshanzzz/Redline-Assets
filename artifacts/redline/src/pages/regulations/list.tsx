import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { 
  useListRegulations, 
  useCreateRegulation, 
  useProcessRegulation,
  getListRegulationsQueryKey 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatDate, formatDateTime } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Plus, Loader2, BookOpen, BrainCircuit, ShieldAlert, CheckCircle2, Link } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const regSchema = z.object({
  title: z.string().min(1, "Title is required"),
  content: z.string().min(10, "Content is required"),
});

export default function RegulationsListPage() {
  const { data: regulations, isLoading } = useListRegulations();
  const createRegulation = useCreateRegulation();
  const processRegulation = useProcessRegulation();
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [processingId, setProcessingId] = useState<number | null>(null);

  const form = useForm<z.infer<typeof regSchema>>({
    resolver: zodResolver(regSchema),
    defaultValues: {
      title: "",
      content: "",
    },
  });

  const onSubmit = (values: z.infer<typeof regSchema>) => {
    createRegulation.mutate({ data: values }, {
      onSuccess: () => {
        toast({ title: "Regulation ingested" });
        setIsOpen(false);
        form.reset();
        queryClient.invalidateQueries({ queryKey: getListRegulationsQueryKey() });
      },
      onError: () => {
        toast({ title: "Ingestion failed", variant: "destructive" });
      }
    });
  };

  const handleProcess = (id: number) => {
    setProcessingId(id);
    processRegulation.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "Analysis complete" });
        queryClient.invalidateQueries({ queryKey: getListRegulationsQueryKey() });
      },
      onError: () => {
        toast({ title: "Analysis failed", variant: "destructive" });
      },
      onSettled: () => {
        setProcessingId(null);
      }
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
            <BookOpen className="h-7 w-7 text-primary" />
            Regulation Monitor
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">Ingest raw legal text and let AI determine relevance and extract actionable rules.</p>
        </div>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Ingest Regulation
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[700px]">
            <DialogHeader>
              <DialogTitle>Ingest Legal Update</DialogTitle>
              <DialogDescription>
                Paste the raw text of the new regulation or guidance. AI will process it for relevance.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Source Title / Citation</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Data Protection Authority Guidelines v2.1" {...field} />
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
                      <FormLabel>Raw Legal Text</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Paste the regulation text here..." 
                          className="min-h-[250px] font-mono text-xs" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit" disabled={createRegulation.isPending}>
                    {createRegulation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Submit for Processing
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4">
        {isLoading ? (
          <div className="p-12 flex justify-center"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
        ) : !regulations || regulations.length === 0 ? (
          <div className="text-center p-12 border rounded-md bg-card text-muted-foreground">
            No regulation updates.
          </div>
        ) : (
          regulations.map((reg) => (
            <Card key={reg.id} className="overflow-hidden">
              <div className="flex flex-col md:flex-row">
                <div className="flex-1 p-6 border-b md:border-b-0 md:border-r border-border">
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="font-bold text-lg">{reg.title}</h3>
                    <StatusBadge status={reg.status} />
                  </div>
                  <div className="text-xs font-mono text-muted-foreground mb-4">
                    Ingested: {formatDateTime(reg.createdAt)} 
                    {reg.processedAt && ` • Processed: ${formatDateTime(reg.processedAt)}`}
                  </div>
                  
                  {reg.status === "pending" ? (
                    <div className="text-sm text-muted-foreground line-clamp-3 font-mono opacity-60">
                      {reg.content}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-xs uppercase tracking-wider font-bold text-muted-foreground mb-1">AI Relevance Analysis</h4>
                        <p className="text-sm leading-relaxed">{reg.relevanceReasoning}</p>
                      </div>
                      
                      {reg.requirement && (
                        <div className="bg-primary/5 border border-primary/20 p-4 rounded-md">
                          <h4 className="text-xs uppercase tracking-wider font-bold text-primary mb-2 flex items-center gap-1.5">
                            <BrainCircuit className="h-4 w-4" /> Extracted Requirement
                          </h4>
                          <p className="text-sm font-mono leading-relaxed mb-3">{reg.requirement.requirement}</p>
                          
                          <div className="flex flex-wrap gap-2">
                            {reg.requirement.affectsCategories.map((cat, i) => (
                              <span key={i} className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 bg-background border rounded text-muted-foreground">
                                {cat}
                              </span>
                            ))}
                          </div>

                          {reg.requirement.ambiguous && (
                            <div className="mt-3 p-3 bg-amber-500/10 text-amber-900 dark:text-amber-400 text-sm rounded border border-amber-500/20 flex items-start gap-2">
                              <ShieldAlert className="h-4 w-4 mt-0.5 shrink-0" />
                              <div>
                                <strong className="block mb-1">Ambiguity Flag</strong>
                                {reg.requirement.ambiguityNote}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                
                <div className="w-full md:w-[350px] bg-muted/20 p-6 flex flex-col justify-center">
                  {reg.status === "pending" ? (
                    <div className="text-center space-y-4">
                      <BrainCircuit className="h-10 w-10 mx-auto text-muted-foreground opacity-50" />
                      <div>
                        <h4 className="font-medium text-sm">Awaiting Processing</h4>
                        <p className="text-xs text-muted-foreground mt-1">AI needs to analyze this text for rule extraction and policy impact.</p>
                      </div>
                      <Button 
                        onClick={() => handleProcess(reg.id)} 
                        disabled={processingId === reg.id}
                        className="w-full"
                      >
                        {processingId === reg.id ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <BrainCircuit className="h-4 w-4 mr-2" />}
                        Process with AI
                      </Button>
                    </div>
                  ) : reg.status === "irrelevant" ? (
                    <div className="text-center text-muted-foreground">
                      <CheckCircle2 className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p className="text-sm font-medium">No action required</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <h4 className="text-xs uppercase tracking-wider font-bold text-muted-foreground flex items-center justify-between">
                        Affected Policies
                        <span className="bg-muted text-foreground px-2 py-0.5 rounded-full">{reg.affectedPolicies?.length || 0}</span>
                      </h4>
                      {reg.affectedPolicies && reg.affectedPolicies.length > 0 ? (
                        <div className="space-y-2">
                          {reg.affectedPolicies.map((ap, i) => (
                            <div key={i} className="bg-background border p-3 rounded-md shadow-sm">
                              <div className="font-medium text-sm text-primary line-clamp-1">{ap.policyName}</div>
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{ap.relevanceReason}</p>
                            </div>
                          ))}
                          <Button variant="outline" size="sm" className="w-full mt-2" asChild>
                            <Link href="/audit">Schedule Audit</Link>
                          </Button>
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground text-center py-4">No specific policies directly affected.</p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
