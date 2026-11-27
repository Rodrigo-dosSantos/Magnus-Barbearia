export function isAuthorizedCron(
  authorization: string | null,
  secret: string | undefined,
): boolean {
  if (!secret) {
    return false;
  }

  return authorization === `Bearer ${secret}`;
}
