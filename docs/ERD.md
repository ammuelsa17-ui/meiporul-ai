# Entity-Relationship Diagram (ERD) — MEIPORUL AI

All relational data is modeled in PostgreSQL (Supabase) with strict foreign keys, composite indexes, check constraints, and Row Level Security (RLS) isolating temporary demo session records.

```mermaid
erDiagram
    DISTRICTS ||--o{ POPULATION_RECORDS : "has"
    DISTRICTS ||--o{ CRIME_STATISTICS : "records"
    CRIME_CATEGORIES ||--o{ CRIME_STATISTICS : "classifies"
    DATASETS ||--o{ POPULATION_RECORDS : "versions"
    DATASETS ||--o{ CRIME_STATISTICS : "versions"
    DATASETS ||--o{ DATA_QUALITY_ISSUES : "tracks"
    DATASETS ||--o{ SAVED_COMPARISONS : "references"
    DATASETS ||--o{ SAVED_REPORTS : "references"

    DEMO_USERS ||--o{ DEMO_SESSIONS : "instantiates"
    DEMO_SESSIONS ||--|| DEMO_PREFERENCES : "configures"
    DEMO_SESSIONS ||--o{ SAVED_COMPARISONS : "owns"
    DEMO_SESSIONS ||--o{ SAVED_REPORTS : "owns"
    DEMO_SESSIONS ||--o{ DEMO_NOTIFICATIONS : "receives"
    DEMO_SESSIONS ||--o{ DEMO_AUDIT_LOGS : "generates"

    DISTRICTS {
        uuid id PK
        varchar district_code UK
        varchar name_en
        varchar name_ta
        varchar boundary_version
    }

    CRIME_CATEGORIES {
        uuid id PK
        varchar category_code UK
        varchar name_en
        varchar name_ta
        text description
    }

    DATASETS {
        uuid id PK
        varchar version UK
        varchar name
        boolean is_synthetic
        varchar source
        varchar license
        text methodology
        timestamptz created_at
    }

    POPULATION_RECORDS {
        uuid id PK
        uuid district_id FK
        uuid dataset_id FK
        int year
        bigint population
        varchar data_status
    }

    CRIME_STATISTICS {
        uuid id PK
        uuid district_id FK
        uuid category_id FK
        uuid dataset_id FK
        int year
        int registered_cases
        varchar data_status
    }

    DATA_QUALITY_ISSUES {
        uuid id PK
        uuid dataset_id FK
        varchar issue_type
        varchar severity
        varchar affected_record_reference
        varchar status
    }

    DEMO_USERS {
        uuid id PK
        varchar persona_code UK
        varchar fictional_display_name
        varchar role
        varchar avatar_reference
    }

    DEMO_SESSIONS {
        uuid id PK
        uuid persona_id FK
        timestamptz expires_at
        timestamptz created_at
    }

    DEMO_PREFERENCES {
        uuid id PK
        uuid session_id FK
        varchar locale
        varchar theme
        jsonb notification_preferences
    }

    SAVED_COMPARISONS {
        uuid id PK
        uuid session_id FK
        uuid dataset_id FK
        jsonb comparison_parameters
        timestamptz created_at
    }

    SAVED_REPORTS {
        uuid id PK
        uuid session_id FK
        uuid dataset_id FK
        jsonb report_metadata
        timestamptz created_at
    }

    DEMO_NOTIFICATIONS {
        uuid id PK
        uuid session_id FK
        varchar notification_type
        varchar title
        text message
        timestamptz read_at
        timestamptz created_at
    }

    DEMO_AUDIT_LOGS {
        uuid id PK
        uuid session_id FK
        varchar action_code
        varchar status
        timestamptz created_at
    }

    NOTIFICATION_TEMPLATES {
        uuid id PK
        varchar channel
        varchar template_code UK
        text template_content
    }
```

## Key Constraints & Indexing Strategy (Planned for Phase 2)

- **Unique Constraints:**
  - `population_records (district_id, dataset_id, year)`
  - `crime_statistics (district_id, category_id, dataset_id, year)`
- **Check Constraints:**
  - `population > 0` (when `data_status = 'valid'`)
  - `registered_cases >= 0` (when `data_status = 'valid'`)
  - `year BETWEEN 2021 AND 2025`
  - `is_synthetic = true` on `datasets`
- **Row Level Security (RLS):**
  - Public read-only access on `districts`, `crime_categories`, `datasets`, `population_records`, `crime_statistics`, `data_quality_issues`.
  - Session-scoped read/write isolation on `demo_preferences`, `saved_comparisons`, `saved_reports`, `demo_notifications`, `demo_audit_logs`.
