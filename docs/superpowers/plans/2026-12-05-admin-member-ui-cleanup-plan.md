# Admin and Member UI Cleanup Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Normalize list-page pagination across admin and member and remove rendered breadcrumbs while preserving existing data and navigation behavior.

**Architecture:** Keep the existing separate admin/member pagination components, but give both the same page-size options and default behavior. Normalize page-local state and API limits in list pages, and remove only breadcrumb JSX blocks from list/editor pages where they are currently rendered.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind CSS, ESLint.

**Spec:** `docs/superpowers/specs/2026-12-05-admin-member-ui-cleanup-design.md`

## Global Constraints

- Default page size is exactly `10`.
- Page-size options are exactly `10`, `20`, `50`, `100`, `200`.
- Do not change API contracts, database queries, filters, or detail/form behavior.
- Do not use CSS-only hiding for breadcrumbs; remove rendered breadcrumb markup.

## Review Focus

- A page-size change must reset or clamp the current page so the user does not land on an empty page.
- Server-backed lists must send the selected limit to the API and use the returned total-page metadata.
- Client-filtered lists must slice the visible data using the selected page size.
- Empty datasets must render a valid pagination state without invalid ranges.
- Existing pages with custom layouts, especially page builder and server lists, must keep their controls functional after normalization.

### Task 1: Shared pagination contract

**Files:**
- Modify: `app/admin/components/table-pagination.tsx`
- Modify: `app/member/components/table-pagination.tsx`

**Interfaces:**
- Both components continue accepting the existing props.
- Both components default `pageSizeOptions` to `[10, 20, 50, 100, 200]`.

- [ ] Change both shared default option arrays to `[10, 20, 50, 100, 200]` without changing callback names or rendering behavior.
- [ ] Confirm empty-list range calculations remain valid in both components.
- [ ] Run targeted ESLint on both components.

### Task 2: Normalize admin list pages

**Files:**
- Modify list pages under `app/admin` that initialize page size to `5`, `12`, `15`, `16`, `25`, or pass custom option arrays.
- Likely files: `app/admin/blog/page.tsx`, `app/admin/blog/article/page.tsx`, `app/admin/blog/category/page.tsx`, `app/admin/category/page.tsx`, `app/admin/data-detail/page.tsx`, `app/admin/history-order/page.tsx`, `app/admin/import/page.tsx`, `app/admin/log/page.tsx`, `app/admin/page-builder/page.tsx`, `app/admin/platform/page.tsx`, `app/admin/provider/page.tsx`, `app/admin/report/page.tsx`, `app/admin/server/page.tsx`, `app/admin/service/page.tsx`, `app/admin/user/page.tsx`, and `app/admin/cryptomus/history/page.tsx` where applicable.

**Interfaces:**
- Existing API query parameter names and pagination callbacks remain unchanged.
- Every list page starts with page size `10` and uses `[10, 20, 50, 100, 200]` when it supplies options explicitly.

- [ ] Replace non-10 initial page-size state with `10`.
- [ ] Replace custom page-size arrays with `[10, 20, 50, 100, 200]`.
- [ ] Preserve page-reset behavior when filters/search/page size change; add a reset only where changing size can otherwise leave the current page out of range.
- [ ] Normalize the server page’s custom page-size selector and preserve its existing `pageSize === 0` handling only if still required by the component; otherwise remove the unlimited option to meet the exact option contract.
- [ ] Search `app/admin` for remaining page-size defaults/options outside the approved values.
- [ ] Run targeted ESLint on all modified admin pages.

### Task 3: Normalize member list pages

**Files:**
- Modify: `app/member/components/table-pagination.tsx` consumers under `app/member/history`, `app/member/ticket`, and any other list page with page-size state.

**Interfaces:**
- Existing member API query parameters and pagination callbacks remain unchanged.
- Every member list page starts with page size `10` and exposes the shared five options.

- [ ] Replace explicit member option arrays such as `[10, 20, 50]` with `[10, 20, 50, 100, 200]` or rely on the shared default.
- [ ] Verify current-page reset and client-side slicing for order, deposit, refill, and ticket lists.
- [ ] Search `app/member` for remaining pagination options outside the approved values.
- [ ] Run targeted ESLint on modified member pages.

### Task 4: Remove rendered breadcrumbs

**Files:**
- Modify only pages under `app/admin` and `app/member` that render breadcrumb JSX, including the identified blog, blog article/category, page-builder, and editor/create pages.

- [ ] Remove breadcrumb wrappers, labels, separators, and breadcrumb-only imports from each identified page.
- [ ] Preserve page titles, back actions, filters, and primary actions that are not part of the breadcrumb.
- [ ] Search both directories for remaining rendered breadcrumb markers and verify no breadcrumb component is still used.
- [ ] Run targeted ESLint on modified files.

### Task 5: Verification

- [ ] Run `rg` checks for old page-size defaults/options and breadcrumb markers in `app/admin` and `app/member`.
- [ ] Run `git diff --check`.
- [ ] Run targeted ESLint on all changed TypeScript/TSX files.
- [ ] Run the project test command if available; report unrelated pre-existing failures separately.
- [ ] Review the final diff to confirm no API, database, or detail/form behavior was changed.
