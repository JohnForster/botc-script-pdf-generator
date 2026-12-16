/** The shared script ID when on a read-only `/view/:id` page, else null */
export function getViewModeId(
  pathname = window.location.pathname,
): string | null {
  const match = pathname.match(/^\/view\/([a-zA-Z0-9]+)$/);
  return match ? match[1] : null;
}
