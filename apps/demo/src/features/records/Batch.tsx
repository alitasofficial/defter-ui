import { Alert, Button, Form, Input, Modal, Select, Stack, Textarea } from '@defter/ui'
import { useState } from 'react'
import { useDemo } from '../../app/Demo'
import { itemTable, title } from '../../domain/navigation'
import { download } from '@defter/ui/utils'
import { decimal, norm, uid } from '../../domain/values'
import type { Fields, Row } from '../../domain/types'
import { fNames } from '../../domain/modules.json'

function splitLine(line: string) {
  const delimiter = line.includes('\t') ? '\t' : ';'
  const cells = ['']
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cells[cells.length - 1] += '"'
        i++
      } else quoted = !quoted
    } else if (!quoted && ch === delimiter) cells.push('')
    else cells[cells.length - 1] += ch
  }
  if (quoted) throw Error('Kapanmamış tırnak işareti.')
  return cells.map((s) => s.trim())
}

export function ImportCards({ table, close }: { table: string; close: () => void }) {
  const product = table === itemTable
  const { validate, rows, change, fx, toast, tableViews, company, go } = useDemo()
  const [data, setData] = useState('')
  const [error, setError] = useState('')
  const keys = product
    ? ['code', 'name', 'unit', 'price', 'cost', 'tax', 'group', 'kind']
    : ['code', 'name', 'alias', 'taxNumber', 'phone', 'email', 'group', 'currency', 'billing', 'note']
  const example = product
    ? 'KT-008;Kavak;m³;2400;1800;20;Kereste;Ürün'
    : 'C-008;Örnek Ltd.;Örnek;0000000000;05550000000;demo@example.com;Yapı;TRY;İstanbul;Test'
  const header = keys.map((k) => (fNames as Fields)[k]).join(';')
  function submit() {
    const batch: Row[] = []
    const codes = new Set(),
      names = new Set(rows(table).map((x) => norm(x.name))),
      taxes = new Set()
    let number = 0
    try {
      for (const line of data.replace(/^\uFEFF/, '').split(/\r?\n/)) {
        number++
        if (!line.trim()) continue
        const v = splitLine(line)
        if (number === 1 && norm(v[0]) === 'kod') continue
        const fields: Fields = Object.fromEntries(keys.map((k, i) => [k, v[i] || '']))
        const r: Row = { ...fields, id: uid(), opening: 0 }
        if (v.length > keys.length || !r.code || !r.name)
          throw Error('Sütun sayısı, kod veya ad geçersiz.')
        if (
          codes.has(norm(r.code)) ||
          (!product && (names.has(norm(r.name)) || (r.taxNumber && taxes.has(r.taxNumber))))
        )
          throw Error('Mükerrer kart.')
        if (product) {
          if (!['', 'urun', 'hizmet', 'product', 'service'].includes(norm(r.kind)))
            throw Error('Tür Ürün veya Hizmet olmalı.')
          r.unit ||= 'Adet'
          r.kind = ['hizmet', 'service'].includes(norm(r.kind)) ? 'service' : 'product'
          r.active = 'yes'
          for (const k of ['price', 'cost', 'tax']) {
            const n = decimal(fields[k] || (k === 'tax' ? '20' : '0'), 4)
            if (!Number.isFinite(n) || (k === 'tax' && n > 100)) throw Error('Fiyat veya KDV geçersiz.')
            r[k] = n
          }
        } else {
          r.currency = (r.currency || 'TRY').toUpperCase()
          if (!fx.codes.includes(r.currency)) throw Error('Para birimi TRY, USD, EUR veya GBP olmalı.')
          r.openingRate = fx.rate(r.currency)
        }
        const problem = validate(table, r)
        if (problem) throw Error(problem)
        codes.add(norm(r.code))
        names.add(norm(r.name))
        taxes.add(r.taxNumber)
        batch.push(r)
      }
      if (!batch.length) throw Error('Geçerli satır yok.')
      change(
        (c) => {
          c.tables[table].unshift(...batch)
        },
        batch.length + ' kart içe aktarıldı',
        table,
      )
      tableViews.current.delete(company.id + '/' + table + '/')
      go(table)
      toast(batch.length + ' kart eklendi.')
    } catch (err) {
      setError('Satır ' + number + ' · ' + (err as Error).message + ' Hiçbir kayıt eklenmedi.')
    }
  }
  return (
    <Modal
      open
      onClose={close}
      title={'Toplu içe aktar · ' + title(table)}
      footer={
        <>
          <Button onClick={close}>Vazgeç</Button>
          <Button variant="primary" onClick={submit}>
            İçe aktar
          </Button>
        </>
      }
    >
      <Stack variant="vertical">
        <p>
          Noktalı virgül veya sekmeyle ayrılmış UTF-8 metni aşağıdaki sırayla girin. Kod ve ad
          zorunludur.
        </p>
        <code className="text-block">{header}</code>
        <div>
          <Button
            size="small"
            icon="download"
            onClick={() =>
              download(
                'Ornek-' + table + '.csv',
                '\uFEFF' + header + '\r\n' + example,
                'text/csv;charset=utf-8',
              )
            }
          >
            Örnek CSV indir
          </Button>
        </div>
        <Input
          type="file"
          label="Dosya"
          accept=".csv,.txt,.tsv"
          onChange={async (e) => {
            const file = e.target.files?.[0]
            if (!file) return
            if (file.size > 4000000) return setError('Dosya en fazla 4 MB olabilir.')
            setData(await file.text())
            setError('')
          }}
        />
        <Textarea
          label="Satırlar"
          value={data}
          onChange={(e) => setData(e.target.value)}
          placeholder={example}
        />
        {error && <Alert tone="danger">{error}</Alert>}
      </Stack>
    </Modal>
  )
}

export function BulkEdit({ selected, close }: { selected: Row[]; close: () => void }) {
  const { change, toast } = useDemo()
  return (
    <Modal
      open
      onClose={close}
      title={'Toplu güncelle · ' + selected.length + ' ürün'}
      footer={
        <>
          <Button onClick={close}>Vazgeç</Button>
          <Button variant="primary" type="submit" form="bulk-edit">
            Uygula
          </Button>
        </>
      }
    >
      <p className="hint">Boş bıraktığınız alanlar korunur.</p>
      <Form
        layout="fields"
        id="bulk-edit"
        onSubmit={(e) => {
          e.preventDefault()
          const patch: Partial<Row> = {}
          for (const [k, v] of new FormData(e.currentTarget)) {
            const text = String(v).trim()
            if (text) patch[k] = ['price', 'cost', 'tax'].includes(k) ? Number(text) : text
          }
          if (!Object.keys(patch).length) return toast('Değiştirilecek alan seçin.')
          const ids = new Set(selected.map((r) => r.id))
          change(
            (c) => {
              for (const x of c.tables[itemTable]) if (ids.has(x.id)) Object.assign(x, patch)
            },
            ids.size + ' ürün güncellendi',
            itemTable,
          )
          close()
          toast(ids.size + ' ürün güncellendi.')
        }}
      >
        <Input name="group" label="Grup" />
        <Select
          name="active"
          label="Durum"
          options={[
            ['', 'Değiştirme'],
            ['yes', 'Aktif'],
            ['no', 'Pasif'],
          ]}
        />
        <Input name="price" type="number" step="any" min="0" label="Satış fiyatı" />
        <Input name="cost" type="number" step="any" min="0" label="Alış fiyatı" />
        <Input name="tax" type="number" step="any" min="0" max="100" label="KDV %" />
      </Form>
    </Modal>
  )
}
