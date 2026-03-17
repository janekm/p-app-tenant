import * as React from 'react'
import {  cva } from 'class-variance-authority'
import type {VariantProps} from 'class-variance-authority';
import { cn } from '~/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em]',
  {
    variants: {
      variant: {
        neutral: 'bg-slate-200/80 text-slate-700',
        accent: 'bg-[var(--accent-soft)] text-[var(--accent-deep)]',
        warning: 'bg-amber-100 text-amber-800',
        danger: 'bg-rose-100 text-rose-700',
        success: 'bg-emerald-100 text-emerald-700',
      },
    },
    defaultVariants: {
      variant: 'neutral',
    },
  },
)

export function Badge({
  className,
  variant,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof badgeVariants>) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}
