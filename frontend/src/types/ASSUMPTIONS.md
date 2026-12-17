# Type Assumptions

This document lists the assumptions made for TypeScript types where the backend API shape was not explicitly specified.

## Paginated Record Envelope (`PaginatedRecord`)

**Backend endpoint:** `GET /records?page=1&limit=10&type=income&category=Salary&from=2024-01-01&to=2024-12-31`

The backend `record.controller.js:GET` route returns:
```json
{ success: true, count: number, data: Record[] }
```

**Assumption:** A `PaginatedRecord` interface was added with `data`, `totalCount`, `page`, `limit`, and `totalPages` fields to support TanStack Query pagination metadata and client-side page calculation. The backend currently returns `count` but not `page`/`limit`/`totalPages`; the frontend should treat `totalPages` as derived from `totalCount / limit`.

## User Role Enum

The Mongoose user model uses role strings `"Admin"`, `"Analyst"`, `"Viewer"` (uppercase), while the frontend `User` type uses lowercase `"admin"`, `"analyst"`, `"viewer"`. **Assumption:** The API normalizes roles to lowercase in responses, or the frontend maps case when constructing `User` objects.

## FinancialRecord Date Format

The `FinancialRecord.date` field is typed as `string`. **Assumption:** Dates are ISO 8601 strings (e.g., `"2024-01-15T00:00:00.000Z"` or `"2024-01-15"`) sent from the backend. The `Record` Mongoose model uses `Date` type which Mongoose serializes to ISO strings.

## Dashboard Summary Shape

The dashboard controller formats its response with nested objects:
```json
{ success: true, data: { overview: { totalIncome, totalExpense, netBalance }, categoryWiseTotals: [...], monthlyTrends: [...], recentActivity: [...] } }
```

**Assumption:** The `DashboardSummary` interface reflects only the `overview` fields (`totalIncome`, `totalExpense`, `netBalance`, `categoryBreakdown`, `recordCount`). The full dashboard response includes `categoryWiseTotals` and `monthlyTrends` which are typed separately as `CategoryBreakdownItem[]` and `TrendPoint[]`.

## CategoryBreakdownItem per Type

The `GET /dashboard/category-breakdown?type=` endpoint filters by `"income"`/`"expense"`/`"transfer"`. **Assumption:** `CategoryBreakdownItem` always includes `type`, `category`, and `amount` fields, even though the backend aggregates by `{ type, category, totalAmount }`.

## ApiErrorResponse

The backend error format is consistently `{ success: false, message: string, statusCode?: number, timestamp: string }`. **Assumption:** All API error responses conform to this shape, and the client-side `ApiError` type mirrors it.

## Record Form Zod Schema

The `amount` field in the backend `Record` schema is `Number` with `min: [0.01, "Amount must be greater than zero"]`. **Assumption:** The Zod schema for record creation validates `amount > 0` and requires `description`, `category`, and `date`.