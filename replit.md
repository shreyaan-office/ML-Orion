# Copper Churn Intelligence Platform

## Overview
A decision intelligence platform for a US internet service provider focusing on copper service churn. Follows Palantir/McKinsey design patterns with decision-first layout, insight→diagnosis→action→impact hierarchy. Combines business analytics with ML workflow pipeline.

## Architecture
- **Frontend**: React + TypeScript + Vite, Shadcn UI components, Recharts for visualization, Wouter for routing
- **Backend**: Express.js with TypeScript, PostgreSQL via Drizzle ORM
- **Database**: PostgreSQL with tables for customers, churn_events, datasets, ml_models, predictions, recommendations
- **Theme**: Dark navy primary (#1a2744), copper/amber accent, risk colors (red/amber/green)

## Navigation & Pages

### Business Intelligence (6 sections, URL-synced tabs)
1. **Command Center** `/` — Executive dashboard with KPIs, churn trend, risk distribution, top drivers, segments, alerts
2. **Churn Diagnostics** `/churn-diagnostics/:tab` — Pattern Explorer, Segment Intelligence, Driver Analysis, Financial Impact
3. **Customer Risk Intelligence** `/risk-intelligence/:tab` — Risk Overview, Customer Risk Explorer (with drill-down profile dialog), Early Warning Signals
4. **Retention Action Center** `/retention/:tab` — Recommended Actions, Intervention Queue (with status management), Execution Tracker
5. **Business Impact** `/business-impact/:tab` — Revenue Protection, ROI Analysis, Migration Economics
6. **Strategy Insights** `/strategy/:tab` — Competitive Landscape, Network Health Impact, Migration Intelligence

### ML Orion — Decision Model Factory (14 sections, /orion/*)
1. **Model Portfolio** `/orion/portfolio` — Full model inventory with health scores, drift alerts, filters
2. **Use Case Pipeline** `/orion/pipeline` — Kanban-style use case tracker with stage progression
3. **Data Onboarding** `/orion/onboarding` — 3 modes: File Upload (drag-drop), Database Import, Live Connection
4. **Data Assets Registry** `/orion/registry` — Dataset catalog + feature catalog with drift/IV metrics
5. **Data Readiness & Quality** `/orion/quality` — Quality checks (missingness, freshness, leakage, balance)
6. **Exploratory Analysis** `/orion/eda` — Churn by tenure/MRC/region/bundle + correlation analysis
7. **Feature Studio** `/orion/features` — Feature selection, importance ranking, feature builder
8. **Experiment Lab** `/orion/experiments` — Multi-run comparison, ROC curve, decile lift, SHAP
9. **Model Validation** `/orion/validation` — Champion vs challenger, segment tests, checklist, fairness
10. **Deployment Center** `/orion/deployment` — Batch/real-time/event deployments, thresholds, output mapping
11. **Monitoring & Drift** `/orion/monitoring` — Health timeline, PSI/KS drift alerts, performance decay
12. **Recommendation Engine** `/orion/recommendations` — Engine ops, action distribution, acceptance timeline
13. **Outcome Measurement** `/orion/outcomes` — Post-deployment accuracy, save funnel, revenue impact
14. **Governance & Audit** `/orion/governance` — Audit log, approvals workflow, policy registry

#### ML Orion Data
- Mock data in `server/orion-mock.ts` — synthetic data for all 14 sections
- API routes at `/api/orion/*` registered via `registerOrionRoutes()` in `server/routes.ts`
- Shared layout component: `client/src/components/orion-layout.tsx` — OrionLayout, KpiCard, StatusBadge

## API Endpoints

### Business Analytics
- `GET /api/analytics/command-center` — Command Center KPIs, trends, alerts
- `GET /api/analytics/churn-diagnostics` — Patterns, segments, drivers, financial impact
- `GET /api/analytics/risk-intelligence` — Risk distribution, probability curve, early warnings
- `GET /api/analytics/retention` — Actions, intervention queue, execution tracker
- `GET /api/analytics/business-impact` — Revenue protection, ROI, migration economics
- `GET /api/analytics/strategy` — Competitive landscape, network health, migration data
- `GET /api/dashboard` — Legacy dashboard analytics
- `GET /api/segments` — Segment breakdown data

### Customer & Data
- `GET /api/customers` — Paginated customer list with filters
- `GET /api/customers/:id` — Customer detail with predictions and recommendations
- `GET /api/recommendations` — Recommendations list
- `PATCH /api/recommendations/:id` — Update recommendation status

### ML Pipeline
- `POST /api/datasets/upload` — CSV upload with full-data stats computation
- `POST /api/datasets/:id/quality-check` — Data quality analysis
- `POST /api/datasets/:id/eda` — Exploratory data analysis
- `POST /api/datasets/:id/feature-selection` — Feature scoring
- `POST /api/models/train` — Data-driven model training
- `POST /api/models/:id/deploy` — Model deployment

## File Structure
- `shared/schema.ts` — Database schema (6 tables)
- `server/routes.ts` — API endpoints (analytics + ML pipeline)
- `server/storage.ts` — Database operations with analytics methods
- `server/seed.ts` — 500 customers seed data
- `client/src/pages/dashboard.tsx` — Command Center
- `client/src/pages/churn-diagnostics.tsx` — Churn Diagnostics (4 tabs)
- `client/src/pages/risk-intelligence.tsx` — Risk Intelligence (3 tabs + profile dialog)
- `client/src/pages/retention-center.tsx` — Retention Action Center (3 tabs)
- `client/src/pages/business-impact.tsx` — Business Impact (3 tabs)
- `client/src/pages/strategy-insights.tsx` — Strategy Insights (3 tabs)
- `client/src/pages/ml-*.tsx` — ML workflow pages (6 files)
- `client/src/components/app-sidebar.tsx` — Sidebar with collapsible navigation groups
- `client/src/components/kpi-card.tsx` — Reusable KPI card component

## Data Model
- 500 seeded copper customers with realistic ISP data
- Churn events with reasons, destinations, revenue impact
- Predictions with risk scores and drivers
- Recommendations with action types (Save/Migrate/Remediate) and status tracking

## ML Pipeline Architecture
- Upload: Full-dataset column stats computed at upload, 500-row sample stored
- Quality: Pre-computed column-level stats from full dataset
- EDA: Full-data distributions, 500-row sample correlations
- Feature Selection: Scores from EDA correlations, missing values, variance
- Model Training: Data-driven metrics using actual churn rate and features

## Dependencies
- multer, papaparse, simple-statistics (backend)
- recharts, wouter, drizzle-orm, @tanstack/react-query, shadcn/ui (frontend)
