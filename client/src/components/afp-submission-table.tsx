import React from 'react';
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
import MatchProgress from '@/components/ui/match-progress';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Eye, MessageSquare } from 'lucide-react';

interface Submission {
  id: number;
  reference: string;
  period: string;
  submissionDate: string;
  afpValue: string | number;
  matchPercentage: number;
  status: string;
  supplierName?: string;
  organization?: string;
}

interface AfpSubmissionTableProps {
  submissions: Submission[];
}

const AfpSubmissionTable = ({ submissions }: AfpSubmissionTableProps) => {
  const [, navigate] = useLocation();

  const viewSubmission = (id: number) => {
    navigate(`/submissions/${id}`);
  };

  if (!submissions || submissions.length === 0) {
    return (
      <div className="text-center py-6">
        <p className="text-gray-500">No submissions found</p>
      </div>
    );
  }

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Supplier/Reference</TableHead>
            <TableHead>Period</TableHead>
            <TableHead>Submission Date</TableHead>
            <TableHead>AFP Value</TableHead>
            <TableHead>Matched %</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {submissions.map((submission) => (
            <TableRow key={submission.id} className="hover:bg-gray-50">
              <TableCell className="font-medium">
                {submission.supplierName || submission.organization || submission.reference}
              </TableCell>
              <TableCell>{submission.period}</TableCell>
              <TableCell>{formatDate(submission.submissionDate)}</TableCell>
              <TableCell className="font-medium">
                {formatCurrency(submission.afpValue)}
              </TableCell>
              <TableCell>
                <MatchProgress percentage={submission.matchPercentage} />
              </TableCell>
              <TableCell>
                <StatusBadge status={submission.status} />
              </TableCell>
              <TableCell>
                <div className="flex space-x-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => viewSubmission(submission.id)}
                    title="View Details"
                  >
                    <Eye className="h-4 w-4 text-primary-500" />
                  </Button>
                  
                  {submission.status === "clarification_needed" && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => viewSubmission(submission.id)}
                      title="Respond to Clarification"
                    >
                      <MessageSquare className="h-4 w-4 text-amber-500" />
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default AfpSubmissionTable;
