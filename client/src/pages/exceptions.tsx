import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import Layout from '@/components/layout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import StatusBadge from '@/components/ui/status-badge';
import { formatCurrency, truncateText } from '@/lib/utils';
import { AlertTriangle, Eye, Filter, Loader2, MessageSquare, Search } from 'lucide-react';

const PAGE_SIZE = 10;

const Exceptions = () => {
  const [, navigate] = useLocation();
  const [currentTab, setCurrentTab] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');

  // Map tabs to issue types
  const getIssueTypeFromTab = (tab: string) => {
    switch (tab) {
      case 'missing_evidence': return 'missing_evidence';
      case 'value_mismatch': return 'value_mismatch';
      case 'disallowed': return 'potential_disallowed';
      default: return undefined;
    }
  };

  const issueType = getIssueTypeFromTab(currentTab);

  // Fetch exceptions data
  const { data, isLoading, error } = useQuery({
    queryKey: ['/api/exceptions', { page: currentPage, limit: PAGE_SIZE, type: issueType }],
    keepPreviousData: true,
  });

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const filteredExceptions = data?.data?.filter((exception: any) =>
    searchTerm === '' ||
    exception.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    exception.costCode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    exception.supplierName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    exception.organization?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    exception.transactionId?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalPages = Math.ceil((data?.count || 0) / PAGE_SIZE);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const viewSubmission = (id: number) => {
    navigate(`/submissions/${id}`);
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Exceptions</h1>
            <p className="text-sm text-gray-500 mt-1">
              Review and manage transaction issues requiring attention
            </p>
          </div>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex justify-between items-center">
              <CardTitle>All Exceptions</CardTitle>
              
              <div className="flex items-center space-x-2">
                <div className="relative w-64">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search exceptions..."
                    className="pl-10"
                    value={searchTerm}
                    onChange={handleSearchChange}
                  />
                </div>
                <Button variant="outline" size="icon">
                  <Filter className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>

          <Tabs defaultValue="all" value={currentTab} onValueChange={setCurrentTab}>
            <div className="px-6">
              <TabsList className="grid grid-cols-4 w-full">
                <TabsTrigger value="all">All Issues</TabsTrigger>
                <TabsTrigger value="missing_evidence">Missing Evidence</TabsTrigger>
                <TabsTrigger value="value_mismatch">Value Mismatch</TabsTrigger>
                <TabsTrigger value="disallowed">Disallowed Costs</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value={currentTab} className="m-0">
              <CardContent>
                {isLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-primary-500" />
                  </div>
                ) : error ? (
                  <div className="text-center py-8 text-gray-500">
                    Error loading exceptions: {(error as Error).message}
                  </div>
                ) : filteredExceptions?.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No exceptions found
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Supplier</TableHead>
                          <TableHead>Description</TableHead>
                          <TableHead>Transaction ID</TableHead>
                          <TableHead>Value</TableHead>
                          <TableHead>Issue Type</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredExceptions?.map((exception: any) => (
                          <TableRow key={exception.id} className="hover:bg-gray-50">
                            <TableCell className="font-medium">
                              {exception.supplierName || exception.organization}
                            </TableCell>
                            <TableCell className="max-w-xs">
                              {truncateText(exception.description, 60)}
                            </TableCell>
                            <TableCell>{exception.transactionId}</TableCell>
                            <TableCell className="font-medium">
                              {formatCurrency(exception.amount)}
                            </TableCell>
                            <TableCell>
                              {exception.isDisallowedCost ? (
                                <div className="flex items-center">
                                  <AlertTriangle className="h-4 w-4 text-red-500 mr-2" />
                                  <span className="text-sm text-red-500">
                                    {exception.disallowedReason}
                                  </span>
                                </div>
                              ) : (
                                <StatusBadge status={exception.issueType} />
                              )}
                            </TableCell>
                            <TableCell>
                              <StatusBadge status={exception.submissionStatus} />
                            </TableCell>
                            <TableCell>
                              <div className="flex space-x-2">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => viewSubmission(exception.submissionId)}
                                >
                                  <Eye className="h-4 w-4 mr-2" />
                                  View
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => viewSubmission(exception.submissionId)}
                                >
                                  <MessageSquare className="h-4 w-4 mr-2" />
                                  Clarify
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}

                {totalPages > 1 && (
                  <Pagination className="mt-4">
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious 
                          onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                          className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                        />
                      </PaginationItem>
                      
                      {[...Array(totalPages)].map((_, index) => {
                        const pageNumber = index + 1;
                        if (
                          pageNumber === 1 ||
                          pageNumber === totalPages ||
                          (pageNumber >= currentPage - 1 && pageNumber <= currentPage + 1)
                        ) {
                          return (
                            <PaginationItem key={pageNumber}>
                              <PaginationLink
                                isActive={pageNumber === currentPage}
                                onClick={() => handlePageChange(pageNumber)}
                              >
                                {pageNumber}
                              </PaginationLink>
                            </PaginationItem>
                          );
                        } else if (
                          (pageNumber === 2 && currentPage > 3) ||
                          (pageNumber === totalPages - 1 && currentPage < totalPages - 2)
                        ) {
                          return (
                            <PaginationItem key={pageNumber}>
                              <PaginationEllipsis />
                            </PaginationItem>
                          );
                        }
                        return null;
                      })}
                      
                      <PaginationItem>
                        <PaginationNext 
                          onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                          className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                )}
              </CardContent>
            </TabsContent>
          </Tabs>
        </Card>
      </div>
    </Layout>
  );
};

export default Exceptions;
