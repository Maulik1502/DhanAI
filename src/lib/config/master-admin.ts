/**
 * Master Admin Configuration
 *
 * Security Model:
 * - Master Admin has full, unrevocable administrative rights across all modules.
 * - Master Admin is the ONLY user who can grant, update, or revoke admin access for other users.
 * - Master Admin is defined primarily via environment variable (MASTER_ADMIN_EMAIL)
 *   with a secure fallback to the designated master email in code.
 * - Master Admin identity is never stored as an editable record in the DB, preventing database tampering.
 */

export const MASTER_ADMIN_EMAIL = (
  process.env.MASTER_ADMIN_EMAIL || 'patelmaulik89054@gmail.com'
).trim().toLowerCase();

/**
 * Checks if the provided email matches the Master Admin email.
 */
export function isMasterAdmin(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === MASTER_ADMIN_EMAIL;
}
