declare module 'virtual:defter-api' {
  export type ApiEntry = {
    entry: string
    source: string
    kind: 'type' | 'value' | 'component'
    signature: string
    props: { name: string; required: boolean; type: string }[]
  }
  const data: { api: Record<string, ApiEntry>; version: string; publicPackage: boolean }
  export default data
}
