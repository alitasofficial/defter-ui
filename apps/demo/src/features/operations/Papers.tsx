import { accountTable, demoUrl, pathFor, title } from '../../domain/navigation'
import {
  Badge,
  Button,
  Card,
  DataTable,
  Dropdown,
  Form,
  Grid,
  InfoGrid,
  Input,
  LinkButton,
  Modal,
  PageHeader,
  Select,
  Stack,
  StatCard,
  Table,
  Tabs,
  Alert,
  DateInput,
  AutoGrowTextarea,
  type Column,
} from '@defter/ui'
import { useState } from 'react'
import DemoLink from '../../app/DemoLink'
import { useDateDraft } from '../../app/useDateDraft'
import { useDemo, useListTab, useTableView } from '../../app/Demo'
import { paperReports } from '../../domain/modules.json'
import * as paper from '../../domain/papers'
import { amountSum, norm, today, uid, validDate } from '../../domain/values'
import type { Fields, PaperEvent, Row } from '../../domain/types'

const t = 'papers'
const reportItems = Object.entries(paperReports).map(([k, label]) => ({ label, href: demoUrl(k) }))
const summary = [
  ['Portföyde', 'held'],
  ['Bankada tahsilde', 'bank'],
  ['Ödeme bekliyor', 'sent'],
  ['Vadesi geçen', 'late'],
]
const steps = (x: Row) => (paper.actions as Record<string, string[]>)[x.status || ''] || []
function Status({ x }: { x: Row }) {
  const tone =
    x.status === 'paid'
      ? 'success'
      : x.status === 'bounced'
        ? 'danger'
        : x.status === 'endorsed'
          ? 'purple'
          : paper.open(x)
            ? 'info'
            : 'neutral'
  return <Badge tone={tone}>{paper.status(x)}</Badge>
}
function List() {
  const { rows, label, money, fmt } = useDemo()
  const [tab, setTab] = useListTab(t)
  const saved = useTableView(t, tab)
  const all = rows(t)
  const data = all
    .filter((x) => tab === 'all' || x.direction === tab || (tab === 'endorsed' && x.status === tab))
    .sort((a, b) => String(a.due).localeCompare(String(b.due)))
  const now = today()
  const late = (x: Row) => paper.open(x) && x.due! < now
  const match = (x: Row, state: string) => (state === 'late' ? late(x) : x.status === state)
  const who = (x: Row) => label('cariler', x.party)
  const recipient = (x: Row) => (x.status === 'endorsed' ? label('cariler', paper.last(x).party) : '')
  const columns: Column<Row>[] = [
    {
      label: 'Tür',
      get: (x) => x.kind,
      render: (x) => (
        <>
          {x.kind}
          <small>{paper.dir(x)}</small>
        </>
      ),
      exportValue: (x) => paper.dir(x) + ' ' + x.kind,
    },
    { label: 'Belge no', link: true, get: (x) => x.ref },
    {
      label: 'Cari',
      get: who,
      render: (x) => (
        <>
          {who(x)}
          {recipient(x) && <small>→ {recipient(x)}</small>}
        </>
      ),
    },
    { label: 'Keşideci', get: (x) => x.issuer },
    { label: 'Banka', get: (x) => x.bankName },
    {
      label: 'Vade tarihi',
      get: (x) => x.due,
      render: (x) => (
        <>
          {fmt(x.due)}
          {late(x) && <small className="red">Vadesi geçti</small>}
        </>
      ),
    },
    {
      label: 'Tutar',
      get: (x) => x.amount,
      numeric: true,
      render: (x) => money(x.amount),
      summary: (list) => money(amountSum(list, (x) => x.amount)),
    },
    { label: 'Durum', get: (x) => paper.status(x), render: (x) => <Status x={x} /> },
  ]
  return (
    <DataTable
      key={tab}
      {...saved}
      rows={data}
      columns={columns}
      rowKey={(x) => x.id}
      rowHref={(x) => demoUrl(pathFor(t, x.id))}
      date={(x) => x.due}
      dateLabel="Vade tarihi"
      dateLabels={['Vade başlangıcı', 'Vade bitişi']}
      label={title(t)}
      search={(x) =>
        [
          paper.dir(x),
          recipient(x),
          x.description,
          fmt(x.due),
          x.branchName,
          late(x) ? 'Vadesi geçti' : '',
        ].join(' ')
      }
      filters={[
        {
          key: 'kind',
          label: 'Belge türü',
          options: [['', 'Tüm türler'], 'Çek', 'Senet'],
          match: (x, v) => x.kind === v,
        },
        {
          key: 'status',
          label: 'Durum',
          options: [
            ['', 'Tüm durumlar'],
            ...Object.entries(paper.names).map(
              ([k, n]) =>
                [
                  k,
                  k === 'paid'
                    ? 'Tahsil edildi / Ödendi'
                    : k === 'bounced'
                      ? 'Karşılıksız / Ödenmedi'
                      : n,
                ] as const,
            ),
            ['late', 'Vadesi geçen'],
          ],
          match,
        },
      ]}
      header={() => (
        <PageHeader
          title={title(t)}
          actions={
            <>
              <Dropdown label="Raporlar" icon="chart-column" items={reportItems} />
              <LinkButton href="/papers/out" icon="plus">
                Yeni verilen
              </LinkButton>
              <LinkButton href="/papers/new" icon="plus" variant="primary">
                Yeni alınan
              </LinkButton>
            </>
          }
        />
      )}
      above={(filtered) => (
        <>
          <Grid variant="stats">
            {summary.map(([text, state]) => (
              <StatCard
                key={state}
                label={text}
                value={money(
                  amountSum(
                    filtered.filter((x) => match(x, state)),
                    (x) => x.amount,
                  ),
                )}
              />
            ))}
          </Grid>
          <div className="bordered-tabs">
            <Tabs
              label="Belgeler"
              value={tab}
              onChange={setTab}
              items={[
                { value: 'all', label: 'Tümü' },
                { value: 'in', label: 'Alınanlar' },
                { value: 'out', label: 'Verilenler' },
                { value: 'endorsed', label: 'Ciro Edilenler' },
              ]}
            />
          </div>
        </>
      )}
    />
  )
}

