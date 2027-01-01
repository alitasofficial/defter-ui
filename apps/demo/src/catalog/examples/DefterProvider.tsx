import { DefterProvider, Button, Stack } from '@defter/ui'

export default function Example() {
  return (
    <DefterProvider density="wide" defaults={{ Button: { size: 'large' } }}>
      <Stack variant="actions">
        <Button variant="primary">Uygula</Button>
        <Button>Vazgeç</Button>
      </Stack>
    </DefterProvider>
  )
}
