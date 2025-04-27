import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import multer from "multer";
import path from "path";
import fs from "fs";
import { v4 as uuidv4 } from "uuid";
import { insertSubmissionSchema, insertTransactionSchema, insertClarificationSchema } from "@shared/schema";
import * as XLSX from "xlsx";
import { z } from "zod";

// Middleware to check if user is authenticated
const isAuthenticated = (req: Request, res: Response, next: Function) => {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ message: "Unauthorized" });
};

// Middleware to check if user is a client
const isClient = (req: Request, res: Response, next: Function) => {
  if (req.isAuthenticated() && req.user?.role === "client") {
    return next();
  }
  res.status(403).json({ message: "Forbidden: Client access required" });
};

// Middleware to check if user is a supplier
const isSupplier = (req: Request, res: Response, next: Function) => {
  if (req.isAuthenticated() && req.user?.role === "supplier") {
    return next();
  }
  res.status(403).json({ message: "Forbidden: Supplier access required" });
};

// Configure multer for file uploads
const storage_config = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(process.cwd(), "uploads");
    
    // Create upload directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + uuidv4();
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage_config,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow Excel, CSV, PDF, JPG, JPEG files
    const allowedExtensions = ['.xlsx', '.xls', '.csv', '.pdf', '.jpg', '.jpeg', '.png'];
    const ext = path.extname(file.originalname).toLowerCase();
    
    if (allowedExtensions.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only Excel, CSV, PDF, and image files are allowed.') as any);
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Set up authentication routes
  setupAuth(app);

  // API routes
  
  // Get dashboard statistics
  app.get("/api/dashboard", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.id;
      const role = req.user!.role;
      
      let stats;
      if (role === "client") {
        stats = await storage.getClientDashboardStats();
      } else {
        stats = await storage.getSupplierDashboardStats(userId);
      }
      
      res.json(stats);
    } catch (error) {
      res.status(500).json({ message: "Error fetching dashboard data" });
    }
  });

  // Submission routes
  
  // Get all submissions (client gets all, supplier gets their own)
  app.get("/api/submissions", isAuthenticated, async (req, res) => {
    try {
      const userId = req.user!.id;
      const role = req.user!.role;
      
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const status = req.query.status as string;
      
      let submissions;
      if (role === "client") {
        submissions = await storage.getSubmissions({ page, limit, status });
      } else {
        submissions = await storage.getSupplierSubmissions(userId, { page, limit, status });
      }
      
      res.json(submissions);
    } catch (error) {
      res.status(500).json({ message: "Error fetching submissions" });
    }
  });

  // Get a single submission by ID
  app.get("/api/submissions/:id", isAuthenticated, async (req, res) => {
    try {
      const submissionId = parseInt(req.params.id);
      const submission = await storage.getSubmissionById(submissionId);
      
      if (!submission) {
        return res.status(404).json({ message: "Submission not found" });
      }
      
      // Check if user has access (client can see all, supplier can only see their own)
      if (req.user!.role === "supplier" && submission.supplierId !== req.user!.id) {
        return res.status(403).json({ message: "You don't have access to this submission" });
      }
      
      res.json(submission);
    } catch (error) {
      res.status(500).json({ message: "Error fetching submission" });
    }
  });

  // Create a new submission
  app.post("/api/submissions", isSupplier, upload.fields([
    { name: 'afpSummary', maxCount: 1 },
    { name: 'transactionReport', maxCount: 1 },
    { name: 'evidence', maxCount: 20 }
  ]), async (req, res) => {
    try {
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      const submissionData = req.body;
      
      // Validate submission data
      const validatedData = insertSubmissionSchema.parse({
        ...submissionData,
        supplierId: req.user!.id,
        afpValue: parseFloat(submissionData.afpValue),
      });
      
      // Create submission record
      const submission = await storage.createSubmission(validatedData);
      
      // Process uploaded files
      if (files.afpSummary && files.afpSummary.length > 0) {
        const afpSummaryFile = files.afpSummary[0];
        await storage.createDocument({
          submissionId: submission.id,
          fileName: afpSummaryFile.originalname,
          fileType: afpSummaryFile.mimetype,
          fileSize: afpSummaryFile.size,
          filePath: afpSummaryFile.path,
          documentType: "afp_summary",
        });
        
        // Parse AFP Summary (Excel) to extract data
        try {
          const workbook = XLSX.readFile(afpSummaryFile.path);
          const worksheet = workbook.Sheets[workbook.SheetNames[0]];
          const afpData = XLSX.utils.sheet_to_json(worksheet);
          
          // Process AFP data
          // Implementation would depend on the exact format of the AFP summary
        } catch (parseError) {
          console.error("Error parsing AFP Summary:", parseError);
          // Continue processing - we don't reject the upload for parsing errors
        }
      }
      
      if (files.transactionReport && files.transactionReport.length > 0) {
        const transactionReportFile = files.transactionReport[0];
        await storage.createDocument({
          submissionId: submission.id,
          fileName: transactionReportFile.originalname,
          fileType: transactionReportFile.mimetype,
          fileSize: transactionReportFile.size,
          filePath: transactionReportFile.path,
          documentType: "transaction_report",
        });
        
        // Parse Transaction Report (Excel/CSV) to extract transactions
        try {
          const workbook = XLSX.readFile(transactionReportFile.path);
          const worksheet = workbook.Sheets[workbook.SheetNames[0]];
          const transactions = XLSX.utils.sheet_to_json(worksheet);
          
          // Process transactions and save to database
          for (const transaction of transactions) {
            // Map transaction data to our schema
            // This is a simplified example - actual implementation would map fields based on file format
            await storage.createTransaction({
              submissionId: submission.id,
              transactionId: transaction.id?.toString() || transaction.transaction_id?.toString() || uuidv4(),
              description: transaction.description?.toString() || "",
              costCode: transaction.cost_code?.toString() || transaction.costCode?.toString() || "",
              amount: parseFloat(transaction.amount?.toString() || "0"),
            });
          }
        } catch (parseError) {
          console.error("Error parsing Transaction Report:", parseError);
          // Continue processing - we don't reject the upload for parsing errors
        }
      }
      
      if (files.evidence && files.evidence.length > 0) {
        for (const evidenceFile of files.evidence) {
          await storage.createDocument({
            submissionId: submission.id,
            fileName: evidenceFile.originalname,
            fileType: evidenceFile.mimetype,
            fileSize: evidenceFile.size,
            filePath: evidenceFile.path,
            documentType: "evidence",
          });
        }
      }
      
      // Create audit log entry
      await storage.createAuditLog({
        userId: req.user!.id,
        submissionId: submission.id,
        actionType: "submission_created",
        actionDetails: `Submission created with reference ${submission.reference}`,
      });
      
      // Perform validation on the submission
      // This could be moved to a background process in a production environment
      await validateSubmission(submission.id);
      
      res.status(201).json(submission);
    } catch (error) {
      console.error("Error creating submission:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid submission data", errors: error.errors });
      }
      res.status(500).json({ message: "Error creating submission" });
    }
  });

  // Update submission status
  app.patch("/api/submissions/:id/status", isClient, async (req, res) => {
    try {
      const submissionId = parseInt(req.params.id);
      const { status } = req.body;
      
      const submission = await storage.getSubmissionById(submissionId);
      if (!submission) {
        return res.status(404).json({ message: "Submission not found" });
      }
      
      const updatedSubmission = await storage.updateSubmissionStatus(submissionId, status);
      
      // Create audit log entry
      await storage.createAuditLog({
        userId: req.user!.id,
        submissionId: submissionId,
        actionType: "status_changed",
        actionDetails: `Submission status changed to ${status}`,
      });
      
      res.json(updatedSubmission);
    } catch (error) {
      res.status(500).json({ message: "Error updating submission status" });
    }
  });

  // Get disallowed costs for a submission
  app.get("/api/submissions/:id/disallowed-costs", isAuthenticated, async (req, res) => {
    try {
      const submissionId = parseInt(req.params.id);
      
      const submission = await storage.getSubmissionById(submissionId);
      if (!submission) {
        return res.status(404).json({ message: "Submission not found" });
      }
      
      // Check if user has access (client can see all, supplier can only see their own)
      if (req.user!.role === "supplier" && submission.supplierId !== req.user!.id) {
        return res.status(403).json({ message: "You don't have access to this submission" });
      }
      
      const disallowedCosts = await storage.getDisallowedCosts(submissionId);
      res.json(disallowedCosts);
    } catch (error) {
      res.status(500).json({ message: "Error fetching disallowed costs" });
    }
  });

  // Get documents for a submission
  app.get("/api/submissions/:id/documents", isAuthenticated, async (req, res) => {
    try {
      const submissionId = parseInt(req.params.id);
      
      const submission = await storage.getSubmissionById(submissionId);
      if (!submission) {
        return res.status(404).json({ message: "Submission not found" });
      }
      
      // Check if user has access
      if (req.user!.role === "supplier" && submission.supplierId !== req.user!.id) {
        return res.status(403).json({ message: "You don't have access to this submission" });
      }
      
      const documents = await storage.getDocumentsBySubmissionId(submissionId);
      res.json(documents);
    } catch (error) {
      res.status(500).json({ message: "Error fetching documents" });
    }
  });

  // Get transactions for a submission
  app.get("/api/submissions/:id/transactions", isAuthenticated, async (req, res) => {
    try {
      const submissionId = parseInt(req.params.id);
      
      const submission = await storage.getSubmissionById(submissionId);
      if (!submission) {
        return res.status(404).json({ message: "Submission not found" });
      }
      
      // Check if user has access
      if (req.user!.role === "supplier" && submission.supplierId !== req.user!.id) {
        return res.status(403).json({ message: "You don't have access to this submission" });
      }
      
      const transactions = await storage.getTransactionsBySubmissionId(submissionId);
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ message: "Error fetching transactions" });
    }
  });

  // Download a document
  app.get("/api/documents/:id/download", isAuthenticated, async (req, res) => {
    try {
      const documentId = parseInt(req.params.id);
      const document = await storage.getDocumentById(documentId);
      
      if (!document) {
        return res.status(404).json({ message: "Document not found" });
      }
      
      // Check if user has access to the document's submission
      const submission = await storage.getSubmissionById(document.submissionId);
      if (req.user!.role === "supplier" && submission?.supplierId !== req.user!.id) {
        return res.status(403).json({ message: "You don't have access to this document" });
      }
      
      // Serve the file
      res.download(document.filePath, document.fileName);
    } catch (error) {
      res.status(500).json({ message: "Error downloading document" });
    }
  });

  // Create clarification request
  app.post("/api/clarifications", isAuthenticated, async (req, res) => {
    try {
      const clarificationData = req.body;
      
      // Validate clarification data
      const validatedData = insertClarificationSchema.parse({
        ...clarificationData,
        userId: req.user!.id,
      });
      
      // Check if user has access to the submission
      const submission = await storage.getSubmissionById(validatedData.submissionId);
      if (!submission) {
        return res.status(404).json({ message: "Submission not found" });
      }
      
      // Clients can request clarification for any submission
      // Suppliers can only respond to their own submissions
      if (req.user!.role === "supplier" && submission.supplierId !== req.user!.id) {
        return res.status(403).json({ message: "You don't have access to this submission" });
      }
      
      const clarification = await storage.createClarification(validatedData);
      
      // Create audit log entry
      await storage.createAuditLog({
        userId: req.user!.id,
        submissionId: validatedData.submissionId,
        actionType: "clarification_requested",
        actionDetails: "Clarification requested",
      });
      
      // If this is a client requesting clarification, update submission status
      if (req.user!.role === "client" && submission.status !== "clarification_needed") {
        await storage.updateSubmissionStatus(submission.id, "clarification_needed");
      }
      
      res.status(201).json(clarification);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid clarification data", errors: error.errors });
      }
      res.status(500).json({ message: "Error creating clarification request" });
    }
  });

  // Get clarifications for a submission
  app.get("/api/submissions/:id/clarifications", isAuthenticated, async (req, res) => {
    try {
      const submissionId = parseInt(req.params.id);
      
      const submission = await storage.getSubmissionById(submissionId);
      if (!submission) {
        return res.status(404).json({ message: "Submission not found" });
      }
      
      // Check if user has access
      if (req.user!.role === "supplier" && submission.supplierId !== req.user!.id) {
        return res.status(403).json({ message: "You don't have access to this submission" });
      }
      
      const clarifications = await storage.getClarificationsBySubmissionId(submissionId);
      res.json(clarifications);
    } catch (error) {
      res.status(500).json({ message: "Error fetching clarifications" });
    }
  });

  // Get audit log for a submission
  app.get("/api/submissions/:id/audit-log", isAuthenticated, async (req, res) => {
    try {
      const submissionId = parseInt(req.params.id);
      
      const submission = await storage.getSubmissionById(submissionId);
      if (!submission) {
        return res.status(404).json({ message: "Submission not found" });
      }
      
      // Check if user has access
      if (req.user!.role === "supplier" && submission.supplierId !== req.user!.id) {
        return res.status(403).json({ message: "You don't have access to this submission" });
      }
      
      const auditLog = await storage.getAuditLogBySubmissionId(submissionId);
      res.json(auditLog);
    } catch (error) {
      res.status(500).json({ message: "Error fetching audit log" });
    }
  });

  // Get all disallowed cost rules
  app.get("/api/disallowed-cost-rules", isAuthenticated, async (req, res) => {
    try {
      const rules = await storage.getDisallowedCostRules();
      res.json(rules);
    } catch (error) {
      res.status(500).json({ message: "Error fetching disallowed cost rules" });
    }
  });

  // Get exceptions (issues) for client dashboard
  app.get("/api/exceptions", isClient, async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const type = req.query.type as string;
      
      const exceptions = await storage.getExceptions({ page, limit, type });
      res.json(exceptions);
    } catch (error) {
      res.status(500).json({ message: "Error fetching exceptions" });
    }
  });

  // Create HTTP server
  const httpServer = createServer(app);

  return httpServer;
}

