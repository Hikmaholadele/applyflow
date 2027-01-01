/** The view to return to from an application. Anything but the board means the list. */
export function viewUrl(from: unknown): "/applications" | "/applications/board" {
  return from === "board" ? "/applications/board" : "/applications";
}
