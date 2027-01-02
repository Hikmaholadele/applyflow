import { phoneLink } from "@/lib/format";

interface Props {
  contact: { role: string | null; company?: string; email: string | null; phone: string | null };
}

/** What a person does and how to reach them, below their name. */
export function ContactDetails({ contact: { role, company, email, phone } }: Props) {
  const work = [role, company].filter(Boolean).join(", ");
  const tel = phone && phoneLink(phone);
  return (
    <div className="text-sm text-muted wrap-anywhere">
      {work && <p>{work}</p>}
      {(email || phone) && (
        <p className="flex flex-wrap gap-x-4">
          {email && (
            <a href={`mailto:${email}`} className="inline-flex min-h-6 items-center underline">
              {email}
            </a>
          )}
          {phone &&
            (tel ? (
              <a href={tel} className="inline-flex min-h-6 items-center underline">
                {phone}
              </a>
            ) : (
              <span>{phone}</span>
            ))}
        </p>
      )}
    </div>
  );
}