type FormProps = { x: Row; close: () => void }
function Edit({ x, close }: FormProps) {
  const { rows, locked, change, toast } = useDemo()
  const [error, setError] = useState('')
  const due = useDateDraft(x.due)
  const check = x.kind === 'Çek'
  return (
    <Modal
      title="Belgeyi düzenle"
      open
      onClose={close}
      footer={
        <>
          <Button onClick={close}>İptal</Button>
          <Button type="submit" form="edit-paper" variant="primary">
            Güncelle
          </Button>
        </>
      }
    >
      <Form
        id="edit-paper"
        onChange={() => setError('')}
        onSubmit={(e) => {
          e.preventDefault()
          if (locked(t, x)) return setError('Bu dönem kilitli.')
          const fields = Object.fromEntries(
            Array.from(new FormData(e.currentTarget), ([k, v]) => [k, String(v).trim()]),
          ) as Fields
          fields.due = due.iso
          if (
            !fields.ref ||
            !fields.issuer ||
            (check && !fields.bankName) ||
            !validDate(fields.due) ||
            fields.due < x.date! ||
            rows(t).some((r) => r.id !== x.id && norm(r.ref) === norm(fields.ref))
          )
            return setError('Belge no, vade ve zorunlu alanları kontrol edin.')
          change(
            (c) => {
              Object.assign(
                c.tables.papers.find((r) => r.id === x.id)!,
                fields,
              )
            },
            fields.ref + ' · Belge düzenlendi',
            pathFor(t, x.id),
          )
          close()
          toast('Belge güncellendi.')
        }}
      >
        <Grid variant="fields">
          <Input name="ref" label="Belge no" fieldWidth="small" defaultValue={x.ref} required />
          <DateInput
            name="due"
            label="Vade tarihi"
            fieldWidth="small"
            {...due.input}
            min={x.date}
            required
          />
          <Input name="issuer" label="Keşideci" defaultValue={x.issuer} required />
          {check && (
            <>
              <Input name="bankName" label="Banka" defaultValue={x.bankName} required />
              <Input name="branchName" label="Şube" defaultValue={String(x.branchName || '')} />
              <Input
                name="accountNumber"
                label="Hesap numarası"
                fieldWidth="small"
                defaultValue={String(x.accountNumber || '')}
              />
            </>
          )}
          <Input name="issuePlace" label="Keşide yeri" defaultValue={String(x.issuePlace || '')} />
          <AutoGrowTextarea full name="description" label="Açıklama" defaultValue={x.description} />
          <AutoGrowTextarea full label="İç not" name="internalNote" defaultValue={x.internalNote} />
        </Grid>
        {error && <Alert tone="danger">{error}</Alert>}
      </Form>
      <p className="hint">Tutarı veya cariyi değiştirmek için belgeyi iptal edip yenisini oluşturun.</p>
    </Modal>
  )
}

