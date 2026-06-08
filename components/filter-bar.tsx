"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

type FilterOption = {
  value: string;
  label: string;
};

type FilterBarProps = {
  groups: FilterOption[];
  teams: FilterOption[];
  stages: FilterOption[];
};

function SelectField({
  label,
  value,
  options,
  paramName,
  onChange,
}: {
  label: string;
  value: string;
  options: FilterOption[];
  paramName: string;
  onChange: (paramName: string, value: string) => void;
}) {
  return (
    <label className="filter-field">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(paramName, event.target.value)}>
        <option value="">All</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function FilterBar({ groups, teams, stages }: FilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const updateParam = (paramName: string, value: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value) {
      next.set(paramName, value);
    } else {
      next.delete(paramName);
    }

    startTransition(() => {
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    });
  };

  return (
    <section className="toolbar-panel">
      <div className="toolbar-form">
        <SelectField
          label="Group"
          value={searchParams.get("group") ?? ""}
          options={groups}
          paramName="group"
          onChange={updateParam}
        />
        <SelectField
          label="Team"
          value={searchParams.get("team") ?? ""}
          options={teams}
          paramName="team"
          onChange={updateParam}
        />
        <SelectField
          label="Stage"
          value={searchParams.get("stage") ?? ""}
          options={stages}
          paramName="stage"
          onChange={updateParam}
        />
        <SelectField
          label="Odds"
          value={searchParams.get("odds") ?? ""}
          options={[{ value: "posted", label: "Posted only" }]}
          paramName="odds"
          onChange={updateParam}
        />
      </div>

      <div className="toolbar-hint">
        <span>{isPending ? "Refreshing view..." : "Fixture filters update in place."}</span>
      </div>
    </section>
  );
}
