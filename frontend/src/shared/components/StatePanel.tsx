import type { ReactNode } from 'react'

type StatePanelProps = {
  title: string
  description: string
  action?: ReactNode
  tone?: 'neutral' | 'error'
}

export function StatePanel({ title, description, action, tone = 'neutral' }: StatePanelProps) {
  return (
    <section className={`state-panel${tone === 'error' ? ' state-panel--error' : ''}`} role={tone === 'error' ? 'alert' : undefined}>
      <span className="state-panel__marker" aria-hidden="true" />
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
        {action && <div className="state-panel__action">{action}</div>}
      </div>
    </section>
  )
}
