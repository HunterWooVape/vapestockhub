'use client'

import type { ReactNode } from 'react'

type ConfirmStatusButtonProps = {
  name?: string
  value?: string
  confirmMessage?: string
  disabled?: boolean
  title?: string
  className?: string
  children: ReactNode
}

export default function ConfirmStatusButton({
  name,
  value,
  confirmMessage,
  disabled,
  title,
  className,
  children,
}: ConfirmStatusButtonProps) {
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={disabled}
      title={title}
      className={className}
      onClick={(event) => {
        if (confirmMessage && !window.confirm(confirmMessage)) {
          event.preventDefault()
        }
      }}
    >
      {children}
    </button>
  )
}
