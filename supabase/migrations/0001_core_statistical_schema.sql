-- MEIPORUL AI — Migration 0001: Core Statistical Entities
-- Demonstration Mode Only: All datasets are synthetic (is_synthetic = TRUE).

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Tamil Nadu Districts Master Table (38 Districts)
CREATE TABLE IF NOT EXISTS public.districts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    district_code VARCHAR(16) NOT NULL UNIQUE,
    name_en VARCHAR(120) NOT NULL,
    name_ta VARCHAR(160) NOT NULL,
    boundary_version VARCHAR(32) NOT NULL,
    administrative_region VARCHAR(64),
    provenance VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Demonstration Crime Categories (12 Mutually Exclusive Categories)
CREATE TABLE IF NOT EXISTS public.crime_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_code VARCHAR(32) NOT NULL UNIQUE,
    name_en VARCHAR(120) NOT NULL,
    name_ta VARCHAR(180) NOT NULL,
    description TEXT NOT NULL,
    inclusion_rules TEXT NOT NULL,
    exclusion_rules TEXT NOT NULL,
    is_demo_category BOOLEAN NOT NULL DEFAULT TRUE CHECK (is_demo_category = TRUE),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Versioned Synthetic Datasets
CREATE TABLE IF NOT EXISTS public.datasets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    version VARCHAR(32) NOT NULL UNIQUE,
    name VARCHAR(160) NOT NULL,
    is_synthetic BOOLEAN NOT NULL DEFAULT TRUE CHECK (is_synthetic = TRUE),
    source VARCHAR(160) NOT NULL,
    license VARCHAR(120) NOT NULL,
    methodology TEXT NOT NULL,
    random_seed VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. District-Year Population Records (Explicit Missingness)
CREATE TABLE IF NOT EXISTS public.population_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    district_id UUID NOT NULL REFERENCES public.districts(id) ON DELETE RESTRICT,
    dataset_id UUID NOT NULL REFERENCES public.datasets(id) ON DELETE CASCADE,
    year INTEGER NOT NULL CHECK (year BETWEEN 2021 AND 2025),
    population BIGINT CHECK (population IS NULL OR population > 0),
    data_status VARCHAR(32) NOT NULL CHECK (data_status IN ('valid', 'missing', 'invalid', 'incomplete_coverage')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_population_district_dataset_year UNIQUE (district_id, dataset_id, year),
    CONSTRAINT chk_population_status_consistency CHECK (
        (data_status = 'valid' AND population IS NOT NULL AND population > 0)
        OR (data_status <> 'valid' AND population IS NULL)
    )
);

-- 5. District-Year-Category Registered Crime Statistics (Explicit Missingness)
CREATE TABLE IF NOT EXISTS public.crime_statistics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    district_id UUID NOT NULL REFERENCES public.districts(id) ON DELETE RESTRICT,
    category_id UUID NOT NULL REFERENCES public.crime_categories(id) ON DELETE RESTRICT,
    dataset_id UUID NOT NULL REFERENCES public.datasets(id) ON DELETE CASCADE,
    year INTEGER NOT NULL CHECK (year BETWEEN 2021 AND 2025),
    registered_cases INTEGER CHECK (registered_cases IS NULL OR registered_cases >= 0),
    data_status VARCHAR(32) NOT NULL CHECK (data_status IN ('valid', 'missing', 'invalid', 'incomplete_coverage')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_crime_stats_district_cat_dataset_year UNIQUE (district_id, category_id, dataset_id, year),
    CONSTRAINT chk_crime_stats_status_consistency CHECK (
        (data_status = 'valid' AND registered_cases IS NOT NULL AND registered_cases >= 0)
        OR (data_status <> 'valid' AND registered_cases IS NULL)
    )
);

-- 6. Data Quality Issues Log
CREATE TABLE IF NOT EXISTS public.data_quality_issues (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dataset_id UUID NOT NULL REFERENCES public.datasets(id) ON DELETE CASCADE,
    issue_type VARCHAR(64) NOT NULL,
    severity VARCHAR(16) NOT NULL CHECK (severity IN ('error', 'warning', 'info')),
    affected_record_reference VARCHAR(160) NOT NULL,
    description TEXT NOT NULL,
    status VARCHAR(24) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'resolved')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Composite Indexes for Analytical Queries
CREATE INDEX IF NOT EXISTS idx_population_dataset_year_district
    ON public.population_records (dataset_id, year, district_id);

CREATE INDEX IF NOT EXISTS idx_crime_stats_dataset_year_district
    ON public.crime_statistics (dataset_id, year, district_id);

CREATE INDEX IF NOT EXISTS idx_crime_stats_dataset_category_year
    ON public.crime_statistics (dataset_id, category_id, year);

CREATE INDEX IF NOT EXISTS idx_quality_issues_dataset_severity
    ON public.data_quality_issues (dataset_id, severity);
