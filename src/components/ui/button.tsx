import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import {  cva } from 'class-variance-authority'
import type {VariantProps} from 'class-variance-authority';
import { cn } from '~/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ring)]',
  {
    variants: {
      variant: {
        default:
          'bg-[var(--accent)] px-4 py-2 text-[var(--accent-foreground)] shadow-[0_18px_40px_-20px_var(--accent)] hover:bg-[var(--accent-strong)]',
        secondary:
          'bg-[var(--panel)] px-4 py-2 text-[var(--foreground)] ring-1 ring-[var(--border)] hover:bg-[var(--panel-strong)]',
        ghost:
          'px-3 py-2 text-[var(--muted-foreground)] hover:bg-white/60 hover:text-[var(--foreground)]',
        danger:
          'bg-[var(--danger)] px-4 py-2 text-white hover:bg-[var(--danger-strong)]',
      },
      size: {
        default: 'h-11',
        sm: 'h-9 px-3 text-xs',
        lg: 'h-12 px-5',
        icon: 'h-10 w-10 rounded-full',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button'
    return (
      <Comp
        className={cn(buttonVariants({ variant, size }), className)}
        ref={ref}
        {...props}
      />
    )
  },
)
Button.displayName = 'Button'
