import type { ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { AlertCircle, ArrowLeft, Check, LoaderCircle, Sparkles, X } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Brand() {
  return <Link className="brand" to="/" aria-label="Oh My MBTI 首页"><img src="/mark.svg" alt="" width="34" height="34" /><span>Oh My <b>MBTI</b><i>.</i></span></Link>
}

export function PageIntro({ label, title, children }: { label: string; title: string; children?: ReactNode }) {
  return <header className="page-intro"><div className="eyebrow"><Sparkles size={15} />{label}</div><h1>{title}</h1>{children && <p>{children}</p>}</header>
}

export function Loading({ children = '正在加载…' }: { children?: ReactNode }) {
  return <div className="state" role="status"><LoaderCircle className="spin" size={24} />{children}</div>
}

export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return <div className="state panel"><Sparkles size={26} /><h2>{title}</h2><p>{children}</p>{action}</div>
}

export function Problem({ children, onRetry }: { children: ReactNode; onRetry?: () => void }) {
  return <div className="notice warning" role="alert"><AlertCircle size={18} /><div>{children}</div>{onRetry && <button className="button small outline" onClick={onRetry}>重试</button>}</div>
}

export function Modal({ open, onOpenChange, title, description, children }: {
  open: boolean; onOpenChange: (open: boolean) => void; title: string; description: string; children: ReactNode;
}) {
  return <Dialog.Root open={open} onOpenChange={onOpenChange}>
    <Dialog.Portal>
      <Dialog.Overlay className="dialog-overlay" />
      <Dialog.Content className="dialog-content">
        <Dialog.Title>{title}</Dialog.Title><Dialog.Description>{description}</Dialog.Description>
        <Dialog.Close className="icon-button dialog-close" aria-label="关闭"><X size={21} /></Dialog.Close>
        {children}
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
}

export function Back({ to, children }: { to: string; children: ReactNode }) {
  return <Link className="back" to={to}><ArrowLeft size={16} />{children}</Link>
}

export function Status({ children }: { children: ReactNode }) {
  return <p className="status" role="status"><Check size={16} />{children}</p>
}

export function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback
}
