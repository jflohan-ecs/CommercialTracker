import { pgTable, text, serial, integer, boolean, decimal, timestamp, primaryKey, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// User schema
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  fullName: text("full_name").notNull(),
  role: text("role").notNull().default("supplier"), // supplier or client
  email: text("email"),
  organization: text("organization"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  submissions: many(submissions),
  clarifications: many(clarifications),
  auditLogs: many(auditLogs),
}));

// Status enum for submissions
export const submissionStatusEnum = pgEnum("submission_status", [
  "draft",
  "submitted",
  "under_review",
  "clarification_needed",
  "partially_approved",
  "approved",
  "rejected"
]);

// Submissions table
export const submissions = pgTable("submissions", {
  id: serial("id").primaryKey(),
  supplierId: integer("supplier_id").notNull().references(() => users.id),
  reference: text("reference").notNull(),
  period: text("period").notNull(),
  submissionDate: timestamp("submission_date").defaultNow().notNull(),
  afpValue: decimal("afp_value", { precision: 12, scale: 2 }).notNull(),
  matchPercentage: integer("match_percentage").default(0),
  status: submissionStatusEnum("status").notNull().default("submitted"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const submissionsRelations = relations(submissions, ({ one, many }) => ({
  supplier: one(users, {
    fields: [submissions.supplierId],
    references: [users.id],
  }),
  documents: many(documents),
  transactions: many(transactions),
  clarifications: many(clarifications),
  auditLogs: many(auditLogs),
}));

// Document types enum
export const documentTypeEnum = pgEnum("document_type", [
  "afp_summary",
  "transaction_report",
  "evidence"
]);

// Documents table
export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  submissionId: integer("submission_id").notNull().references(() => submissions.id),
  fileName: text("file_name").notNull(),
  fileType: text("file_type").notNull(),
  fileSize: integer("file_size").notNull(),
  filePath: text("file_path").notNull(),
  documentType: documentTypeEnum("document_type").notNull(),
  uploadDate: timestamp("upload_date").defaultNow().notNull(),
  validationStatus: text("validation_status").default("pending"),
  validationNotes: text("validation_notes"),
});

export const documentsRelations = relations(documents, ({ one, many }) => ({
  submission: one(submissions, {
    fields: [documents.submissionId],
    references: [submissions.id],
  }),
  transactions: many(transactionsToDocuments, {
    fields: [documents.id],
    references: [transactionsToDocuments.documentId],
  }),
}));

// Validation issue types enum
export const issueTypeEnum = pgEnum("issue_type", [
  "missing_evidence",
  "value_mismatch",
  "potential_disallowed",
  "duplicate_transaction",
  "incorrect_format",
  "other"
]);

// Transactions table
export const transactions = pgTable("transactions", {
  id: serial("id").primaryKey(),
  submissionId: integer("submission_id").notNull().references(() => submissions.id),
  transactionId: text("transaction_id").notNull(),
  description: text("description").notNull(),
  costCode: text("cost_code").notNull(),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  hasEvidence: boolean("has_evidence").default(false),
  isDisallowedCost: boolean("is_disallowed_cost").default(false),
  disallowedReason: text("disallowed_reason"),
  issueType: issueTypeEnum("issue_type"),
  issueDescription: text("issue_description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const transactionsRelations = relations(transactions, ({ one, many }) => ({
  submission: one(submissions, {
    fields: [transactions.submissionId],
    references: [submissions.id],
  }),
  documents: many(transactionsToDocuments, {
    fields: [transactions.id],
    references: [transactionsToDocuments.transactionId],
  }),
}));

// Junction table for transactions to documents (many-to-many)
export const transactionsToDocuments = pgTable("transactions_to_documents", {
  transactionId: integer("transaction_id").notNull().references(() => transactions.id),
  documentId: integer("document_id").notNull().references(() => documents.id),
}, (t) => ({
  pk: primaryKey({ columns: [t.transactionId, t.documentId] }),
}));

export const transactionsToDocumentsRelations = relations(transactionsToDocuments, ({ one }) => ({
  transaction: one(transactions, {
    fields: [transactionsToDocuments.transactionId],
    references: [transactions.id],
  }),
  document: one(documents, {
    fields: [transactionsToDocuments.documentId],
    references: [documents.id],
  }),
}));

// Clarifications table
export const clarifications = pgTable("clarifications", {
  id: serial("id").primaryKey(),
  submissionId: integer("submission_id").notNull().references(() => submissions.id),
  userId: integer("user_id").notNull().references(() => users.id),
  message: text("message").notNull(),
  relatedTransactionId: integer("related_transaction_id").references(() => transactions.id),
  isResolved: boolean("is_resolved").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const clarificationsRelations = relations(clarifications, ({ one }) => ({
  submission: one(submissions, {
    fields: [clarifications.submissionId],
    references: [submissions.id],
  }),
  user: one(users, {
    fields: [clarifications.userId],
    references: [users.id],
  }),
  transaction: one(transactions, {
    fields: [clarifications.relatedTransactionId],
    references: [transactions.id],
    nullable: true,
  }),
}));

// Action types enum for audit logs
export const actionTypeEnum = pgEnum("action_type", [
  "submission_created",
  "submission_updated",
  "document_uploaded",
  "document_validated",
  "transaction_validated",
  "clarification_requested",
  "clarification_responded",
  "status_changed",
  "disallowed_cost_flagged",
  "user_login",
  "user_logout"
]);

// Audit logs table
export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  submissionId: integer("submission_id").references(() => submissions.id),
  actionType: actionTypeEnum("action_type").notNull(),
  actionDetails: text("action_details").notNull(),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
});

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  user: one(users, {
    fields: [auditLogs.userId],
    references: [users.id],
  }),
  submission: one(submissions, {
    fields: [auditLogs.submissionId],
    references: [submissions.id],
    nullable: true,
  }),
}));

// Disallowed cost rules table
export const disallowedCostRules = pgTable("disallowed_cost_rules", {
  id: serial("id").primaryKey(),
  ruleName: text("rule_name").notNull(),
  necReference: text("nec_reference").notNull(),
  keywordMatches: text("keyword_matches").array().notNull(),
  description: text("description").notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Create insert schemas using drizzle-zod
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertSubmissionSchema = createInsertSchema(submissions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  matchPercentage: true,
});

export const insertDocumentSchema = createInsertSchema(documents).omit({
  id: true,
  uploadDate: true,
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  createdAt: true,
});

export const insertClarificationSchema = createInsertSchema(clarifications).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({
  id: true,
  timestamp: true,
});

export const insertDisallowedCostRuleSchema = createInsertSchema(disallowedCostRules).omit({
  id: true,
  createdAt: true,
});

// Export types for use in application
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Submission = typeof submissions.$inferSelect;
export type InsertSubmission = z.infer<typeof insertSubmissionSchema>;

export type Document = typeof documents.$inferSelect;
export type InsertDocument = z.infer<typeof insertDocumentSchema>;

export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;

export type Clarification = typeof clarifications.$inferSelect;
export type InsertClarification = z.infer<typeof insertClarificationSchema>;

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;

export type DisallowedCostRule = typeof disallowedCostRules.$inferSelect;
export type InsertDisallowedCostRule = z.infer<typeof insertDisallowedCostRuleSchema>;
