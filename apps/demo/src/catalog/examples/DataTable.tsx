import { Badge, DataTable, type Column } from '@defter/ui'
import { useState } from 'react'

export default function Example() {
  // Sunucu ve tarayıcı aynı iş gününü göstersin.
  const getToday = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' })
  const [today] = useState(getToday)
  function daysAgo(days: number) {
    const date = new Date(today)
    date.setUTCDate(date.getUTCDate() - days)
    return date.toISOString().slice(0, 10)
  }
  const rows = [
    { id: 'SF-148', date: daysAgo(0), party: 'Taşpınar Agrega ve Tuğla', amount: 40058.4, paid: false },
    { id: 'SF-147', date: daysAgo(1), party: 'Yelkovan Bağlantı Elemanları', amount: 29184, paid: true },
    { id: 'SF-146', date: daysAgo(6), party: 'Buzçam Orman Ürünleri', amount: 18422.4, paid: false },
    { id: 'SF-145', date: daysAgo(7), party: 'Duruocak Tadilat', amount: 27728.88, paid: true },
    { id: 'SF-144', date: daysAgo(29), party: 'Sarıardıç Ahşap Yapılar', amount: 61275.6, paid: false },
    {
      id: 'SF-143',
      date: daysAgo(30),
      party: 'Yeşilyamaç Peyzaj Atölyesi',
      amount: 48503.86,
      paid: true,
    },
  ]
  const money = (n: number) => n.toLocaleString('tr-TR', { minimumFractionDigits: 2 }) + ' ₺'
  const columns: Column<(typeof rows)[number]>[] = [
    { label: 'Referans', get: (r) => r.id },
    {
      label: 'Tarih',
      get: (r) => r.date,
      render: (r) => r.date.split('-').reverse().join('.'),
      nowrap: true,
    },
    { label: 'Cari', get: (r) => r.party },
    {
      label: 'Tutar',
      get: (r) => r.amount,
      numeric: true,
      render: (r) => money(r.amount),
      summary: (list) => money(list.reduce((sum, r) => sum + r.amount, 0)),
    },
    {
      label: 'Durum',
      get: (r) => (r.paid ? 'Kapandı' : 'Açık'),
      render: (r) => (r.paid ? <Badge tone="success">Kapandı</Badge> : <Badge>Açık</Badge>),
    },
  ]
  return (
    <DataTable
      label="Örnek faturalar"
      rows={rows}
      columns={columns}
      rowKey={(r) => r.id}
      date={(r) => r.date}
      getToday={getToday}
      dateLabel="Fatura tarihi"
      filters={[
        {
          key: 'status',
          label: 'Durum',
          options: [['', 'Tümü'], 'Açık', 'Kapandı'],
          match: (r, value) => r.paid === (value === 'Kapandı'),
        },
      ]}
    />
  )
}
