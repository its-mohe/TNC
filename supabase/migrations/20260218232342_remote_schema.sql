


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE EXTENSION IF NOT EXISTS "pg_graphql" WITH SCHEMA "graphql";






CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "pg_trgm" WITH SCHEMA "public";






CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";






CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";






CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";






CREATE TYPE "public"."training_type_enum" AS ENUM (
    'MNQF',
    'Short Term'
);


ALTER TYPE "public"."training_type_enum" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."add_owner_as_member"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
    IF NEW.owner_id IS NOT NULL THEN
        INSERT INTO organization_members (organization_id, user_id, role)
        VALUES (NEW.id, NEW.owner_id, 'owner')
        ON CONFLICT (organization_id, user_id) DO NOTHING;
    END IF;
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."add_owner_as_member"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_current_user_role_id"() RETURNS "uuid"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    user_role_id UUID;
BEGIN
    SELECT role_id INTO user_role_id
    FROM profiles
    WHERE id = auth.uid();
    
    RETURN user_role_id;
END;
$$;


ALTER FUNCTION "public"."get_current_user_role_id"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_custom_claims"("user_id" "uuid") RETURNS "jsonb"
    LANGUAGE "sql" STABLE
    AS $$
  SELECT 
    jsonb_build_object(
      'is_admin', COALESCE(is_admin, FALSE)
    )
  FROM profiles
  WHERE id = user_id;
$$;


ALTER FUNCTION "public"."get_custom_claims"("user_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."get_user_organization_ids"() RETURNS TABLE("organization_id" "uuid")
    LANGUAGE "sql" STABLE
    AS $$
  SELECT organization_id 
  FROM organization_members 
  WHERE user_id = auth.uid();
$$;


ALTER FUNCTION "public"."get_user_organization_ids"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name, created_at, updated_at)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
        NOW(),
        NOW()
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."increment_template_usage"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
begin
  update public.document_templates
  set usage_count = coalesce(usage_count, 0) + 1,
      last_used_at = now()
  where id = new.template_id;
  return new;
end;
$$;


ALTER FUNCTION "public"."increment_template_usage"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_admin"() RETURNS boolean
    LANGUAGE "sql" STABLE SECURITY DEFINER
    AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE profiles.id = auth.uid()
    AND profiles.is_admin = true
  );
$$;


ALTER FUNCTION "public"."is_admin"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_admin_user"() RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role_id IS NOT NULL
    );
END;
$$;


ALTER FUNCTION "public"."is_admin_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_current_user_admin"() RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
DECLARE
    user_role_id UUID;
BEGIN
    -- Get the role_id without triggering RLS
    SELECT role_id INTO user_role_id
    FROM profiles
    WHERE id = auth.uid();
    
    -- User is admin if they have a role_id
    RETURN user_role_id IS NOT NULL;
END;
$$;


ALTER FUNCTION "public"."is_current_user_admin"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."is_submission_user"() RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role_id IS NULL
    );
END;
$$;


ALTER FUNCTION "public"."is_submission_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."update_updated_at_column"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."update_updated_at_column"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."user_is_org_member"("org_id" "uuid") RETURNS boolean
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM public.organization_members
    WHERE organization_id = org_id
    AND user_id = auth.uid()
  );
END;
$$;


ALTER FUNCTION "public"."user_is_org_member"("org_id" "uuid") OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_main_field"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    IF NEW.main_field IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM main_training_fields WHERE name = NEW.main_field
    ) THEN
        RAISE EXCEPTION 'Invalid main_field: % does not exist in main_training_fields', NEW.main_field;
    END IF;
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."validate_main_field"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."validate_narrow_field"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
    IF NEW.narrow_field IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM narrow_training_fields WHERE name = NEW.narrow_field
    ) THEN
        RAISE EXCEPTION 'Invalid narrow_field: % does not exist in narrow_training_fields', NEW.narrow_field;
    END IF;
    RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."validate_narrow_field"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."app_config" (
    "key" "text" NOT NULL,
    "value" "jsonb" NOT NULL,
    "description" "text",
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."app_config" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."audit_log" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "user_id" "uuid",
    "user_email" "text",
    "action" "text" NOT NULL,
    "details" "jsonb"
);


ALTER TABLE "public"."audit_log" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."detailed_training_fields" (
    "id" integer NOT NULL,
    "name" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "status" "text" DEFAULT 'approved'::"text",
    "narrow_field" "text",
    "requested_by_organization_id" "uuid",
    CONSTRAINT "detailed_training_fields_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'approved'::"text", 'rejected'::"text"])))
);


ALTER TABLE "public"."detailed_training_fields" OWNER TO "postgres";


COMMENT ON COLUMN "public"."detailed_training_fields"."narrow_field" IS 'Links to the narrow field that this detailed field belongs to';



CREATE TABLE IF NOT EXISTS "public"."narrow_training_fields" (
    "id" integer NOT NULL,
    "name" "text" NOT NULL,
    "main_field" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "status" "text" DEFAULT 'pending'::"text",
    "requested_by_organization_id" "uuid",
    CONSTRAINT "narrow_training_fields_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'approved'::"text", 'rejected'::"text"])))
);


ALTER TABLE "public"."narrow_training_fields" OWNER TO "postgres";


COMMENT ON TABLE "public"."narrow_training_fields" IS 'Narrow training fields - middle tier of the three-level hierarchy (Main → Narrow → Detailed)';



CREATE OR REPLACE VIEW "public"."detailed_fields" AS
 SELECT "dtf"."id",
    "dtf"."name",
    "dtf"."narrow_field",
    "ntf"."main_field",
    "dtf"."status",
    "dtf"."created_at"
   FROM ("public"."detailed_training_fields" "dtf"
     LEFT JOIN "public"."narrow_training_fields" "ntf" ON (("dtf"."narrow_field" = "ntf"."name")));


ALTER VIEW "public"."detailed_fields" OWNER TO "postgres";


COMMENT ON VIEW "public"."detailed_fields" IS 'Enriched view of detailed training fields with their full hierarchy';



CREATE SEQUENCE IF NOT EXISTS "public"."detailed_training_fields_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "public"."detailed_training_fields_id_seq" OWNER TO "postgres";


ALTER SEQUENCE "public"."detailed_training_fields_id_seq" OWNED BY "public"."detailed_training_fields"."id";



CREATE TABLE IF NOT EXISTS "public"."document_templates" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "description" "text",
    "template_type" "text" NOT NULL,
    "file_path" "text" NOT NULL,
    "file_url" "text" NOT NULL,
    "letterhead_id" "uuid",
    "placeholder_schema" "jsonb" DEFAULT '{}'::"jsonb",
    "content_areas" "jsonb" DEFAULT '{}'::"jsonb",
    "is_default" boolean DEFAULT false,
    "is_active" boolean DEFAULT true,
    "uploaded_by" "uuid",
    "usage_count" integer DEFAULT 0,
    "last_used_at" timestamp with time zone,
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    CONSTRAINT "document_templates_template_type_check" CHECK (("template_type" = ANY (ARRAY['tnr_report'::"text", 'submission_receipt'::"text", 'approval_letter'::"text", 'certificate'::"text"])))
);


