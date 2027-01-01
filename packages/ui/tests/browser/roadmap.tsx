import { StrictMode, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Button,
  Input,
  DefterProvider,
  useDefter,
  useDisplayMode,
  Modal,
  Drawer,
  Dropdown,
  FormDialog,
  ConfirmDialog,
  Popover,
  Tooltip,
  Combobox,
  PeriodPicker,
  DateRange,
  DateRangePicker,
  Tabs,
  Stack,
  Table,
  Toast,
  useToastQueue,
} from '../../src/index.js'
import '../../src/styles/index.css'

const entries = Array.from({ length: 10000 }, (_, i) => [String(i), 'Hesap ' + i] as const)
function Layers() {
  const [opened, show] = useState('')
  const close = () => show('')
  const [ask, setAsk] = useState(false)
  const { density } = useDefter()
  const { setMode } = useDisplayMode()
  const trigger = useRef<HTMLButtonElement>(null)
  return (
    <Stack>
      <Button onClick={() => setMode(density === 'wide' ? 'classic' : 'wide')}>
        Yoğunluk {density}
      </Button>
      <div id="edge">
        <Popover target={<Button ref={trigger}>Bilgi</Button>} label="Bilgi kutusu">
          {(hide) => (
            <>
              <Tooltip label="Bu alan düzenlenebilir" openDelay={0}>
                <Button aria-describedby="other">İpucu</Button>
              </Tooltip>
              <span id="other">Alan bilgisi</span>
              <Button onClick={hide}>Bitti</Button>
            </>
          )}
        </Popover>
      </div>
      <Dropdown label="Menü" items={[{ label: 'Seçenek' }]} />
      <Button onClick={() => show('modal')}>Aç</Button>
      <Modal open={opened === 'modal'} title="Hesap" onClose={close}>
        <Input label="Not" />
        <Button onClick={() => setAsk(true)}>Kontrol</Button>
        <ConfirmDialog
          open={ask}
          title="Emin misiniz?"
          onConfirm={() => setAsk(false)}
          onClose={() => setAsk(false)}
        >
          Onay
        </ConfirmDialog>
      </Modal>
      <Button onClick={() => show('form')}>Form aç</Button>
      <FormDialog open={opened === 'form'} title="Oluştur" onSubmit={close} onClose={close}>
        <Input label="Form adı" />
      </FormDialog>
      <Button onClick={() => show('drawer')}>Çekmece aç</Button>
      <Drawer open={opened === 'drawer'} title="Ayrıntılar" onClose={close}>
        <Button data-focus>Satır</Button>
      </Drawer>
      <DefterProvider density="classic" locale="tr-TR" defaults={{ Input: { size: 'small' } }}>
        <Input label="İç alan" />
      </DefterProvider>
    </Stack>
  )
}
function Form() {
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [period, setPeriod] = useState('')
  const [dates, setDates] = useState({ from: '', to: '' })
  const [count, setCount] = useState(0)
  const [tab, setTab] = useState('a')
  return (
    <>
      <form
        aria-label="Arama"
        onSubmit={(e) => {
          e.preventDefault()
          setCount((c) => c + 1)
        }}
      >
        <Combobox label="Hesaplar" options={entries} value={a} onChange={setA} />
        <Combobox label="Serbest" allowCustomValue options={entries} value={b} onChange={setB} />
        <Button type="submit">Gönder</Button>
        <output>Gönderim: {count}</output>
      </form>
      <Popover label="Filtreleri düzenle" target={<Button>Filtre yaz</Button>}>
        <Input label="Geçici açıklama" />
        <DateRangePicker value={dates} onChange={setDates} />
      </Popover>
      <form aria-label="Dönemler">
        <PeriodPicker
          name="period"
          label="Dönem seçimi"
          value={period}
          year={2024}
          periods={[
            { id: 'fiscal', label: 'Mali', from: '2024-04-01', to: '2025-03-31' },
            { id: 'old', label: 'Kilitli', from: '2023-04-01', to: '2024-03-31', disabled: true },
          ]}
          onChange={(key, p) => {
            setPeriod(key)
            setDates({ from: p?.from ?? '', to: p?.to ?? '' })
          }}
        />
        <DateRange value={dates} onChange={setDates} required names={['bas', 'son']} />
      </form>
      <Tabs
        value={tab}
        onChange={setTab}
        label="Sekmeler"
        items={[
          { value: 'a', label: 'Bir', panel: 'A içeriği' },
          { value: 'b', label: 'İki', disabled: true, panel: 'B içeriği' },
          { value: 'c', label: 'Üç', panel: 'C içeriği' },
        ]}
      />
    </>
  )
}
function Notifications() {
  const { toast, id, push } = useToastQueue()
  return (
    <DefterProvider defaults={{ Field: { classNames: { label: 'document-label' } } }}>
      <Input label="Yerel etiket" />
      <Button
        aria-label="Üç bildirim"
        icon={
          <svg viewBox="0 0 16 16" width="16" height="16">
            <circle cx="8" cy="8" r="4" />
          </svg>
        }
        onClick={() => {
          push('Bir', { duration: 0 })
          push('İki', { duration: 1, priority: 'critical' })
          push('Üç', { duration: 0 })
        }}
      />
      {toast && <Toast key={id} {...toast} />}
    </DefterProvider>
  )
}
function KeyedTable() {
  const [reversed, reverse] = useState(false)
  const rows = ['Bursa', 'Bolu'].map((name) => [name, <input aria-label={name} />])
  return (
    <>
      <Button onClick={() => reverse(!reversed)}>Sırayı ters çevir</Button>
      <Table
        label="İller"
        headers={['İl', 'Not']}
        rows={reversed ? rows.reverse() : rows}
        rowKey={(row) => String(row[0])}
      />
    </>
  )
}
function Page() {
  return (
    <>
      <DefterProvider density="classic">
        <Form />
        <KeyedTable />
        <Notifications />
      </DefterProvider>
      <DefterProvider
        defaultDensity="wide"
        locale="en-US"
        theme={{ colors: { text: '#124025', primary: '#005533' }, radii: { sm: '7px' } }}
        messages={{ 'common.save': 'Record' }}
        defaults={{ Input: { size: 'large' }, Button: { size: 'small' } }}
      >
        <Layers />
      </DefterProvider>
    </>
  )
}
createRoot(document.querySelector('main')!).render(
  <StrictMode>
    <Page />
  </StrictMode>,
)
