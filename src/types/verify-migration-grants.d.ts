  declare module '*/scripts/verify-migration-grants.mjs' {
  export interface ParsedPrivilege {
    priv: string
    isColumnLevel: boolean
    columns: string[]
  }

  export interface TableGrant {
    table: string
    privsParsed: ParsedPrivilege[]
    roles: string[]
    raw: string
  }

  export interface TableRevoke extends TableGrant {
    privilege: string
  }

  export interface ParsedTable {
    name: string
    schema: string
    ifNotExists: boolean
  }

  export interface SecurityFunction {
    name: string
    body: string
  }

  export interface SqlWarning {
    code: string
    message: string
  }

  export interface ParsedSql {
    createdTables: ParsedTable[]
    rlsEnabledTables: Set<string>
    rlsDisabledTables: Set<string>
    grants: TableGrant[]
    revokes: TableRevoke[]
    policies: Array<{
      name: string
      table: string
      command: string
      roles: string[]
    }>
    secDefFunctions: SecurityFunction[]
    commentHints: Set<string>
    grantsMap: Map<
      string,
      Map<
        string,
        {
          tablePrivs: Set<string>
          columnPrivs: Map<string, Set<string>>
        }
      >
    >
    warnings: SqlWarning[]
  }

  export interface EdgeFunctionInspection {
    staticTables: Set<string>
    dynamicWarnings: Array<{
      file: string
      line: number
      expression: string
      message: string
    }>
  }

  export interface MigrationAnalysis {
    filename: string
    tables: Array<{
      filename: string
      table: string
      isIfNotExists: boolean
      isRlsEnabled: boolean
      isPrivate: boolean
      requiresServiceRole: boolean
      anonGrants: string[]
      authGrants: string[]
      serviceRoleGrants: string[]
      concerns: Array<{
        severity: 'CRITICAL' | 'HIGH' | 'MEDIUM'
        code: string
        message: string
      }>
      recommendations: string[]
    }>
    warnings: SqlWarning[]
    hasCritical: boolean
    hasWarnings: boolean
  }

  export interface RepositoryAnalysis {
    rootDir: string
    edgeFunctionTables: string[]
    dynamicWarnings: EdgeFunctionInspection['dynamicWarnings']
    warnings: SqlWarning[]
    migrationFilesCount: number
    totalTablesCount: number
    tables: MigrationAnalysis['tables']
    migrationResults: MigrationAnalysis[]
    totalConcerns: number
    isPassing: boolean
  }

  export interface RepositoryAnalysisError {
    error: string
    isPassing: false
  }

  export interface ReportData {
    migrationFilesCount: number
    totalTablesCount: number
    edgeFunctionTables: string[]
    tables: MigrationAnalysis['tables']
    totalConcerns: number
    isPassing: boolean
  }

  export function extractCommentHints(sql: string): Set<string>
  export function stripComments(sql: string): string
  export function splitSqlStatements(sql: string): string[]
  export function cleanIdentifier(identifier: string): string
  export function parsePrivileges(rawPriv: string): ParsedPrivilege[]
  export function parseSql(rawSql: string): ParsedSql

  export function inspectEdgeFunctions(
    functionsDir: string,
  ): EdgeFunctionInspection

  export function isTableIntentionallyPrivate(
    tableName: string,
    parsedData: ParsedSql,
    cumulativeData?: ParsedSql | null,
  ): boolean

  export function analyzeMigrationSql(
    sqlContent: string,
    options?: {
      filename?: string
      edgeFunctionTables?: Set<string>
      cumulativeData?: {
        rlsMap?: Map<string, boolean>
        grantsMap?: ParsedSql['grantsMap']
        revokes?: TableRevoke[]
        policies?: ParsedSql['policies']
        secDefFunctions?: SecurityFunction[]
        commentHints?: Set<string>
      } | null
    },
  ): MigrationAnalysis

  export function analyzeRepository(
    rootDir?: string,
  ): RepositoryAnalysis | RepositoryAnalysisError

  export function formatReport(
    analysis: RepositoryAnalysis | ReportData,
  ): string

  export function runCli(): Promise<void>
}