ALTER TABLE "public"."document_templates" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."employee_count_ranges" (
    "id" integer NOT NULL,
    "name" "text" NOT NULL,
    "sort_order" integer DEFAULT 0,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."employee_count_ranges" OWNER TO "postgres";


CREATE SEQUENCE IF NOT EXISTS "public"."employee_count_ranges_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "public"."employee_count_ranges_id_seq" OWNER TO "postgres";


ALTER SEQUENCE "public"."employee_count_ranges_id_seq" OWNED BY "public"."employee_count_ranges"."id";



CREATE TABLE IF NOT EXISTS "public"."letterhead_templates" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "name" "text" NOT NULL,
    "file_path" "text" NOT NULL,
    "file_url" "text" NOT NULL,
    "width" integer,
    "height" integer,
    "is_default" boolean DEFAULT false,
    "uploaded_by" "uuid",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."letterhead_templates" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."locations" (
    "id" integer NOT NULL,
    "atoll" "text" NOT NULL,
    "island" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."locations" OWNER TO "postgres";


CREATE SEQUENCE IF NOT EXISTS "public"."locations_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "public"."locations_id_seq" OWNER TO "postgres";


ALTER SEQUENCE "public"."locations_id_seq" OWNED BY "public"."locations"."id";



CREATE TABLE IF NOT EXISTS "public"."main_training_fields" (
    "id" integer NOT NULL,
    "name" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."main_training_fields" OWNER TO "postgres";


CREATE SEQUENCE IF NOT EXISTS "public"."main_training_fields_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "public"."main_training_fields_id_seq" OWNER TO "postgres";


ALTER SEQUENCE "public"."main_training_fields_id_seq" OWNED BY "public"."main_training_fields"."id";



CREATE OR REPLACE VIEW "public"."narrow_fields" AS
 SELECT "id",
    "name",
    "main_field",
    "created_at",
    "status",
    "requested_by_organization_id"
   FROM "public"."narrow_training_fields";


ALTER VIEW "public"."narrow_fields" OWNER TO "postgres";


CREATE SEQUENCE IF NOT EXISTS "public"."narrow_training_fields_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "public"."narrow_training_fields_id_seq" OWNER TO "postgres";


ALTER SEQUENCE "public"."narrow_training_fields_id_seq" OWNED BY "public"."narrow_training_fields"."id";



CREATE TABLE IF NOT EXISTS "public"."notifications" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "message" "text" NOT NULL,
    "type" "text" DEFAULT 'info'::"text",
    "read" boolean DEFAULT false,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "relatedId" "text"
);


ALTER TABLE "public"."notifications" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."organization_directory" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "name" "text" NOT NULL,
    "type" "text" NOT NULL,
    "sector" "text" NOT NULL,
    "atoll" "text" NOT NULL,
    "island" "text" NOT NULL,
    "official_email_domains" "text"[] DEFAULT '{}'::"text"[],
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."organization_directory" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."organization_members" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "user_id" "uuid" NOT NULL,
    "role" "text" DEFAULT 'member'::"text" NOT NULL,
    "joined_at" timestamp with time zone DEFAULT "now"(),
    CONSTRAINT "organization_members_role_check" CHECK (("role" = ANY (ARRAY['owner'::"text", 'admin'::"text", 'member'::"text"])))
);


ALTER TABLE "public"."organization_members" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."organization_sectors" (
    "id" integer NOT NULL,
    "name" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."organization_sectors" OWNER TO "postgres";


CREATE SEQUENCE IF NOT EXISTS "public"."organization_sectors_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "public"."organization_sectors_id_seq" OWNER TO "postgres";


ALTER SEQUENCE "public"."organization_sectors_id_seq" OWNED BY "public"."organization_sectors"."id";



CREATE TABLE IF NOT EXISTS "public"."organizations" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "owner_id" "uuid",
    "name" "text" NOT NULL,
    "sub_office_name" "text",
    "type" "text" NOT NULL,
    "sector" "text" NOT NULL,
    "atoll" "text" NOT NULL,
    "island" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "category" "text",
    "verification_status" "text" DEFAULT 'verified'::"text",
    "source" "text" DEFAULT 'directory'::"text",
    "verified_by" "uuid",
    "verified_at" timestamp with time zone,
    "rejection_reason" "text",
    "directory_id" "uuid",
    CONSTRAINT "organizations_category_check" CHECK (("category" = ANY (ARRAY['public'::"text", 'private'::"text"]))),
    CONSTRAINT "organizations_source_check" CHECK (("source" = ANY (ARRAY['directory'::"text", 'self_registered'::"text"]))),
    CONSTRAINT "organizations_verification_status_check" CHECK (("verification_status" = ANY (ARRAY['pending_verification'::"text", 'verified'::"text", 'rejected'::"text"])))
);


ALTER TABLE "public"."organizations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."submissions" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "organization_id" "uuid" NOT NULL,
    "justification" "text",
    "contact_name" "text" NOT NULL,
    "contact_email" "text" NOT NULL,
    "contact_phone" "text" NOT NULL,
    "submitted_at" timestamp with time zone DEFAULT "now"(),
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "tnr_cycle_id" "uuid"
);


ALTER TABLE "public"."submissions" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."organization_summary" AS
 SELECT "o"."id",
    "o"."name",
    "o"."sub_office_name",
    "o"."type",
    "o"."sector",
    "o"."atoll",
    "o"."island",
    "o"."created_at",
    "o"."updated_at",
    "count"(DISTINCT "s"."id") AS "submission_count",
    "count"(DISTINCT "om"."user_id") AS "member_count",
    "max"("s"."submitted_at") AS "last_submission_date"
   FROM (("public"."organizations" "o"
     LEFT JOIN "public"."submissions" "s" ON (("s"."organization_id" = "o"."id")))
     LEFT JOIN "public"."organization_members" "om" ON (("om"."organization_id" = "o"."id")))
  GROUP BY "o"."id", "o"."name", "o"."sub_office_name", "o"."type", "o"."sector", "o"."atoll", "o"."island", "o"."created_at", "o"."updated_at";


ALTER VIEW "public"."organization_summary" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."organization_types" (
    "id" integer NOT NULL,
    "name" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."organization_types" OWNER TO "postgres";


CREATE SEQUENCE IF NOT EXISTS "public"."organization_types_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "public"."organization_types_id_seq" OWNER TO "postgres";


ALTER SEQUENCE "public"."organization_types_id_seq" OWNED BY "public"."organization_types"."id";



CREATE TABLE IF NOT EXISTS "public"."profiles" (
    "id" "uuid" NOT NULL,
    "email" "text" NOT NULL,
    "full_name" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "is_admin" boolean DEFAULT false,
    "role_id" "uuid"
);


ALTER TABLE "public"."profiles" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."qualification_levels" (
    "id" integer NOT NULL,
    "name" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."qualification_levels" OWNER TO "postgres";


CREATE SEQUENCE IF NOT EXISTS "public"."qualification_levels_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "public"."qualification_levels_id_seq" OWNER TO "postgres";


ALTER SEQUENCE "public"."qualification_levels_id_seq" OWNED BY "public"."qualification_levels"."id";



CREATE TABLE IF NOT EXISTS "public"."roles" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "name" "text" NOT NULL,
    "permissions" "jsonb" DEFAULT '[]'::"jsonb",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "description" "text"
);


ALTER TABLE "public"."roles" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."specializations" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "name" "text" NOT NULL,
    "detailed_field_name" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "status" "text" DEFAULT 'pending'::"text",
    "requested_by_organization_id" "uuid",
    CONSTRAINT "specializations_status_check" CHECK (("status" = ANY (ARRAY['pending'::"text", 'approved'::"text", 'rejected'::"text"])))
);


ALTER TABLE "public"."specializations" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."submission_details" AS
SELECT
    NULL::"uuid" AS "submission_id",
    NULL::"uuid" AS "organization_id",
    NULL::"text" AS "organization_name",
    NULL::"text" AS "sub_office_name",
    NULL::"text" AS "contact_name",
    NULL::"text" AS "contact_email",
    NULL::"text" AS "contact_phone",
    NULL::"text" AS "justification",
    NULL::bigint AS "requirements_count",
    NULL::timestamp with time zone AS "submitted_at",
    NULL::timestamp with time zone AS "created_at";


ALTER VIEW "public"."submission_details" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."target_groups" (
    "id" integer NOT NULL,
    "name" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."target_groups" OWNER TO "postgres";


CREATE SEQUENCE IF NOT EXISTS "public"."target_groups_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "public"."target_groups_id_seq" OWNER TO "postgres";


ALTER SEQUENCE "public"."target_groups_id_seq" OWNED BY "public"."target_groups"."id";



CREATE TABLE IF NOT EXISTS "public"."template_usage_log" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "template_id" "uuid" NOT NULL,
    "used_by" "uuid",
    "report_type" "text" NOT NULL,
    "data_snapshot" "jsonb",
    "generated_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL
);


ALTER TABLE "public"."template_usage_log" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."tnr_configurations" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "user_id" "uuid",
    "name" "text" NOT NULL,
    "filters" "jsonb" NOT NULL,
    "structure" "jsonb" NOT NULL,
    "format" "text" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."tnr_configurations" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."tnr_cycles" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "description" "text",
    "cycle_year" integer NOT NULL,
    "start_date" "date" NOT NULL,
    "end_date" "date" NOT NULL,
    "is_active" boolean DEFAULT false,
    "status" "text" DEFAULT 'draft'::"text",
    "associated_training_years" integer[] DEFAULT '{}'::integer[],
    "created_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "timezone"('utc'::"text", "now"()) NOT NULL,
    CONSTRAINT "tnr_cycles_status_check" CHECK (("status" = ANY (ARRAY['draft'::"text", 'active'::"text", 'closed'::"text", 'archived'::"text"])))
);


ALTER TABLE "public"."tnr_cycles" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."tnr_history" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "user_id" "uuid",
    "name" "text" NOT NULL,
    "filters" "jsonb" NOT NULL,
    "structure" "jsonb" NOT NULL,
    "format" "text" NOT NULL,
    "file_path" "text",
    "file_size" integer,
    "generated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."tnr_history" OWNER TO "postgres";


CREATE OR REPLACE VIEW "public"."training_field_hierarchy" AS
 SELECT "mf"."name" AS "main_field",
    "nf"."name" AS "narrow_field",
    "df"."name" AS "detailed_field",
    "df"."status" AS "detailed_field_status",
    "s"."name" AS "specialization"
   FROM ((("public"."main_training_fields" "mf"
     LEFT JOIN "public"."narrow_training_fields" "nf" ON (("nf"."main_field" = "mf"."name")))
     LEFT JOIN "public"."detailed_training_fields" "df" ON (("df"."narrow_field" = "nf"."name")))
     LEFT JOIN "public"."specializations" "s" ON (("s"."detailed_field_name" = "df"."name")))
  ORDER BY "mf"."name", "nf"."name", "df"."name", "s"."name";


ALTER VIEW "public"."training_field_hierarchy" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."training_requirements" (
    "id" "uuid" DEFAULT "extensions"."uuid_generate_v4"() NOT NULL,
    "submission_id" "uuid" NOT NULL,
    "main_field" "text" NOT NULL,
    "detailed_field" "text" NOT NULL,
    "specialization" "text",
    "training_type" "text",
    "qualification_level" "text",
    "target_group" "text" NOT NULL,
    "trainee_count" integer NOT NULL,
    "preferred_years" "text"[] DEFAULT '{}'::"text"[] NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "narrow_field" "text",
    CONSTRAINT "training_requirements_trainee_count_check" CHECK (("trainee_count" > 0)),
    CONSTRAINT "training_requirements_training_type_check" CHECK (("training_type" = ANY (ARRAY['MNQF'::"text", 'Short Term'::"text"])))
);