function Transition({ x, next, close }: FormProps & { next: string }) {
  const { change, get, company, money, choices, label, toast, nextRef } = useDemo()
  const prev: PaperEvent = paper.last(x)
  const dateDraft = useDateDraft(prev.date > today() ? prev.date : today())
  const [error, setError] = useState('')
  const endorsed = prev.status === 'endorsed'
  const cash = next === 'paid' && !endorsed
  const needsAccount = cash || next === 'bank'
  const text = paper.caption(x, next)
  const reversals: [string, Row][] = []
  if (endorsed && next !== 'paid') reversals.push(['payments', get('payments', prev.link)!])
  if (['bounced', 'returned', 'cancelled'].includes(next)) {
    const key = paper.firstTable(x)
    reversals.push([key, get(key, x.events![0].link)!])
  }
  const options = choices(accountTable, 'Hesap seçin…', (b) => next !== 'bank' || b.type === 'Banka')
  function save(fields: Fields) {
    const { bank, note } = fields
    const date = dateDraft.iso
    if (!validDate(date) || date < prev.date) return setError('İşlem tarihi son hareketten önce olamaz.')
    if (company.settings.lock && date <= company.settings.lock) return setError('Bu dönem kilitli.')
    if (needsAccount && !options.some(([k]) => k && k === bank))
      return setError('Geçerli bir hesap seçin.')
    if (!steps(x).includes(next)) return setError('Belgenin durumu değişmiş.')
    change(
      (c) => {
        const info: Partial<PaperEvent> = { note: note.trim(), reversals: [] }
        if (bank) info.bank = bank
        for (const [key, tx] of reversals) {
          const rev: Row = {
            id: uid(),
            ref: nextRef(key),
            date,
            party: tx.party,
            invoice: tx.invoice || '',
            project: tx.project || '',
            paperIds: [x.id],
            paperAccount: tx.paperAccount,
            method: 'Ters kayıt',
            amount: -x.amount!,
            bank: '',
            description: [x.ref, text, tx.ref].join(' · '),
            sourceTable: key,
            source: tx.id,
          }
          c.tables[key].unshift(rev)
          info.reversals!.push({ t: key, id: rev.id })
        }
        paper.event(
          c.tables.papers.find((d) => d.id === x.id),
          next,
          date,
          info,
        )
      },
      x.ref + ' · ' + text,
      pathFor(t, x.id),
    )
    close()
    toast('Belge hareketi kaydedildi.')
  }
  return (
    <Modal
      open
      title={text + ' · ' + x.ref}
      onClose={close}
      footer={
        <>
          <Button onClick={close}>İptal</Button>
          <Button type="submit" form="paper-step" variant={reversals.length ? 'danger' : 'primary'}>
            {text}
          </Button>
        </>
      }
    >
      <p>
        <strong>
          {paper.status(x)} → {paper.status(x, next)}
        </strong>{' '}
        · {money(x.amount)}
      </p>
      {reversals.length ? (
        reversals.map(([key, tx]) => (
          <p key={key}>
            {label('cariler', tx.party)} · {key === 'receipts' ? 'Alacağımız' : 'Borcumuz'}{' '}
            {money(x.amount)} artacak.
            {tx.invoice && ' Bağlı faturanın açık tutarı güncellenecek.'}
          </p>
        ))
      ) : (
        <p>
          {cash
            ? 'Seçilen hesaba ' +
              money(x.amount) +
              (x.direction === 'in' ? ' giriş' : ' çıkış') +
              ' kaydedilecek. Cari bakiyesi aynı kalacak.'
            : endorsed
              ? 'Ödemeyi üçüncü taraf yaptı. Kendi banka ve cari bakiyelerimiz değişmeyecek.'
              : 'Kasa, banka ve cari bakiyesi değişmeyecek.'}
        </p>
      )}
      <Form
        layout="fields"
        id="paper-step"
        onChange={() => setError('')}
        onSubmit={(e) => {
          e.preventDefault()
          save(Object.fromEntries(new FormData(e.currentTarget)) as Fields)
        }}
      >
        <DateInput
          label="İşlem tarihi"
          fieldWidth="small"
          {...dateDraft.input}
          name="date"
          required
          min={prev.date}
        />
        {needsAccount && (
          <Select
            name="bank"
            label={next === 'bank' ? 'Tahsil bankası' : 'Hesap'}
            required
            options={options}
            defaultValue={prev.bank}
          />
        )}
        <AutoGrowTextarea full name="note" label="Not" />
      </Form>
      {error && <Alert tone="danger">{error}</Alert>}
    </Modal>
  )
}

