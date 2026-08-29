import type { ReactNode } from 'react'

interface ContainerProps {
  children: ReactNode
  className?: string
  as?: 'div' | 'section' | 'main' | 'header' | 'footer'
}

export function Container({
  children,
  className = '',
  as = 'div',
}: ContainerProps) {
  const Tag = as
  return <Tag className={`container ${className}`.trim()}>{children}</Tag>
}
