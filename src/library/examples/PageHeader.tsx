import { PageHeader, LinkButton } from '../../components'

export default function Example() {
  return (
    <PageHeader
      title="Cariler"
      actions={
        <LinkButton variant="primary" href="/#cariler/new" icon="plus">
          Yeni Cari
        </LinkButton>
      }
    />
  )
}
