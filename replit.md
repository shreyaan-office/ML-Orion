# Copper Churn Intelligence Platform

## Overview
An end-to-end churn analytics application for an internet service provider focusing on copper service churn. The platform combines business analytics dashboards with a complete ML workflow pipeline.

## Architecture
- **Frontend**: React + TypeScript + Vite, Shadcn UI components, Recharts for visualization, Wouter for routing
- **Backend**: Express.js with TypeScript, PostgreSQL via Drizzle ORM
- **Database**: PostgreSQL with tables for customers, churn_events, datasets, ml_models, predictions, recommendations

## Key Features

### Business User Section
1. **Dashboard** - KPIs, churn trends, risk distribution, regional analysis
2. **Descriptive Analytics** - Historical patterns, segment analysis, root cause drivers, financial impact
3. **Predictive Analytics** - Customer risk scoring, risk table with search/filter, customer detail drill-down
4. **Prescriptive Analytics** - Next best actions, intervention tracker, ROI analysis

### ML Workflow Pipeline
1. **Data Upload** - CSV file upload with drag-and-drop, data requirements guide
2. **Data Quality** - Automated quality assessment, issue detection, fix recommendations
3. **EDA** - Correlations, distributions, categorical breakdowns, key insights
4. **Feature Selection** - Feature importance ranking, engineering recommendations
5. **Modelling** - Multi-algorithm training (RF, GBM, XGBoost, LR, NN, SVM), model comparison
6. **ML/AI Ops** - Model deployment, performance monitoring, drift detection, model registry

## File Structure
- `shared/schema.ts` - Database schema (customers, churn_events, datasets, ml_models, predictions, recommendations)
- `server/routes.ts` - API endpoints
- `server/storage.ts` - Database operations
- `server/seed.ts` - Seed data (500 customers with realistic copper churn data)
- `server/db.ts` - Database connection
- `client/src/pages/` - Page components (dashboard, descriptive, predictive, prescriptive, ml-*)
- `client/src/components/` - Shared components (app-sidebar, kpi-card)

## Data Model
- 500 seeded copper customers with realistic ISP data
- Churn events with reasons, destinations, revenue impact
- Predictions with risk scores and drivers
- Recommendations with action types (Save/Migrate/Remediate)

## ML Pipeline Architecture
- Upload: Full-dataset column stats (numeric: mean/median/stdDev/quartiles/skewness/outliers; categorical: top values) computed at upload. Random 500-row sample stored for correlation/training analysis.
- Quality: Uses pre-computed column-level stats from full dataset, not preview rows
- EDA: Distributions from full-data stats; correlations from 500-row sample
- Feature Selection: Scores based on EDA correlations, missing values, variance, cardinality
- Model Training: Data-driven - uses actual churn rate, sample size, feature quality, algorithm characteristics to compute realistic metrics and confusion matrix. Feature importance derived from feature selection/EDA results.

## Dependencies
- multer (file upload), papaparse (CSV parsing), simple-statistics (statistical analysis)
- recharts (charts), wouter (routing), drizzle-orm (database)
