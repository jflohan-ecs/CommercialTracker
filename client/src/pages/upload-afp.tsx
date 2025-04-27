import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { apiRequest, queryClient } from '@/lib/queryClient';
import Layout from '@/components/layout';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import FileUpload from '@/components/ui/file-upload';
import { Loader2, Save, Upload } from 'lucide-react';

// Form validation schema
const formSchema = z.object({
  reference: z.string().min(1, 'Reference is required'),
  period: z.string().min(1, 'Period is required'),
  afpValue: z.string().refine(val => !isNaN(Number(val)) && Number(val) > 0, {
    message: 'AFP value must be a positive number',
  }),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;

const UploadAFP = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  
  const [afpSummaryFile, setAfpSummaryFile] = useState<FileList | null>(null);
  const [transactionReportFile, setTransactionReportFile] = useState<FileList | null>(null);
  const [evidenceFiles, setEvidenceFiles] = useState<FileList | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      reference: '',
      period: '',
      afpValue: '',
      notes: '',
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async (data: FormData) => {
      const response = await fetch('/api/submissions', {
        method: 'POST',
        body: data,
        credentials: 'include',
      });
      
      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(errorText || 'Failed to upload submission');
      }
      
      return await response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/submissions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
      
      toast({
        title: 'Submission successful',
        description: 'Your AFP has been submitted successfully.',
      });
      
      navigate(`/submissions/${data.id}`);
    },
    onError: (error) => {
      toast({
        title: 'Submission failed',
        description: (error as Error).message,
        variant: 'destructive',
      });
    },
  });

  const onSubmit = (values: FormValues) => {
    // Validate file uploads
    if (!afpSummaryFile) {
      toast({
        title: 'Missing AFP Summary',
        description: 'Please upload an AFP Summary spreadsheet',
        variant: 'destructive',
      });
      return;
    }

    if (!transactionReportFile) {
      toast({
        title: 'Missing Transaction Report',
        description: 'Please upload a Transaction Report',
        variant: 'destructive',
      });
      return;
    }

    // Create FormData
    const formData = new FormData();
    
    // Add form values
    formData.append('reference', values.reference);
    formData.append('period', values.period);
    formData.append('afpValue', values.afpValue);
    
    if (values.notes) {
      formData.append('notes', values.notes);
    }
    
    // Add files
    if (afpSummaryFile) {
      formData.append('afpSummary', afpSummaryFile[0]);
    }
    
    if (transactionReportFile) {
      formData.append('transactionReport', transactionReportFile[0]);
    }
    
    if (evidenceFiles) {
      Array.from(evidenceFiles).forEach(file => {
        formData.append('evidence', file);
      });
    }
    
    // Submit the form
    uploadMutation.mutate(formData);
  };

  // If not a supplier, redirect to dashboard
  if (user && user.role !== 'supplier') {
    navigate('/');
    return null;
  }

  return (
    <Layout>
      <div className="max-w-5xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Submit New Application for Payment</h1>
          <p className="text-gray-500 mt-1">Upload your AFP documents for the current period</p>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
                <CardDescription>
                  Enter the details of your Application for Payment
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <FormField
                    control={form.control}
                    name="reference"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>AFP Reference</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. AFP-2023-001" {...field} />
                        </FormControl>
                        <FormDescription>
                          Your unique reference for this submission
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="period"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Period</FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. May 2023" {...field} />
                        </FormControl>
                        <FormDescription>
                          The period this AFP covers
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="afpValue"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>AFP Value (£)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            step="0.01" 
                            min="0" 
                            placeholder="0.00" 
                            {...field} 
                          />
                        </FormControl>
                        <FormDescription>
                          Total value of this submission
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Upload Documents</CardTitle>
                <CardDescription>
                  Provide the required files for your AFP submission
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <FileUpload
                    label="AFP Summary (Excel)"
                    description="Required. Must be in Excel format (.xlsx or .xls)"
                    accept=".xlsx,.xls"
                    onChange={setAfpSummaryFile}
                    required
                  />
                  
                  <FileUpload
                    label="Transaction Report (Excel/CSV)"
                    description="Required. Excel or CSV format (.xlsx, .xls, .csv)"
                    accept=".xlsx,.xls,.csv"
                    onChange={setTransactionReportFile}
                    required
                  />
                  
                  <FileUpload
                    label="Supporting Evidence (PDF/JPEG)"
                    description="Required. Multiple files allowed. PDF or images (.pdf, .jpg, .jpeg, .png)"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={setEvidenceFiles}
                    multiple
                    maxFiles={20}
                    required
                  />
                </div>
                
                <div className="mt-8 border-t border-gray-200 pt-6">
                  <FormField
                    control={form.control}
                    name="notes"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Submission Notes (Optional)</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Add any notes or explanations about this submission..."
                            className="min-h-[120px]"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Provide any additional context or explanations for this submission
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-end space-x-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/submissions')}
              >
                Cancel
              </Button>
              
              <Button
                type="button"
                variant="outline"
                disabled={uploadMutation.isPending}
              >
                <Save className="mr-2 h-4 w-4" />
                Save Draft
              </Button>
              
              <Button
                type="submit"
                disabled={uploadMutation.isPending}
              >
                {uploadMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Submit Application
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </div>
    </Layout>
  );
};

export default UploadAFP;
