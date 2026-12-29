import {
  AmountText,
  AutoGrowTextarea,
  Button,
  Card,
  Checkbox,
  DateInput,
  EmptyState,
  Grid,
  Input,
  MoneyInput,
  Select,
  Stack,
} from '@defter/ui'
import { useDemo } from '../../app/Demo'
import * as papers from '../../domain/papers'
import { amountSum, decimal, norm, uid, validDate } from '../../domain/values'
import { pathFor, single } from '../../domain/navigation'
import type { Row } from '../../domain/types'

export function newPaper(kind: string, issuer: string) {
  return {
    id: uid(),
    kind,
    issuer,
    value: '',
    valueEdited: false,
    due: '',
    dueField: '',
    ref: '',
    bankName: '',
    branchName: '',
    issuePlace: '',
    accountNumber: '',
    internalNote: '',
  }
}
type Draft = ReturnType<typeof newPaper>
export type PaperSelection = { items: Draft[]; selected: string[] }
type Props = {
  receipt: boolean
  attempted: boolean
  method: string
  total: number
  selection: PaperSelection
  update: (value: PaperSelection) => void
  date: string
  party?: string
}
export function chosenPapers(state: PaperSelection, method: string, portfolio: Row[]) {
  return method === 'endorse'
    ? portfolio.filter((x) => state.selected.includes(x.id))
    : state.items.map((d) => ({ ...d, amount: decimal(d.value) }))
}
export function PaperInputs({
  receipt,
  attempted,
  method,
  total,
  selection,
  update,
  date,
  party,
}: Props) {
  const { rows, company, money, fmt, label } = useDemo()
  const { items, selected } = selection
  const eligible = rows('papers').filter(
    (d) => d.status === 'held' && papers.last(d).date <= date && d.party !== party,
  )
  function replace(i: number, patch: Partial<Draft>) {
    update({ ...selection, items: items.map((x, j) => (i === j ? { ...x, ...patch } : x)) })
  }
  return (
    <Card
      title={method === 'endorse' ? 'Ciro edilecek belgeler' : 'Çek ve senet bilgileri'}
      extra={
        <strong>
          {method === 'endorse' ? selected.length : items.length} belge ·{' '}
          <AmountText value={total} format={money} />
        </strong>
      }
    >
      {method === 'endorse' ? (
        eligible.length ? (
          eligible.map((d) => (
            <Checkbox
              key={d.id}
              checked={selected.includes(d.id)}
              onChange={(e) =>
                update({
                  ...selection,
                  selected: e.target.checked
                    ? [...selected, d.id]
                    : selected.filter((id) => id !== d.id),
                })
              }
              label={[d.kind, d.ref, label('cariler', d.party), fmt(d.due), money(d.amount)].join(' · ')}
            />
          ))
        ) : (
          <EmptyState title="Ciroya uygun belge yok" />
        )
      ) : (
        <Stack variant="vertical">
          {items.map((x, i) => (
            <Grid key={x.id} variant="entry">
              <Grid variant="wrap" className="full">
                <Select
                  label="Tür"
                  fieldWidth="small"
                  value={x.kind}
                  options={['Çek', 'Senet']}
                  onChange={(e) => replace(i, { kind: e.target.value })}
                />
                <Input
                  label="Belge no"
                  fieldWidth="small"
                  required
                  value={x.ref}
                  error={attempted && !x.ref.trim() ? 'Belge numarası girin.' : undefined}
                  onChange={(e) => replace(i, { ref: e.target.value })}
                />
                <DateInput
                  label="Vade tarihi"
                  fieldWidth="small"
                  showToday={false}
                  required
                  error={
                    attempted && !x.dueField
                      ? 'Vade tarihi girin.'
                      : x.due && x.due < date
                        ? 'Vade işlem tarihinden önce olamaz.'
                        : undefined
                  }
                  value={x.dueField}
                  onChange={(dueField, iso) => replace(i, { dueField, due: iso || '' })}
                />
                <Stack variant="fields">
                  <MoneyInput
                    label="Tutar (₺)"
                    fieldWidth="small"
                    required
                    showUnit={false}
                    min={0.01}
                    max={1e12}
                    value={x.value}
                    error={attempted && !x.value ? 'Tutar girin.' : undefined}
                    onChange={(value) => replace(i, { value, valueEdited: !!value })}
                  />
                  <Button
                    variant="danger"
                    icon="x"
                    aria-label="Belgeyi kaldır"
                    disabled={items.length === 1}
                    onClick={() => update({ ...selection, items: items.filter((d) => x !== d) })}
                  />
                </Stack>
              </Grid>
              <Grid variant="wrap" className="full">
                <Input
                  label="Keşideci"
                  fieldWidth="medium"
                  placeholder={receipt ? 'Cari ile aynı' : ''}
                  required={!receipt}
                  value={x.issuer}
                  error={!receipt && attempted && !x.issuer.trim() ? 'Keşideci girin.' : undefined}
                  onChange={(e) => replace(i, { issuer: e.target.value })}
                />
                {x.kind === 'Çek' && (
                  <Input
                    label="Banka"
                    fieldWidth="medium"
                    required
                    value={x.bankName}
                    error={attempted && !x.bankName.trim() ? 'Banka girin.' : undefined}
                    onChange={(e) => replace(i, { bankName: e.target.value })}
                  />
                )}
              </Grid>
              <details className="full">
                <summary>Şube, hesap ve diğer bilgiler</summary>
                <Grid variant="fields" className="mt">
                  <Input
                    label="Şube"
                    value={x.branchName}
                    onChange={(e) => replace(i, { branchName: e.target.value })}
                  />
                  <Input
                    label="Hesap numarası"
                    fieldWidth="small"
                    value={x.accountNumber}
                    onChange={(e) => replace(i, { accountNumber: e.target.value })}
                  />
                  <Input
                    label="Keşide yeri"
                    value={x.issuePlace}
                    onChange={(e) => replace(i, { issuePlace: e.target.value })}
                  />
                  <AutoGrowTextarea
                    label="İç not"
                    value={x.internalNote}
                    onChange={(e) => replace(i, { internalNote: e.target.value })}
                  />
                </Grid>
              </details>
            </Grid>
          ))}
          <div>
            <Button
              size="small"
              icon="plus"
              onClick={() =>
                update({
                  ...selection,
                  items: [...items, newPaper(method, receipt ? '' : company.name)],
                })
              }
            >
              Belge ekle
            </Button>
          </div>
        </Stack>
      )}
    </Card>
  )
}

