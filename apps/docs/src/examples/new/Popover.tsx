import { Button, Popover, Stack, Checkbox } from '@defter/ui'
export default function Example() {
  return (
    <Popover label="Liste ayarları" target={<Button icon="columns-3">Görünüm</Button>}>
      {(close) => (
        <Stack>
          <Checkbox defaultChecked label="Tarihleri göster" />
          <Button onClick={close}>Kapat</Button>
        </Stack>
      )}
    </Popover>
  )
}
