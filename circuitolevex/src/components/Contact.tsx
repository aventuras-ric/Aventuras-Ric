import { MessageCircle, Phone, UserRound } from 'lucide-react'
import { useContent } from '@/lib/content'
import { btn, Modal } from './ui'

export function ContactModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { s } = useContent()
  const digits = s.contact_whatsapp.replace(/\D/g, '')
  return (
    <Modal open={open} onClose={onClose} title="Contáctanos">
      <div className="mb-6 flex items-center gap-4 rounded-card border border-line bg-black/30 p-5">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-lime text-black"><UserRound className="size-6" aria-hidden /></span>
        <div><p className="text-lg font-bold">{s.contact_name}</p><p className="text-muted">{s.contact_phone}</p></div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <a className={btn('primary')} href={`tel:+${digits}`}><Phone className="size-5" aria-hidden />Llamar</a>
        <a className={btn('ghost')} href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-5 text-lime" aria-hidden />WhatsApp</a>
      </div>
    </Modal>
  )
}
