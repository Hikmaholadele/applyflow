"use client";

import Link from "next/link";
import { useState } from "react";
import { FormMessage, SelectField, TextAreaField, TextField, buttonStyles, cardStyles } from "@/components/ui";
import { useFormAction, type FormState } from "@/components/use-form-action";
import { STAGES, STAGE_LABELS, WORK_MODES, WORK_MODE_LABELS, type Stage } from "@/lib/stages";
import type { ApplicationInput } from "@/lib/validation";

interface Props {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  application?: ApplicationInput;
  companies: string[];
}

/** Today as the person's own calendar shows it, in the form a date field wants. */
function localToday(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function ApplicationForm({ action, application, companies }: Props) {
  const { state, pending, form } = useFormAction(action);
  const errors = state.errors ?? {};
  const [appliedOn, setAppliedOn] = useState(application?.appliedOn ?? "");

  function onStageChange(stage: Stage) {
    // Sent today is the likely answer, and it is there to be corrected.
    if (stage === "applied" && !appliedOn) setAppliedOn(localToday());
  }

  return (
    <form {...form} className={`${cardStyles} space-y-5 p-4 sm:p-6`}>
      <FormMessage>{state.message}</FormMessage>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Role" name="role" required defaultValue={application?.role} error={errors.role} />
        <TextField
          label="Company"
          name="company"
          required
          list="companies"
          autoComplete="off"
          defaultValue={application?.company}
          error={errors.company}
        />
        <datalist id="companies">
          {companies.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
        <SelectField
          label="Stage"
          name="stage"
          defaultValue={application?.stage ?? "preparing"}
          onChange={(e) => onStageChange(e.target.value as Stage)}
          error={errors.stage}
        >
          {STAGES.map((stage) => (
            <option key={stage} value={stage}>
              {STAGE_LABELS[stage]}
            </option>
          ))}
        </SelectField>
        <TextField
          label="Applied on"
          name="appliedOn"
          type="date"
          value={appliedOn}
          onChange={(e) => setAppliedOn(e.target.value)}
          error={errors.appliedOn}
        />
        <TextField label="Location" name="location" defaultValue={application?.location ?? ""} error={errors.location} />
        <SelectField
          label="Work arrangement"
          name="workMode"
          defaultValue={application?.workMode ?? ""}
          error={errors.workMode}
        >
          <option value="">Not known</option>
          {WORK_MODES.map((mode) => (
            <option key={mode} value={mode}>
              {WORK_MODE_LABELS[mode]}
            </option>
          ))}
        </SelectField>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Salary per year</legend>
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField
            label="From"
            name="salaryMin"
            inputMode="numeric"
            defaultValue={application?.salaryMin ?? ""}
            error={errors.salaryMin}
          />
          <TextField
            label="To"
            name="salaryMax"
            inputMode="numeric"
            defaultValue={application?.salaryMax ?? ""}
            error={errors.salaryMax}
          />
          <TextField
            label="Currency"
            name="salaryCurrency"
            maxLength={3}
            placeholder="USD"
            autoComplete="off"
            defaultValue={application?.salaryCurrency ?? ""}
            error={errors.salaryCurrency}
          />
        </div>
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          label="Source"
          name="source"
          hint="Where you found it, such as a job board or a referral."
          defaultValue={application?.source ?? ""}
          error={errors.source}
        />
        <TextField
          label="Link to the listing"
          name="url"
          type="url"
          placeholder="https://"
          defaultValue={application?.url ?? ""}
          error={errors.url}
        />
      </div>
      <TextAreaField label="Notes" name="notes" rows={5} defaultValue={application?.notes} error={errors.notes} />
      <div className="flex flex-wrap gap-3">
        <button className={buttonStyles.primary} aria-disabled={pending}>
          {pending ? "Saving…" : application ? "Save changes" : "Add application"}
        </button>
        <Link href="/applications" className={buttonStyles.secondary}>
          Cancel
        </Link>
      </div>
    </form>
  );
}
