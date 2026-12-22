export interface FilterChipOption<T extends string> {
  value: T;
  label: string;
}

interface FilterChipsProps<T extends string> {
  options: readonly FilterChipOption<T>[];
  selected: T;
  onChange: (value: T) => void;
}

export function FilterChips<T extends string>({
  options,
  selected,
  onChange
}: FilterChipsProps<T>) {
  return (
    <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar" role="tablist">
      {options.map((opt) => {
        const isActive = opt.value === selected;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(opt.value)}
            className={`min-h-[44px] shrink-0 rounded-full px-4 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-slate-900 text-white shadow-sm dark:bg-sky-600'
                : 'border border-slate-200 bg-white text-slate-700 active:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:active:bg-slate-800'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