ALTER TABLE "public"."training_requirements" OWNER TO "postgres";


COMMENT ON COLUMN "public"."training_requirements"."narrow_field" IS 'The narrow training field selected for this requirement';



CREATE OR REPLACE VIEW "public"."training_requirements_by_hierarchy" AS
 SELECT "tr"."id",
    "tr"."submission_id",
    "mf"."name" AS "main_field",
    "tr"."narrow_field",
    "tr"."detailed_field",
    "tr"."specialization",
    "tr"."training_type",
    "tr"."qualification_level",
    "tr"."target_group",
    "tr"."trainee_count",
    "tr"."preferred_years"
   FROM ("public"."training_requirements" "tr"
     LEFT JOIN "public"."main_training_fields" "mf" ON (("mf"."name" = "tr"."main_field")))
  ORDER BY "tr"."submission_id", "tr"."id";


ALTER VIEW "public"."training_requirements_by_hierarchy" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."training_years" (
    "id" integer NOT NULL,
    "year" integer NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"(),
    "is_active" boolean DEFAULT true
);


ALTER TABLE "public"."training_years" OWNER TO "postgres";


CREATE SEQUENCE IF NOT EXISTS "public"."training_years_id_seq"
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE "public"."training_years_id_seq" OWNER TO "postgres";


ALTER SEQUENCE "public"."training_years_id_seq" OWNED BY "public"."training_years"."id";



ALTER TABLE ONLY "public"."detailed_training_fields" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."detailed_training_fields_id_seq"'::"regclass");



ALTER TABLE ONLY "public"."employee_count_ranges" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."employee_count_ranges_id_seq"'::"regclass");



ALTER TABLE ONLY "public"."locations" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."locations_id_seq"'::"regclass");



ALTER TABLE ONLY "public"."main_training_fields" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."main_training_fields_id_seq"'::"regclass");



ALTER TABLE ONLY "public"."narrow_training_fields" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."narrow_training_fields_id_seq"'::"regclass");



ALTER TABLE ONLY "public"."organization_sectors" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."organization_sectors_id_seq"'::"regclass");



ALTER TABLE ONLY "public"."organization_types" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."organization_types_id_seq"'::"regclass");



ALTER TABLE ONLY "public"."qualification_levels" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."qualification_levels_id_seq"'::"regclass");



ALTER TABLE ONLY "public"."target_groups" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."target_groups_id_seq"'::"regclass");



ALTER TABLE ONLY "public"."training_years" ALTER COLUMN "id" SET DEFAULT "nextval"('"public"."training_years_id_seq"'::"regclass");



ALTER TABLE ONLY "public"."app_config"
    ADD CONSTRAINT "app_config_pkey" PRIMARY KEY ("key");



ALTER TABLE ONLY "public"."audit_log"
    ADD CONSTRAINT "audit_log_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."detailed_training_fields"
    ADD CONSTRAINT "detailed_fields_unique_name_per_narrow" UNIQUE ("name", "narrow_field");



ALTER TABLE ONLY "public"."detailed_training_fields"
    ADD CONSTRAINT "detailed_training_fields_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."document_templates"
    ADD CONSTRAINT "document_templates_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."employee_count_ranges"
    ADD CONSTRAINT "employee_count_ranges_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."employee_count_ranges"
    ADD CONSTRAINT "employee_count_ranges_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."letterhead_templates"
    ADD CONSTRAINT "letterhead_templates_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."locations"
    ADD CONSTRAINT "locations_atoll_island_key" UNIQUE ("atoll", "island");



ALTER TABLE ONLY "public"."locations"
    ADD CONSTRAINT "locations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."main_training_fields"
    ADD CONSTRAINT "main_training_fields_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."main_training_fields"
    ADD CONSTRAINT "main_training_fields_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."narrow_training_fields"
    ADD CONSTRAINT "narrow_fields_unique_name_per_main" UNIQUE ("name", "main_field");



ALTER TABLE ONLY "public"."narrow_training_fields"
    ADD CONSTRAINT "narrow_training_fields_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."notifications"
    ADD CONSTRAINT "notifications_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."organization_directory"
    ADD CONSTRAINT "organization_directory_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."organization_directory"
    ADD CONSTRAINT "organization_directory_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."organization_members"
    ADD CONSTRAINT "organization_members_organization_id_user_id_key" UNIQUE ("organization_id", "user_id");



ALTER TABLE ONLY "public"."organization_members"
    ADD CONSTRAINT "organization_members_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."organization_members"
    ADD CONSTRAINT "organization_members_unique_membership" UNIQUE ("organization_id", "user_id");



ALTER TABLE ONLY "public"."organization_sectors"
    ADD CONSTRAINT "organization_sectors_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."organization_sectors"
    ADD CONSTRAINT "organization_sectors_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."organization_types"
    ADD CONSTRAINT "organization_types_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."organization_types"
    ADD CONSTRAINT "organization_types_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."organizations"
    ADD CONSTRAINT "organizations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_email_key" UNIQUE ("email");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."qualification_levels"
    ADD CONSTRAINT "qualification_levels_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."qualification_levels"
    ADD CONSTRAINT "qualification_levels_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."roles"
    ADD CONSTRAINT "roles_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."roles"
    ADD CONSTRAINT "roles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."specializations"
    ADD CONSTRAINT "specializations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."specializations"
    ADD CONSTRAINT "specializations_unique_name" UNIQUE ("name");



ALTER TABLE ONLY "public"."submissions"
    ADD CONSTRAINT "submissions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."target_groups"
    ADD CONSTRAINT "target_groups_name_key" UNIQUE ("name");



ALTER TABLE ONLY "public"."target_groups"
    ADD CONSTRAINT "target_groups_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."template_usage_log"
    ADD CONSTRAINT "template_usage_log_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."tnr_configurations"
    ADD CONSTRAINT "tnr_configurations_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."tnr_cycles"
    ADD CONSTRAINT "tnr_cycles_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."tnr_history"
    ADD CONSTRAINT "tnr_history_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."training_requirements"
    ADD CONSTRAINT "training_requirements_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."training_years"
    ADD CONSTRAINT "training_years_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."training_years"
    ADD CONSTRAINT "training_years_year_key" UNIQUE ("year");



ALTER TABLE ONLY "public"."detailed_training_fields"
    ADD CONSTRAINT "unique_detailed_field_per_narrow" UNIQUE ("name", "narrow_field");



ALTER TABLE ONLY "public"."narrow_training_fields"
    ADD CONSTRAINT "unique_narrow_field_per_main" UNIQUE ("name", "main_field");



CREATE UNIQUE INDEX "document_templates_one_default_per_type_idx" ON "public"."document_templates" USING "btree" ("template_type") WHERE ("is_default" = true);



CREATE INDEX "idx_detailed_fields_name_trgm" ON "public"."detailed_training_fields" USING "gin" ("name" "public"."gin_trgm_ops");



CREATE INDEX "idx_detailed_fields_narrow_field" ON "public"."detailed_training_fields" USING "btree" ("narrow_field");



CREATE INDEX "idx_detailed_fields_status" ON "public"."detailed_training_fields" USING "btree" ("status");



CREATE INDEX "idx_detailed_training_fields_narrow_field" ON "public"."detailed_training_fields" USING "btree" ("narrow_field");



CREATE INDEX "idx_detailed_training_fields_status" ON "public"."detailed_training_fields" USING "btree" ("status");



CREATE INDEX "idx_narrow_fields_main_field" ON "public"."narrow_training_fields" USING "btree" ("main_field");



CREATE INDEX "idx_narrow_fields_name_trgm" ON "public"."narrow_training_fields" USING "gin" ("name" "public"."gin_trgm_ops");



CREATE INDEX "idx_narrow_training_fields_main_field" ON "public"."narrow_training_fields" USING "btree" ("main_field");



CREATE INDEX "idx_notifications_created_at" ON "public"."notifications" USING "btree" ("created_at");



CREATE INDEX "idx_notifications_read" ON "public"."notifications" USING "btree" ("read");



CREATE INDEX "idx_org_directory_name" ON "public"."organization_directory" USING "btree" ("name");



CREATE INDEX "idx_org_members_org" ON "public"."organization_members" USING "btree" ("organization_id");



CREATE INDEX "idx_org_members_user" ON "public"."organization_members" USING "btree" ("user_id");



CREATE INDEX "idx_organizations_category" ON "public"."organizations" USING "btree" ("category");



CREATE INDEX "idx_organizations_name" ON "public"."organizations" USING "btree" ("name");



CREATE INDEX "idx_organizations_owner" ON "public"."organizations" USING "btree" ("owner_id");



CREATE INDEX "idx_profiles_email" ON "public"."profiles" USING "btree" ("email");



CREATE INDEX "idx_profiles_is_admin" ON "public"."profiles" USING "btree" ("is_admin");



CREATE INDEX "idx_profiles_role_id" ON "public"."profiles" USING "btree" ("role_id");



CREATE UNIQUE INDEX "idx_single_active_cycle" ON "public"."tnr_cycles" USING "btree" ("is_active") WHERE ("is_active" = true);



CREATE INDEX "idx_specializations_detailed_field" ON "public"."specializations" USING "btree" ("detailed_field_name");



CREATE INDEX "idx_specializations_name" ON "public"."specializations" USING "btree" ("name");



CREATE INDEX "idx_specializations_name_trgm" ON "public"."specializations" USING "gin" ("name" "public"."gin_trgm_ops");



