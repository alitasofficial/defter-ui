import type { ComponentProps } from 'react'

type GroupProps = ComponentProps<'div'>
const layouts = {
  columns: 'grid-two',
  wrap: 'wrap-grid',
  fields: 'field-grid',
  stats: 'cards',
  details: 'contact-grid',
  summary: 'summary-cols',
  document: 'doc-grid',
  pair: 'contact-pair',
  entry: 'paper-input',
  settings: 'settings',
  reports: 'reports',
}

export function Grid({
  variant = 'columns',
  className = '',
  ...props
}: GroupProps & { variant?: keyof typeof layouts }) {
  return <div className={[layouts[variant], className].filter(Boolean).join(' ')} {...props} />
}

const stacks = {
  vertical: 'stack',
  actions: 'actions',
  fields: 'input-row',
  filters: 'filters',
  between: 'between',
  toolbar: 'quickbar',
  inline: 'fx-inputs',
}

export function Stack({
  variant = 'vertical',
  className = '',
  ...props
}: GroupProps & { variant?: keyof typeof stacks }) {
  return <div className={[stacks[variant], className].filter(Boolean).join(' ')} {...props} />
}

const formLayouts = { vertical: stacks.vertical, fields: layouts.fields }

export function Form({
  layout,
  className,
  ...props
}: ComponentProps<'form'> & { layout?: keyof typeof formLayouts }) {
  const classes = [layout && formLayouts[layout], className].filter(Boolean).join(' ')
  return <form className={classes || undefined} {...props} />
}
