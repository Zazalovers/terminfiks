import type { DesignId } from '../ads/types'
import type { Currency } from '../lib/money'

// What the server sends to the studio. The same names as in backend/ReklamFiks.Api/Endpoints/Dtos.cs.

export type Plan = 'once' | 'weekly'
export type PackStatus = 'draft' | 'sent' | 'interested' | 'paid' | 'lost'
export type TodoKind =
  | 'collectPayment' | 'makeSample' | 'collectMonth' | 'newWeeklyPack' | 'followUp' | 'lastFollowUp' | 'close' | 'askResult' | 'finishPack'

export interface Session {
  signedIn: boolean
  canSignIn: boolean
  ai: boolean
}

export interface Todo {
  kind: TodoKind
  clientId: number
  clientName: string
  whatsApp: string
  instagram: string
  packId: number | null
  token: string | null
  since: string
}

export interface MoneyRow {
  currency: Currency
  monthCents: number
  recurringCents: number
  openCents: number
}

export interface Dashboard {
  todos: Todo[]
  money: MoneyRow[]
  goalCurrency: Currency
  goalCents: number
  last30Days: { sent: number; opened: number; interested: number; paid: number }
  clients: number
}

export interface ClientRow {
  id: number
  name: string
  city: string
  category: string
  source: 'manual' | 'landing'
  monthly: boolean
  packStatus: PackStatus | null
  lastSentAt: string | null
  todo: TodoKind | null
}

/** Both the row on the shop's page and the full pack have these. */
interface PackBasics {
  id: number
  status: PackStatus
  token: string
  currency: Currency
  onceCents: number
  weeklyCents: number
  chosenPlan: Plan | null
  createdAt: string
  sentAt: string | null
  firstOpenedAt: string | null
  openCount: number
  paidAt: string | null
  followUps: number
  expired: boolean
}

export interface PackRow extends PackBasics {
  answeredAt: string | null
}

export interface PaymentRow {
  id: number
  plan: Plan
  packId: number | null
  amountCents: number
  currency: Currency
  paidAt: string
}

/** What a message or a payment needs to know about a shop. */
export interface Contact {
  name: string
  whatsApp: string
  instagram: string
}

export interface Client extends Contact {
  id: number
  city: string
  category: string
  currency: Currency
  note: string
  source: 'manual' | 'landing'
  createdAt: string
  monthlyPriceCents: number | null
  monthlyPaidUntil: string | null
  brief: unknown
  packs: PackRow[]
  payments: PaymentRow[]
  todo: Todo | null
}

export interface FileRow {
  variant: 'source' | 'preview' | 'final'
  name: string
  size: number
  savedAt: string
}

export interface PackData extends PackBasics {
  clientId: number
  clientName: string
  whatsApp: string
  instagram: string
  /** The shop pays every month, so this pack is unlocked as soon as it is sent. */
  monthly: boolean
  /** The free sample is used up. This pack can only be sent after it is paid. */
  needsPayment: boolean
  design: unknown
  brief: unknown
  files: FileRow[]
  /** The ads of the packs before, latest pack first. */
  earlier: { design: DesignId; headline: string }[][]
}

export interface Settings {
  sellerName: string
  whatsApp: string
  paymentInfo: string
  paymentLink: string
  imprint: string
  onceChfCents: number
  weeklyChfCents: number
  onceEurCents: number
  weeklyEurCents: number
  currency: Currency
  monthlyGoalCents: number
}
