import { useState } from 'react'
import { useDemo } from '../app/Demo'
import {
  Alert,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LinkButton,
  Modal,
  PageHeader,
  Select,
  Table,
} from '../components'
import { fresh, restore } from '../domain/storage'
import { tableKeys } from '../domain/navigation'
import { norm, uid } from '../domain/values'
import { csv } from '../domain/files'
import type { Company } from '../domain/types'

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
      <form
        className="stack"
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
      </form>
    </Modal>
  )
}
function Businesses() {
  const { route, database, company, backup, switchCompany, go, num } = useDemo()
  const count = (c: Company) => tableKeys.reduce((v, t) => v + c.tables[t].length, 0)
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
              <LinkButton size="small" href="#business-details-form">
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
          <form
            id="user-form"
            className="stack"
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
          </form>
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
                  <a href={'#' + r.path}>{r.subject}</a>,
                  <span className="text-block">{r.body}</span>,
                ])
              : company.history.map((x, i) => [
                  list[i][0],
                  x.user,
                  x.path ? <a href={'#' + x.path}>{x.text}</a> : x.text,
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
        <div className="stack">
          <p>
            <a href="#cariler">Carilerden</a> bir firma seçin. Hesap hareketlerini inceleyin veya aynı
            firmaya bir satış faturası düzenleyin.
          </p>
          <p>
            <a href="#sales-quotes">Satış teklifini</a> siparişe, ardından faturaya dönüştürebilirsiniz.{' '}
            <a href="#sales-invoices">Açık bir faturada</a> Tahsil et düğmesini seçin. Kısmi tahsilat
            için tutarı azaltın.
          </p>
          <p>
            Sonuçları <a href="#inventory-items">envanter</a>,{' '}
            <a href="#contact-statement">cari ekstresi</a> ve <a href="#reports">raporlar</a> üzerinden
            takip edin. Yazdır ile PDF alabilirsiniz.
          </p>
          <p>
            <a href="#tabs-form">Modüller</a> ekranından sol menüyü düzenleyin. Ctrl / ⌘ K ile tüm
            kayıtları, raporları ve gizli modülleri arayabilirsiniz.
          </p>
          <p>
            <a href="#komponentler">Komponentler</a> sayfasında bileşenleri deneyin. Adına tıklayarak
            özellikleri inceleyin ve Kod sekmesinden örneği kopyalayın.
          </p>
        </div>
      </Card>
      <Card title="Yerel demo">
        <div className="stack">
          <p>
            Yalnızca kurgusal bilgi girin. Değişiklikler bu tarayıcıda saklanır.{' '}
            <a href="#businesses">Şirketler</a> sayfasından yedek alabilir ve yedeği ayrı bir şirket
            olarak açabilirsiniz.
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
        </div>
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
