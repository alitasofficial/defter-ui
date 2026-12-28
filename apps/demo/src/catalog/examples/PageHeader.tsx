import { LinkButton, PageHeader } from '@defter/ui'

export default function Example() {
  return (
    <PageHeader
      title="Cariler"
      actions={
        <LinkButton variant="primary" href="/cariler/new" icon="plus">
          Yeni Cari
        </LinkButton>
      }
    />
  )
}
