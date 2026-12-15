-- ============================================================================
-- حُرّاس الطفولة (Child Guardians — Syria)
-- Unified Case Management & Safeguarding System — PostgreSQL Schema & RLS
-- Execute this entire file ONCE inside Supabase Dashboard -> SQL Editor
-- ============================================================================

-- 1. Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Custom Enums
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM (
    'case_worker',
    'case_supervisor',
    'safeguarding_lead',
    'meal_officer',
    'system_admin'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.case_stage AS ENUM (
    'intake',
    'assessment',
    'care_plan',
    'followup',
    'closed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.risk_level AS ENUM ('high', 'medium', 'low');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.incident_status AS ENUM (
    'new',
    'under_investigation',
    'action_taken',
    'closed'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 3. Employees / Profiles Table
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role public.user_role NOT NULL DEFAULT 'case_worker',
  department TEXT NOT NULL DEFAULT 'مؤسسة حُرّاس الطفولة — سوريا',
  is_active BOOLEAN NOT NULL DEFAULT true,
  avatar_initials TEXT NOT NULL DEFAULT 'حط',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_auth_user_id ON public.profiles(auth_user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

-- 4. System Dynamic Dropdowns Config (Managed by system_admin)
CREATE TABLE IF NOT EXISTS public.system_config (
  id TEXT PRIMARY KEY,
  governorates JSONB NOT NULL DEFAULT '[]'::jsonb,
  incident_types JSONB NOT NULL DEFAULT '[]'::jsonb,
  care_plan_domains JSONB NOT NULL DEFAULT '[]'::jsonb,
  attachment_categories JSONB NOT NULL DEFAULT '[]'::jsonb,
  partner_organizations JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Beneficiaries (Case Management — Salesforce Flow)
CREATE TABLE IF NOT EXISTS public.beneficiaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  search_keywords TEXT[] NOT NULL DEFAULT '{}',
  date_of_birth DATE NOT NULL,
  age INTEGER NOT NULL,
  gender TEXT NOT NULL CHECK (gender IN ('male', 'female')),
  national_id TEXT,
  governorate TEXT NOT NULL,
  area TEXT NOT NULL,
  address_details TEXT NOT NULL DEFAULT '',
  caregiver_name TEXT NOT NULL,
  caregiver_relationship TEXT NOT NULL,
  caregiver_phone TEXT NOT NULL,
  household_members JSONB NOT NULL DEFAULT '[]'::jsonb,
  stage public.case_stage NOT NULL DEFAULT 'intake',
  risk_level public.risk_level NOT NULL DEFAULT 'medium',
  assigned_to UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  assigned_to_name TEXT NOT NULL,
  supervisor_id UUID REFERENCES public.profiles(id) ON DELETE RESTRICT,
  supervisor_name TEXT NOT NULL,
  is_deleted BOOLEAN NOT NULL DEFAULT false,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_beneficiaries_active ON public.beneficiaries(updated_at DESC) WHERE is_deleted = false;
CREATE INDEX IF NOT EXISTS idx_beneficiaries_assigned_to ON public.beneficiaries(assigned_to);
CREATE INDEX IF NOT EXISTS idx_beneficiaries_supervisor_id ON public.beneficiaries(supervisor_id);
CREATE INDEX IF NOT EXISTS idx_beneficiaries_stage ON public.beneficiaries(stage);
CREATE INDEX IF NOT EXISTS idx_beneficiaries_keywords ON public.beneficiaries USING GIN (search_keywords);

-- 6. Sub-tables under Beneficiaries
CREATE TABLE IF NOT EXISTS public.assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  beneficiary_id UUID NOT NULL REFERENCES public.beneficiaries(id) ON DELETE RESTRICT,
  assessment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  risk_factors JSONB NOT NULL DEFAULT '[]'::jsonb,
  calculated_risk_level public.risk_level NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_assessments_beneficiary_id ON public.assessments(beneficiary_id);

CREATE TABLE IF NOT EXISTS public.care_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  beneficiary_id UUID NOT NULL REFERENCES public.beneficiaries(id) ON DELETE RESTRICT,
  domain TEXT NOT NULL,
  goal TEXT NOT NULL,
  actions TEXT NOT NULL DEFAULT '',
  target_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('pending', 'in_progress', 'completed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_care_plans_beneficiary_id ON public.care_plans(beneficiary_id);

CREATE TABLE IF NOT EXISTS public.follow_up_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  beneficiary_id UUID NOT NULL REFERENCES public.beneficiaries(id) ON DELETE RESTRICT,
  session_date DATE NOT NULL DEFAULT CURRENT_DATE,
  session_type TEXT NOT NULL CHECK (session_type IN ('office', 'home_visit', 'phone', 'online')),
  summary TEXT NOT NULL,
  next_steps TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_sessions_beneficiary_id ON public.follow_up_sessions(beneficiary_id);

CREATE TABLE IF NOT EXISTS public.referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  beneficiary_id UUID NOT NULL REFERENCES public.beneficiaries(id) ON DELETE RESTRICT,
  referral_date DATE NOT NULL DEFAULT CURRENT_DATE,
  target_organization TEXT NOT NULL,
  service_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'accepted', 'completed', 'rejected')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_referrals_beneficiary_id ON public.referrals(beneficiary_id);

CREATE TABLE IF NOT EXISTS public.attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  beneficiary_id UUID NOT NULL REFERENCES public.beneficiaries(id) ON DELETE RESTRICT,
  file_name TEXT NOT NULL,
  category TEXT NOT NULL,
  file_size TEXT NOT NULL,
  file_type TEXT NOT NULL CHECK (file_type IN ('pdf', 'image')),
  storage_path TEXT,
  uploaded_by TEXT NOT NULL,
  uploaded_at DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_attachments_beneficiary_id ON public.attachments(beneficiary_id);

-- 7. Safeguarding Incidents (Isolated & AES-256-GCM Encrypted)
CREATE TABLE IF NOT EXISTS public.safeguarding_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_code TEXT NOT NULL UNIQUE,
  related_beneficiary_id UUID REFERENCES public.beneficiaries(id) ON DELETE RESTRICT,
  related_beneficiary_code TEXT,
  related_beneficiary_name TEXT,
  incident_type TEXT NOT NULL,
  location TEXT NOT NULL,
  is_immediate_danger BOOLEAN NOT NULL DEFAULT false,
  incident_date TEXT NOT NULL,
  encrypted_description TEXT NOT NULL,
  encrypted_witnesses TEXT NOT NULL DEFAULT '',
  status public.incident_status NOT NULL DEFAULT 'new',
  reported_by TEXT NOT NULL,
  reported_by_name TEXT NOT NULL,
  is_anonymous BOOLEAN NOT NULL DEFAULT false,
  attachments_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_incidents_status ON public.safeguarding_incidents(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_incidents_beneficiary ON public.safeguarding_incidents(related_beneficiary_id);

-- 8. Immutable Legal Chronology Log (Append-Only for DSL)
CREATE TABLE IF NOT EXISTS public.safeguarding_chronology (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES public.safeguarding_incidents(id) ON DELETE RESTRICT,
  action_date TEXT NOT NULL,
  action_type TEXT NOT NULL,
  encrypted_notes TEXT NOT NULL,
  logged_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_chronology_incident_id ON public.safeguarding_chronology(incident_id, created_at ASC);

-- 9. Urgent Safeguarding Alerts (DSL Emergency Inbox)
CREATE TABLE IF NOT EXISTS public.safeguarding_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES public.safeguarding_incidents(id) ON DELETE RESTRICT,
  incident_code TEXT NOT NULL,
  incident_type TEXT NOT NULL,
  location TEXT NOT NULL,
  acknowledged BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Immutable Security Audit Log (Append-Only)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id TEXT NOT NULL,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target_id TEXT NOT NULL,
  target_label TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_target_id ON public.audit_logs(target_id);

-- 11. Aggregated Anonymized MEAL Analytics
CREATE TABLE IF NOT EXISTS public.analytics_summary (
  id TEXT PRIMARY KEY DEFAULT 'summary',
  total_beneficiaries INTEGER NOT NULL DEFAULT 0,
  by_stage JSONB NOT NULL DEFAULT '{}'::jsonb,
  by_risk JSONB NOT NULL DEFAULT '{}'::jsonb,
  by_governorate JSONB NOT NULL DEFAULT '{}'::jsonb,
  total_incidents INTEGER NOT NULL DEFAULT 0,
  incidents_by_status JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- STRICT ROW LEVEL SECURITY (RLS) ON EVERY EXPOSED TABLE
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.beneficiaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.care_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follow_up_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.safeguarding_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.safeguarding_chronology ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.safeguarding_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_summary ENABLE ROW LEVEL SECURITY;

-- Helper in private schema (never exposed via PostgREST)
CREATE SCHEMA IF NOT EXISTS private;

CREATE OR REPLACE FUNCTION private.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT role FROM public.profiles
  WHERE auth_user_id = (SELECT auth.uid())
    AND is_active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION private.current_profile_id()
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT id FROM public.profiles
  WHERE auth_user_id = (SELECT auth.uid())
    AND is_active = true
  LIMIT 1;
$$;

-- Profiles Policies
DROP POLICY IF EXISTS "profiles_read_active" ON public.profiles;
CREATE POLICY "profiles_read_active" ON public.profiles
  FOR SELECT TO authenticated
  USING (private.current_user_role() IS NOT NULL);

DROP POLICY IF EXISTS "profiles_admin_write" ON public.profiles;
CREATE POLICY "profiles_admin_write" ON public.profiles
  FOR ALL TO authenticated
  USING (private.current_user_role() = 'system_admin')
  WITH CHECK (private.current_user_role() = 'system_admin');

-- System Config Policies
DROP POLICY IF EXISTS "config_read_active" ON public.system_config;
CREATE POLICY "config_read_active" ON public.system_config
  FOR SELECT TO authenticated
  USING (private.current_user_role() IS NOT NULL);

DROP POLICY IF EXISTS "config_admin_write" ON public.system_config;
CREATE POLICY "config_admin_write" ON public.system_config
  FOR ALL TO authenticated
  USING (private.current_user_role() = 'system_admin')
  WITH CHECK (private.current_user_role() = 'system_admin');

-- Beneficiaries Policies (Assigned Caseworker + Supervisor + Read-Only DSL)
DROP POLICY IF EXISTS "beneficiaries_select" ON public.beneficiaries;
CREATE POLICY "beneficiaries_select" ON public.beneficiaries
  FOR SELECT TO authenticated
  USING (
    is_deleted = false AND (
      private.current_user_role() IN ('case_supervisor', 'safeguarding_lead')
      OR (private.current_user_role() = 'case_worker' AND assigned_to = private.current_profile_id())
    )
  );

DROP POLICY IF EXISTS "beneficiaries_insert" ON public.beneficiaries;
CREATE POLICY "beneficiaries_insert" ON public.beneficiaries
  FOR INSERT TO authenticated
  WITH CHECK (
    private.current_user_role() = 'case_supervisor'
    OR (private.current_user_role() = 'case_worker' AND assigned_to = private.current_profile_id())
  );

DROP POLICY IF EXISTS "beneficiaries_update" ON public.beneficiaries;
CREATE POLICY "beneficiaries_update" ON public.beneficiaries
  FOR UPDATE TO authenticated
  USING (
    private.current_user_role() = 'case_supervisor'
    OR (private.current_user_role() = 'case_worker' AND assigned_to = private.current_profile_id())
  )
  WITH CHECK (
    private.current_user_role() = 'case_supervisor'
    OR (private.current_user_role() = 'case_worker' AND assigned_to = private.current_profile_id())
  );

-- Safeguarding Incidents (Write-Only for Active Staff; Read/Update STRICTLY DSL ONLY)
-- Notice: system_admin is strictly DENIED SELECT/UPDATE here!
DROP POLICY IF EXISTS "safeguarding_insert_staff" ON public.safeguarding_incidents;
CREATE POLICY "safeguarding_insert_staff" ON public.safeguarding_incidents
  FOR INSERT TO authenticated
  WITH CHECK (private.current_user_role() IS NOT NULL);

DROP POLICY IF EXISTS "safeguarding_dsl_select" ON public.safeguarding_incidents;
CREATE POLICY "safeguarding_dsl_select" ON public.safeguarding_incidents
  FOR SELECT TO authenticated
  USING (private.current_user_role() = 'safeguarding_lead');

DROP POLICY IF EXISTS "safeguarding_dsl_update" ON public.safeguarding_incidents;
CREATE POLICY "safeguarding_dsl_update" ON public.safeguarding_incidents
  FOR UPDATE TO authenticated
  USING (private.current_user_role() = 'safeguarding_lead')
  WITH CHECK (private.current_user_role() = 'safeguarding_lead');

-- Chronology (Immutable Append-Only STRICTLY DSL ONLY — NO UPDATE/DELETE POLICIES)
DROP POLICY IF EXISTS "chronology_dsl_select" ON public.safeguarding_chronology;
CREATE POLICY "chronology_dsl_select" ON public.safeguarding_chronology
  FOR SELECT TO authenticated
  USING (private.current_user_role() = 'safeguarding_lead');

DROP POLICY IF EXISTS "chronology_dsl_insert" ON public.safeguarding_chronology;
CREATE POLICY "chronology_dsl_insert" ON public.safeguarding_chronology
  FOR INSERT TO authenticated
  WITH CHECK (private.current_user_role() = 'safeguarding_lead');

-- Urgent Alerts (DSL Read/Update; Staff Insert)
DROP POLICY IF EXISTS "alerts_staff_insert" ON public.safeguarding_alerts;
CREATE POLICY "alerts_staff_insert" ON public.safeguarding_alerts
  FOR INSERT TO authenticated
  WITH CHECK (private.current_user_role() IS NOT NULL);

DROP POLICY IF EXISTS "alerts_dsl_all" ON public.safeguarding_alerts;
CREATE POLICY "alerts_dsl_all" ON public.safeguarding_alerts
  FOR ALL TO authenticated
  USING (private.current_user_role() = 'safeguarding_lead')
  WITH CHECK (private.current_user_role() = 'safeguarding_lead');

-- Audit Logs (Immutable Append-Only — NO UPDATE/DELETE POLICIES)
DROP POLICY IF EXISTS "audit_staff_insert" ON public.audit_logs;
CREATE POLICY "audit_staff_insert" ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (private.current_user_role() IS NOT NULL);

DROP POLICY IF EXISTS "audit_dsl_admin_select" ON public.audit_logs;
CREATE POLICY "audit_dsl_admin_select" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (private.current_user_role() IN ('safeguarding_lead', 'system_admin'));

-- Analytics Summary (MEAL + Supervisor + DSL Read-Only)
DROP POLICY IF EXISTS "analytics_select" ON public.analytics_summary;
CREATE POLICY "analytics_select" ON public.analytics_summary
  FOR SELECT TO authenticated
  USING (private.current_user_role() IN ('meal_officer', 'case_supervisor', 'safeguarding_lead'));

-- ============================================================================
-- INITIAL SEED DATA: SYRIAN DROPDOWNS & DEFAULT 5 RBAC STAFF PROFILES
-- ============================================================================

INSERT INTO public.system_config (
  id, governorates, incident_types, care_plan_domains, attachment_categories, partner_organizations
) VALUES (
  'dropdowns',
  '["دمشق","ريف دمشق","حلب","حمص","حماة","اللاذقية","طرطوس","إدلب","درعا","السويداء","دير الزور","الحسكة","الرقة","القنيطرة"]'::jsonb,
  '["إساءة جسدية","إهمال","استغلال","تنمر","انتهاك مدونة سلوك من موظف","أخرى"]'::jsonb,
  '["نفسي","تعليمي","صحي","قانوني"]'::jsonb,
  '["موافقة ولي أمر","هوية ووثائق","تقرير طبي","تقرير مدرسي","أخرى"]'::jsonb,
  '["مركز الأمل للدعم النفسي للطفولة","عيادة الرعاية الصحية المجتمعية","وحدة المساعدة القانونية لحماية الطفل","نادي الدعم التعليمي المجتمعي"]'::jsonb
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (full_name, email, role, department, avatar_initials) VALUES
  ('سارة الأحمد', 'sara.ahmad@childguardians.org', 'case_worker', 'وحدة حماية الطفل — دمشق', 'سأ'),
  ('د. طارق المنصور', 'tareq.mansour@childguardians.org', 'case_supervisor', 'إدارة الحالات — المكتب الإقليمي', 'طم'),
  ('أ. ندى الخطيب', 'nada.khatib@childguardians.org', 'safeguarding_lead', 'وحدة الصون والامتثال المستقلة', 'نخ'),
  ('م. خالد العلي', 'khaled.ali@childguardians.org', 'meal_officer', 'وحدة الجودة والبيانات (MEAL)', 'خع'),
  ('عمر الحسن', 'omar.hassan@childguardians.org', 'system_admin', 'تكنولوجيا المعلومات والأمن السيبراني', 'عح')
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.analytics_summary (id) VALUES ('summary') ON CONFLICT (id) DO NOTHING;
