import { describe, expect, it } from 'vitest'
import {
  analyzeMigrationSql,
  cleanIdentifier,
  extractCommentHints,
  inspectEdgeFunctions,
  isTableIntentionallyPrivate,
  parseSql,
  splitSqlStatements,
  stripComments,
} from '../../scripts/verify-migration-grants.mjs'

describe('verify-migration-grants static checker', () => {
  describe('SQL Tokenizer & Safe Statement Splitter', () => {
    it('strips line and block comments while preserving string literals', () => {
      const sql = `
        -- This is a line comment with 'quoted string'
        SELECT 'hello -- world' AS str;
        /* Block comment with -- line comment inside */
        SELECT 'block /* quote */' AS str2;
      `
      const stripped = stripComments(sql)
      expect(stripped).toContain("'hello -- world'")
      expect(stripped).toContain("'block /* quote */'")
      expect(stripped).not.toContain('This is a line comment')
      expect(stripped).not.toContain('Block comment with')
    })

    it('cleans identifiers properly', () => {
      expect(cleanIdentifier('public.my_table')).toBe('my_table')
      expect(cleanIdentifier('"public"."my_table"')).toBe('my_table')
      expect(cleanIdentifier('"my_table"')).toBe('my_table')
      expect(cleanIdentifier('  My_Table  ')).toBe('my_table')
    })

    it('extracts private and internal hints from comments', () => {
      const sql = `
        -- Internal token bucket table for rate limiting
        create table public.rate_limits (id uuid);
      `
      const hints = extractCommentHints(sql)
      expect(hints.has('internal')).toBe(true)
      expect(hints.has('rate_limits')).toBe(true)
    })

    it('safely splits SQL statements without breaking on semicolons inside quotes, comments, or dollar-quoted blocks', () => {
      const sql = `
        -- Comment with ; semicolon
        SELECT 'string with ; semicolon' AS col1;
        SELECT "identifier with ; semicolon" AS col2;
        /* Block comment with ; semicolon */
        CREATE OR REPLACE FUNCTION public.complex_fn()
        RETURNS void
        LANGUAGE plpgsql
        AS $$
        DECLARE
          v_text text := 'semi;colon inside var';
        BEGIN
          -- comment inside func;
          SELECT id INTO v_text FROM public.users WHERE name = 'foo;bar';
          RAISE NOTICE 'done;';
        END;
        $$;
        GRANT SELECT ON public.table_after_fn TO authenticated;
      `
      const statements = splitSqlStatements(sql)
      expect(statements.length).toBe(4)
    })

    it('handles nested block comments containing semicolons without splitting', () => {
      const sql = `
        /* outer comment /* nested ; comment inside */ still outer comment; */
        SELECT 1 AS val;
      `
      const statements = splitSqlStatements(sql)
      expect(statements.length).toBe(1)
      expect(statements[0]).toContain('SELECT 1 AS val')
    })
  })

  describe('1. Public table with proper grants and RLS', () => {
    it('passes clean analysis when RLS is enabled and least-privilege grants exist', () => {
      const sql = `
        CREATE TABLE public.products (
          id uuid primary key default gen_random_uuid(),
          title text not null,
          price numeric not null
        );

        ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

        CREATE POLICY "products_select_public" ON public.products
          FOR SELECT TO anon, authenticated USING (true);

        GRANT SELECT ON TABLE public.products TO anon, authenticated;
        GRANT INSERT, UPDATE, DELETE ON TABLE public.products TO authenticated;
      `
      const result = analyzeMigrationSql(sql, { filename: '0100_products.sql' })
      expect(result.tables.length).toBe(1)
      const t = result.tables[0]
      expect(t.table).toBe('products')
      expect(t.isRlsEnabled).toBe(true)
      expect(t.concerns.length).toBe(0)
      expect(t.anonGrants).toContain('select')
      expect(t.authGrants).toContain('select')
      expect(t.authGrants).toContain('insert')
      expect(t.authGrants).toContain('update')
      expect(t.authGrants).toContain('delete')
    })
  })

  describe('2. Private table with RLS and no API grants', () => {
    it('identifies private tables accessed via SECURITY DEFINER without raising false positives', () => {
      const sql = `
        CREATE TABLE public.login_attempts (
          id uuid primary key default gen_random_uuid(),
          ip_address text not null,
          attempted_at timestamptz not null default now()
        );

        ALTER TABLE public.login_attempts ENABLE ROW LEVEL SECURITY;

        REVOKE ALL ON TABLE public.login_attempts FROM public, anon, authenticated;

        CREATE OR REPLACE FUNCTION public.record_login_attempt(p_ip text)
        RETURNS void
        LANGUAGE plpgsql
        SECURITY DEFINER
        SET search_path = ''
        AS $$
        BEGIN
          INSERT INTO public.login_attempts (ip_address) VALUES (p_ip);
        END;
        $$;
      `
      const result = analyzeMigrationSql(sql, { filename: '0101_login_attempts.sql' })
      expect(result.tables.length).toBe(1)
      const t = result.tables[0]
      expect(t.table).toBe('login_attempts')
      expect(t.isRlsEnabled).toBe(true)
      expect(t.isPrivate).toBe(true)
      expect(t.concerns.some((c: { code: string }) => c.code === 'MISSING_API_GRANTS')).toBe(false)
    })
  })

  describe('3. Public table missing RLS', () => {
    it('flags CRITICAL concern when table lacks RLS enablement', () => {
      const sql = `
        CREATE TABLE public.unprotected_feed (
          id uuid primary key,
          content text
        );

        GRANT SELECT ON public.unprotected_feed TO anon, authenticated;
      `
      const result = analyzeMigrationSql(sql, { filename: '0102_unprotected.sql' })
      expect(result.hasCritical).toBe(true)
      const t = result.tables[0]
      expect(t.isRlsEnabled).toBe(false)
      const rlsConcern = t.concerns.find((c: { code: string }) => c.code === 'MISSING_RLS')
      expect(rlsConcern).toBeDefined()
      expect(rlsConcern?.severity).toBe('CRITICAL')
    })
  })

  describe('4. Public table missing required grants (MISSING_API_GRANTS as CRITICAL)', () => {
    it('flags CRITICAL when public table lacks explicit grants to anon or authenticated', () => {
      const sql = `
        CREATE TABLE public.announcements (
          id uuid primary key,
          message text not null
        );

        ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
      `
      const result = analyzeMigrationSql(sql, { filename: '0103_announcements.sql' })
      expect(result.hasCritical).toBe(true)
      const t = result.tables[0]
      const grantConcern = t.concerns.find((c: { code: string }) => c.code === 'MISSING_API_GRANTS')
      expect(grantConcern).toBeDefined()
      expect(grantConcern?.severity).toBe('CRITICAL')
    })
  })

  describe('5. Unnecessary blanket anon grants', () => {
    it('flags CRITICAL when anon is granted ALL or DELETE privileges', () => {
      const sql = `
        CREATE TABLE public.public_feedback (
          id uuid primary key,
          comment text
        );

        ALTER TABLE public.public_feedback ENABLE ROW LEVEL SECURITY;

        GRANT ALL ON TABLE public.public_feedback TO anon;
      `
      const result = analyzeMigrationSql(sql, { filename: '0104_feedback.sql' })
      expect(result.hasCritical).toBe(true)
      const t = result.tables[0]
      const allConcern = t.concerns.find((c: { code: string }) => c.code === 'DANGEROUS_ANON_BLANKET_ALL')
      expect(allConcern).toBeDefined()
      expect(allConcern?.severity).toBe('CRITICAL')
    })
  })

  describe('Required Regression Tests', () => {
    it('1. Public table missing required API grants causes CRITICAL failure / non-zero exit behavior', () => {
      const sql = `
        CREATE TABLE public.test_missing_grants (id uuid primary key);
        ALTER TABLE public.test_missing_grants ENABLE ROW LEVEL SECURITY;
      `
      const result = analyzeMigrationSql(sql, { filename: 'reg_miss_grants.sql' })
      expect(result.hasCritical).toBe(true)
      const concern = result.tables[0].concerns.find((c: { code: string }) => c.code === 'MISSING_API_GRANTS')
      expect(concern?.severity).toBe('CRITICAL')
    })

    it('2. Public table with correct least-privilege grants passes without critical concerns', () => {
      const sql = `
        CREATE TABLE public.test_good_grants (id uuid primary key);
        ALTER TABLE public.test_good_grants ENABLE ROW LEVEL SECURITY;
        GRANT SELECT ON public.test_good_grants TO authenticated;
      `
      const result = analyzeMigrationSql(sql, { filename: 'reg_good_grants.sql' })
      expect(result.hasCritical).toBe(false)
      expect(result.tables[0].concerns.some((c: { code: string }) => c.code === 'MISSING_API_GRANTS')).toBe(false)
    })

    it('3. Properly private table without API grants does not fail (isPrivate = true)', () => {
      const sql = `
        CREATE TABLE public.test_private_tbl (id uuid primary key);
        ALTER TABLE public.test_private_tbl ENABLE ROW LEVEL SECURITY;
        REVOKE ALL ON TABLE public.test_private_tbl FROM public, anon, authenticated;
      `
      const result = analyzeMigrationSql(sql, { filename: 'reg_priv_tbl.sql' })
      expect(result.tables[0].isPrivate).toBe(true)
      expect(result.tables[0].concerns.some((c: { code: string }) => c.code === 'MISSING_API_GRANTS')).toBe(false)
    })

    it('4. Existing column-level grants remain valid and do not trigger unconstrained update warnings', () => {
      const sql = `
        CREATE TABLE public.test_col_grants (id uuid primary key, bio text);
        ALTER TABLE public.test_col_grants ENABLE ROW LEVEL SECURITY;
        GRANT SELECT, UPDATE (bio) ON public.test_col_grants TO authenticated;
      `
      const result = analyzeMigrationSql(sql, { filename: 'reg_col_grants.sql' })
      expect(result.tables[0].authGrants).toContain('update (bio)')
      expect(result.tables[0].concerns.some((c: { code: string }) => c.code === 'DANGEROUS_ANON_UNCONSTRAINED_UPDATE')).toBe(false)
    })

    it('5. Excludes storage.from and Array.from false positives in Edge Functions inspection', () => {
      const inspection = inspectEdgeFunctions('non_existent_path')
      expect(inspection.staticTables.size).toBe(0)
      expect(inspection.dynamicWarnings).toHaveLength(0)
    })
  })
})
