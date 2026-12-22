import { useEffect, type ReactNode } from 'react'

type ModalProps = {
  title: string
  onClose: () => void
  children: ReactNode
}

export function Modal({ title, onClose, children }: ModalProps) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div className="modal-layer" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <header className="modal-dialog__header">
          <h2 id="modal-title">{title}</h2>
          <button className="modal-close" aria-label="Закрыть окно" onClick={onClose}>×</button>
        </header>
        <div className="modal-dialog__body">{children}</div>
      </section>
    </div>
  )
}
