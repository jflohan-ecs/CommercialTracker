import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import StatusBadge from '@/components/ui/status-badge';
import { formatCurrency, truncateText } from '@/lib/utils';
import { AlertTriangle, Eye, FileText, MessageSquare } from 'lucide-react';

interface DisallowedCostsTableProps {
  submissionId?: number;
  limit?: number;
}

const DisallowedCostsTable = ({ submissionId, limit }: DisallowedCostsTableProps) => {
  const [, navigate] = useLocation();
  
  const queryKey = submissionId 
    ? ['/api/submissions', submissionId, 'disallowed-costs']
    : ['/api/exceptions', { type: 'potential_disallowed', limit }];
  
  const { data, isLoading, error } = useQuery({ queryKey });

  const viewSubmission = (id: number) => {
    navigate(`/submissions/${id}`);
  };

  if (isLoading) {
    return (
      <div className="text-center py-6">
        <p className="text-gray-500">Loading disallowed costs...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-6">
        <p className="text-red-500">Error loading disallowed costs: {(error as Error).message}</p>
      </div>
    );
  }

  const disallowedCosts = submissionId ? data : data?.data;
  
  if (!disallowedCosts || disallowedCosts.length === 0) {
    return (
      <div className="text-center py-6">
        <p className="text-gray-500">No disallowed costs found</p>
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Supplier</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Cost Code</TableHead>
            <TableHead>Value</TableHead>
            <TableHead>Rule Triggered</TableHead>
            <TableHead>Evidence Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {disallowedCosts.map((cost: any) => (
            <TableRow key={cost.id} className="hover:bg-gray-50">
              <TableCell className="font-medium">
                {cost.supplierName || cost.organization || ""}
              </TableCell>
              <TableCell className="max-w-xs">
                {truncateText(cost.description, 60)}
              </TableCell>
              <TableCell>
                {cost.costCode}
              </TableCell>
              <TableCell className="font-medium">
                {formatCurrency(cost.amount)}
              </TableCell>
              <TableCell className="text-red-500">
                {cost.disallowedReason}
              </TableCell>
              <TableCell>
                <StatusBadge status={cost.hasEvidence ? "Complete" : "Missing"} />
              </TableCell>
              <TableCell>
                <div className="flex space-x-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => viewSubmission(cost.submissionId)}
                    title="View Submission"
                  >
                    <Eye className="h-4 w-4 text-primary-500" />
                  </Button>
                  
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => viewSubmission(cost.submissionId)}
                    title="Request Clarification"
                  >
                    <MessageSquare className="h-4 w-4 text-amber-500" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      
      {!submissionId && (
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
          <Button 
            variant="link" 
            onClick={() => navigate('/exceptions')}
            className="text-primary-600 hover:text-primary-500 p-0 h-auto font-medium"
          >
            View all disallowed costs
          </Button>
        </div>
      )}
    </div>
  );
};

export default DisallowedCostsTable;
