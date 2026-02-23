# Supabase Row-Level Security (RLS) Policies

> **Last updated:** 2026-02-19
> **Project ref:** `bpmnojveiyqsmkhxnjus`
> **Source:** Live query against `pg_policies` + `information_schema.routines`

---

## Access Model Overview

The application uses three distinct user types, determined by the `profiles` table:

| User Type | Definition | Typical Role |
|-----------|-----------|-------------|
| **Anonymous** | Not authenticated (`anon` role) | Public visitor (read-only lookup data) |
| **Submission User** | `profiles.role_id IS NULL` | Organization representative submitting TNR forms |
| **Admin User** | `profiles.role_id IS NOT NULL` | Ministry staff managing the system |
| **Super Admin** | `profiles.is_admin = true` | Full administrative access (legacy path) |

> **Note:** There are two overlapping admin checks in use (`is_admin()` vs `is_admin_user()`). See the [Security Issues](#security-issues) section.

---

## Helper Functions

These `SECURITY DEFINER` functions are called inside policy expressions:

### `is_admin() → boolean`
```sql
SELECT EXISTS (
  SELECT 1 FROM public.profiles
  WHERE profiles.id = auth.uid()
  AND profiles.is_admin = true
);
```
Checks the legacy `is_admin` boolean flag on `profiles`.

---

### `is_admin_user() → boolean`
```sql
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND role_id IS NOT NULL
  );
END;
```
Checks whether the current user has been assigned any role. This is the **preferred** admin check going forward.

---

### `is_submission_user() → boolean`
```sql
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
    AND role_id IS NULL
  );
END;
```
Returns `true` for users who have **not** been assigned a role — i.e. external organization representatives.

---

### `user_is_org_member(org_id uuid) → boolean`
```sql
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.organization_members
    WHERE organization_id = org_id
    AND user_id = auth.uid()
  );
END;
```
Returns `true` if the current user is a member of the given organization.

---

## RLS Enablement by Table

| Table | RLS Enabled | Notes |
|-------|------------|-------|
| `app_config` | ✅ | |
| `audit_log` | ✅ | |
| `detailed_training_fields` | ✅ | Many overlapping policies — see issues |
| `document_templates` | ✅ | |
| `employee_count_ranges` | ✅ | |
| `letterhead_templates` | ✅ | |
| `locations` | ✅ | |
| `main_training_fields` | ✅ | |
| `narrow_training_fields` | ✅ | Overlapping policies — see issues |
| `notifications` | ✅ | No user-scoping — see issues |
| `organization_directory` | ✅ | |
| `organization_members` | ✅ | |
| `organization_sectors` | ✅ | |
| `organization_types` | ✅ | |
| `organizations` | ✅ | |
| `profiles` | ✅ | |
| `qualification_levels` | ✅ | |
| `roles` | ✅ | |
| `specializations` | ✅ | Overlapping policies — see issues |
| `submissions` | ✅ | Fixed: removed insecure policy |
| `target_groups` | ✅ | |
| `template_usage_log` | ✅ | |
| `tnr_configurations` | ❌ **NO RLS** | **Security gap — see issues** |
| `tnr_cycles` | ✅ | Dangerous wildcard write policy — see issues |
| `tnr_history` | ❌ **NO RLS** | **Security gap — see issues** |
| `training_requirements` | ✅ | Overly permissive insert — see issues |
| `training_years` | ✅ | |

---

## Per-Table Policy Reference

### `app_config`
| Policy | Roles | Command | Check |
|--------|-------|---------|-------|
| Public read access for app_config | anon, authenticated | SELECT | `true` |
| Admin users can read app_config | authenticated | SELECT | `is_admin_user()` |
| Admin users can update app_config | authenticated | UPDATE | `is_admin_user()` |
| Admins can update app_config | authenticated | UPDATE | `is_admin()` |

---

### `audit_log`
| Policy | Roles | Command | Check |
|--------|-------|---------|-------|
| Admin users can read audit_log | authenticated | SELECT | `is_admin_user()` |
| System can insert into audit_log | authenticated | INSERT | `true` |

---

### `detailed_training_fields`
| Policy | Roles | Command | Check |
|--------|-------|---------|-------|
| Public read access | anon, authenticated | SELECT | `true` |
| Allow anonymous read detailed_fields | anon | SELECT | `status = 'approved'` |
| Allow authenticated read detailed_fields | authenticated | SELECT | `status = 'approved'` |
| All authenticated users can read approved… | authenticated | SELECT | `status = 'approved' OR is_admin_user()` |
| Allow read access to detailed_training_fields | authenticated | SELECT | `true` |
| Allow insert for authenticated users | authenticated | INSERT | `true` |
| Allow admin insert detailed_fields | authenticated | INSERT | `true` |
| Admin users can insert detailed_training_fields | authenticated | INSERT | `is_admin_user()` |
| Admins can insert detailed_training_fields | authenticated | INSERT | `is_admin()` |
| Submission users can request new detailed fields | authenticated | INSERT | `is_submission_user() AND status = 'pending'` |
| Allow users to create pending detailed fields | authenticated | INSERT | `status = 'pending'` |
| Allow admin update detailed_fields | authenticated | UPDATE | `true` |
| Allow update for admins | authenticated | UPDATE | `profiles.is_admin = true` |
| Admin users can update detailed_training_fields | authenticated | UPDATE | `is_admin_user()` |
| Admins can update detailed_training_fields | authenticated | UPDATE | `is_admin()` |
| Allow delete for admins | authenticated | DELETE | `profiles.is_admin = true` |
| Admin users can delete detailed_training_fields | authenticated | DELETE | `is_admin_user()` |
| Admins can delete detailed_training_fields | authenticated | DELETE | `is_admin()` |

> ⚠️ **Issue:** Multiple overlapping INSERT policies effectively grant any authenticated user the ability to insert records. Consolidation needed.

---

### `document_templates` / `letterhead_templates`
| Policy | Roles | Command | Check |
|--------|-------|---------|-------|
| Enable read access for authenticated users | public | SELECT | `auth.role() = 'authenticated'` |
| Enable insert for authenticated users | public | INSERT | `auth.role() = 'authenticated'` |
| Enable update for authenticated users | public | UPDATE | `auth.role() = 'authenticated'` |
| Enable delete for authenticated users | public | DELETE | `auth.role() = 'authenticated'` |

> ⚠️ **Issue:** Any authenticated user (including submission users) can manage templates. Should be restricted to admin users.

---

### `employee_count_ranges`
| Policy | Roles | Command | Check |
|--------|-------|---------|-------|
| Public read access | anon, authenticated | SELECT | `true` |
| All authenticated users can read | authenticated | SELECT | `true` |
| Admin users can insert/update/delete | authenticated | INSERT/UPDATE/DELETE | `is_admin_user()` |
| Admins can insert/update/delete | authenticated | INSERT/UPDATE/DELETE | `is_admin()` |

---

### `locations` / `main_training_fields` / `narrow_training_fields` / `qualification_levels` / `target_groups` / `training_years` / `organization_sectors` / `organization_types`

These reference/lookup tables share a common pattern:

| Policy | Roles | Command | Check |
|--------|-------|---------|-------|
| Public read access | anon, authenticated | SELECT | `true` |
| All authenticated users can read | authenticated | SELECT | `true` |
| Admin users can insert/update/delete | authenticated | INSERT/UPDATE/DELETE | `is_admin_user()` |
| Admins can insert/update/delete | authenticated | INSERT/UPDATE/DELETE | `is_admin()` |

---

### `notifications`
| Policy | Roles | Command | Check |
|--------|-------|---------|-------|
| Users can read notifications | authenticated | SELECT | `true` |
| Allow all users to read notifications | authenticated | SELECT | `true` |
| System can create notifications | authenticated | INSERT | `true` |
| Users can update notifications | authenticated | UPDATE | `true` |
| Allow all users to update notifications | authenticated | UPDATE | `true` |
| Admin users can delete notifications | authenticated | DELETE | `is_admin_user()` |

> ⚠️ **Issue:** All notifications are visible to all authenticated users — no user-scoping (e.g. `user_id = auth.uid()`). If notifications contain sensitive per-user data, this is a privacy leak.

---

### `organization_directory`
| Policy | Roles | Command | Check |
|--------|-------|---------|-------|
| Public read access | anon, authenticated | SELECT | `true` |
| Admin users can manage | authenticated | ALL | `is_admin_user()` |
| Admins can insert/update/delete | authenticated | INSERT/UPDATE/DELETE | `is_admin()` |

---

### `organization_members`
| Policy | Roles | Command | Check |
|--------|-------|---------|-------|
| Users can view organization members | public | SELECT | `user_id = auth.uid() OR user_is_org_member(organization_id)` |
| Users can join organizations | public | INSERT | `user_id = auth.uid()` |
| Admin users can manage | authenticated | ALL | `is_admin_user()` |

---

### `organizations`
| Policy | Roles | Command | Check |
|--------|-------|---------|-------|
| Users can view their own unverified organization | public | SELECT | `auth.uid() = owner_id OR verification_status = 'verified'` |
| Users can view organizations they belong to | public | SELECT | `user_is_org_member(id)` |
| Submission users can view their own organizations | authenticated | SELECT | `is_submission_user() AND owner_id = auth.uid()` |
| Admin users can view all organizations | authenticated | SELECT | `is_admin_user()` |
| Admins can view all organizations | authenticated | SELECT | `profiles.is_admin = true` |
| Submission users can create organizations | authenticated | INSERT | `is_submission_user() AND owner_id = auth.uid()` |
| Admin users can create organizations | authenticated | INSERT | `is_admin_user()` |
| Submission users can update their own organizations | authenticated | UPDATE | `is_submission_user() AND owner_id = auth.uid()` |
| Admin users can update all organizations | authenticated | UPDATE | `is_admin_user()` |
| Admin users can delete all organizations | authenticated | DELETE | `is_admin_user()` |

---

### `profiles`
| Policy | Roles | Command | Check |
|--------|-------|---------|-------|
| profiles_select_simple | authenticated | SELECT | `id = auth.uid() OR is_admin_user()` |
| profiles_insert_simple | authenticated | INSERT | `id = auth.uid()` |
| profiles_insert_admin | authenticated | INSERT | `is_admin_user()` |
| profiles_update_simple | authenticated | UPDATE | `id = auth.uid()` |
| profiles_update_admin | authenticated | UPDATE | `is_admin_user()` |

> **Note:** Users can view and manage their own profile. Admin users (role_id IS NOT NULL) can view and manage all profiles.

---

### `roles`
| Policy | Roles | Command | Check |
|--------|-------|---------|-------|
| roles_select_all_simple | authenticated | SELECT | `true` |
| roles_modify_admin_simple | authenticated | ALL | `profiles.is_admin = true` |

---

### `specializations`
| Policy | Roles | Command | Check |
|--------|-------|---------|-------|
| Allow anonymous read specializations | anon | SELECT | `true` |
| Allow authenticated read specializations | authenticated | SELECT | `true` |
| Allow read access to specializations | authenticated | SELECT | `true` |
| Allow insert for authenticated users | authenticated | INSERT | `true` |
| Allow admin insert specializations | authenticated | INSERT | `true` |
| Allow admin update specializations | authenticated | UPDATE | `true` |
| Allow update for admins | authenticated | UPDATE | `profiles.is_admin = true` |
| Allow delete for admins | authenticated | DELETE | `profiles.is_admin = true` |

> ⚠️ **Issue:** "Allow insert for authenticated users" (`with_check: true`) allows any authenticated user to insert specializations without restriction.

---

### `submissions`
| Policy | Roles | Command | Check |
|--------|-------|---------|-------|
| Users can view their organization submissions | authenticated | SELECT | `organization_id IN (SELECT organization_id FROM organization_members WHERE user_id = auth.uid()) OR is_admin_user()` |
| Submission users can view their own submissions | authenticated | SELECT | `is_submission_user() AND organization_id IN (SELECT id FROM organizations WHERE owner_id = auth.uid())` |
| Admin users can view all submissions | authenticated | SELECT | `is_admin_user()` |
| Submission users can create submissions for their organizations | authenticated | INSERT | `is_submission_user() AND organization_id IN (SELECT id FROM organizations WHERE owner_id = auth.uid())` |
| Admin users can create submissions | authenticated | INSERT | `is_admin_user()` |
| Submission users can update their own submissions | authenticated | UPDATE | `is_submission_user() AND organization_id IN (SELECT id FROM organizations WHERE owner_id = auth.uid())` |
| Admin users can update all submissions | authenticated | UPDATE | `is_admin_user()` |
| Admin users can delete all submissions | authenticated | DELETE | `is_admin_user()` |

> ✅ **Fixed (2026-02-18):** Removed the insecure policy `"Only verified organization submissions visible"` which allowed any authenticated user to read all submissions from verified organizations. Replaced with the properly scoped `"Users can view their organization submissions"` policy above.

---

### `template_usage_log`
| Policy | Roles | Command | Check |
|--------|-------|---------|-------|
| Enable read access for authenticated users | public | SELECT | `auth.role() = 'authenticated'` |
| Enable insert for authenticated users | public | INSERT | `auth.role() = 'authenticated'` |

---

### `tnr_cycles`
| Policy | Roles | Command | Check |
|--------|-------|---------|-------|
| Allow read access to tnr_cycles | authenticated | SELECT | `true` |
| Allow admin full access to tnr_cycles | authenticated | ALL | `profiles.is_admin = true` |
| **Enable write access for admins** | **public** | **ALL** | **`true`** |

> 🚨 **Critical Issue:** The policy `"Enable write access for admins"` targets the `public` role (includes `anon`) with `qual: true` and `with_check: null`. This effectively allows **unauthenticated users** to INSERT, UPDATE, and DELETE TNR cycles. This must be dropped immediately.

---

### `training_requirements`
| Policy | Roles | Command | Check |
|--------|-------|---------|-------|
| Allow read access to training_requirements | authenticated | SELECT | `true` |
| Submission users can view their own training requirements | authenticated | SELECT | `is_submission_user() AND submission_id IN (…owner_id = auth.uid())` |
| Admin users can view all training requirements | authenticated | SELECT | `is_admin_user()` |
| **Allow insert access to training_requirements** | **authenticated** | **INSERT** | **`true`** |
| Submission users can create training requirements for their submissions | authenticated | INSERT | `is_submission_user() AND submission_id IN (…owner_id = auth.uid())` |
| Admin users can create training requirements | authenticated | INSERT | `is_admin_user()` |
| Allow update for admins | authenticated | UPDATE | `profiles.is_admin = true` |
| Submission users can update their own training requirements | authenticated | UPDATE | `is_submission_user() AND submission_id IN (…owner_id = auth.uid())` |
| Admin users can update all training requirements | authenticated | UPDATE | `is_admin_user()` |
| Admin users can delete training requirements | authenticated | DELETE | `is_admin_user()` |

> ⚠️ **Issue:** `"Allow insert access to training_requirements"` (`with_check: true`) grants any authenticated user unrestricted INSERT. The more specific submission-user policy is made redundant and bypassed.

---

## Security Issues

The following issues were identified. Issues marked 🚨 are critical and should be fixed immediately.

### 🚨 CRITICAL: `tnr_configurations` and `tnr_history` have no RLS

These tables have `rowsecurity = false`. Any authenticated (or anon) user can read and write all rows with no restrictions. If these tables contain sensitive configuration or historical data, **enable RLS and add policies immediately**.

**Fix:**
```sql
ALTER TABLE public.tnr_configurations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tnr_history ENABLE ROW LEVEL SECURITY;

-- Add appropriate policies, e.g.:
CREATE POLICY "Admin only access to tnr_configurations"
  ON public.tnr_configurations FOR ALL
  TO authenticated
  USING (is_admin_user()) WITH CHECK (is_admin_user());

CREATE POLICY "Admin only access to tnr_history"
  ON public.tnr_history FOR ALL
  TO authenticated
  USING (is_admin_user()) WITH CHECK (is_admin_user());
```

---

### 🚨 CRITICAL: `tnr_cycles` — Wildcard write policy for `public` role

The policy `"Enable write access for admins"` is applied to the `public` role (which includes unauthenticated `anon` users) with `qual: true`. Any visitor can create, update, or delete TNR cycles.

**Fix:**
```sql
DROP POLICY "Enable write access for admins" ON public.tnr_cycles;
```
The existing `"Allow admin full access to tnr_cycles"` policy already provides proper admin write access.

---

### ⚠️ HIGH: Overlapping permissive INSERT policies on `training_requirements`, `detailed_training_fields`, `specializations`

Because RLS evaluates all PERMISSIVE policies with OR logic, the presence of `with_check: true` policies (e.g. `"Allow insert access to training_requirements"`) overrides all narrower checks. Any authenticated user can insert records into these tables.

**Recommended fix:** Drop the catch-all insert policies:
```sql
DROP POLICY "Allow insert access to training_requirements" ON public.training_requirements;
DROP POLICY "Allow insert for authenticated users" ON public.detailed_training_fields;
DROP POLICY "Allow admin insert detailed_fields" ON public.detailed_training_fields;
DROP POLICY "Allow insert for authenticated users" ON public.specializations;
DROP POLICY "Allow admin insert specializations" ON public.specializations;
```

---

### ⚠️ HIGH: `document_templates` and `letterhead_templates` — Any authenticated user can manage

All CRUD operations on template tables are allowed for any authenticated user. These should be restricted to admin users.

**Fix:**
```sql
-- Drop existing policies and recreate with admin check
DROP POLICY "Enable insert for authenticated users" ON public.document_templates;
DROP POLICY "Enable update for authenticated users" ON public.document_templates;
DROP POLICY "Enable delete for authenticated users" ON public.document_templates;

CREATE POLICY "Admins can manage document_templates"
  ON public.document_templates FOR ALL
  TO authenticated
  USING (is_admin_user()) WITH CHECK (is_admin_user());
```

---

### ⚠️ MEDIUM: Dual admin function paths (`is_admin()` vs `is_admin_user()`)

Many tables have duplicate policies — one using `is_admin()` (checks `profiles.is_admin = true`) and another using `is_admin_user()` (checks `profiles.role_id IS NOT NULL`). These represent two different authorization models and should be consolidated to avoid confusion and maintenance burden.

**Recommendation:** Standardize on `is_admin_user()` and migrate all `is_admin()` usages. Keep `is_admin()` only for super-admin operations.

---

### ⚠️ MEDIUM: `notifications` — No user-scoping

All notifications are readable and updatable by all authenticated users. If notifications contain per-user data, scope reads to `user_id = auth.uid()`.

---

### ℹ️ LOW: `narrow_training_fields` — Missing INSERT policies for `anon` role

While anonymous users can read narrow fields, there are no explicit INSERT/UPDATE/DELETE policies for the anon role. The table relies on RLS blocking by default, which is correct — but it's worth documenting the intent explicitly.

---

## Policy History

| Date | Change | Reason |
|------|--------|--------|
| 2026-02-18 | Dropped `"Only verified organization submissions visible"` on `submissions` | Policy allowed any authenticated user to read all submissions from verified organizations — data leak |
| 2026-02-18 | Added `"Users can view their organization submissions"` on `submissions` | Scopes reads to the user's own organization membership or admin access |
| 2026-02-19 | Dropped `"Enable write access for admins"` on `tnr_cycles` | Policy targeted the `public` role with `qual: true`, allowing anonymous users to write TNR cycles |
| 2026-02-19 | Enabled RLS on `tnr_configurations`, added `"Admin only access to tnr_configurations"` | Table had no RLS — any user (including anon) could read/write all rows |
| 2026-02-19 | Enabled RLS on `tnr_history`, added `"Admin only access to tnr_history"` | Table had no RLS — any user (including anon) could read/write all rows |
| 2026-02-23 | Added `profiles_insert_admin` and `profiles_update_admin` on `profiles` | Existing policies only allowed users to manage their own profile; admins were blocked from inserting/updating other users' profiles (403 on upsert) |
