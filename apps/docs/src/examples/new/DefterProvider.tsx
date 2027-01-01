import { DefterProvider, Input, Button, Stack, useDefter } from '@defter/ui'
function Controls() {
  const { density, setDensity } = useDefter()
  return (
    <Stack variant="fields">
      <Input label="Hesap adı" defaultValue="Merkez" />
      <Button variant="primary" onClick={() => setDensity(density === 'classic' ? 'wide' : 'classic')}>
        {density === 'classic' ? 'Klasik' : 'Ferah'}
      </Button>
    </Stack>
  )
}
export default function Example() {
  return (
    <DefterProvider
      defaultDensity="wide"
      locale="tr-TR"
      theme={{ colors: { primaryFill: '#15624f' }, radii: { sm: '8px' } }}
      defaults={{ Input: { size: 'large' } }}
    >
      <Controls />
    </DefterProvider>
  )
}