function Detail({ x }: { x: Row }) {
  const { label, fmt, money, go, route, locked, toast } = useDemo()
  const [dialog, setDialog] = useState(route.action === 'edit' ? 'edit' : '')
  const link = (key: string, id: string) => (
    <DemoLink key={id} path={pathFor(key, id)}>
      {label(key, id) || 'İşlem'}
    </DemoLink>
  )
  const events = (x.events || []).map((e, i) => {
    const before = x.events?.[i - 1]
    const text = !i
      ? x.direction === 'in'
        ? 'Portföye alındı'
        : 'Verildi'
      : e.status === 'held'
        ? before?.status === 'endorsed'
          ? 'Ciro geri alındı'
          : 'Bankadan geri alındı'
        : e.status === 'paid' && before?.status === 'endorsed'
          ? 'Ciro kapandı · Ödendi'
          : paper.status(x, e.status)
    return [
      fmt(e.date),
      text,
      e.bank ? label(accountTable, e.bank) : e.party ? label('cariler', e.party) : '—',
      e.link ? (
        link(i ? 'payments' : paper.firstTable(x), e.link)
      ) : e.reversals?.length ? (
        <Stack variant="actions">{e.reversals.map((r) => link(r.t, r.id))}</Stack>
      ) : (
        '—'
      ),
      e.note,
    ]
  })
  const close = () => setDialog('')
  const [primary, ...others] = steps(x)
  const secondary = others.filter((step) => step !== 'endorsed')
  return (
    <>
      <PageHeader
        title={x.ref}
        actions={
          <>
            {primary && (
              <Button variant="primary" onClick={() => setDialog(primary)}>
                {paper.caption(x, primary)}
              </Button>
            )}
            {others.includes('endorsed') && (
              <Button onClick={() => go('papers/out', { paperMode: 'endorse', ciroId: x.id })}>
                {paper.caption(x, 'endorsed')}
              </Button>
            )}
            <Button
              icon="pencil"
              onClick={() => (locked(t, x) ? toast('Bu dönem kilitli.') : setDialog('edit'))}
            >
              Düzenle
            </Button>
            {!!secondary.length && (
              <Dropdown
                label="Diğer işlemler"
                items={secondary.map((step) => ({
                  label: paper.caption(x, step),
                  action: () => setDialog(step),
                  danger: ['bounced', 'returned', 'cancelled'].includes(step),
                }))}
              />
            )}
          </>
        }
      />
      <Card title={paper.dir(x) + ' ' + x.kind} extra={<Status x={x} />}>
        <InfoGrid
          items={[
            ['Cari', link('cariler', x.party!)],
            ['Keşideci', x.issuer],
            ['Banka', x.bankName],
            ['Şube', String(x.branchName || '')],
            ['Hesap no', String(x.accountNumber || '')],
            ['Keşide yeri', String(x.issuePlace || '')],
            ['Kayıt tarihi', fmt(x.date)],
            ['Vade tarihi', fmt(x.due)],
            ['Tutar', money(x.amount)],
            ['Açıklama', x.description],
          ]}
        />
      </Card>
      <Card title="Hareket geçmişi" padded={false}>
        <Table
          label="Hareket geçmişi"
          headers={['Tarih', 'Hareket', 'Cari / Hesap', 'Bağlı işlem', 'Not']}
          rows={events}
        />
      </Card>
      {x.internalNote && <p className="no-print">İç not · {x.internalNote}</p>}
      <LinkButton href="/papers" icon="arrow-left">
        Çek ve Senetler
      </LinkButton>
      {dialog === 'edit' ? (
        <Edit x={x} close={close} />
      ) : (
        dialog && <Transition x={x} next={dialog} close={close} />
      )}
    </>
  )
}
export default function Papers({ record }: { record?: Row }) {
  return record ? <Detail x={record} /> : <List />
}
