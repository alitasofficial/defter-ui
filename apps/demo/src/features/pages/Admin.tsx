import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Form,
  Input,
  Link,
  LinkButton,
  Modal,
  PageHeader,
  Select,
  Stack,
  Table,
} from '@defter/ui'
import { useState } from 'react'
import { useDemo } from '../../app/Demo'
import { fresh, restore } from '../../domain/storage'
import DemoLink from '../../app/DemoLink'
import { demoTables } from '../../domain/navigation'
import { norm, uid } from '../../domain/values'
import { csv } from '@defter/ui/utils'
import type { Company } from '../../domain/types'

function AddCompany({ importing, close }: { importing: boolean; close: () => void }) {
  const { database, switchCompany, toast } = useDemo()
  const [incoming, setIncoming] = useState<Company>()
  const [error, setError] = useState('')
  return (
    <Modal
      open
      title={importing ? 'Yedekten şirket ekle' : 'Yeni şirket'}
      onClose={close}
      footer={
        <>
          <Button onClick={close}>Vazgeç</Button>
          <Button type="submit" form="company-form" variant="primary" disabled={importing && !incoming}>
            {importing ? 'Ekle' : 'Oluştur'}
          </Button>
        </>
      }
    >
      <Form
        layout="vertical"
        id="company-form"
        onSubmit={(e) => {
          e.preventDefault()
          if (importing) {
            if (incoming) {
              switchCompany(incoming.id, incoming)
              toast('Yedek ayrı bir şirket olarak açıldı.')
            }
            return
          }
          const form = new FormData(e.currentTarget)
          const name = String(form.get('name')).trim()
          if (!name || database.companies.some((c) => norm(c.name) === norm(name)))
            return setError('Benzersiz bir şirket adı girin.')
          const next = fresh(name, form.get('seed') === 'Örnek kayıtlar')
          switchCompany(next.id, next)
        }}
      >
        {importing ? (
          <>
            <p>Bu demodan indirdiğiniz JSON yedeğini seçin. Mevcut şirketleriniz korunur.</p>
            <Input
              label="Yedek dosyası"
              type="file"
              accept=".json"
              required
              onChange={async (e) => {
                const file = e.target.files?.[0]
                setIncoming(undefined)
                setError('')
                if (!file) return
                if (file.size > 4000000) return setError('Dosya en fazla 4 MB olabilir.')
                try {
                  setIncoming(restore(await file.text(), database.companies.length))
                } catch (err) {
                  setError((err as Error).message)
                }
              }}
            />
            {incoming && (
              <p>
                {incoming.name} · {incoming.tables.cariler.length} cari
              </p>
            )}
          </>
        ) : (
          <>
            <Input label="Şirket adı" name="name" required maxLength={100} />
            <Select label="Başlangıç" name="seed" required options={['Boş şirket', 'Örnek kayıtlar']} />
          </>
        )}
        {error && <Alert tone="danger">{error}</Alert>}
      </Form>
    </Modal>
  )
}
function Businesses() {
  const { route, database, company, backup, switchCompany, go, num } = useDemo()
  const count = (c: Company) => demoTables.reduce((v, t) => v + c.tables[t].length, 0)
  return (
    <>
      <PageHeader
        title="Şirketler"
        actions={
          <>
            <Button icon="download" onClick={backup}>
              Yedek indir
            </Button>
            <Button icon="upload" onClick={() => go('businesses/import')}>
              Yedekten ekle
            </Button>
            <Button variant="primary" icon="plus" onClick={() => go('businesses/new')}>
              Yeni şirket
            </Button>
          </>
        }
      />
      <Card title="Demo şirketleri" padded={false}>
        <Table
          label="Demo şirketleri"
          headers={['Şirket', 'Kayıt sayısı', '']}
          numeric={[1, 2]}
          totals={[
            'Toplam',
            num(
              database.companies.reduce((n, c) => n + count(c), 0),
              0,
            ),
            '',
          ]}
          rows={database.companies.map((c) => [
            <>
              {c.name} {c === company && <Badge tone="success">Etkin</Badge>}
            </>,
            num(count(c), 0),
            c === company ? (
              <LinkButton size="small" href="/settings/business-details-form">
                Düzenle
              </LinkButton>
            ) : (
              <Button size="small" onClick={() => switchCompany(c.id)}>
                Şirkete geç
              </Button>
            ),
          ])}
        />
      </Card>
      {['new', 'import'].includes(route.action) && (
        <AddCompany
          close={() => go('businesses', undefined, true)}
          importing={route.action === 'import'}
        />
      )}
    </>
  )
}
function Users() {
  const {
    company: { users },
    change,
    toast,
    ask,
  } = useDemo()
  const [editing, setEditing] = useState(-1)
  const user = users[editing]
  function close() {
    setEditing(-1)
  }
  function remove(i: number) {
    ask({
      title: 'Kullanıcı silinsin mi?',
      body: 'Yerel kullanıcı kartı kaldırılacak.',
      accept: 'Sil',
      run: () => {
        change((c) => {
          c.users.splice(i, 1)
        }, 'Kullanıcı silindi')
      },
    })
  }
  return (
    <>
      <PageHeader
        title="Kullanıcılar"
        actions={
          <Button icon="plus" variant="primary" onClick={() => setEditing(users.length)}>
            Yeni kullanıcı
          </Button>
        }
      />
      <Card title="Yerel kullanıcı kartları" padded={false}>
        <Table
          label="Kullanıcılar"
          headers={['Kullanıcı', 'Rol', '']}
          numeric={[2]}
          rows={users.map((u, i) => [
            u.name,
            u.role,
            <>
              <Button size="small" onClick={() => setEditing(i)}>
                Düzenle
              </Button>{' '}
              {i > 0 && (
                <Button variant="danger" size="small" onClick={() => remove(i)}>
                  Sil
                </Button>
              )}
            </>,
          ])}
        />
      </Card>
      <p className="hint">
        Roller bu tarayıcıdaki örnek kullanıcı kartlarına aittir. Davet veya giriş yetkisi oluşturulmaz.
      </p>
      {editing >= 0 && (
        <Modal
          open
          title={user ? 'Kullanıcıyı düzenle' : 'Yeni kullanıcı'}
          onClose={close}
          footer={
            <>
              <Button onClick={close}>Vazgeç</Button>
              <Button variant="primary" form="user-form" type="submit">
                Kaydet
              </Button>
            </>
          }
        >
          <Form
            id="user-form"
            layout="vertical"
            onSubmit={(e) => {
              e.preventDefault()
              const form = new FormData(e.currentTarget)
              const name = String(form.get('name')).trim(),
                role = String(form.get('role'))
              if (!name || users.some((u, i) => i !== editing && norm(u.name) === norm(name)))
                return toast('Kullanıcı adı boş veya kayıtlı.')
              change(
                (c) => {
                  c.users[editing] = { id: user?.id || uid(), name, role }
                },
                'Kullanıcı kartı kaydedildi.',
                'users',
              )
              close()
            }}
          >
            <Input label="Kullanıcı adı" name="name" required defaultValue={user?.name} />
            <Select
              label="Rol"
              name="role"
              required
              defaultValue={user?.role}
              options={editing === 0 ? ['Yönetici'] : ['Görüntüleyici', 'Düzenleyici', 'Yönetici']}
            />
          </Form>
        </Modal>
      )}
    </>
  )
}
function History({ mail }: { mail: boolean }) {
  const { company, undo } = useDemo()
  const heading = mail ? 'E-posta taslakları' : 'İşlem geçmişi'
  const header = mail ? ['Alıcı', 'Konu', 'İleti'] : ['Zaman', 'Kullanıcı', 'İşlem']
  const list = company.history.map((x) => [
    new Date(x.at).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' }),
    x.user,
    x.text,
  ])
  return (
    <>
      <PageHeader
        title={heading}
        actions={
          !mail && (
            <>
              <Button icon="undo-2" onClick={undo}>
                Geri al
              </Button>
              <Button icon="download" onClick={() => csv(heading, [header, ...list])}>
                CSV
              </Button>
            </>
          )
        }
      />
      <Card title={mail ? 'Gönderilmeyen taslaklar' : 'Son değişiklikler'} padded={false}>
        <Table
          label={heading}
          headers={header}
          rows={
            mail
              ? company.outbox.map((r) => [
                  r.to,
                  <DemoLink path={r.path}>{r.subject}</DemoLink>,
                  <span className="text-block">{r.body}</span>,
                ])
              : company.history.map((x, i) => [
                  list[i][0],
                  x.user,
                  <DemoLink path={x.path}>{x.text}</DemoLink>,
                ])
          }
          empty={
            <EmptyState
              title={mail ? 'Henüz taslak yok.' : 'Değişiklik yaptığınızda burada listelenir.'}
            />
          }
        />
      </Card>
    </>
  )
}
function Help() {
  const { backup, reset } = useDemo()
  return (
    <>
      <PageHeader
        title="Destek"
        actions={
          <>
            <Button icon="download" onClick={backup}>
              Yedek indir
            </Button>
            <Button icon="rotate-ccw" onClick={reset}>
              Sıfırla
            </Button>
          </>
        }
      />
      <Card title="Demoyu deneyin">
        <Stack variant="vertical">
          <p>
            <Link href="/cariler">Carilerden</Link> bir firma seçin. Hesap hareketlerini inceleyin veya
            aynı firmaya bir satış faturası düzenleyin.
          </p>
          <p>
            <Link href="/sales-invoices">Açık bir faturada</Link> Tahsil et düğmesini seçin. Kısmi
            tahsilat için tutarı azaltın.
          </p>
          <p>
            Sonuçları <Link href="/inventory-items">envanter</Link>,{' '}
            <Link href="/reports/contact-statement">cari ekstresi</Link> ve{' '}
            <Link href="/reports">raporlar</Link> üzerinden takip edin. Yazdır ile PDF alabilirsiniz.
          </p>
          <p>
            <Link href="/modules">Modüller</Link> ekranından sol menüyü düzenleyin. Ctrl / ⌘ K ile
            demodaki kayıtları, raporları ve modülleri arayabilirsiniz.
          </p>
        </Stack>
      </Card>
      <Card title="Yerel demo">
        <Stack variant="vertical">
          <p>
            Yalnızca kurgusal bilgi girin. Değişiklikler bu tarayıcıda saklanır.{' '}
            <Link href="/businesses">Şirketler</Link> sayfasından yedek alabilir ve yedeği ayrı bir
            şirket olarak açabilirsiniz.
          </p>
          <p>
            Ana para birimi TL’dir. Döviz kurları örnektir. Stok maliyetleri hareketli ortalamayla
            hesaplanır. İrsaliye ve mal makbuzu stok miktarını ikinci kez değiştirmez.
          </p>
          <p>
            Bu demo gerçek muhasebe işlemleri için uygun değildir. Banka ve kur ekranları örnek veri
            kullanır. Elektronik belge gönderimi, e-posta gönderimi, otomatik görev veya sunucu hesabı
            içermez.
          </p>
        </Stack>
      </Card>
    </>
  )
}
export default function Admin() {
  const {
    route: { key },
  } = useDemo()
  if (key === 'businesses') return <Businesses />
  if (key === 'history' || key === 'emails') return <History mail={key === 'emails'} />
  if (key === 'help') return <Help />
  return <Users />
}
