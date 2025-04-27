import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import Layout from '@/components/layout';
import { useAuth } from '@/hooks/use-auth';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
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
import MatchProgress from '@/components/ui/match-progress';
import { formatCurrency, formatDate } from '@/lib/utils';
import { 
  Eye, 
  FileText, 
  Filter, 
  Loader2, 
  MessageSquare, 
  Plus, 
  Search 
} from 'lucide-react';

const PAGE_SIZE = 10;

const Submissions = () => {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [currentTab, setCurrentTab] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  
  // Get status mapping from tab selection
  const getStatusFromTab = (tab: string) => {
    switch (tab) {
      case "pending": return "under_review";
      case "clarification": return "clarification_needed";
      case "approved": return "approved";
      case "rejected": return "rejected";
      default: return undefined;
    }
  };
  
  const status = getStatusFromTab(currentTab);
  
  const { data, isLoading, error } = useQuery({
    queryKey: ['/api/submissions', { page: currentPage, limit: PAGE_SIZE, status }],
    keepPreviousData: true,
  });
  
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    // Reset to first page when searching
    setCurrentPage(1);
  };
  
  const filteredSubmissions = data?.data?.filter(submission => 
    searchTerm === "" || 
    submission.reference?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    submission.period?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    submission.supplierName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    submission.organization?.toLowerCase().includes(searchTerm.toLowerCase())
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
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">Submissions</h1>
          
          {user?.role === 'supplier' && (
            <Button onClick={() => navigate('/upload-afp')}>
              <Plus className="h-4 w-4 mr-2" />
              New AFP Submission
            </Button>
          )}
        </div>
        
        <Card>
          <CardHeader className="pb-3">
            <div className="flex justify-between items-center">
              <CardTitle>All Applications for Payment</CardTitle>
              
              <div className="flex items-center space-x-2">
                <div className="relative w-64">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search submissions..."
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
              <TabsList className="grid grid-cols-5 w-full">
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="pending">Under Review</TabsTrigger>
                <TabsTrigger value="clarification">Clarification</TabsTrigger>
                <TabsTrigger value="approved">Approved</TabsTrigger>
                <TabsTrigger value="rejected">Rejected</TabsTrigger>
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
                    Error loading submissions: {(error as Error).message}
                  </div>
                ) : filteredSubmissions?.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    No submissions found
                  </div>
                ) : (
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Supplier</TableHead>
                          <TableHead>Period</TableHead>
                          <TableHead>Submission Date</TableHead>
                          <TableHead>AFP Value</TableHead>
                          <TableHead>Matched %</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredSubmissions?.map((submission) => (
                          <TableRow key={submission.id} className="hover:bg-gray-50">
                            <TableCell className="font-medium">
                              {user?.role === 'client' 
                                ? submission.supplierName || submission.organization 
                                : submission.reference}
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
                                
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => viewSubmission(submission.id)}
                                  title="View Documents"
                                >
                                  <FileText className="h-4 w-4 text-gray-500" />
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
                        // Show first page, last page, and pages around current page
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

export default Submissions;
