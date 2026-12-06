import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps as RouterLinkProps } from 'react-router-dom'

type Variant = 'primary' | 'secondary' | 'ghost'
type Size = 'sm' | 'md' | 'lg'

const variantClass: Record<Variant, string> = {
  primary: 'button--primary',
  secondary: 'button--secondary',
  ghost: 'button--ghost',
}
const sizeClass: Record<Size, string> = { sm: 'button--sm', md: '', lg: 'button--lg' }

interface SharedProps { variant?: Variant; size?: Size; children: ReactNode }
type ButtonProps = SharedProps & ButtonHTMLAttributes<HTMLButtonElement>
type LinkProps = SharedProps & Omit<RouterLinkProps, 'to'> & { to: string; download?: boolean | string; rel?: string; target?: string }

function classes(variant: Variant, size: Size): string {
  return ['button', variantClass[variant], sizeClass[size]].filter(Boolean).join(' ')
}

export function Button({ variant = 'primary', size = 'md', className = '', children, ...props }: ButtonProps) {
  const base = classes(variant, size)
  return <button type="button" className={`${base} ${className}`.trim()} {...props}>{children}</button>
}

export function ButtonLink({ variant = 'primary', size = 'md', to, className = '', children, download, rel, target, ...props }: LinkProps) {
  const base = classes(variant, size)
  const isExternal = /^(https?:|mailto:|tel:|#)/.test(to) || Boolean(download)
  if (isExternal) {
    const anchorProps = props as AnchorHTMLAttributes<HTMLAnchorElement>
    return (
      <a href={to} className={`${base} ${className}`.trim()} download={download} rel={rel} target={target} {...anchorProps}>
        {children}
      </a>
    )
  }
  return <Link to={to} className={`${base} ${className}`.trim()} rel={rel} target={target} {...props}>{children}</Link>
}