export function savePapers(
  m: ReturnType<typeof useDemo>,
  table: string,
  out: Row,
  method: string,
  selection: PaperSelection,
  more: boolean,
) {
  const receipt = table === 'receipts',
    endorse = method === 'endorse'
  const seen = new Set(m.rows('papers').map((x) => norm(x.ref)))
  const docs = endorse
    ? structuredClone(m.rows('papers').filter((x) => selection.selected.includes(x.id)))
    : selection.items.map(({ value, valueEdited: _edited, dueField: _due, ...draft }): Row => {
        const ref = draft.ref.trim(),
          amount = decimal(value)
        if (!ref || seen.has(norm(ref)))
          throw Error('Belge numarasını kontrol edin. Aynı numarayı iki kez kullanamazsınız.')
        seen.add(norm(ref))
        if (draft.kind === 'Çek' && !draft.bankName.trim()) throw Error('Çekin bankasını girin.')
        if (!validDate(draft.due) || draft.due < out.date!)
          throw Error('Vade tarihi işlem tarihinden önce olamaz.')
        if (!(amount > 0)) throw Error('Belge tutarını kontrol edin.')
        const issuer = draft.issuer.trim() || (receipt ? m.label('cariler', out.party) : '')
        if (!issuer) throw Error('Keşideciyi girin.')
        return {
          ...draft,
          id: uid(),
          ref,
          issuer,
          amount,
          bankName: draft.kind === 'Çek' ? draft.bankName.trim() : '',
          date: out.date,
          party: out.party,
          direction: receipt ? 'in' : 'out',
          events: [],
          description: out.description,
        }
      })
  if (!docs.length) throw Error('Portföyden en az bir belge seçin.')
  if (
    endorse &&
    docs.some((d) => d.status !== 'held' || papers.last(d).date > out.date! || d.party === out.party)
  )
    throw Error('Bu tarihte portföyde olan ve başka bir cariden alınan belgeleri seçin.')
  // Paper amounts are in TRY. Never use an earlier bank allocation for validation or posting.
  delete out.applied
  delete out.foreignAmount
  out.amount = amountSum(docs, (d) => d.amount)
  if (out.amount > 1e12) throw Error('Belge tutarlarını kontrol edin.')
  const problem = m.validate(table, out)
  if (problem) throw Error(problem)
  const tx = papers.transaction({ ...out, bank: '' }, docs, endorse)
  papers.attach(tx, docs, endorse)
  const path =
    docs.length === 1 ? pathFor('papers', docs[0].id) : receipt ? pathFor(table, tx.id) : 'papers'
  m.change(
    (c) => {
      if (endorse) c.tables.papers = c.tables.papers.map((r) => docs.find((d) => d.id === r.id) ?? r)
      else c.tables.papers.unshift(...docs)
      c.tables[table].unshift(tx)
    },
    single(table) + ' · ' + tx.method + ' · ' + tx.ref,
    path,
  )
  m.markSaved()
  if (more) m.go(receipt ? 'papers/new' : 'papers/out', { paperMode: method })
  else m.go(path)
  m.toast(docs.length + ' belge kaydedildi · ' + m.money(tx.amount))
}
