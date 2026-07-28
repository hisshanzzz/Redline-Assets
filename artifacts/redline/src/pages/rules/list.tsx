import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useListRules, useCreateRule, useDeleteRule, getListRulesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Trash2, Plus, Loader2, Scale } from "lucide-react";

const ruleSchema = z.object({
  ruleId: z.string().min(1, "Rule ID is required"),
  title: z.string().min(1, "Title is required"),
  clauseText: z.string().min(1, "Clause text is required"),
  category: z.string().min(1, "Category is required"),
});

export default function RulesListPage() {
  const { data: rules, isLoading } = useListRules();
  const createRule = useCreateRule();
  const deleteRule = useDeleteRule();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);

  const form = useForm<z.infer<typeof ruleSchema>>({
    resolver: zodResolver(ruleSchema),
    defaultValues: {
      ruleId: "",
      title: "",
      clauseText: "",
      category: "",
    },
  });

  const onSubmit = (values: z.infer<typeof ruleSchema>) => {
    createRule.mutate({ data: values }, {
      onSuccess: () => {
        toast({ title: "Rule added successfully" });
        setIsOpen(false);
        form.reset();
        queryClient.invalidateQueries({ queryKey: getListRulesQueryKey() });
      },
      onError: () => {
        toast({ title: "Failed to add rule", variant: "destructive" });
      }
    });
  };

  const handleDelete = (id: number) => {
    if (confirm("Delete this rule? This will affect future compliance audits.")) {
      deleteRule.mutate({ id }, {
        onSuccess: () => {
          toast({ title: "Rule deleted" });
          queryClient.invalidateQueries({ queryKey: getListRulesQueryKey() });
        }
      });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
            <Scale className="h-7 w-7 text-primary" />
            PDPA Rules
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">The compliance truth database used for AI auditing.</p>
        </div>
        
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Rule
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add PDPA Rule</DialogTitle>
              <DialogDescription>Define a new statutory requirement for the audit engine.</DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="ruleId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Rule ID</FormLabel>
                        <FormControl><Input placeholder="e.g. Art.12(1)" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="category"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Category</FormLabel>
                        <FormControl><Input placeholder="e.g. Data Processing" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl><Input placeholder="Short description" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="clauseText"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Statutory Clause Text</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Exact legal text..." className="font-mono text-xs h-32" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="submit" disabled={createRule.isPending}>
                    {createRule.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Add Rule
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="border rounded-md bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[120px]">Rule ID</TableHead>
              <TableHead className="w-[200px]">Category</TableHead>
              <TableHead>Title & Clause Excerpt</TableHead>
              <TableHead className="text-right w-[100px]">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={4} className="h-24 text-center"><Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" /></TableCell></TableRow>
            ) : !rules || rules.length === 0 ? (
              <TableRow><TableCell colSpan={4} className="h-24 text-center text-muted-foreground">No rules found in database.</TableCell></TableRow>
            ) : (
              rules.map((rule) => (
                <TableRow key={rule.id} className="group">
                  <TableCell className="font-mono text-xs font-bold text-primary">{rule.ruleId}</TableCell>
                  <TableCell>
                    <span className="bg-muted text-muted-foreground px-2 py-1 rounded text-xs tracking-wide uppercase">{rule.category}</span>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium text-sm mb-1">{rule.title}</div>
                    <div className="text-xs text-muted-foreground font-mono line-clamp-2 leading-relaxed opacity-70">"{rule.clauseText}"</div>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => handleDelete(rule.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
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