CREATE INDEX "idx_submissions_org" ON "public"."submissions" USING "btree" ("organization_id");



CREATE INDEX "idx_submissions_submitted_at" ON "public"."submissions" USING "btree" ("submitted_at" DESC);



CREATE INDEX "idx_training_reqs_narrow_field" ON "public"."training_requirements" USING "btree" ("narrow_field");



CREATE INDEX "idx_training_reqs_submission" ON "public"."training_requirements" USING "btree" ("submission_id");



CREATE INDEX "idx_training_requirements_narrow_field" ON "public"."training_requirements" USING "btree" ("narrow_field");



CREATE UNIQUE INDEX "unique_default_letterhead" ON "public"."letterhead_templates" USING "btree" ("is_default") WHERE ("is_default" = true);



CREATE OR REPLACE VIEW "public"."submission_details" AS
 SELECT "s"."id" AS "submission_id",
    "s"."organization_id",
    "o"."name" AS "organization_name",
    "o"."sub_office_name",
    "s"."contact_name",
    "s"."contact_email",
    "s"."contact_phone",
    "s"."justification",
    "count"("tr"."id") AS "requirements_count",
    "s"."submitted_at",
    "s"."created_at"
   FROM (("public"."submissions" "s"
     JOIN "public"."organizations" "o" ON (("s"."organization_id" = "o"."id")))
     LEFT JOIN "public"."training_requirements" "tr" ON (("s"."id" = "tr"."submission_id")))
  GROUP BY "s"."id", "o"."name", "o"."sub_office_name";



CREATE RULE "narrow_fields_delete" AS
    ON DELETE TO "public"."narrow_fields" DO INSTEAD  DELETE FROM "public"."narrow_training_fields"
  WHERE ("narrow_training_fields"."id" = "old"."id")
  RETURNING "narrow_training_fields"."id",
    "narrow_training_fields"."name",
    "narrow_training_fields"."main_field",
    "narrow_training_fields"."created_at",
    "narrow_training_fields"."status",
    "narrow_training_fields"."requested_by_organization_id";



CREATE RULE "narrow_fields_insert" AS
    ON INSERT TO "public"."narrow_fields" DO INSTEAD  INSERT INTO "public"."narrow_training_fields" ("name", "main_field", "status", "requested_by_organization_id")
  VALUES ("new"."name", "new"."main_field", "new"."status", "new"."requested_by_organization_id")
  RETURNING "narrow_training_fields"."id",
    "narrow_training_fields"."name",
    "narrow_training_fields"."main_field",
    "narrow_training_fields"."created_at",
    "narrow_training_fields"."status",
    "narrow_training_fields"."requested_by_organization_id";



CREATE RULE "narrow_fields_update" AS
    ON UPDATE TO "public"."narrow_fields" DO INSTEAD  UPDATE "public"."narrow_training_fields" SET "name" = "new"."name", "main_field" = "new"."main_field", "status" = "new"."status", "requested_by_organization_id" = "new"."requested_by_organization_id"
  WHERE ("narrow_training_fields"."id" = "old"."id")
  RETURNING "narrow_training_fields"."id",
    "narrow_training_fields"."name",
    "narrow_training_fields"."main_field",
    "narrow_training_fields"."created_at",
    "narrow_training_fields"."status",
    "narrow_training_fields"."requested_by_organization_id";



CREATE OR REPLACE TRIGGER "on_template_usage" AFTER INSERT ON "public"."template_usage_log" FOR EACH ROW EXECUTE FUNCTION "public"."increment_template_usage"();



CREATE OR REPLACE TRIGGER "trigger_add_owner_as_member" AFTER INSERT ON "public"."organizations" FOR EACH ROW EXECUTE FUNCTION "public"."add_owner_as_member"();



CREATE OR REPLACE TRIGGER "update_organizations_updated_at" BEFORE UPDATE ON "public"."organizations" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_profiles_updated_at" BEFORE UPDATE ON "public"."profiles" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "update_submissions_updated_at" BEFORE UPDATE ON "public"."submissions" FOR EACH ROW EXECUTE FUNCTION "public"."update_updated_at_column"();



CREATE OR REPLACE TRIGGER "validate_main_field_trigger" BEFORE INSERT OR UPDATE ON "public"."narrow_training_fields" FOR EACH ROW EXECUTE FUNCTION "public"."validate_main_field"();



CREATE OR REPLACE TRIGGER "validate_narrow_field_req_trigger" BEFORE INSERT OR UPDATE ON "public"."training_requirements" FOR EACH ROW EXECUTE FUNCTION "public"."validate_narrow_field"();



CREATE OR REPLACE TRIGGER "validate_narrow_field_trigger" BEFORE INSERT OR UPDATE ON "public"."detailed_training_fields" FOR EACH ROW EXECUTE FUNCTION "public"."validate_narrow_field"();



ALTER TABLE ONLY "public"."audit_log"
    ADD CONSTRAINT "audit_log_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."detailed_training_fields"
    ADD CONSTRAINT "detailed_training_fields_requested_by_organization_id_fkey" FOREIGN KEY ("requested_by_organization_id") REFERENCES "public"."organizations"("id");



ALTER TABLE ONLY "public"."document_templates"
    ADD CONSTRAINT "document_templates_letterhead_id_fkey" FOREIGN KEY ("letterhead_id") REFERENCES "public"."letterhead_templates"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."document_templates"
    ADD CONSTRAINT "document_templates_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."organization_directory"
    ADD CONSTRAINT "fk_organization_directory_location" FOREIGN KEY ("atoll", "island") REFERENCES "public"."locations"("atoll", "island") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."organization_directory"
    ADD CONSTRAINT "fk_organization_directory_sector" FOREIGN KEY ("sector") REFERENCES "public"."organization_sectors"("name") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."organization_directory"
    ADD CONSTRAINT "fk_organization_directory_type" FOREIGN KEY ("type") REFERENCES "public"."organization_types"("name") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."organizations"
    ADD CONSTRAINT "fk_organizations_location" FOREIGN KEY ("atoll", "island") REFERENCES "public"."locations"("atoll", "island") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."organizations"
    ADD CONSTRAINT "fk_organizations_sector" FOREIGN KEY ("sector") REFERENCES "public"."organization_sectors"("name") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."organizations"
    ADD CONSTRAINT "fk_organizations_type" FOREIGN KEY ("type") REFERENCES "public"."organization_types"("name") ON UPDATE CASCADE ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."letterhead_templates"
    ADD CONSTRAINT "letterhead_templates_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."narrow_training_fields"
    ADD CONSTRAINT "narrow_training_fields_requested_by_organization_id_fkey" FOREIGN KEY ("requested_by_organization_id") REFERENCES "public"."organizations"("id");



ALTER TABLE ONLY "public"."organization_members"
    ADD CONSTRAINT "organization_members_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."organization_members"
    ADD CONSTRAINT "organization_members_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."organizations"
    ADD CONSTRAINT "organizations_directory_id_fkey" FOREIGN KEY ("directory_id") REFERENCES "public"."organization_directory"("id");



ALTER TABLE ONLY "public"."organizations"
    ADD CONSTRAINT "organizations_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "public"."profiles"("id") ON DELETE SET NULL;



ALTER TABLE ONLY "public"."organizations"
    ADD CONSTRAINT "organizations_verified_by_fkey" FOREIGN KEY ("verified_by") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."profiles"
    ADD CONSTRAINT "profiles_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id");



ALTER TABLE ONLY "public"."specializations"
    ADD CONSTRAINT "specializations_requested_by_organization_id_fkey" FOREIGN KEY ("requested_by_organization_id") REFERENCES "public"."organizations"("id");



ALTER TABLE ONLY "public"."submissions"
    ADD CONSTRAINT "submissions_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."submissions"
    ADD CONSTRAINT "submissions_tnr_cycle_id_fkey" FOREIGN KEY ("tnr_cycle_id") REFERENCES "public"."tnr_cycles"("id");



ALTER TABLE ONLY "public"."template_usage_log"
    ADD CONSTRAINT "template_usage_log_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "public"."document_templates"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."template_usage_log"
    ADD CONSTRAINT "template_usage_log_used_by_fkey" FOREIGN KEY ("used_by") REFERENCES "auth"."users"("id");



ALTER TABLE ONLY "public"."tnr_configurations"
    ADD CONSTRAINT "tnr_configurations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."tnr_history"
    ADD CONSTRAINT "tnr_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id");



ALTER TABLE ONLY "public"."training_requirements"
    ADD CONSTRAINT "training_requirements_submission_id_fkey" FOREIGN KEY ("submission_id") REFERENCES "public"."submissions"("id") ON DELETE CASCADE;



CREATE POLICY "Admin users can create organizations" ON "public"."organizations" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin_user"());



CREATE POLICY "Admin users can create submissions" ON "public"."submissions" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin_user"());



CREATE POLICY "Admin users can create training requirements" ON "public"."training_requirements" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin_user"());



CREATE POLICY "Admin users can delete all organizations" ON "public"."organizations" FOR DELETE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can delete all submissions" ON "public"."submissions" FOR DELETE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can delete detailed_training_fields" ON "public"."detailed_training_fields" FOR DELETE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can delete employee_count_ranges" ON "public"."employee_count_ranges" FOR DELETE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can delete locations" ON "public"."locations" FOR DELETE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can delete main_training_fields" ON "public"."main_training_fields" FOR DELETE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can delete notifications" ON "public"."notifications" FOR DELETE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can delete organization_sectors" ON "public"."organization_sectors" FOR DELETE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can delete organization_types" ON "public"."organization_types" FOR DELETE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can delete qualification_levels" ON "public"."qualification_levels" FOR DELETE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can delete target_groups" ON "public"."target_groups" FOR DELETE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can delete training requirements" ON "public"."training_requirements" FOR DELETE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can delete training_years" ON "public"."training_years" FOR DELETE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can insert detailed_training_fields" ON "public"."detailed_training_fields" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin_user"());



