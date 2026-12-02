# Siskanri Database Architecture (MySQL 3NF)

Siskanri uses a **Third Normal Form (3NF)** MySQL 8+ (`InnoDB`) relational schema built around one traceable record per hostel issue, strict lifecycle transitions, ACID JDBC transactions, and immutable audit trails.

## Entity-Relationship Diagram

```mermaid
erDiagram
    HOSTELS ||--o{ BLOCKS : contains
    HOSTELS ||--o{ USERS : houses
    HOSTELS ||--o{ ISSUES : scopes
    HOSTELS ||--o| SCORING_CONFIGS : configures
    BLOCKS ||--o{ USERS : assigns
    BLOCKS ||--o{ ISSUES : locates
    CATEGORIES ||--o{ ISSUES : classifies

    USERS ||--o{ ISSUES : "reports (reporter_id)"
    USERS ||--o{ ISSUES : "assigned_to (assigned_staff_id)"
    USERS ||--o{ ISSUE_IMPACTS : confirms
    ISSUES ||--o{ ISSUE_IMPACTS : tracks

    ISSUES ||--o{ DUPLICATE_SUGGESTIONS : "source_issue"
    ISSUES ||--o{ DUPLICATE_SUGGESTIONS : "suggested_issue"
    ISSUES ||--o{ ISSUES : "merged_into_id"

    ISSUES ||--o{ ISSUE_EVIDENCE : attaches
    USERS ||--o{ ISSUE_EVIDENCE : uploads

    ISSUES ||--o{ ISSUE_VERIFICATIONS : receives
    USERS ||--o{ ISSUE_VERIFICATIONS : submits

    ISSUES ||--o{ ISSUE_STATUS_HISTORY : logs
    USERS ||--o{ ISSUE_STATUS_HISTORY : triggers
    USERS ||--o{ AUDIT_LOGS : performs
    USERS ||--o{ NOTIFICATIONS : receives
    ISSUES ||--o{ NOTIFICATIONS : triggers
```

## 3NF Normalization Highlights

1. **1NF:** Atomic attributes, surrogate `INT AUTO_INCREMENT` primary keys, and explicit `ENUM` / `CHECK` constraints.
2. **2NF:** Many-to-many impact confirmations (`issue_impacts`) and duplicate review pairs (`duplicate_suggestions`) use dedicated join tables with composite `UNIQUE` keys (`uq_issue_impact_user`, `uq_duplicate_suggestion_pair`) so no student can confirm impact twice.
3. **3NF:** Hostel metadata lives in `hostels`, block metadata in `blocks`, category weights `S` in `categories`, and time-decay multipliers `A` in `scoring_configs`. Issue rows reference normalized foreign keys (`hostel_id`, `block_id`, `category_id`, `reporter_id`, `assigned_staff_id`).

## ACID JDBC Transactions

- **Create Issue:** Atomically inserts `issues`, the reporter's `issue_impacts` vote, initial `OPEN` `issue_status_history`, any `duplicate_suggestions`, `audit_logs`, and warden `notifications` inside `conn.setAutoCommit(false)` ... `conn.commit()`.
- **Merge Duplicate:** Atomically copies unique `issue_impacts` from duplicate -> parent issue, recomputes `impact_count` and `cached_score`, marks duplicate `merged_into_id` + `RESOLVED`, marks `duplicate_suggestions.status = 'ACCEPTED'`, writes `issue_status_history` + `audit_logs`, and notifies the reporter.
- **Verify / Reopen:** Records `issue_verifications`, updates status (`RESOLVED` or `REOPENED`), increments `reopen_count` if incomplete, logs `issue_status_history` + `audit_logs`, and notifies wardens/staff.
