---
name: code-auditor
description: Comprehensive static code analysis and audit tool for backend (PHP/Laravel) and frontend (Blade/Vue/JS). Audits security vulnerabilities, error handling, database query safety, blast radius, memory leaks, and adherence to production-ready architectural standards.
---

# Code Auditor Skill

## Purpose & Scope
The **Code Auditor** skill evaluates codebase health, correctness, maintainability, and security across all layers of the application.

## Key Audit Dimensions

### 1. Security & Authorization
- **Input Validation**: Check that all request inputs at controller boundaries are validated using Form Requests or explicit validator rules.
- **SQL & Query Safety**: Verify no unescaped raw SQL queries or SQL injection vulnerabilities (`DB::raw` with unescaped variables).
- **IDOR & Authorization**: Ensure resources are checked for ownership/permissions (`Gate::authorize`, middleware, policies).
- **Sensitive Data Exposure**: Confirm API responses and logs do not leak passwords, tokens, API keys, or private customer information.

### 2. Error Handling & Robustness
- **Exception Cascades**: Verify exceptions are trapped gracefully and logged with sufficient context (`Log::error(..., ['exception' => $e])`).
- **Null Safety**: Check for possible null pointer exceptions (e.g., chained optional operators `?->` where objects can be null or missing).
- **Fallback Mechanisms**: Ensure critical external integrations (Payment Gateways, WhatsApp, Email, Invoicing) have proper retries, fallbacks, or clear user-facing failure messages.

### 3. Database & Transaction Integrity
- **ACID Transactions**: Verify multi-step database mutations are wrapped inside `DB::transaction(...)`.
- **Race Conditions & Concurrency**: Check for optimistic/pessimistic locking or unique constraints on double-clicks / concurrent checkouts.
- **N+1 Query Problems**: Identify un-eager loaded relationships inside loops or Blade templates (`with(...)`).
- **Non-Destructive Operations**: Strictly verify migrations and scripts never drop existing data or columns without non-destructive rollback paths.

### 4. Code Standards & Architectural Integrity
- **Single Responsibility Principle**: Ensure controllers stay thin and delegate complex orchestration to Actions/Services.
- **Dead & Commented Code**: Flag orphaned methods, unused imports, or forgotten debug dumps (`dd()`, `dump()`, `ray()`, `console.log`).
- **Configuration Hygiene**: Ensure credentials and endpoints use `config(...)` and `.env` rather than hardcoded literals.