CREATE POLICY "Admin users can insert employee_count_ranges" ON "public"."employee_count_ranges" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin_user"());



CREATE POLICY "Admin users can insert locations" ON "public"."locations" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin_user"());



CREATE POLICY "Admin users can insert main_training_fields" ON "public"."main_training_fields" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin_user"());



CREATE POLICY "Admin users can insert organization_sectors" ON "public"."organization_sectors" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin_user"());



CREATE POLICY "Admin users can insert organization_types" ON "public"."organization_types" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin_user"());



CREATE POLICY "Admin users can insert qualification_levels" ON "public"."qualification_levels" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin_user"());



CREATE POLICY "Admin users can insert target_groups" ON "public"."target_groups" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin_user"());



CREATE POLICY "Admin users can insert training_years" ON "public"."training_years" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin_user"());



CREATE POLICY "Admin users can manage organization_directory" ON "public"."organization_directory" TO "authenticated" USING ("public"."is_admin_user"()) WITH CHECK ("public"."is_admin_user"());



CREATE POLICY "Admin users can manage organization_members" ON "public"."organization_members" TO "authenticated" USING ("public"."is_admin_user"()) WITH CHECK ("public"."is_admin_user"());



CREATE POLICY "Admin users can read app_config" ON "public"."app_config" FOR SELECT TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can read audit_log" ON "public"."audit_log" FOR SELECT TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can update all organizations" ON "public"."organizations" FOR UPDATE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can update all submissions" ON "public"."submissions" FOR UPDATE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can update all training requirements" ON "public"."training_requirements" FOR UPDATE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can update app_config" ON "public"."app_config" FOR UPDATE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can update detailed_training_fields" ON "public"."detailed_training_fields" FOR UPDATE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can update employee_count_ranges" ON "public"."employee_count_ranges" FOR UPDATE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can update locations" ON "public"."locations" FOR UPDATE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can update main_training_fields" ON "public"."main_training_fields" FOR UPDATE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can update organization_sectors" ON "public"."organization_sectors" FOR UPDATE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can update organization_types" ON "public"."organization_types" FOR UPDATE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can update qualification_levels" ON "public"."qualification_levels" FOR UPDATE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can update target_groups" ON "public"."target_groups" FOR UPDATE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can update training_years" ON "public"."training_years" FOR UPDATE TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can view all organizations" ON "public"."organizations" FOR SELECT TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can view all submissions" ON "public"."submissions" FOR SELECT TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admin users can view all training requirements" ON "public"."training_requirements" FOR SELECT TO "authenticated" USING ("public"."is_admin_user"());



CREATE POLICY "Admins can delete detailed_training_fields" ON "public"."detailed_training_fields" FOR DELETE TO "authenticated" USING ("public"."is_admin"());



CREATE POLICY "Admins can delete employee_count_ranges" ON "public"."employee_count_ranges" FOR DELETE TO "authenticated" USING ("public"."is_admin"());



CREATE POLICY "Admins can delete locations" ON "public"."locations" FOR DELETE TO "authenticated" USING ("public"."is_admin"());



CREATE POLICY "Admins can delete main_training_fields" ON "public"."main_training_fields" FOR DELETE TO "authenticated" USING ("public"."is_admin"());



CREATE POLICY "Admins can delete organization_directory" ON "public"."organization_directory" FOR DELETE TO "authenticated" USING ("public"."is_admin"());



CREATE POLICY "Admins can delete organization_sectors" ON "public"."organization_sectors" FOR DELETE TO "authenticated" USING ("public"."is_admin"());



CREATE POLICY "Admins can delete organization_types" ON "public"."organization_types" FOR DELETE TO "authenticated" USING ("public"."is_admin"());



CREATE POLICY "Admins can delete qualification_levels" ON "public"."qualification_levels" FOR DELETE TO "authenticated" USING ("public"."is_admin"());



CREATE POLICY "Admins can delete target_groups" ON "public"."target_groups" FOR DELETE TO "authenticated" USING ("public"."is_admin"());



CREATE POLICY "Admins can delete training_years" ON "public"."training_years" FOR DELETE TO "authenticated" USING ("public"."is_admin"());



CREATE POLICY "Admins can insert detailed_training_fields" ON "public"."detailed_training_fields" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can insert employee_count_ranges" ON "public"."employee_count_ranges" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can insert locations" ON "public"."locations" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can insert main_training_fields" ON "public"."main_training_fields" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can insert organization_directory" ON "public"."organization_directory" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can insert organization_sectors" ON "public"."organization_sectors" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can insert organization_types" ON "public"."organization_types" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can insert qualification_levels" ON "public"."qualification_levels" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can insert target_groups" ON "public"."target_groups" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can insert training_years" ON "public"."training_years" FOR INSERT TO "authenticated" WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can update app_config" ON "public"."app_config" FOR UPDATE TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can update detailed_training_fields" ON "public"."detailed_training_fields" FOR UPDATE TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can update employee_count_ranges" ON "public"."employee_count_ranges" FOR UPDATE TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can update locations" ON "public"."locations" FOR UPDATE TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can update main_training_fields" ON "public"."main_training_fields" FOR UPDATE TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can update organization_directory" ON "public"."organization_directory" FOR UPDATE TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can update organization_sectors" ON "public"."organization_sectors" FOR UPDATE TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can update organization_types" ON "public"."organization_types" FOR UPDATE TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can update qualification_levels" ON "public"."qualification_levels" FOR UPDATE TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can update target_groups" ON "public"."target_groups" FOR UPDATE TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can update training_years" ON "public"."training_years" FOR UPDATE TO "authenticated" USING ("public"."is_admin"()) WITH CHECK ("public"."is_admin"());



CREATE POLICY "Admins can view all organizations" ON "public"."organizations" FOR SELECT TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."id" = "auth"."uid"()) AND ("profiles"."is_admin" = true)))));



CREATE POLICY "All authenticated users can read approved detailed_training_fie" ON "public"."detailed_training_fields" FOR SELECT TO "authenticated" USING ((("status" = 'approved'::"text") OR "public"."is_admin_user"()));



CREATE POLICY "All authenticated users can read employee_count_ranges" ON "public"."employee_count_ranges" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "All authenticated users can read locations" ON "public"."locations" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "All authenticated users can read main_training_fields" ON "public"."main_training_fields" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "All authenticated users can read organization_sectors" ON "public"."organization_sectors" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "All authenticated users can read organization_types" ON "public"."organization_types" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "All authenticated users can read qualification_levels" ON "public"."qualification_levels" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "All authenticated users can read target_groups" ON "public"."target_groups" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "All authenticated users can read training_years" ON "public"."training_years" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow admin full access to tnr_cycles" ON "public"."tnr_cycles" TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."id" = "auth"."uid"()) AND ("profiles"."is_admin" = true))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."id" = "auth"."uid"()) AND ("profiles"."is_admin" = true)))));



CREATE POLICY "Allow admin insert detailed_fields" ON "public"."detailed_training_fields" FOR INSERT TO "authenticated" WITH CHECK (true);



CREATE POLICY "Allow admin insert narrow_fields" ON "public"."narrow_training_fields" FOR INSERT TO "authenticated" WITH CHECK (true);



CREATE POLICY "Allow admin insert specializations" ON "public"."specializations" FOR INSERT TO "authenticated" WITH CHECK (true);



CREATE POLICY "Allow admin update detailed_fields" ON "public"."detailed_training_fields" FOR UPDATE TO "authenticated" USING (true);



CREATE POLICY "Allow admin update narrow_fields" ON "public"."narrow_training_fields" FOR UPDATE TO "authenticated" USING (true);



CREATE POLICY "Allow admin update specializations" ON "public"."specializations" FOR UPDATE TO "authenticated" USING (true);



CREATE POLICY "Allow all users to read notifications" ON "public"."notifications" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow all users to update notifications" ON "public"."notifications" FOR UPDATE TO "authenticated" USING (true) WITH CHECK (true);



CREATE POLICY "Allow anonymous read detailed_fields" ON "public"."detailed_training_fields" FOR SELECT TO "anon" USING (("status" = 'approved'::"text"));



CREATE POLICY "Allow anonymous read narrow_fields" ON "public"."narrow_training_fields" FOR SELECT TO "anon" USING (true);



CREATE POLICY "Allow anonymous read specializations" ON "public"."specializations" FOR SELECT TO "anon" USING (true);



CREATE POLICY "Allow authenticated read detailed_fields" ON "public"."detailed_training_fields" FOR SELECT TO "authenticated" USING (("status" = 'approved'::"text"));



CREATE POLICY "Allow authenticated read narrow_fields" ON "public"."narrow_training_fields" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow authenticated read specializations" ON "public"."specializations" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow delete for admins" ON "public"."detailed_training_fields" FOR DELETE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."id" = "auth"."uid"()) AND ("profiles"."is_admin" = true)))));



CREATE POLICY "Allow delete for admins" ON "public"."narrow_training_fields" FOR DELETE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."id" = "auth"."uid"()) AND ("profiles"."is_admin" = true)))));



