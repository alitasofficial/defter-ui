import { Button, Form, Input, Select, Stack, type ControlSize } from '@defter/ui'

const sizes: [ControlSize, number][] = [
  ['small', 24],
  ['default', 27],
  ['large', 36],
]

export default function Example() {
  return (
    <Stack>
      {sizes.map(([size, height]) => (
        <Form
          key={size}
          aria-label={`${size} · ${height} px`}
          onSubmit={(event) => event.preventDefault()}
        >
          <Stack variant="fields">
            <Input
              size={size}
              label={`Tutar · ${height} px`}
              defaultValue="100,00"
              inputMode="decimal"
            />
            <Select size={size} label="Para birimi" options={['TRY', 'EUR', 'USD']} />
            <Button size={size} type="reset">
              Sıfırla
            </Button>
          </Stack>
        </Form>
      ))}
    </Stack>
  )
}
