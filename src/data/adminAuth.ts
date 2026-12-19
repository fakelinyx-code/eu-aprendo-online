export const EMAIL_ADMIN_PADRAO = "bruno1wesley@gmail.com";

export function emailEhAdmin(
  email: string | null | undefined,
  emailAdmin = EMAIL_ADMIN_PADRAO,
): boolean {
  return email?.toLowerCase() === emailAdmin.toLowerCase();
}
