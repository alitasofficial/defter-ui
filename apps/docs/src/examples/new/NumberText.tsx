import { NumberText, Stack } from '@defter/ui'
export default function Example() {
  return (
    <Stack>
      <NumberText value="9007199254740993.004020" />
      <NumberText value="-1234.560" negativeDisplay="parentheses" />
      <NumberText value={0} minimumFractionDigits={2} />
      <NumberText value={null} />
    </Stack>
  )
}