CREATE POLICY "Allow delete for admins" ON "public"."specializations" FOR DELETE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."id" = "auth"."uid"()) AND ("profiles"."is_admin" = true)))));



CREATE POLICY "Allow insert access to training_requirements" ON "public"."training_requirements" FOR INSERT TO "authenticated" WITH CHECK (true);



CREATE POLICY "Allow insert for authenticated users" ON "public"."detailed_training_fields" FOR INSERT TO "authenticated" WITH CHECK (true);



CREATE POLICY "Allow insert for authenticated users" ON "public"."narrow_training_fields" FOR INSERT TO "authenticated" WITH CHECK (true);



CREATE POLICY "Allow insert for authenticated users" ON "public"."specializations" FOR INSERT TO "authenticated" WITH CHECK (true);



CREATE POLICY "Allow read access to detailed_training_fields" ON "public"."detailed_training_fields" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow read access to narrow_training_fields" ON "public"."narrow_training_fields" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow read access to specializations" ON "public"."specializations" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow read access to tnr_cycles" ON "public"."tnr_cycles" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow read access to training_requirements" ON "public"."training_requirements" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Allow update for admins" ON "public"."detailed_training_fields" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."id" = "auth"."uid"()) AND ("profiles"."is_admin" = true))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."id" = "auth"."uid"()) AND ("profiles"."is_admin" = true)))));



CREATE POLICY "Allow update for admins" ON "public"."narrow_training_fields" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."id" = "auth"."uid"()) AND ("profiles"."is_admin" = true))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."id" = "auth"."uid"()) AND ("profiles"."is_admin" = true)))));



CREATE POLICY "Allow update for admins" ON "public"."specializations" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."id" = "auth"."uid"()) AND ("profiles"."is_admin" = true))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."id" = "auth"."uid"()) AND ("profiles"."is_admin" = true)))));



CREATE POLICY "Allow update for admins" ON "public"."training_requirements" FOR UPDATE TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."id" = "auth"."uid"()) AND ("profiles"."is_admin" = true))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."id" = "auth"."uid"()) AND ("profiles"."is_admin" = true)))));



CREATE POLICY "Allow users to create pending detailed fields" ON "public"."detailed_training_fields" FOR INSERT TO "authenticated" WITH CHECK (("status" = 'pending'::"text"));



CREATE POLICY "Enable delete for authenticated users" ON "public"."document_templates" FOR DELETE USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Enable delete for authenticated users" ON "public"."letterhead_templates" FOR DELETE USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Enable insert for authenticated users" ON "public"."document_templates" FOR INSERT WITH CHECK (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Enable insert for authenticated users" ON "public"."letterhead_templates" FOR INSERT WITH CHECK (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Enable insert for authenticated users" ON "public"."template_usage_log" FOR INSERT WITH CHECK (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Enable read access for authenticated users" ON "public"."document_templates" FOR SELECT USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Enable read access for authenticated users" ON "public"."letterhead_templates" FOR SELECT USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Enable read access for authenticated users" ON "public"."template_usage_log" FOR SELECT USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Enable update for authenticated users" ON "public"."document_templates" FOR UPDATE USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Enable update for authenticated users" ON "public"."letterhead_templates" FOR UPDATE USING (("auth"."role"() = 'authenticated'::"text"));



CREATE POLICY "Enable write access for admins" ON "public"."tnr_cycles" USING (true);



CREATE POLICY "Only verified organization submissions visible" ON "public"."submissions" FOR SELECT USING (((EXISTS ( SELECT 1
   FROM "public"."organizations"
  WHERE (("organizations"."id" = "submissions"."organization_id") AND ("organizations"."verification_status" = 'verified'::"text")))) OR (EXISTS ( SELECT 1
   FROM "public"."profiles"
  WHERE (("profiles"."id" = "auth"."uid"()) AND ("profiles"."is_admin" = true))))));



CREATE POLICY "Public read access for app_config" ON "public"."app_config" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "Public read access for detailed_training_fields" ON "public"."detailed_training_fields" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "Public read access for employee_count_ranges" ON "public"."employee_count_ranges" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "Public read access for locations" ON "public"."locations" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "Public read access for main_training_fields" ON "public"."main_training_fields" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "Public read access for organization_directory" ON "public"."organization_directory" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "Public read access for organization_sectors" ON "public"."organization_sectors" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "Public read access for organization_types" ON "public"."organization_types" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "Public read access for qualification_levels" ON "public"."qualification_levels" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "Public read access for target_groups" ON "public"."target_groups" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "Public read access for training_years" ON "public"."training_years" FOR SELECT TO "authenticated", "anon" USING (true);



CREATE POLICY "Submission users can create organizations" ON "public"."organizations" FOR INSERT TO "authenticated" WITH CHECK (("public"."is_submission_user"() AND ("owner_id" = "auth"."uid"())));



CREATE POLICY "Submission users can create submissions for their organizations" ON "public"."submissions" FOR INSERT TO "authenticated" WITH CHECK (("public"."is_submission_user"() AND ("organization_id" IN ( SELECT "organizations"."id"
   FROM "public"."organizations"
  WHERE ("organizations"."owner_id" = "auth"."uid"())))));



CREATE POLICY "Submission users can create training requirements for their sub" ON "public"."training_requirements" FOR INSERT TO "authenticated" WITH CHECK (("public"."is_submission_user"() AND ("submission_id" IN ( SELECT "s"."id"
   FROM ("public"."submissions" "s"
     JOIN "public"."organizations" "o" ON (("s"."organization_id" = "o"."id")))
  WHERE ("o"."owner_id" = "auth"."uid"())))));



CREATE POLICY "Submission users can request new detailed fields" ON "public"."detailed_training_fields" FOR INSERT TO "authenticated" WITH CHECK (("public"."is_submission_user"() AND ("status" = 'pending'::"text")));



CREATE POLICY "Submission users can update their own organizations" ON "public"."organizations" FOR UPDATE TO "authenticated" USING (("public"."is_submission_user"() AND ("owner_id" = "auth"."uid"())));



CREATE POLICY "Submission users can update their own submissions" ON "public"."submissions" FOR UPDATE TO "authenticated" USING (("public"."is_submission_user"() AND ("organization_id" IN ( SELECT "organizations"."id"
   FROM "public"."organizations"
  WHERE ("organizations"."owner_id" = "auth"."uid"())))));



CREATE POLICY "Submission users can update their own training requirements" ON "public"."training_requirements" FOR UPDATE TO "authenticated" USING (("public"."is_submission_user"() AND ("submission_id" IN ( SELECT "s"."id"
   FROM ("public"."submissions" "s"
     JOIN "public"."organizations" "o" ON (("s"."organization_id" = "o"."id")))
  WHERE ("o"."owner_id" = "auth"."uid"())))));



CREATE POLICY "Submission users can view their own organizations" ON "public"."organizations" FOR SELECT TO "authenticated" USING (("public"."is_submission_user"() AND ("owner_id" = "auth"."uid"())));



CREATE POLICY "Submission users can view their own submissions" ON "public"."submissions" FOR SELECT TO "authenticated" USING (("public"."is_submission_user"() AND ("organization_id" IN ( SELECT "organizations"."id"
   FROM "public"."organizations"
  WHERE ("organizations"."owner_id" = "auth"."uid"())))));



CREATE POLICY "Submission users can view their own training requirements" ON "public"."training_requirements" FOR SELECT TO "authenticated" USING (("public"."is_submission_user"() AND ("submission_id" IN ( SELECT "s"."id"
   FROM ("public"."submissions" "s"
     JOIN "public"."organizations" "o" ON (("s"."organization_id" = "o"."id")))
  WHERE ("o"."owner_id" = "auth"."uid"())))));



CREATE POLICY "System can create notifications" ON "public"."notifications" FOR INSERT TO "authenticated" WITH CHECK (true);



CREATE POLICY "System can insert into audit_log" ON "public"."audit_log" FOR INSERT TO "authenticated" WITH CHECK (true);



CREATE POLICY "Users can join organizations" ON "public"."organization_members" FOR INSERT WITH CHECK (("user_id" = "auth"."uid"()));



CREATE POLICY "Users can read notifications" ON "public"."notifications" FOR SELECT TO "authenticated" USING (true);



CREATE POLICY "Users can update notifications" ON "public"."notifications" FOR UPDATE TO "authenticated" USING (true);



CREATE POLICY "Users can view organization members" ON "public"."organization_members" FOR SELECT USING ((("user_id" = "auth"."uid"()) OR "public"."user_is_org_member"("organization_id")));



CREATE POLICY "Users can view organizations they belong to" ON "public"."organizations" FOR SELECT USING ("public"."user_is_org_member"("id"));



CREATE POLICY "Users can view their own unverified organization" ON "public"."organizations" FOR SELECT USING ((("auth"."uid"() = "owner_id") OR ("verification_status" = 'verified'::"text")));



ALTER TABLE "public"."app_config" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."audit_log" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."detailed_training_fields" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."document_templates" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."employee_count_ranges" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."letterhead_templates" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."locations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."main_training_fields" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."narrow_training_fields" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."notifications" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."organization_directory" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."organization_members" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."organization_sectors" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."organization_types" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."organizations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "profiles_insert_simple" ON "public"."profiles" FOR INSERT TO "authenticated" WITH CHECK (("id" = "auth"."uid"()));



CREATE POLICY "profiles_select_simple" ON "public"."profiles" FOR SELECT TO "authenticated" USING ((("id" = "auth"."uid"()) OR ("is_admin" = true)));



CREATE POLICY "profiles_update_simple" ON "public"."profiles" FOR UPDATE TO "authenticated" USING (("id" = "auth"."uid"())) WITH CHECK (("id" = "auth"."uid"()));



ALTER TABLE "public"."qualification_levels" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."roles" ENABLE ROW LEVEL SECURITY;


CREATE POLICY "roles_modify_admin_simple" ON "public"."roles" TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."profiles" "p"
  WHERE (("p"."id" = "auth"."uid"()) AND ("p"."is_admin" = true)))));



