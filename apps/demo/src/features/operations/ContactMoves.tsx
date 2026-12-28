import { demoUrl, pathFor } from '../../domain/navigation'
import {
  Alert,
  AutoGrowTextarea,
  DateInput,
  DecimalInput,
  MoneyInput,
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
import { useDateDraft } from '../../app/useDateDraft'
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
    returnTo,
    markDirty,
    validate,
  } = useDemo()
  const source = x?.party || get('cariler', query.get('party') || '')?.id || ''
  const [party, setParty] = useState(source)
  const [toParty, setToParty] = useState(x?.toParty || '')
  const { iso: date, input: dateInput } = useDateDraft(x?.date || today())
  const [error, setError] = useState('')
  const [type, setType] = useState(
    x?.balanceType ||
      (action === 'virman' ? (books.party(source, date) < 0 ? 'credit' : 'debit') : 'offset'),
  )
  const [value, setValue] = useState(inputNumber(x?.foreignAmount ?? x?.amount))
  const currency = fx.code(party),
    targetCurrency = fx.code(toParty)
  // Revisiting a currency must not replace an explicitly entered rate with the daily rate.
  const [manualRates, setManualRates] = useState<Record<string, string>>(() => {
    const rates: Record<string, string> = {}
    if (x?.rate) rates[currency] = inputNumber(x.rate)
    if (x?.targetRate) rates[targetCurrency] = inputNumber(x.targetRate)
    return rates
  })
  const first = manualRates[currency] ?? inputNumber(fx.rate(currency, date))
  const second = manualRates[targetCurrency] ?? inputNumber(fx.rate(targetCurrency, date))
  const rate = currency === 'TRY' ? 1 : decimal(first, 6)
  const targetRate =
    currency === targetCurrency ? rate : targetCurrency === 'TRY' ? 1 : decimal(second, 6)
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
  const back = returnTo || '/' + (x ? pathFor(t, x.id) : source ? pathFor('cariler', source) : t)
  const limit = moves.available(r)
  const [fromLabel, toLabel] = roles(offset)
  function select(a: string, b: string) {
    markDirty()
    setError('')
    if (!offset && a && a !== party) setType(moves.before(a, date, x?.id) < 0 ? 'credit' : 'debit')
    setParty(a)
    setToParty(b)
  }
  const hint = offset
    ? 'İlk cari ikinci cariye sizin adınıza ödeme yapar.'
    : type === 'debit'
      ? 'Kaynak cariden alacağınız hedef cariye geçer.'
      : 'Kaynak cariye borcunuz hedef cariye geçer.'
  const warning =
    party && party === toParty
      ? 'İki farklı cari seçin.'
      : !(rate > 0 && targetRate > 0)
        ? 'Geçerli bir kur girin.'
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
        onChange={() => {
          markDirty()
          setError('')
        }}
        onSubmit={(e) => {
          e.preventDefault()
          const fields = new FormData(e.currentTarget)
          const record = {
            ...r,
            ref: String(fields.get('ref')).trim(),
            description: String(fields.get('description')).trim(),
            internalNote: String(fields.get('internalNote')).trim(),
          }
          const problem = validate(t, record)
          if (problem) return setError(problem)
          commit(t, record)
        }}
      >
        <Card title="İşlem bilgileri">
          <Grid variant="wrap">
            <DateInput {...dateInput} label="Tarih" fieldWidth="small" name="date" required />
            <Input
              label="Referans"
              fieldWidth="small"
              name="ref"
              maxLength={64}
              defaultValue={x?.ref || moves.next(type)}
              required
            />
          </Grid>
          <Grid variant="wrap" className="mt">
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
            <MoneyInput
              currency={currency}
              min={0.01}
              max={1e12}
              label={'Tutar (' + currency + ')'}
              fieldWidth="small"
              value={value}
              onChange={setValue}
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
                <DecimalInput
                  label="Kaynak kuru"
                  fieldWidth="small"
                  precision={6}
                  min={0.000001}
                  max={1e12}
                  value={first}
                  onChange={(text) => setManualRates({ ...manualRates, [currency]: text })}
                  required
                />
              )}
              {targetCurrency !== 'TRY' && targetCurrency !== currency && (
                <DecimalInput
                  label="Hedef kuru"
                  fieldWidth="small"
                  precision={6}
                  min={0.000001}
                  max={1e12}
                  value={second}
                  onChange={(text) => setManualRates({ ...manualRates, [targetCurrency]: text })}
                  required
                />
              )}
              {amount > 0 && targetRate > 0 && (
                <strong>
                  {money(amount)} · Hedef {fx.show(targetAmount, targetCurrency)}
                </strong>
              )}
            </Stack>
          )}
          <Stack variant="between" className="mt">
            <p className="hint">{hint}</p>
            {limit > 0 && rate > 0 && (
              <Button
                variant="ghost"
                onClick={() => {
                  markDirty()
                  setError('')
                  setValue(inputNumber(Math.floor(limit / rate + 0.000001) / 100))
                }}
              >
                {offset ? 'Karşılıklı tutarı kullan' : 'Tamamını aktar'} · {money(limit / 100)}
              </Button>
            )}
          </Stack>
          <Grid variant="wrap" className="mt">
            <AutoGrowTextarea
              fieldWidth="medium"
              label="Açıklama"
              name="description"
              defaultValue={x?.description}
              maxLength={500}
            />
            <AutoGrowTextarea
              fieldWidth="medium"
              label="İç not"
              name="internalNote"
              defaultValue={x?.internalNote}
              maxLength={500}
            />
          </Grid>
        </Card>
        <BalancePreview row={r} />
        {error ? (
          <Alert tone="danger">{error}</Alert>
        ) : (
          warning && <Alert tone="warning">{warning}</Alert>
        )}
        <Stack variant="actions" className="mt">
          <Button variant="primary" type="submit" icon="check">
            {x ? 'Güncelle' : 'Oluştur'}
          </Button>
          <LinkButton href={back} variant="ghost">
            İptal
          </LinkButton>
          <span className="muted">Kasa, banka ve fatura bakiyeleri değişmez.</span>
        </Stack>
      </Form>
    </>
  )
}
