declare module '*/scripts/verify-migration-grants.mjs' {
  export function extractCommentHints(sql: string): Set<string>
  export function stripComments(sql: string): string
  export function splitSqlStatements(sql: string): string[]
  export function cleanIdentifier(identifier: string): string
  export function parsePrivileges(rawPriv: string): any[]
  export function parseSql(rawSql: string): any
  export function inspectEdgeFunctions(functionsDir: string): {
    staticTables: Set<string>
    dynamicWarnings: Array<{
      file: string
      line: number
      expression: string
      message: string
    }>
  }
  export function isTableIntentionallyPrivate(
    tableName: string,
    parsedData: any,
    cumulativeData?: any,
  ): boolean
  export function analyzeMigrationSql(
    sqlContent: string,
    options?: {
      filename?: string
      edgeFunctionTables?: Set<string>
      cumulativeData?: any
    },
  ): any
  export function analyzeRepository(rootDir?: string): any
  export function formatReport(analysis: any): string
  export function runCli(): Promise<void>
}
