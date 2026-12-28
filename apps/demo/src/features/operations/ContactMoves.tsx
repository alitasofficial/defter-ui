import { demoUrl, pathFor } from '../../domain/navigation'
import {
  Alert,
  Button,
  Card,
  Form,
  Grid,
  InfoGrid,
  Input,
  Link,
  LinkButton,
  PageHeader,
  Select,
  Stack,
} from '@defter/ui'
import { useState } from 'react'
import { useDemo } from '../../app/Demo'
import { decimal, inputNumber, rnd, today } from '../../domain/values'
import type { Row } from '../../domain/types'

const roles = (offset: boolean) =>
  offset ? ['Ödeyen cari', 'Ödemeyi alan cari'] : ['Kaynak cari', 'Hedef cari']
const t = 'contact-moves'

export function BalancePreview({ row: r, saved = false }: { row: Row; saved?: boolean }) {
  const { get, moves, books, fx, money, fmt } = useDemo()
  const labels = roles(r.balanceType === 'offset')
  const display = (n: number) =>
    n ? (n > 0 ? 'Alacağımız · ' : 'Borcumuz · ') + money(Math.abs(n) / 100) : 'Bakiye kapalı'
  return (
    <section aria-live="polite">
      <Stack variant="between" className="mb">
        <h2>{saved ? 'Cari bakiyeleri' : 'Bakiye önizlemesi'}</h2>
        <span className="muted">{r.date && fmt(r.date) + ' itibarıyla'}</span>
      </Stack>
      <Grid variant="columns">
        {books.legs(r).map(({ party: id, value }, i) => {
          const selected = get('cariler', id)
          const initial = moves.before(id, r.date, r.id)
          const after = initial + value
          const current = selected && saved ? Math.round(books.party(id) * 100) : 0
          const currency = i ? r.targetCurrency : r.currency
          const foreign = (i ? r.targetAmount : r.foreignAmount) || 0
          return (
            <Card
              key={i}
              title={labels[i]}
              extra={saved && <Link href={'/reports/contact-statement?party=' + id}>Ekstre →</Link>}
            >
              <h3 className="mb">
                {selected ? (
                  saved ? (
                    <Link href={demoUrl(pathFor('cariler', id))}>{selected.name}</Link>
                  ) : (
                    selected.name
                  )
                ) : (
                  'Cari seçin'
                )}
              </h3>
              <InfoGrid
                items={[
                  ['İşlem hariç', selected ? display(initial) : '—'],
                  [
                    'Hareket',
                    selected && r.amount
                      ? money(Math.abs(value) / 100) + (value > 0 ? ' borç' : ' alacak')
                      : '—',
                  ],
                  [saved ? 'Gün sonu' : 'İşlem sonrası', selected ? display(after) : '—'],
                  ['Güncel', saved && current !== after && display(current)],
                  [
                    'Döviz sonrası',
                    currency &&
                      currency !== 'TRY' &&
                      !!selected &&
                      fx.balanceText(
                        rnd(fx.native(id, r.date, r.id) + Math.sign(value) * foreign),
                        currency,
                      ),
                  ],
                ]}
              />
            </Card>
          )
        })}
      </Grid>
    </section>
  )
}