CREATE POLICY "roles_select_all_simple" ON "public"."roles" FOR SELECT TO "authenticated" USING (true);



ALTER TABLE "public"."specializations" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."submissions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."target_groups" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."template_usage_log" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."tnr_cycles" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."training_requirements" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."training_years" ENABLE ROW LEVEL SECURITY;




ALTER PUBLICATION "supabase_realtime" OWNER TO "postgres";






GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



GRANT ALL ON FUNCTION "public"."gtrgm_in"("cstring") TO "postgres";
GRANT ALL ON FUNCTION "public"."gtrgm_in"("cstring") TO "anon";
GRANT ALL ON FUNCTION "public"."gtrgm_in"("cstring") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gtrgm_in"("cstring") TO "service_role";



GRANT ALL ON FUNCTION "public"."gtrgm_out"("public"."gtrgm") TO "postgres";
GRANT ALL ON FUNCTION "public"."gtrgm_out"("public"."gtrgm") TO "anon";
GRANT ALL ON FUNCTION "public"."gtrgm_out"("public"."gtrgm") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gtrgm_out"("public"."gtrgm") TO "service_role";

























































































































































GRANT ALL ON FUNCTION "public"."add_owner_as_member"() TO "anon";
GRANT ALL ON FUNCTION "public"."add_owner_as_member"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."add_owner_as_member"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_current_user_role_id"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_current_user_role_id"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_current_user_role_id"() TO "service_role";



