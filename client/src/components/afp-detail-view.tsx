import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import StatusBadge from '@/components/ui/status-badge';
import { formatCurrency, formatDate } from '@/lib/utils';
import { apiRequest, queryClient } from '@/lib/queryClient';
import {
  AlertTriangle,
  CheckCircle,
  Clock,
  Download,
  File,
  FileText,
  Folder,
  MessageSquare,
  Upload
} from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

interface AfpDetailViewProps {
  submissionId: number;
}

const AfpDetailView = ({ submissionId }: AfpDetailViewProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [clarificationMessage, setClarificationMessage] = useState('');
  const [requestingClarification, setRequestingClarification] = useState(false);

  // Get submission details
  const { data: submission, isLoading: isLoadingSubmission } = useQuery({
    queryKey: ['/api/submissions', submissionId],
  });

  // Get submission documents
  const { data: documents, isLoading: isLoadingDocuments } = useQuery({
    queryKey: ['/api/submissions', submissionId, 'documents'],
  });

  // Get transactions
  const { data: transactions, isLoading: isLoadingTransactions } = useQuery({
    queryKey: ['/api/submissions', submissionId, 'transactions'],
  });

  // Get clarifications
  const { data: clarifications, isLoading: isLoadingClarifications } = useQuery({
    queryKey: ['/api/submissions', submissionId, 'clarifications'],
  });

  // Get audit log
  const { data: auditLog, isLoading: isLoadingAuditLog } = useQuery({
    queryKey: ['/api/submissions', submissionId, 'audit-log'],
  });

  // Update submission status mutation
  const updateStatusMutation = useMutation({
    mutationFn: async ({ status }: { status: string }) => {
      await apiRequest('PATCH', `/api/submissions/${submissionId}/status`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/submissions', submissionId] });
      queryClient.invalidateQueries({ queryKey: ['/api/submissions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/dashboard'] });
      toast({
        title: 'Status updated',
        description: 'The submission status has been successfully updated.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Update failed',
        description: (error as Error).message,
        variant: 'destructive',
      });
    },
  });

  // Create clarification mutation
  const clarificationMutation = useMutation({
    mutationFn: async (data: { submissionId: number; message: string; relatedTransactionId?: number }) => {
      await apiRequest('POST', '/api/clarifications', data);
    },
    onSuccess: () => {
      setClarificationMessage('');
      setRequestingClarification(false);
      queryClient.invalidateQueries({ queryKey: ['/api/submissions', submissionId, 'clarifications'] });
      queryClient.invalidateQueries({ queryKey: ['/api/submissions', submissionId] });
      toast({
        title: 'Clarification sent',
        description: 'Your clarification request has been sent successfully.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Failed to send clarification',
        description: (error as Error).message,
        variant: 'destructive',
      });
    },
  });

  const handleStatusChange = (status: string) => {
    updateStatusMutation.mutate({ status });
  };

  const handleClarificationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clarificationMessage.trim()) return;

    clarificationMutation.mutate({
      submissionId,
      message: clarificationMessage,
    });
  };

  const downloadDocument = (documentId: number) => {
    window.open(`/api/documents/${documentId}/download`, '_blank');
  };

  if (isLoadingSubmission) {
    return (
      <div className="text-center py-8">
        <Clock className="h-8 w-8 mx-auto mb-4 text-primary-500 animate-spin" />
        <p className="text-gray-500">Loading submission details...</p>
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="text-center py-8">
        <AlertTriangle className="h-8 w-8 mx-auto mb-4 text-red-500" />
        <p className="text-red-500">Submission not found</p>
      </div>
    );
  }

  // Group documents by type
  const afpSummary = documents?.find((doc: any) => doc.documentType === 'afp_summary');
  const transactionReport = documents?.find((doc: any) => doc.documentType === 'transaction_report');
  const evidenceFiles = documents?.filter((doc: any) => doc.documentType === 'evidence') || [];

  // Count validation issues
  const missingEvidenceCount = transactions?.filter((t: any) => !t.hasEvidence).length || 0;
  const disallowedCostCount = transactions?.filter((t: any) => t.isDisallowedCost).length || 0;
  const otherIssuesCount = transactions?.filter((t: any) => t.issueType && t.issueType !== 'missing_evidence' && !t.isDisallowedCost).length || 0;

  return (
    <div className="space-y-8">
      {/* Submission Header */}
      <Card className="border-t-4 border-t-primary-500">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div>
            <CardTitle>Application for Payment: {submission.organization || submission.supplierName} - {submission.period}</CardTitle>
            <p className="text-sm text-gray-500 mt-1">
              Submitted on {formatDate(submission.submissionDate)} • Reference: {submission.reference}
            </p>
          </div>
          
          {user?.role === 'client' && (
            <div className="flex space-x-2">
              <Button variant="outline" onClick={() => handleStatusChange('clarification_needed')}>
                <MessageSquare className="mr-2 h-4 w-4" />
                Request Clarification
              </Button>
              <Button onClick={() => handleStatusChange('approved')}>
                <CheckCircle className="mr-2 h-4 w-4" />
                Approve
              </Button>
            </div>
          )}
        </CardHeader>
        
        <CardContent className="pt-4">
          <div className="bg-gray-50 p-4 rounded-md grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-gray-500">AFP Value</p>
              <p className="text-lg font-semibold text-gray-900">
                {formatCurrency(submission.afpValue)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Matched Transactions</p>
              <p className="text-lg font-semibold text-gray-900">
                {submission.matchPercentage}% 
                {transactions && (
                  <span className="text-sm font-normal text-gray-500 ml-1">
                    ({transactions.filter((t: any) => t.hasEvidence).length} of {transactions.length})
                  </span>
                )}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Missing Evidence</p>
              <p className="text-lg font-semibold text-gray-900">
                {missingEvidenceCount} 
                <span className="text-sm font-normal text-gray-500 ml-1">documents</span>
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Status</p>
              <StatusBadge status={submission.status} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Uploaded Files Section */}
      <Card>
        <CardHeader>
          <CardTitle>Uploaded Files</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* AFP Summary */}
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center">
                  <FileText className="text-primary-500 mr-2 h-5 w-5" />
                  <div>
                    <h4 className="text-sm font-medium text-gray-900">AFP Summary</h4>
                    <p className="text-xs text-gray-500">
                      {afpSummary ? afpSummary.fileName : 'Not uploaded'}
                    </p>
                  </div>
                </div>
                {afpSummary ? (
                  <CheckCircle className="text-green-500 h-4 w-4" />
                ) : (
                  <AlertTriangle className="text-red-500 h-4 w-4" />
                )}
              </div>
              {afpSummary && (
                <div className="mt-3 flex justify-end">
                  <Button 
                    variant="link" 
                    size="sm" 
                    className="text-primary-500"
                    onClick={() => downloadDocument(afpSummary.id)}
                  >
                    Download
                  </Button>
                </div>
              )}
            </div>

            {/* Transaction Report */}
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center">
                  <File className="text-primary-500 mr-2 h-5 w-5" />
                  <div>
                    <h4 className="text-sm font-medium text-gray-900">Transaction Report</h4>
                    <p className="text-xs text-gray-500">
                      {transactionReport ? transactionReport.fileName : 'Not uploaded'}
                    </p>
                  </div>
                </div>
                {transactionReport ? (
                  <CheckCircle className="text-green-500 h-4 w-4" />
                ) : (
                  <AlertTriangle className="text-red-500 h-4 w-4" />
                )}
              </div>
              {missingEvidenceCount > 0 && (
                <div className="mt-2">
                  <p className="text-xs text-amber-600 bg-amber-50 rounded p-1">
                    {missingEvidenceCount} transactions missing evidence
                  </p>
                </div>
              )}
              {transactionReport && (
                <div className="mt-1 flex justify-end">
                  <Button 
                    variant="link" 
                    size="sm" 
                    className="text-primary-500"
                    onClick={() => downloadDocument(transactionReport.id)}
                  >
                    Download
                  </Button>
                </div>
              )}
            </div>

            {/* Supporting Evidence */}
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center">
                  <Folder className="text-primary-500 mr-2 h-5 w-5" />
                  <div>
                    <h4 className="text-sm font-medium text-gray-900">Supporting Evidence</h4>
                    <p className="text-xs text-gray-500">
                      {evidenceFiles.length} files uploaded
                    </p>
                  </div>
                </div>
                {missingEvidenceCount === 0 ? (
                  <CheckCircle className="text-green-500 h-4 w-4" />
                ) : (
                  <AlertTriangle className="text-amber-500 h-4 w-4" />
                )}
              </div>
              {missingEvidenceCount > 0 && (
                <div className="mt-2">
                  <p className="text-xs text-amber-600 bg-amber-50 rounded p-1">
                    {missingEvidenceCount} documents missing
                  </p>
                </div>
              )}
              {evidenceFiles.length > 0 && (
                <div className="mt-1 flex justify-end space-x-2">
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="link" size="sm" className="text-primary-500">
                        View All
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-3xl">
                      <DialogHeader>
                        <DialogTitle>Evidence Files</DialogTitle>
                        <DialogDescription>
                          {evidenceFiles.length} supporting documents uploaded
                        </DialogDescription>
                      </DialogHeader>
                      <div className="max-h-96 overflow-y-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Filename</TableHead>
                              <TableHead>Size</TableHead>
                              <TableHead>Actions</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {evidenceFiles.map((file: any) => (
                              <TableRow key={file.id}>
                                <TableCell>{file.fileName}</TableCell>
                                <TableCell>{Math.round(file.fileSize / 1024)} KB</TableCell>
                                <TableCell>
                                  <Button 
                                    variant="ghost" 
                                    size="sm"
                                    onClick={() => downloadDocument(file.id)}
                                  >
                                    <Download className="h-4 w-4 mr-2" />
                                    Download
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Validation Issues Section */}
      {(missingEvidenceCount > 0 || disallowedCostCount > 0 || otherIssuesCount > 0) && (
        <Card>
          <CardHeader>
            <CardTitle>Validation Issues</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Issue Type</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Transaction ID</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Action Required</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions && transactions
                  .filter((t: any) => t.issueType || t.isDisallowedCost)
                  .map((transaction: any) => (
                    <TableRow key={transaction.id}>
                      <TableCell>
                        <StatusBadge 
                          status={
                            transaction.isDisallowedCost 
                              ? "potential_disallowed" 
                              : transaction.issueType || "other"
                          } 
                        />
                      </TableCell>
                      <TableCell className="max-w-xs">
                        {transaction.isDisallowedCost 
                          ? `Potential disallowed cost: ${transaction.disallowedReason}`
                          : transaction.issueDescription || transaction.description
                        }
                      </TableCell>
                      <TableCell>{transaction.transactionId}</TableCell>
                      <TableCell className="font-medium">
                        {formatCurrency(transaction.amount)}
                      </TableCell>
                      <TableCell>
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="outline" size="sm">
                              <MessageSquare className="h-3 w-3 mr-2" />
                              Request Clarification
                            </Button>
                          </DialogTrigger>
                          <DialogContent>
                            <DialogHeader>
                              <DialogTitle>Request Clarification</DialogTitle>
                              <DialogDescription>
                                Request additional information about this transaction
                              </DialogDescription>
                            </DialogHeader>
                            <form onSubmit={(e) => {
                              e.preventDefault();
                              clarificationMutation.mutate({
                                submissionId,
                                message: clarificationMessage,
                                relatedTransactionId: transaction.id
                              });
                            }}>
                              <Textarea
                                placeholder="Please provide details about your clarification request..."
                                value={clarificationMessage}
                                onChange={(e) => setClarificationMessage(e.target.value)}
                                className="min-h-[120px]"
                              />
                              <DialogFooter className="mt-4">
                                <Button type="submit" disabled={!clarificationMessage.trim()}>
                                  Send Request
                                </Button>
                              </DialogFooter>
                            </form>
                          </DialogContent>
                        </Dialog>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Clarifications Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Clarifications</CardTitle>
          <Dialog>
            <DialogTrigger asChild>
              <Button>
                <MessageSquare className="h-4 w-4 mr-2" />
                Add Clarification
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Clarification</DialogTitle>
                <DialogDescription>
                  Provide clarification or request additional information
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleClarificationSubmit}>
                <Textarea
                  placeholder="Type your clarification message here..."
                  value={clarificationMessage}
                  onChange={(e) => setClarificationMessage(e.target.value)}
                  className="min-h-[120px]"
                />
                <DialogFooter className="mt-4">
                  <Button 
                    type="submit" 
                    disabled={!clarificationMessage.trim() || clarificationMutation.isPending}
                  >
                    {clarificationMutation.isPending ? 'Sending...' : 'Submit'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {isLoadingClarifications ? (
            <p className="text-center text-gray-500">Loading clarifications...</p>
          ) : clarifications && clarifications.length > 0 ? (
            <div className="space-y-4">
              {clarifications.map((clarification: any) => (
                <div 
                  key={clarification.id} 
                  className={`p-4 rounded-lg border ${
                    clarification.userRole === 'client' 
                      ? 'bg-blue-50 border-blue-200' 
                      : 'bg-gray-50 border-gray-200'
                  }`}
                >
                  <div className="flex justify-between mb-2">
                    <div className="flex items-center">
                      <span className="font-medium">{clarification.userName}</span>
                      <span className="text-xs text-gray-500 ml-2 capitalize">({clarification.userRole})</span>
                    </div>
                    <span className="text-xs text-gray-500">
                      {formatDate(clarification.createdAt)}
                    </span>
                  </div>
                  <p className="text-gray-700">{clarification.message}</p>
                  {clarification.relatedTransactionId && (
                    <div className="mt-2 text-xs text-gray-500">
                      Related to transaction ID: {
                        transactions?.find((t: any) => t.id === clarification.relatedTransactionId)?.transactionId
                      }
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-center text-gray-500">No clarifications yet</p>
          )}
        </CardContent>
      </Card>

      {/* Audit Trail Section */}
      <Card>
        <CardHeader>
          <CardTitle>Audit Trail</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoadingAuditLog ? (
            <p className="text-center text-gray-500">Loading audit trail...</p>
          ) : auditLog && auditLog.length > 0 ? (
            <ol className="relative border-l border-gray-200 ml-3 space-y-4">
              {auditLog.map((log: any) => (
                <li key={log.id} className="mb-6 ml-6">
                  <span className="absolute flex items-center justify-center w-6 h-6 bg-blue-100 rounded-full -left-3 ring-8 ring-white">
                    {getActionIcon(log.actionType)}
                  </span>
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-medium text-gray-900 text-sm">{formatActionType(log.actionType)}</h4>
                      <p className="text-xs text-gray-500">{log.actionDetails}</p>
                      <p className="text-xs text-gray-400 mt-1">By {log.userName} ({log.userRole})</p>
                    </div>
                    <time className="text-xs text-gray-500">{formatDate(log.timestamp)}</time>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-center text-gray-500">No audit trail available</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

// Helper function to get icon for audit log action
function getActionIcon(actionType: string) {
  switch (actionType) {
    case 'submission_created':
      return <Upload className="h-4 w-4 text-blue-500" />;
    case 'document_uploaded':
      return <File className="h-4 w-4 text-blue-500" />;
    case 'clarification_requested':
    case 'clarification_responded':
      return <MessageSquare className="h-4 w-4 text-amber-500" />;
    case 'status_changed':
      return <CheckCircle className="h-4 w-4 text-green-500" />;
    case 'disallowed_cost_flagged':
      return <AlertTriangle className="h-4 w-4 text-red-500" />;
    default:
      return <Clock className="h-4 w-4 text-gray-500" />;
  }
}

// Helper function to format action type for display
function formatActionType(actionType: string): string {
  return actionType
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export default AfpDetailView;