// Helper function to validate a submission
async function validateSubmission(submissionId: number) {
  try {
    // Get submission details
    const submission = await storage.getSubmissionById(submissionId);
    if (!submission) {
      return;
    }
    
    // Get all documents for this submission
    const documents = await storage.getDocumentsBySubmissionId(submissionId);
    
    // Get all transactions for this submission
    const transactions = await storage.getTransactionsBySubmissionId(submissionId);
    
    // Check for AFP Summary
    const afpSummary = documents.find(doc => doc.documentType === "afp_summary");
    if (!afpSummary) {
      // Flag missing AFP summary
      // In a real implementation, you'd record this issue
    }
    
    // Check for Transaction Report
    const transactionReport = documents.find(doc => doc.documentType === "transaction_report");
    if (!transactionReport) {
      // Flag missing transaction report
    }
    
    // Check for evidence files
    const evidenceFiles = documents.filter(doc => doc.documentType === "evidence");
    
    // Check for transactions without evidence
    let matchedCount = 0;
    for (const transaction of transactions) {
      // In a real implementation, you'd have a more sophisticated matching algorithm
      // This is a simplified example
      const possibleMatches = evidenceFiles.filter(file => {
        return file.fileName.includes(transaction.transactionId) || 
               file.fileName.includes(transaction.costCode);
      });
      
      if (possibleMatches.length > 0) {
        matchedCount++;
        await storage.updateTransactionEvidence(transaction.id, true);
        
        // Record the relationship between transaction and document
        for (const match of possibleMatches) {
          await storage.createTransactionDocumentLink(transaction.id, match.id);
        }
      } else {
        // Flag transaction as missing evidence
        await storage.updateTransactionIssue(
          transaction.id, 
          "missing_evidence", 
          "No supporting evidence found for this transaction"
        );
      }
    }
    
    // Calculate match percentage
    const matchPercentage = transactions.length > 0 
      ? Math.round((matchedCount / transactions.length) * 100) 
      : 0;
    
    // Update submission match percentage
    await storage.updateSubmissionMatchPercentage(submissionId, matchPercentage);
    
    // Check for disallowed costs based on keywords
    const disallowedCostRules = await storage.getDisallowedCostRules();
    
    for (const transaction of transactions) {
      for (const rule of disallowedCostRules) {
        const keywords = rule.keywordMatches;
        
        const matchesKeyword = keywords.some(keyword => 
          transaction.description.toLowerCase().includes(keyword.toLowerCase()) ||
          transaction.costCode.toLowerCase().includes(keyword.toLowerCase())
        );
        
        if (matchesKeyword) {
          // Flag as potential disallowed cost
          await storage.updateTransactionDisallowed(
            transaction.id,
            true,
            rule.necReference,
            "potential_disallowed",
            `Potential ${rule.ruleName}: ${rule.description}`
          );
          break;
        }
      }
    }
  } catch (error) {
    console.error("Error validating submission:", error);
  }
}
