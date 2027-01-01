import { Popover, Button, Stack, Checkbox } from '@defter/ui'

export default function Example() {
  return (
    <Popover label="Liste ayarları" target={<Button icon="settings">Görünüm</Button>}>
      {(close) => (
        <Stack>
          <Checkbox label="Notları göster" defaultChecked />
          <Button onClick={close}>Tamam</Button>
        </Stack>
      )}
    </Popover>
  )
}
