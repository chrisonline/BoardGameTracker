import { cx } from "class-variance-authority";

interface Option<T> {
	value: T;
	label: string;
	name?: string;
}

interface Props<T> {
	label: string;
	value: T | undefined;
	options: Option<T>[];
	onChange: (value: T | undefined) => void;
}

export const FilterChoice = <T extends string | number>({ label, value, options, onChange }: Props<T>) => (
	<fieldset className="min-w-0">
		<legend className="text-[15px] font-medium leading-7">{label}</legend>
		<div className="flex flex-wrap gap-1.5">
			{options.map((option) => {
				const selected = option.value === value;
				return (
					<button
						key={option.value}
						type="button"
						aria-pressed={selected}
						aria-label={option.name}
						onClick={() => onChange(selected ? undefined : option.value)}
						className={cx(
							"min-h-9 min-w-9 cursor-pointer rounded-lg border px-2.5 text-sm transition-colors pointer-coarse:min-h-11 pointer-coarse:min-w-11",
							"focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
							selected
								? "border-primary bg-primary/60 font-semibold text-white"
								: "border-primary/30 bg-background text-white/80 hover:border-primary hover:text-white",
						)}
					>
						{option.label}
					</button>
				);
			})}
		</div>
	</fieldset>
);
