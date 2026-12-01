import { Button as BaseButton } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/utils/cn";

const button_variants = cva(
	[
		"flex flex-col rounded-t-sm border text-left cursor-pointer transition-colors",
		"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
		"data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
	],
	{
		variants: {
			variant: {
				default:
					"bg-transparent text-foreground border-border *:border-border hover:bg-accent",
				primary:
					"bg-primary text-primary-foreground border-primary *:border-primary-foreground/30 hover:bg-primary/90",
				secondary:
					"bg-secondary text-secondary-foreground border-border *:border-border hover:bg-secondary/80",
				destructive:
					"bg-destructive text-destructive-foreground border-destructive *:border-destructive-foreground/30 hover:bg-destructive/90",
				ghost: "bg-transparent text-foreground border-transparent *:border-transparent hover:bg-accent hover:border-border hover:*:border-border",
			},
			size: {
				sm: "[&>[data-slot=label]]:px-1.5 [&>[data-slot=label]]:pt-0.5 [&>[data-slot=label]]:text-xs",
				md: "[&>[data-slot=label]]:px-2 [&>[data-slot=label]]:pt-1 [&>[data-slot=label]]:pb-0.5 [&>[data-slot=label]]:text-sm",
				lg: "[&>[data-slot=label]]:px-3 [&>[data-slot=label]]:pt-1.5 [&>[data-slot=label]]:pb-1 [&>[data-slot=label]]:text-base",
			},
		},
		defaultVariants: {
			variant: "default",
			size: "md",
		},
	},
);

export interface StackedButtonProps
	extends
		Omit<React.ComponentProps<typeof BaseButton>, "className">,
		VariantProps<typeof button_variants> {
	className?: string;
}

export const Button = React.forwardRef<HTMLElement, StackedButtonProps>(
	({ className, variant, size, children, ...props }, ref) => (
		<BaseButton
			ref={ref}
			className={cn(button_variants({ variant, size }), className)}
			{...props}
		>
			<span data-slot="label">{children}</span>
			<span aria-hidden className="h-1 w-full border-t" />
			<span aria-hidden className="h-0.5 w-full border-t" />
		</BaseButton>
	),
);
