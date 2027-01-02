import { isUuid } from "@/lib/validation";

/** The application or company a contact was opened from. */
export interface Origin {
  application?: string;
  company?: string;
}

export function originOf(params: Record<string, string | string[] | undefined>): Origin {
  if (isUuid(params.application)) return { application: params.application };
  if (isUuid(params.company)) return { company: params.company };
  return {};
}

/** Where to go after saving, deleting or cancelling. */
export function backUrl({ application, company }: Origin): string {
  // The ids come from the address, so they are checked again when an action receives them.
  if (isUuid(application)) return `/applications/${application}`;
  if (isUuid(company)) return `/companies/${company}`;
  return "/contacts";
}
