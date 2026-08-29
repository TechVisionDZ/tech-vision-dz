import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost'
type Size = 'sm' | 'md' | 'lg'

const variantClass: Record<Variant, string> = {
  primary: 'button--primary',
  secondary: 'button--secondary',
  ghost: 'button--ghost',
}

const sizeClass: Record<Size, string> = {
  sm: 'button--sm',
  md: '',
  lg: 'button--lg',
}

interface SharedProps {
  variant?: Variant
  size?: Size
  children: ReactNode
}

type ButtonProps = SharedProps & ButtonHTMLAttributes<HTMLButtonElement>
type LinkProps = SharedProps &
  AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }

function classes(variant: Variant, size: Size): string {
  return ['button', variantClass[variant], sizeClass[size]].join(' ')
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonProps) {
  const base = classes(variant, size)
  return (
    <button type="button" className={`${base} ${className}`.trim()} {...props}>
      {children}
    </button>
  )
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  to,
  className = '',
  children,
  ...props
}: LinkProps) {
  const base = classes(variant, size)
  return (
    <a href={to} className={`${base} ${className}`.trim()} {...props}>
      {children}
    </a>
  )
}
