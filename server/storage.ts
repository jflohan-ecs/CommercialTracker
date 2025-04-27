import {
  users, submissions, documents, transactions, clarifications, auditLogs, disallowedCostRules,
  transactionsToDocuments, type User, type InsertUser, type Submission, type InsertSubmission,
  type Document, type InsertDocument, type Transaction, type InsertTransaction, 
  type Clarification, type InsertClarification, type AuditLog, type InsertAuditLog,
  type DisallowedCostRule, type InsertDisallowedCostRule
} from "@shared/schema";
import { db } from "./db";
import { eq, and, or, desc, sql, ne } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Dashboard statistics
  getClientDashboardStats(): Promise<any>;
  getSupplierDashboardStats(supplierId: number): Promise<any>;
  
  // Submission operations
  getSubmissions(options: { page: number, limit: number, status?: string }): Promise<{ data: Submission[], count: number }>;
  getSupplierSubmissions(supplierId: number, options: { page: number, limit: number, status?: string }): Promise<{ data: Submission[], count: number }>;
  getSubmissionById(id: number): Promise<Submission | undefined>;
  createSubmission(submission: InsertSubmission): Promise<Submission>;
  updateSubmissionStatus(id: number, status: string): Promise<Submission>;
  updateSubmissionMatchPercentage(id: number, percentage: number): Promise<Submission>;
  
  // Document operations
  getDocumentsBySubmissionId(submissionId: number): Promise<Document[]>;
  getDocumentById(id: number): Promise<Document | undefined>;
  createDocument(document: InsertDocument): Promise<Document>;
  
  // Transaction operations
  getTransactionsBySubmissionId(submissionId: number): Promise<Transaction[]>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  updateTransactionEvidence(id: number, hasEvidence: boolean): Promise<Transaction>;
  updateTransactionIssue(id: number, issueType: string, issueDescription: string): Promise<Transaction>;
  updateTransactionDisallowed(id: number, isDisallowed: boolean, reason: string, issueType: string, issueDescription: string): Promise<Transaction>;
  getDisallowedCosts(submissionId: number): Promise<Transaction[]>;
  createTransactionDocumentLink(transactionId: number, documentId: number): Promise<void>;
  
  // Clarification operations
  getClarificationsBySubmissionId(submissionId: number): Promise<Clarification[]>;
  createClarification(clarification: InsertClarification): Promise<Clarification>;
  
  // Audit log operations
  getAuditLogBySubmissionId(submissionId: number): Promise<AuditLog[]>;
  createAuditLog(auditLog: Partial<InsertAuditLog>): Promise<AuditLog>;
  
  // Disallowed cost rules operations
  getDisallowedCostRules(): Promise<DisallowedCostRule[]>;
  
  // Exceptions for client dashboard
  getExceptions(options: { page: number, limit: number, type?: string }): Promise<any>;
  
  // Session store for authentication
  sessionStore: session.Store;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.Store;
  
  constructor() {
    const PostgresSessionStore = connectPg(session);
    this.sessionStore = new PostgresSessionStore({ pool, createTableIfMissing: true });
    
    // Initialize default disallowed cost rules if they don't exist
    this.initializeDisallowedCostRules();
  }
  
  private async initializeDisallowedCostRules() {
    const rules = await db.select().from(disallowedCostRules);
    
    if (rules.length === 0) {
      // Add default NEC4 disallowed cost rules
      const defaultRules = [
        {
          ruleName: "Defective Work",
          necReference: "NEC4 11.2(25)",
          keywordMatches: ["rework", "defect", "repair", "remedial", "fix", "redo"],
          description: "Costs related to correcting defective work or equipment",
        },
        {
          ruleName: "Finance Charges",
          necReference: "NEC4 11.2(23)",
          keywordMatches: ["interest", "finance charge", "late payment", "finance cost"],
          description: "Finance charges or interest payments",
        },
        {
          ruleName: "Negligence or Breach",
          necReference: "NEC4 11.2(24)",
          keywordMatches: ["negligence", "breach", "fail to comply", "breach of contract"],
          description: "Costs due to negligence or breach of contract",
        },
        {
          ruleName: "Indirect Costs",
          necReference: "NEC4 11.2(22)",
          keywordMatches: ["head office", "overhead", "profit", "indirect"],
          description: "Indirect costs not related to Defined Cost",
        }
      ];
      
      for (const rule of defaultRules) {
        await db.insert(disallowedCostRules).values(rule);
      }
    }
  }
  
  // User operations
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }
  
  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }
  
  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }
  
  // Dashboard statistics
  async getClientDashboardStats(): Promise<any> {
    // Get counts of submissions by status
    const pendingReviewCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(submissions)
      .where(eq(submissions.status, "under_review"));
    
    const clarificationNeededCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(submissions)
      .where(eq(submissions.status, "clarification_needed"));
    
    const approvedCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(submissions)
      .where(eq(submissions.status, "approved"));
    
    // Get disallowed costs count
    const disallowedQuery = await db
      .select({ count: sql<number>`count(*)` })
      .from(transactions)
      .where(eq(transactions.isDisallowedCost, true));
    
    // Get sum of AFP values by status
    const pendingReviewSum = await db
      .select({ sum: sql<string>`sum(${submissions.afpValue})` })
      .from(submissions)
      .where(eq(submissions.status, "under_review"));
    
    const clarificationNeededSum = await db
      .select({ sum: sql<string>`sum(${submissions.afpValue})` })
      .from(submissions)
      .where(eq(submissions.status, "clarification_needed"));
    
    const approvedSum = await db
      .select({ sum: sql<string>`sum(${submissions.afpValue})` })
      .from(submissions)
      .where(eq(submissions.status, "approved"));
    
    const disallowedSum = await db
      .select({ sum: sql<string>`sum(${transactions.amount})` })
      .from(transactions)
      .where(eq(transactions.isDisallowedCost, true));
    
    // Get recent submissions
    const recentSubmissions = await db
      .select({
        id: submissions.id,
        reference: submissions.reference,
        period: submissions.period,
        submissionDate: submissions.submissionDate,
        afpValue: submissions.afpValue,
        matchPercentage: submissions.matchPercentage,
        status: submissions.status,
        supplierId: submissions.supplierId,
        supplierName: users.fullName,
        organization: users.organization
      })
      .from(submissions)
      .innerJoin(users, eq(submissions.supplierId, users.id))
      .orderBy(desc(submissions.submissionDate))
      .limit(10);
    
    return {
      counts: {
        pendingReview: pendingReviewCount[0]?.count || 0,
        clarificationNeeded: clarificationNeededCount[0]?.count || 0,
        approved: approvedCount[0]?.count || 0,
        disallowedCosts: disallowedQuery[0]?.count || 0
      },
      values: {
        pendingReview: parseFloat(pendingReviewSum[0]?.sum || "0"),
        clarificationNeeded: parseFloat(clarificationNeededSum[0]?.sum || "0"),
        approved: parseFloat(approvedSum[0]?.sum || "0"),
        disallowedCosts: parseFloat(disallowedSum[0]?.sum || "0")
      },
      recentSubmissions
    };
  }
  
  async getSupplierDashboardStats(supplierId: number): Promise<any> {
    // Get counts of the supplier's submissions by status
    const pendingReviewCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(submissions)
      .where(and(
        eq(submissions.supplierId, supplierId),
        eq(submissions.status, "under_review")
      ));
    
    const clarificationNeededCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(submissions)
      .where(and(
        eq(submissions.supplierId, supplierId),
        eq(submissions.status, "clarification_needed")
      ));
    
    const approvedCount = await db
      .select({ count: sql<number>`count(*)` })
      .from(submissions)
      .where(and(
        eq(submissions.supplierId, supplierId),
        eq(submissions.status, "approved")
      ));
    
    // Get disallowed costs for the supplier
    const disallowedQuery = await db
      .select({ count: sql<number>`count(*)` })
      .from(transactions)
      .innerJoin(submissions, eq(transactions.submissionId, submissions.id))
      .where(and(
        eq(submissions.supplierId, supplierId),
        eq(transactions.isDisallowedCost, true)
      ));
    
    // Get the supplier's recent submissions
    const recentSubmissions = await db
      .select()
      .from(submissions)
      .where(eq(submissions.supplierId, supplierId))
      .orderBy(desc(submissions.submissionDate))
      .limit(10);
    
    // Get clarifications requiring attention
    const pendingClarifications = await db
      .select({
        id: clarifications.id,
        submissionId: clarifications.submissionId,
        message: clarifications.message,
        createdAt: clarifications.createdAt,
        isResolved: clarifications.isResolved,
        reference: submissions.reference,
        period: submissions.period
      })
      .from(clarifications)
      .innerJoin(submissions, eq(clarifications.submissionId, submissions.id))
      .where(and(
        eq(submissions.supplierId, supplierId),
        eq(clarifications.isResolved, false)
      ))
      .limit(5);
    
    return {
      counts: {
        pendingReview: pendingReviewCount[0]?.count || 0,
        clarificationNeeded: clarificationNeededCount[0]?.count || 0,
        approved: approvedCount[0]?.count || 0,
        disallowedCosts: disallowedQuery[0]?.count || 0
      },
      recentSubmissions,
      pendingClarifications
    };
  }
  
  // Submission operations
  async getSubmissions(options: { page: number, limit: number, status?: string }): Promise<{ data: Submission[], count: number }> {
    const { page, limit, status } = options;
    const offset = (page - 1) * limit;
    
    let query = db.select({
      id: submissions.id,
      reference: submissions.reference,
      period: submissions.period,
      submissionDate: submissions.submissionDate,
      afpValue: submissions.afpValue,
      matchPercentage: submissions.matchPercentage,
      status: submissions.status,
      supplierId: submissions.supplierId,
      supplierName: users.fullName,
      organization: users.organization
    })
    .from(submissions)
    .innerJoin(users, eq(submissions.supplierId, users.id))
    .orderBy(desc(submissions.submissionDate));
    
    let countQuery = db.select({ count: sql<number>`count(*)` }).from(submissions);
    
    if (status) {
      query = query.where(eq(submissions.status, status));
      countQuery = countQuery.where(eq(submissions.status, status));
    }
    
    const data = await query.limit(limit).offset(offset);
    const [countResult] = await countQuery;
    
    return {
      data,
      count: countResult?.count || 0
    };
  }
  
  async getSupplierSubmissions(supplierId: number, options: { page: number, limit: number, status?: string }): Promise<{ data: Submission[], count: number }> {
    const { page, limit, status } = options;
    const offset = (page - 1) * limit;
    
    let query = db.select()
      .from(submissions)
      .where(eq(submissions.supplierId, supplierId))
      .orderBy(desc(submissions.submissionDate));
    
    let countQuery = db.select({ count: sql<number>`count(*)` })
      .from(submissions)
      .where(eq(submissions.supplierId, supplierId));
    
    if (status) {
      query = query.where(eq(submissions.status, status));
      countQuery = countQuery.where(eq(submissions.status, status));
    }
    
    const data = await query.limit(limit).offset(offset);
    const [countResult] = await countQuery;
    
    return {
      data,
      count: countResult?.count || 0
    };
  }
  
  async getSubmissionById(id: number): Promise<Submission | undefined> {
    const [submission] = await db
      .select({
        id: submissions.id,
        reference: submissions.reference,
        period: submissions.period,
        submissionDate: submissions.submissionDate,
        afpValue: submissions.afpValue,
        matchPercentage: submissions.matchPercentage,
        status: submissions.status,
        notes: submissions.notes,
        supplierId: submissions.supplierId,
        supplierName: users.fullName,
        organization: users.organization
      })
      .from(submissions)
      .innerJoin(users, eq(submissions.supplierId, users.id))
      .where(eq(submissions.id, id));
    
    return submission || undefined;
  }
  
  async createSubmission(submission: InsertSubmission): Promise<Submission> {
    const [newSubmission] = await db.insert(submissions).values(submission).returning();
    return newSubmission;
  }
  
  async updateSubmissionStatus(id: number, status: string): Promise<Submission> {
    const [updatedSubmission] = await db
      .update(submissions)
      .set({ status: status, updatedAt: new Date() })
      .where(eq(submissions.id, id))
      .returning();
    
    return updatedSubmission;
  }
  
  async updateSubmissionMatchPercentage(id: number, percentage: number): Promise<Submission> {
    const [updatedSubmission] = await db
      .update(submissions)
      .set({ matchPercentage: percentage, updatedAt: new Date() })
      .where(eq(submissions.id, id))
      .returning();
    
    return updatedSubmission;
  }
  
  // Document operations
  async getDocumentsBySubmissionId(submissionId: number): Promise<Document[]> {
    return db
      .select()
      .from(documents)
      .where(eq(documents.submissionId, submissionId));
  }
  
  async getDocumentById(id: number): Promise<Document | undefined> {
    const [document] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, id));
    
    return document || undefined;
  }
  
  async createDocument(document: InsertDocument): Promise<Document> {
    const [newDocument] = await db.insert(documents).values(document).returning();
    return newDocument;
  }
  
  // Transaction operations
  async getTransactionsBySubmissionId(submissionId: number): Promise<Transaction[]> {
    return db
      .select()
      .from(transactions)
      .where(eq(transactions.submissionId, submissionId));
  }
  
  async createTransaction(transaction: InsertTransaction): Promise<Transaction> {
    const [newTransaction] = await db.insert(transactions).values(transaction).returning();
    return newTransaction;
  }
  
  async updateTransactionEvidence(id: number, hasEvidence: boolean): Promise<Transaction> {
    const [updatedTransaction] = await db
      .update(transactions)
      .set({ hasEvidence })
      .where(eq(transactions.id, id))
      .returning();
    
    return updatedTransaction;
  }
  
  async updateTransactionIssue(id: number, issueType: string, issueDescription: string): Promise<Transaction> {
    const [updatedTransaction] = await db
      .update(transactions)
      .set({ issueType, issueDescription })
      .where(eq(transactions.id, id))
      .returning();
    
    return updatedTransaction;
  }
  
  async updateTransactionDisallowed(
    id: number, 
    isDisallowed: boolean, 
    reason: string,
    issueType: string,
    issueDescription: string
  ): Promise<Transaction> {
    const [updatedTransaction] = await db
      .update(transactions)
      .set({ 
        isDisallowedCost: isDisallowed, 
        disallowedReason: reason,
        issueType,
        issueDescription
      })
      .where(eq(transactions.id, id))
      .returning();
    
    return updatedTransaction;
  }
  
  async getDisallowedCosts(submissionId: number): Promise<Transaction[]> {
    return db
      .select()
      .from(transactions)
      .where(and(
        eq(transactions.submissionId, submissionId),
        eq(transactions.isDisallowedCost, true)
      ));
  }
  
  async createTransactionDocumentLink(transactionId: number, documentId: number): Promise<void> {
    await db
      .insert(transactionsToDocuments)
      .values({ transactionId, documentId })
      .onConflictDoNothing();
  }
  
  // Clarification operations
  async getClarificationsBySubmissionId(submissionId: number): Promise<Clarification[]> {
    return db
      .select({
        id: clarifications.id,
        submissionId: clarifications.submissionId,
        userId: clarifications.userId,
        userName: users.fullName,
        userRole: users.role,
        message: clarifications.message,
        relatedTransactionId: clarifications.relatedTransactionId,
        isResolved: clarifications.isResolved,
        createdAt: clarifications.createdAt,
        updatedAt: clarifications.updatedAt
      })
      .from(clarifications)
      .innerJoin(users, eq(clarifications.userId, users.id))
      .where(eq(clarifications.submissionId, submissionId))
      .orderBy(clarifications.createdAt);
  }
  
  async createClarification(clarification: InsertClarification): Promise<Clarification> {
    const [newClarification] = await db.insert(clarifications).values(clarification).returning();
    return newClarification;
  }
  
  // Audit log operations
  async getAuditLogBySubmissionId(submissionId: number): Promise<AuditLog[]> {
    return db
      .select({
        id: auditLogs.id,
        userId: auditLogs.userId,
        userName: users.fullName,
        userRole: users.role,
        submissionId: auditLogs.submissionId,
        actionType: auditLogs.actionType,
        actionDetails: auditLogs.actionDetails,
        timestamp: auditLogs.timestamp
      })
      .from(auditLogs)
      .innerJoin(users, eq(auditLogs.userId, users.id))
      .where(eq(auditLogs.submissionId, submissionId))
      .orderBy(desc(auditLogs.timestamp));
  }
  
  async createAuditLog(auditLog: Partial<InsertAuditLog>): Promise<AuditLog> {
    const [newAuditLog] = await db.insert(auditLogs).values(auditLog as InsertAuditLog).returning();
    return newAuditLog;
  }
  
  // Disallowed cost rules operations
  async getDisallowedCostRules(): Promise<DisallowedCostRule[]> {
    return db
      .select()
      .from(disallowedCostRules)
      .where(eq(disallowedCostRules.isActive, true));
  }
  
  // Exceptions for client dashboard
  async getExceptions(options: { page: number, limit: number, type?: string }): Promise<any> {
    const { page, limit, type } = options;
    const offset = (page - 1) * limit;
    
    let query = db
      .select({
        id: transactions.id,
        submissionId: transactions.submissionId,
        transactionId: transactions.transactionId,
        description: transactions.description,
        costCode: transactions.costCode,
        amount: transactions.amount,
        issueType: transactions.issueType,
        issueDescription: transactions.issueDescription,
        isDisallowedCost: transactions.isDisallowedCost,
        disallowedReason: transactions.disallowedReason,
        submissionReference: submissions.reference,
        submissionPeriod: submissions.period,
        submissionStatus: submissions.status,
        supplierName: users.fullName,
        organization: users.organization
      })
      .from(transactions)
      .innerJoin(submissions, eq(transactions.submissionId, submissions.id))
      .innerJoin(users, eq(submissions.supplierId, users.id))
      .where(
        or(
          ne(transactions.issueType, null),
          eq(transactions.isDisallowedCost, true)
        )
      )
      .orderBy(desc(submissions.submissionDate));
    
    let countQuery = db
      .select({ count: sql<number>`count(*)` })
      .from(transactions)
      .where(
        or(
          ne(transactions.issueType, null),
          eq(transactions.isDisallowedCost, true)
        )
      );
    
    if (type) {
      query = query.where(eq(transactions.issueType, type));
      countQuery = countQuery.where(eq(transactions.issueType, type));
    }
    
    const data = await query.limit(limit).offset(offset);
    const [countResult] = await countQuery;
    
    return {
      data,
      count: countResult?.count || 0
    };
  }
}

export const storage = new DatabaseStorage();
