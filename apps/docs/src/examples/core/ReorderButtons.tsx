import { useState } from 'react'
import { ReorderButtons, Stack } from '@defter/ui'

export default function Example() {
  const [steps, setSteps] = useState(['Taslak', 'İnceleme', 'Yayın'])

  function move(index: number, target: number) {
    const next = [...steps]
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item)
    setSteps(next)
  }

  return (
    <Stack role="list" aria-label="Aşamalar" aria-live="polite">
      {steps.map((name, index) => (
        <Stack key={name} role="listitem" variant="actions">
          <ReorderButtons
            name={name}
            index={index}
            length={steps.length}
            onMove={(target) => move(index, target)}
          />
          <span>
            {index + 1}. {name}
          </span>
        </Stack>
      ))}
    </Stack>
  )
}
