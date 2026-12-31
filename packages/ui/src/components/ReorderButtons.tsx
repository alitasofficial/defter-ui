import { Button } from './primitives.js'

export function ReorderButtons({
  name,
  index,
  length,
  onMove,
}: {
  name: string
  index: number
  length: number
  onMove: (target: number) => void
}) {
  return (
    <>
      <Button
        size="small"
        icon="chevron-up"
        aria-label={name + ' yukarı'}
        title="Yukarı taşı"
        disabled={index <= 0}
        onClick={() => onMove(index - 1)}
      />
      <Button
        size="small"
        icon="chevron-down"
        aria-label={name + ' aşağı'}
        title="Aşağı taşı"
        disabled={index >= length - 1}
        onClick={() => onMove(index + 1)}
      />
    </>
  )
}
