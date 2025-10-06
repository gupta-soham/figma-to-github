/**
 * TypeScript Code Validator
 * Uses TypeScript compiler API to validate generated component code
 */

import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';

const execAsync = promisify(exec);

/**
 * Validation result
 */
export interface ValidationResult {
  /** Whether code passes TypeScript compilation */
  valid: boolean;
  /** Array of error messages if validation failed */
  errors?: string[];
}

/**
 * Validate TypeScript code using tsc compiler
 * @param code - TypeScript code to validate
 * @returns Validation result with errors if any
 */
export async function validateTypeScriptCode(
  code: string
): Promise<ValidationResult> {
  if (!code || code.trim() === '') {
    return {
      valid: false,
      errors: ['Code cannot be empty'],
    };
  }

  // Create temp file
  const tempDir = os.tmpdir();
  const tempFile = path.join(tempDir, `component-${Date.now()}.tsx`);

  try {
    // Write code to temp file
    await fs.writeFile(tempFile, code, 'utf-8');

    // Run TypeScript compiler with timeout
    const timeoutMs = 5000;
    const result = await Promise.race([
      execAsync(
        `npx tsc --noEmit --jsx react --strict --esModuleInterop --skipLibCheck ${tempFile}`,
        {
          timeout: timeoutMs,
        }
      ),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Validation timeout')), timeoutMs)
      ),
    ]);

    // If exec succeeds, code is valid
    return { valid: true };
  } catch (error: any) {
    // Parse compiler errors
    const errors = parseTypeScriptErrors(error.stderr || error.message || '');

    // Handle timeout
    if (error.message === 'Validation timeout') {
      return {
        valid: false,
        errors: ['Validation timeout exceeded (5 seconds)'],
      };
    }

    // Handle command execution error
    if (error.code === 'ETIMEDOUT') {
      return {
        valid: false,
        errors: ['Validation timeout exceeded'],
      };
    }

    return {
      valid: false,
      errors: errors.length > 0 ? errors : ['Unknown validation error'],
    };
  } finally {
    // Clean up temp file
    try {
      await fs.unlink(tempFile);
    } catch {
      // Ignore cleanup errors
    }
  }
}

/**
 * Parse TypeScript compiler errors from stderr
 * @param stderr - Compiler output
 * @returns Array of error messages
 */
function parseTypeScriptErrors(stderr: string): string[] {
  if (!stderr) {
    return [];
  }

  // Extract lines containing TypeScript errors
  const errors = stderr
    .split('\n')
    .filter((line) => {
      const trimmed = line.trim();
      return (
        trimmed.includes('error TS') || // TypeScript error codes
        trimmed.includes('): error') || // Error location format
        (trimmed.length > 0 && !trimmed.startsWith('Found')) // Exclude summary lines
      );
    })
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  // Deduplicate and limit to first 10 errors
  const uniqueErrors = Array.from(new Set(errors));
  return uniqueErrors.slice(0, 10);
}

/**
 * Validate multiple TypeScript files
 * @param files - Map of filename to code content
 * @returns Validation result for all files
 */
export async function validateMultipleFiles(
  files: Map<string, string>
): Promise<ValidationResult> {
  const results = await Promise.all(
    Array.from(files.entries()).map(async ([filename, code]) => {
      const result = await validateTypeScriptCode(code);
      return {
        filename,
        ...result,
      };
    })
  );

  // Aggregate results
  const failed = results.filter((r) => !r.valid);

  if (failed.length === 0) {
    return { valid: true };
  }

  const allErrors = failed.flatMap((r) =>
    (r.errors || []).map((e) => `${r.filename}: ${e}`)
  );

  return {
    valid: false,
    errors: allErrors,
  };
}
