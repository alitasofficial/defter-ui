import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { DefterProvider, EditableRows, Input, MoneyInput, type EditableRowColumn } from '@defter/ui'
import { parseTsv, pasteRows } from '../src/components/editablePaste.js'

describe('Excel / TSV', () => {
  it('boş hücreleri, satır sonu ayrımını ve yerel sayı taslağını korur', () => {
    expect(parseTsv('\t1.234,50\t\r\n  A  \t12,\t0\r\n')).toEqual([
      ['', '1.234,50', ''],
      ['  A  ', '12,', '0'],
    ])
    expect(parseTsv('a\n\nb\n\n')).toEqual([['a'], [''], ['b'], ['']])
    expect(parseTsv('a\rb\r')).toEqual([['a'], ['b']])
    expect(parseTsv('\t')).toEqual([['', '']])
  })

  it('Excel tırnaklarını açar, içerideki ayraçlara ve metindeki tırnağa dokunmaz', () => {
    expect(parseTsv('"a\t""b""\r\nc"\t=""\n12" parça\t""')).toEqual([
      ['a\t"b"\r\nc', '=""'],
      ['12" parça', ''],
    ])
  })

  it.each(['a\tb\nc', 'a\nb\tc', 'a\tb\n\nc\td', '"a\tb', '"a"x\tb'])(
    'düzensiz veya bozuk aralığı kesmez: %j',
    (text) => expect(parseTsv(text)).toBe('format'),
  )

  it('tek bir sınırı bile aşan yapıştırmayı bölmeden reddeder', () => {
    expect(parseTsv('x\n'.repeat(1_000))).toHaveLength(1_000)
    expect(parseTsv('x\n'.repeat(1_001))).toBe('limit')
    expect(parseTsv('\t'.repeat(9_999))).toEqual([Array(10_000).fill('')])
    expect(parseTsv('\t'.repeat(10_000))).toBe('limit')
    expect(Array.isArray(parseTsv('x'.repeat(1_000_000)))).toBe(true)
    expect(parseTsv('x'.repeat(1_000_001))).toBe('limit')
  })
})

type Line = { id: number; code: string; amount: string }
const columns: EditableRowColumn<Line>[] = [
  { key: 'code', paste: (row, code) => ({ ...row, code }) },
  {
    key: 'amount',
    paste: (row, amount) => (amount === '!' ? null : { ...row, amount }),
    error: (row) => (row.amount === '12,' ? 'Tutarı tamamlayın.' : undefined),
  },
]

function plan() {
  let id = 2
  return {
    rows: [
      Object.freeze({ id: 0, code: 'a', amount: '0' }),
      Object.freeze({ id: 1, code: 'b', amount: '12,' }),
    ],
    rowKey: (row: Line) => row.id,
    createRow: vi.fn(() => ({ id: id++, code: '', amount: '1' })),
    columns,
    index: 1,
    column: 'amount',
    maxRows: 4,
    canWrite: () => true,
  }
}

describe('Tek satır kümesi', () => {
  it('seçili hücreden başlar, etkilenmeyen alanı ve satır kimliğini korur', () => {
    const props = plan()
    const next = pasteRows(props, '1.234,50\n\n12,\n')
    expect(next).toEqual([
      props.rows[0],
      { id: 1, code: 'b', amount: '1.234,50' },
      { id: 2, code: '', amount: '' },
      { id: 3, code: '', amount: '12,' },
    ])
    if (Array.isArray(next)) expect(next[0]).toBe(props.rows[0])
    expect(props.createRow).toHaveBeenCalledTimes(2)
    expect(props.rows[1].amount).toBe('12,')
  })

  it('sınır ve kilit denetimlerini yeni anahtar üretmeden yapar', () => {
    const props = plan()
    expect(pasteRows(props, '1\t2')).toBe('range')
    expect(pasteRows(props, '1\n2\n3\n4')).toBe('range')
    expect(pasteRows({ ...props, canWrite: () => false }, '1\n2')).toBe('locked')
    expect(pasteRows({ ...props, column: 'yok' }, '1\n2')).toBe('range')
    expect(pasteRows({ ...props, columns: [...columns, ...columns] }, '1\n2')).toBe('range')
    expect(pasteRows({ ...props, columns: [{ key: 'amount' }] }, '1\n2')).toBe('locked')
    expect(props.createRow).not.toHaveBeenCalled()
  })

  it('son hücrenin reddi, dönüştürme hatası veya tekrarlı kimlikte eski satırları değiştirmez', () => {
    const props = plan()
    expect(pasteRows(props, '2\n3\n!')).toBe('invalid')
    expect(pasteRows({ ...props, createRow: () => props.rows[1] }, '2\n3')).toBe('identity')
    expect(
      pasteRows(
        {
          ...props,
          createRow: () => {
            throw new Error('ayrıntı')
          },
        },
        '2\n3',
      ),
    ).toBe('invalid')
    expect(
      pasteRows({ ...props, columns: [{ key: 'amount', paste: (row) => ({ ...row, id: 4 }) }] }, '2\n3'),
    ).toBe('identity')
    expect(props.rows.map((row) => row.amount)).toEqual(['0', '12,'])
  })
})

it('SSR: sağlayıcı metni ve sıra yer tutucusunu korur, özel düğme adı önceliklidir', () => {
  const { rows, rowKey, createRow } = plan()
  const html = renderToStaticMarkup(
    <DefterProvider
      locale="en-US"
      messages={{ 'rows.row': 'Line {n}', 'rows.delete': 'Remove line {n}' }}
    >
      <EditableRows
        label="Items"
        rows={rows}
        rowKey={rowKey}
        createRow={createRow}
        onChange={() => {}}
        addLabel="New item"
        renderRow={(row) => <Input label="Code" defaultValue={row.code} />}
      />
    </DefterProvider>,
  )
  expect(html).toContain('aria-label="Items · Line 2"')
  expect(html).toContain('aria-label="Items · Remove line 2"')
  expect(html).toContain('New item')
})

it('SSR: hatayı gerçek girişe bağlar; birim, dış açıklama ve kilitleri korur', () => {
  const { rows, rowKey, createRow } = plan()
  const html = renderToStaticMarkup(
    <EditableRows
      label="Kalemler"
      rows={rows}
      rowKey={rowKey}
      createRow={createRow}
      columns={columns}
      maxRows={2}
      canRemoveRow={(row) => row.id !== 0}
      onChange={() => {}}
      renderRow={(row, { cell, update }) => (
        <>
          <Input label="Kod" {...cell('code')} defaultValue={row.code} />
          <MoneyInput
            id={'amount-' + row.id}
            {...cell('amount')}
            aria-describedby="help"
            label="Tutar"
            value={row.amount}
            onChange={(amount) => update({ ...row, amount })}
          />
        </>
      )}
    />,
  )
  expect(html).toMatch(
    /<input[^>]+aria-describedby="amount-1-unit help amount-1-message"[^>]+aria-invalid="true"/,
  )
  expect(html).toContain('id="amount-1-message" class="field-error" role="alert">Tutarı tamamlayın.')
  expect(html).toMatch(/<button[^>]+disabled=""[^>]+aria-label="Kalemler · 1. satırı sil"/)
  expect(html.match(/disabled=""/g)).toHaveLength(2)
  expect(createRow).not.toHaveBeenCalled()
})
