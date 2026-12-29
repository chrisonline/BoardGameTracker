import { Children, type ComponentType, type ReactNode, type SVGProps } from "react";
import { BgtCard } from "@/components/BgtCard/BgtCard";

interface FactRowProps {
	icon: ComponentType<SVGProps<SVGSVGElement>>;
	label: string;
	children: ReactNode;
}

export const FactRow = (props: FactRowProps) => {
	const { icon: Icon, label, children } = props;

	return (
		<div className="flex w-full items-center justify-between gap-3 py-2 border-b border-primary/10 last:border-b-0">
			<span className="flex shrink-0 items-center gap-2 text-stat-title">
				<Icon className="size-4 shrink-0" />
				<span className="truncate">{label}</span>
			</span>
			<span className="flex min-w-0 flex-wrap items-center justify-end gap-x-1 font-medium text-white/85 tabular-nums">
				{children}
			</span>
		</div>
	);
};

export const FactGroup = ({ title, children }: { title: string; children: ReactNode }) => {
	if (Children.toArray(children).length === 0) return null;

	return <BgtCard title={title}>{children}</BgtCard>;
};
