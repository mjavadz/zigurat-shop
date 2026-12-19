import { useEffect, useRef } from 'react'
import { AlertTriangle, X } from 'lucide-react'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  cancelLabel?: string
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'انصراف',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect()
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
    }

    let pressedOutside = false
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e)
    }
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) {
        dialog.close()
      }
    }
    dialog.addEventListener('pointerdown', onDown)
    dialog.addEventListener('pointerup', onUp)
    return () => {
      dialog.removeEventListener('pointerdown', onDown)
      dialog.removeEventListener('pointerup', onUp)
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="confirm-dialog-title"
      closedby="any"
      onClose={onCancel}
      className="w-[min(92vw,28rem)] bg-ivory-light text-charcoal border border-forest/15 rounded-sm p-0 shadow-2xl"
    >
      <div className="p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-sm bg-forest/10 text-forest flex items-center justify-center shrink-0">
              <AlertTriangle className="size-5 text-gold-dark" aria-hidden="true" />
            </span>
            <h1 id="confirm-dialog-title" className="text-lg font-bold text-forest">
              {title}
            </h1>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="بستن"
            className="p-1.5 text-charcoal-muted hover:text-forest rounded-sm cursor-pointer min-h-10 min-w-10 flex items-center justify-center"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <p className="text-sm leading-7 text-charcoal-muted">{description}</p>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className="px-4 py-2.5 text-sm font-medium border border-forest/25 text-forest hover:bg-ivory rounded-sm transition-colors cursor-pointer min-h-11"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="px-5 py-2.5 text-sm font-semibold bg-[#7D2E2E] text-white hover:bg-[#662323] rounded-sm transition-colors cursor-pointer min-h-11"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  )
}
