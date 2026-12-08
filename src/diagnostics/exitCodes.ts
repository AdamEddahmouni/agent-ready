import type { Diagnostic } from "./types.js";

/**
 * Stable process exit codes. Structured diagnostic codes provide detailed
 * machine distinction; exit codes intentionally stay coarse so scripts can
 * branch on outcome category without enumerating every diagnostic code.
 */
export const ExitCode = {
  SUCCESS: 0,
  VALIDATION_FAILED: 1,
  CONTRACT_NOT_FOUND: 2,
  UNSUPPORTED_VERSION: 3,
  INTERNAL_ERROR: 10,
} as const;

export type ExitCode = (typeof ExitCode)[keyof typeof ExitCode];

/**
 * Maps a set of diagnostics to a single exit code. When diagnostics span
 * multiple categories, the most specific/severe category wins, in this
 * precedence order: internal error > contract not found > unsupported
 * version > validation failure > success.
 */
export function resolveExitCode(diagnostics: readonly Diagnostic[]): ExitCode {
  const errors = diagnostics.filter((d) => d.severity === "error");
  if (errors.length === 0) {
    return ExitCode.SUCCESS;
  }

  if (
    errors.some(
      (d) =>
        d.code === "INTERNAL_INVARIANT_VIOLATION" ||
        d.code === "GENERATE_WRITE_FAILED" ||
        d.code === "GENERATE_OUTSIDE_REPO_ROOT" ||
        d.code === "VERIFICATION_RECORD_WRITE_FAILED" ||
        d.code === "UPGRADE_WRITE_FAILED",
    )
  ) {
    return ExitCode.INTERNAL_ERROR;
  }

  if (
    errors.some(
      (d) =>
        d.code === "CONTRACT_NOT_FOUND" ||
        d.code === "CONTRACT_READ_FAILED" ||
        d.code === "GIT_REPOSITORY_NOT_FOUND" ||
        d.code === "GIT_UNAVAILABLE" ||
        d.code === "VERIFICATION_COMMAND_SPAWN_FAILED" ||
        d.code === "DOCUMENTATION_SOURCE_READ_FAILED" ||
        d.code === "DOCUMENTATION_LINK_CHECK_FAILED" ||
        // A repository scan that cannot inspect a directory or file is a
        // location that was asked for and could not be used, like discovery.
        d.code === "DOCUMENTATION_SCAN_FAILED" ||
        // The one fatal discovery condition: the directory the user pointed
        // `discover` at is missing, is not a directory, or cannot be read.
        // Same category as GIT_REPOSITORY_NOT_FOUND above — a location that
        // was asked for and could not be used — rather than a validation
        // failure, since nothing was validated.
        d.code === "DISCOVERY_ROOT_UNREADABLE",
    )
  ) {
    return ExitCode.CONTRACT_NOT_FOUND;
  }

  if (errors.some((d) => d.code === "CONTRACT_VERSION_UNSUPPORTED")) {
    return ExitCode.UNSUPPORTED_VERSION;
  }

  return ExitCode.VALIDATION_FAILED;
}