export default function ContactMoves({ record: x }: { record?: Row }) {
  const {
    route: { action, query },
    get,
    choices,
    books,
    fx,
    moves,
    money,
    commit,
  } = useDemo()
  const source = x?.party || get('cariler', query.get('party') || '')?.id || ''
  const [party, setParty] = useState(source)
  const [toParty, setToParty] = useState(x?.toParty || '')
  const [date, setDate] = useState(x?.date || today())
  const [type, setType] = useState(
    x?.balanceType ||
      (action === 'virman' ? (books.party(source, date) < 0 ? 'credit' : 'debit') : 'offset'),
  )
  const [value, setValue] = useState(inputNumber(x?.foreignAmount ?? x?.amount))
  const [first, setFirst] = useState(String(x?.rate ?? fx.rate(fx.code(party), date)))
  const [second, setSecond] = useState(String(x?.targetRate ?? fx.rate(fx.code(toParty), date)))
  const currency = fx.code(party),
    targetCurrency = fx.code(toParty)
  const rate = currency === 'TRY' ? 1 : Number(first)
  const targetRate = currency === targetCurrency ? rate : targetCurrency === 'TRY' ? 1 : Number(second)
  const foreignAmount = decimal(value),
    amount = rnd(foreignAmount * rate)
  const targetAmount = targetRate ? rnd(amount / targetRate) : 0
  const r: Row = {
    id: x?.id || '',
    balanceType: type,
    date,
    party,
    toParty,
    currency,
    targetCurrency,
    foreignAmount,
    amount,
    targetAmount,
    rate,
    targetRate,
  }
  const offset = type === 'offset'
  const subject = offset ? 'Mahsup' : 'Virman'
  const back = '/' + (x ? pathFor(t, x.id) : source ? pathFor('cariler', source) : t)
  const limit = moves.available(r)
  const [fromLabel, toLabel] = roles(offset)
  function rates(a: string, b: string, d: string) {
    setFirst(String(fx.rate(fx.code(a), d)))
    setSecond(String(fx.rate(fx.code(b), d)))
  }
  function select(a: string, b: string) {
    if (!offset && a && a !== party) setType(moves.before(a, date, x?.id) < 0 ? 'credit' : 'debit')
    setParty(a)
    setToParty(b)
    rates(a, b, date)
  }
  const hint = offset
    ? 'İlk cari ikinci cariye sizin adınıza ödeme yapar.'
    : type === 'debit'
      ? 'Kaynak cariden alacağınız hedef cariye geçer.'
      : 'Kaynak cariye borcunuz hedef cariye geçer.'
  const warning =
    party && party === toParty
      ? 'İki farklı cari seçin.'
      : value && !amount
        ? 'Pozitif bir tutar girin.'
        : !offset && party && !limit
          ? 'Bu yönde aktarılabilecek kaynak bakiyesi yok.'
          : party && Math.round(amount * 100) > limit
            ? offset
              ? toParty
                ? 'Tutar karşılıklı bakiyeyi aşıyor. Kaydetmeden önce yeni borç ve alacak yönlerini kontrol edin.'
                : ''
              : 'Tutar kaynak bakiyeyi aşıyor.'
            : ''
  return (
    <>
      <PageHeader
        title={x ? subject + ' düzenle' : 'Yeni ' + subject.toLocaleLowerCase('tr')}
        actions={
          <LinkButton href={back} icon="arrow-left">
            Geri
          </LinkButton>
        }
      />
      <Form
        onSubmit={(e) => {
          e.preventDefault()
          const fields = new FormData(e.currentTarget)
          commit(t, {
            ...r,
            ref: String(fields.get('ref')).trim(),
            description: String(fields.get('description')).trim(),
            internalNote: String(fields.get('internalNote')).trim(),
          })
        }}
      >
        <Card title="İşlem bilgileri">
          <Grid variant="wrap">
            <Input
              label="Tarih"
              fieldWidth="small"
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value)
                rates(party, toParty, e.target.value)
              }}
              required
            />
            <Input
              label="Referans"
              fieldWidth="small"
              name="ref"
              maxLength={64}
              defaultValue={x?.ref || moves.next(type)}
              required
            />
            {!offset && (
              <Select
                label="Aktarılacak bakiye"
                fieldWidth="small"
                options={[
                  ['debit', 'Borç · Alacağımız'],
                  ['credit', 'Alacak · Borcumuz'],
                ]}
                value={type}
                onChange={(e) => setType(e.target.value)}
                required
              />
            )}
            <Input
              label={'Tutar (' + currency + ')'}
              fieldWidth="small"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              inputMode="decimal"
              placeholder="0,00"
              maxLength={21}
              required
            />
          </Grid>
          <Grid variant="pair" className="mt">
            <Select
              label={fromLabel}
              value={party}
              onChange={(e) => select(e.target.value, toParty)}
              options={choices('cariler')}
              required
            />
            <Button
              icon="arrow-left-right"
              aria-label="Carileri değiştir"
              title="Carileri değiştir"
              onClick={() => select(toParty, party)}
            />
            <Select
              label={toLabel}
              value={toParty}
              onChange={(e) => select(party, e.target.value)}
              options={choices('cariler')}
              required
            />
          </Grid>
          {(currency !== 'TRY' || targetCurrency !== 'TRY') && (
            <Stack variant="filters" className="mt">
              {currency !== 'TRY' && (
                <Input
                  label="Kaynak kuru"
                  fieldWidth="small"
                  type="number"
                  min="0.000001"
                  step="any"
                  value={first}
                  onChange={(e) => setFirst(e.target.value)}
                  required
                />
              )}
              {targetCurrency !== 'TRY' && targetCurrency !== currency && (
                <Input
                  label="Hedef kuru"
                  fieldWidth="small"
                  type="number"
                  min="0.000001"
                  step="any"
                  value={second}
                  onChange={(e) => setSecond(e.target.value)}
                  required
                />
              )}
              <strong>
                {money(amount)} · Hedef {fx.show(targetAmount, targetCurrency)}
              </strong>
            </Stack>
          )}
          <Stack variant="between" className="mt">
            <p className="hint">{hint}</p>
            {limit > 0 && (
              <Button
                variant="ghost"
                onClick={() => setValue(inputNumber(Math.floor(limit / rate + 0.000001) / 100))}
              >
                {offset ? 'Karşılıklı tutarı kullan' : 'Tamamını aktar'} · {money(limit / 100)}
              </Button>
            )}
          </Stack>
          <Grid variant="fields" className="mt">
            <Input label="Açıklama" name="description" defaultValue={x?.description} maxLength={500} />
            <Input label="İç not" name="internalNote" defaultValue={x?.internalNote} maxLength={500} />
          </Grid>
        </Card>
        <BalancePreview row={r} />
        {warning && <Alert tone="warning">{warning}</Alert>}
        <Stack variant="actions" className="mt">
          <Button variant="primary" type="submit" icon="check">
            {x ? 'Güncelle' : subject + ' kaydet'}
          </Button>
          <LinkButton href={back}>Vazgeç</LinkButton>
          <span className="muted">Kasa, banka ve fatura bakiyeleri değişmez.</span>
        </Stack>
      </Form>
    </>
  )
}
