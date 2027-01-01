import { renderToString } from 'react-dom/server'
import { it, expect } from 'vitest'
import {
  Button,
  DefterProvider,
  Modal,
  PeriodPicker,
  Combobox,
  DateRange,
  useDisplayMode,
  useDefter,
} from '../src'
import { Brand } from '../src/shell'
import { datePeriodRange } from '../src/datePeriods'

it('sunucuda yerel sağlayıcı, mesajlar ve açık katman tarayıcı gerektirmez', () => {
  function Probe() {
    const { mode } = useDisplayMode()
    const { locale, t } = useDefter()
    return <Button>{mode + ' ' + locale + ' ' + t('common.save', 'Kaydet')}</Button>
  }
  const html = renderToString(
    <DefterProvider density="wide" locale="en-US" defaults={{ Button: { size: 'small' } }}>
      <Probe />
      <DefterProvider messages={{ 'common.save': 'Record' }}>
        <Probe />
      </DefterProvider>
      <Modal open title="Pencere" onClose={() => {}}>
        İçerik
      </Modal>
    </DefterProvider>,
  )
  expect(html).toContain('wide en-US Save')
  expect(html).toContain('wide en-US Record')
  expect(html).toContain('btn default small')
  expect(html).not.toContain('<dialog')
  expect(renderToString(<Probe />)).toContain('classic tr-TR Kaydet')
})
it('özel dönem geçersiz, tekrarlı veya ters aralıklı olamaz', () => {
  const item = { id: '2024-Q1', label: 'Özel', from: '2024-02-01', to: '2024-02-29' }
  for (const period of [
    item,
    { ...item, id: 'x', to: '2024-02-30' },
    { ...item, id: 'x', to: '2023-01-01' },
  ]) {
    expect(() =>
      renderToString(<PeriodPicker value="" year={2024} periods={[period]} onChange={() => {}} />),
    ).toThrow(RangeError)
  }
  expect(datePeriodRange('quarter', '2024-12-31')).toEqual({ from: '2024-10-01', to: '2024-12-31' })
  expect(datePeriodRange('year', '2025-01-01')).toEqual({ from: '2025-01-01', to: '2025-12-31' })
})
it('tek uçlu tarih aralığı ve logo verilmediğinde bağımsız metin markası', () => {
  const html = renderToString(
    <DateRange value={{ from: '', to: '' }} required={{ to: true }} onChange={() => {}} />,
  )
  expect(html.match(/ required=""/g)).toHaveLength(1)
  expect(renderToString(<Brand name="Marka" />)).not.toContain('<img')
  expect(renderToString(<Brand name="Marka" alt="Amblem" logo="/custom.svg" />)).toContain(
    'alt="Amblem"',
  )
})
it('kapalı seçim listesi seçenekleri sunucuda oluşturmaz', () => {
  const html = renderToString(
    <Combobox
      value="9"
      options={Array.from({ length: 10000 }, (_, i) => [String(i), 'Hesap ' + i] as const)}
      label="Hesap"
      onChange={() => {}}
    />,
  )
  expect(html).toContain('Hesap 9')
  expect(html).not.toContain('role="option"')
})