GRANT ALL ON FUNCTION "public"."get_custom_claims"("user_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."get_custom_claims"("user_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_custom_claims"("user_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."get_user_organization_ids"() TO "anon";
GRANT ALL ON FUNCTION "public"."get_user_organization_ids"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."get_user_organization_ids"() TO "service_role";



GRANT ALL ON FUNCTION "public"."gin_extract_query_trgm"("text", "internal", smallint, "internal", "internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gin_extract_query_trgm"("text", "internal", smallint, "internal", "internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gin_extract_query_trgm"("text", "internal", smallint, "internal", "internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gin_extract_query_trgm"("text", "internal", smallint, "internal", "internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gin_extract_value_trgm"("text", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gin_extract_value_trgm"("text", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gin_extract_value_trgm"("text", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gin_extract_value_trgm"("text", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gin_trgm_consistent"("internal", smallint, "text", integer, "internal", "internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gin_trgm_consistent"("internal", smallint, "text", integer, "internal", "internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gin_trgm_consistent"("internal", smallint, "text", integer, "internal", "internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gin_trgm_consistent"("internal", smallint, "text", integer, "internal", "internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gin_trgm_triconsistent"("internal", smallint, "text", integer, "internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gin_trgm_triconsistent"("internal", smallint, "text", integer, "internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gin_trgm_triconsistent"("internal", smallint, "text", integer, "internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gin_trgm_triconsistent"("internal", smallint, "text", integer, "internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gtrgm_compress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gtrgm_compress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gtrgm_compress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gtrgm_compress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gtrgm_consistent"("internal", "text", smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gtrgm_consistent"("internal", "text", smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gtrgm_consistent"("internal", "text", smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gtrgm_consistent"("internal", "text", smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gtrgm_decompress"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gtrgm_decompress"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gtrgm_decompress"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gtrgm_decompress"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gtrgm_distance"("internal", "text", smallint, "oid", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gtrgm_distance"("internal", "text", smallint, "oid", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gtrgm_distance"("internal", "text", smallint, "oid", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gtrgm_distance"("internal", "text", smallint, "oid", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gtrgm_options"("internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gtrgm_options"("internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gtrgm_options"("internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gtrgm_options"("internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gtrgm_penalty"("internal", "internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gtrgm_penalty"("internal", "internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gtrgm_penalty"("internal", "internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gtrgm_penalty"("internal", "internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gtrgm_picksplit"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gtrgm_picksplit"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gtrgm_picksplit"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gtrgm_picksplit"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gtrgm_same"("public"."gtrgm", "public"."gtrgm", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gtrgm_same"("public"."gtrgm", "public"."gtrgm", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gtrgm_same"("public"."gtrgm", "public"."gtrgm", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gtrgm_same"("public"."gtrgm", "public"."gtrgm", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."gtrgm_union"("internal", "internal") TO "postgres";
GRANT ALL ON FUNCTION "public"."gtrgm_union"("internal", "internal") TO "anon";
GRANT ALL ON FUNCTION "public"."gtrgm_union"("internal", "internal") TO "authenticated";
GRANT ALL ON FUNCTION "public"."gtrgm_union"("internal", "internal") TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "service_role";



GRANT ALL ON FUNCTION "public"."increment_template_usage"() TO "anon";
GRANT ALL ON FUNCTION "public"."increment_template_usage"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."increment_template_usage"() TO "service_role";



GRANT ALL ON FUNCTION "public"."is_admin"() TO "anon";
GRANT ALL ON FUNCTION "public"."is_admin"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_admin"() TO "service_role";



GRANT ALL ON FUNCTION "public"."is_admin_user"() TO "anon";
GRANT ALL ON FUNCTION "public"."is_admin_user"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_admin_user"() TO "service_role";



GRANT ALL ON FUNCTION "public"."is_current_user_admin"() TO "anon";
GRANT ALL ON FUNCTION "public"."is_current_user_admin"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_current_user_admin"() TO "service_role";



GRANT ALL ON FUNCTION "public"."is_submission_user"() TO "anon";
GRANT ALL ON FUNCTION "public"."is_submission_user"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."is_submission_user"() TO "service_role";



GRANT ALL ON FUNCTION "public"."set_limit"(real) TO "postgres";
GRANT ALL ON FUNCTION "public"."set_limit"(real) TO "anon";
GRANT ALL ON FUNCTION "public"."set_limit"(real) TO "authenticated";
GRANT ALL ON FUNCTION "public"."set_limit"(real) TO "service_role";



GRANT ALL ON FUNCTION "public"."show_limit"() TO "postgres";
GRANT ALL ON FUNCTION "public"."show_limit"() TO "anon";
GRANT ALL ON FUNCTION "public"."show_limit"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."show_limit"() TO "service_role";



GRANT ALL ON FUNCTION "public"."show_trgm"("text") TO "postgres";
GRANT ALL ON FUNCTION "public"."show_trgm"("text") TO "anon";
GRANT ALL ON FUNCTION "public"."show_trgm"("text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."show_trgm"("text") TO "service_role";



GRANT ALL ON FUNCTION "public"."similarity"("text", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."similarity"("text", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."similarity"("text", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."similarity"("text", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."similarity_dist"("text", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."similarity_dist"("text", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."similarity_dist"("text", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."similarity_dist"("text", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."similarity_op"("text", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."similarity_op"("text", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."similarity_op"("text", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."similarity_op"("text", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."strict_word_similarity"("text", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."strict_word_similarity"("text", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."strict_word_similarity"("text", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."strict_word_similarity"("text", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."strict_word_similarity_commutator_op"("text", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."strict_word_similarity_commutator_op"("text", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."strict_word_similarity_commutator_op"("text", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."strict_word_similarity_commutator_op"("text", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."strict_word_similarity_dist_commutator_op"("text", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."strict_word_similarity_dist_commutator_op"("text", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."strict_word_similarity_dist_commutator_op"("text", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."strict_word_similarity_dist_commutator_op"("text", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."strict_word_similarity_dist_op"("text", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."strict_word_similarity_dist_op"("text", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."strict_word_similarity_dist_op"("text", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."strict_word_similarity_dist_op"("text", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."strict_word_similarity_op"("text", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."strict_word_similarity_op"("text", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."strict_word_similarity_op"("text", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."strict_word_similarity_op"("text", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "anon";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."update_updated_at_column"() TO "service_role";



GRANT ALL ON FUNCTION "public"."user_is_org_member"("org_id" "uuid") TO "anon";
GRANT ALL ON FUNCTION "public"."user_is_org_member"("org_id" "uuid") TO "authenticated";
GRANT ALL ON FUNCTION "public"."user_is_org_member"("org_id" "uuid") TO "service_role";



GRANT ALL ON FUNCTION "public"."validate_main_field"() TO "anon";
GRANT ALL ON FUNCTION "public"."validate_main_field"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."validate_main_field"() TO "service_role";



GRANT ALL ON FUNCTION "public"."validate_narrow_field"() TO "anon";
GRANT ALL ON FUNCTION "public"."validate_narrow_field"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."validate_narrow_field"() TO "service_role";



GRANT ALL ON FUNCTION "public"."word_similarity"("text", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."word_similarity"("text", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."word_similarity"("text", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."word_similarity"("text", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."word_similarity_commutator_op"("text", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."word_similarity_commutator_op"("text", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."word_similarity_commutator_op"("text", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."word_similarity_commutator_op"("text", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."word_similarity_dist_commutator_op"("text", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."word_similarity_dist_commutator_op"("text", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."word_similarity_dist_commutator_op"("text", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."word_similarity_dist_commutator_op"("text", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."word_similarity_dist_op"("text", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."word_similarity_dist_op"("text", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."word_similarity_dist_op"("text", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."word_similarity_dist_op"("text", "text") TO "service_role";



GRANT ALL ON FUNCTION "public"."word_similarity_op"("text", "text") TO "postgres";
GRANT ALL ON FUNCTION "public"."word_similarity_op"("text", "text") TO "anon";
GRANT ALL ON FUNCTION "public"."word_similarity_op"("text", "text") TO "authenticated";
GRANT ALL ON FUNCTION "public"."word_similarity_op"("text", "text") TO "service_role";


















GRANT ALL ON TABLE "public"."app_config" TO "anon";
GRANT ALL ON TABLE "public"."app_config" TO "authenticated";
GRANT ALL ON TABLE "public"."app_config" TO "service_role";



GRANT ALL ON TABLE "public"."audit_log" TO "anon";
GRANT ALL ON TABLE "public"."audit_log" TO "authenticated";
GRANT ALL ON TABLE "public"."audit_log" TO "service_role";



GRANT ALL ON TABLE "public"."detailed_training_fields" TO "anon";
GRANT ALL ON TABLE "public"."detailed_training_fields" TO "authenticated";
GRANT ALL ON TABLE "public"."detailed_training_fields" TO "service_role";



GRANT ALL ON TABLE "public"."narrow_training_fields" TO "anon";
GRANT ALL ON TABLE "public"."narrow_training_fields" TO "authenticated";
GRANT ALL ON TABLE "public"."narrow_training_fields" TO "service_role";



GRANT ALL ON TABLE "public"."detailed_fields" TO "anon";
GRANT ALL ON TABLE "public"."detailed_fields" TO "authenticated";
GRANT ALL ON TABLE "public"."detailed_fields" TO "service_role";



GRANT ALL ON SEQUENCE "public"."detailed_training_fields_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."detailed_training_fields_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."detailed_training_fields_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."document_templates" TO "anon";
GRANT ALL ON TABLE "public"."document_templates" TO "authenticated";
GRANT ALL ON TABLE "public"."document_templates" TO "service_role";



GRANT ALL ON TABLE "public"."employee_count_ranges" TO "anon";
GRANT ALL ON TABLE "public"."employee_count_ranges" TO "authenticated";
GRANT ALL ON TABLE "public"."employee_count_ranges" TO "service_role";



GRANT ALL ON SEQUENCE "public"."employee_count_ranges_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."employee_count_ranges_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."employee_count_ranges_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."letterhead_templates" TO "anon";
GRANT ALL ON TABLE "public"."letterhead_templates" TO "authenticated";
GRANT ALL ON TABLE "public"."letterhead_templates" TO "service_role";



GRANT ALL ON TABLE "public"."locations" TO "anon";
GRANT ALL ON TABLE "public"."locations" TO "authenticated";
GRANT ALL ON TABLE "public"."locations" TO "service_role";



GRANT ALL ON SEQUENCE "public"."locations_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."locations_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."locations_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."main_training_fields" TO "anon";
GRANT ALL ON TABLE "public"."main_training_fields" TO "authenticated";
GRANT ALL ON TABLE "public"."main_training_fields" TO "service_role";



GRANT ALL ON SEQUENCE "public"."main_training_fields_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."main_training_fields_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."main_training_fields_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."narrow_fields" TO "anon";
GRANT ALL ON TABLE "public"."narrow_fields" TO "authenticated";
GRANT ALL ON TABLE "public"."narrow_fields" TO "service_role";



GRANT ALL ON SEQUENCE "public"."narrow_training_fields_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."narrow_training_fields_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."narrow_training_fields_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."notifications" TO "anon";
GRANT ALL ON TABLE "public"."notifications" TO "authenticated";
GRANT ALL ON TABLE "public"."notifications" TO "service_role";



GRANT ALL ON TABLE "public"."organization_directory" TO "anon";
GRANT ALL ON TABLE "public"."organization_directory" TO "authenticated";
GRANT ALL ON TABLE "public"."organization_directory" TO "service_role";



GRANT ALL ON TABLE "public"."organization_members" TO "anon";
GRANT ALL ON TABLE "public"."organization_members" TO "authenticated";
GRANT ALL ON TABLE "public"."organization_members" TO "service_role";



GRANT ALL ON TABLE "public"."organization_sectors" TO "anon";
GRANT ALL ON TABLE "public"."organization_sectors" TO "authenticated";
GRANT ALL ON TABLE "public"."organization_sectors" TO "service_role";



GRANT ALL ON SEQUENCE "public"."organization_sectors_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."organization_sectors_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."organization_sectors_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."organizations" TO "anon";
GRANT ALL ON TABLE "public"."organizations" TO "authenticated";
GRANT ALL ON TABLE "public"."organizations" TO "service_role";



GRANT ALL ON TABLE "public"."submissions" TO "anon";
GRANT ALL ON TABLE "public"."submissions" TO "authenticated";
GRANT ALL ON TABLE "public"."submissions" TO "service_role";



GRANT ALL ON TABLE "public"."organization_summary" TO "anon";
GRANT ALL ON TABLE "public"."organization_summary" TO "authenticated";
GRANT ALL ON TABLE "public"."organization_summary" TO "service_role";



GRANT ALL ON TABLE "public"."organization_types" TO "anon";
GRANT ALL ON TABLE "public"."organization_types" TO "authenticated";
GRANT ALL ON TABLE "public"."organization_types" TO "service_role";



GRANT ALL ON SEQUENCE "public"."organization_types_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."organization_types_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."organization_types_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."profiles" TO "anon";
GRANT ALL ON TABLE "public"."profiles" TO "authenticated";
GRANT ALL ON TABLE "public"."profiles" TO "service_role";



GRANT ALL ON TABLE "public"."qualification_levels" TO "anon";
GRANT ALL ON TABLE "public"."qualification_levels" TO "authenticated";
GRANT ALL ON TABLE "public"."qualification_levels" TO "service_role";



GRANT ALL ON SEQUENCE "public"."qualification_levels_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."qualification_levels_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."qualification_levels_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."roles" TO "anon";
GRANT ALL ON TABLE "public"."roles" TO "authenticated";
GRANT ALL ON TABLE "public"."roles" TO "service_role";



GRANT ALL ON TABLE "public"."specializations" TO "anon";
GRANT ALL ON TABLE "public"."specializations" TO "authenticated";
GRANT ALL ON TABLE "public"."specializations" TO "service_role";



GRANT ALL ON TABLE "public"."submission_details" TO "anon";
GRANT ALL ON TABLE "public"."submission_details" TO "authenticated";
GRANT ALL ON TABLE "public"."submission_details" TO "service_role";



GRANT ALL ON TABLE "public"."target_groups" TO "anon";
GRANT ALL ON TABLE "public"."target_groups" TO "authenticated";
GRANT ALL ON TABLE "public"."target_groups" TO "service_role";



GRANT ALL ON SEQUENCE "public"."target_groups_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."target_groups_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."target_groups_id_seq" TO "service_role";



GRANT ALL ON TABLE "public"."template_usage_log" TO "anon";
GRANT ALL ON TABLE "public"."template_usage_log" TO "authenticated";
GRANT ALL ON TABLE "public"."template_usage_log" TO "service_role";



GRANT ALL ON TABLE "public"."tnr_configurations" TO "anon";
GRANT ALL ON TABLE "public"."tnr_configurations" TO "authenticated";
GRANT ALL ON TABLE "public"."tnr_configurations" TO "service_role";



GRANT ALL ON TABLE "public"."tnr_cycles" TO "anon";
GRANT ALL ON TABLE "public"."tnr_cycles" TO "authenticated";
GRANT ALL ON TABLE "public"."tnr_cycles" TO "service_role";



GRANT ALL ON TABLE "public"."tnr_history" TO "anon";
GRANT ALL ON TABLE "public"."tnr_history" TO "authenticated";
GRANT ALL ON TABLE "public"."tnr_history" TO "service_role";



GRANT ALL ON TABLE "public"."training_field_hierarchy" TO "anon";
GRANT ALL ON TABLE "public"."training_field_hierarchy" TO "authenticated";
GRANT ALL ON TABLE "public"."training_field_hierarchy" TO "service_role";



GRANT ALL ON TABLE "public"."training_requirements" TO "anon";
GRANT ALL ON TABLE "public"."training_requirements" TO "authenticated";
GRANT ALL ON TABLE "public"."training_requirements" TO "service_role";



GRANT ALL ON TABLE "public"."training_requirements_by_hierarchy" TO "anon";
GRANT ALL ON TABLE "public"."training_requirements_by_hierarchy" TO "authenticated";
GRANT ALL ON TABLE "public"."training_requirements_by_hierarchy" TO "service_role";



GRANT ALL ON TABLE "public"."training_years" TO "anon";
GRANT ALL ON TABLE "public"."training_years" TO "authenticated";
GRANT ALL ON TABLE "public"."training_years" TO "service_role";



GRANT ALL ON SEQUENCE "public"."training_years_id_seq" TO "anon";
GRANT ALL ON SEQUENCE "public"."training_years_id_seq" TO "authenticated";
GRANT ALL ON SEQUENCE "public"."training_years_id_seq" TO "service_role";









ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";































