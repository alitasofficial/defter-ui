import { resolve, relative, dirname } from 'node:path'
import ts from 'typescript'
import { createRequire } from 'node:module'
import type { Plugin } from 'vite'
import { readFileSync } from 'node:fs'

type Prop = { name: string; type: string; required: boolean; detail?: string }
type SymbolInfo = {
  entry: string
  kind: 'type' | 'value' | 'component'
  signature: string
  source: string
  props: Prop[]
}

/** Resolve the same four public entries as any other consumer, never scan the demo. */
function inspect(root: string) {
  const manifest = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
  const entries = ['.', './utils', './shell'].map((key) => ({
    entry: key === '.' ? manifest.name : manifest.name + key.slice(1),
    file: resolve(root, manifest.exports[key]),
  }))
  const program = ts.createProgram(
    entries.map((item) => item.file),
    {
      strict: true,
      skipLibCheck: true,
      types: ['react', 'react-dom'],
      target: ts.ScriptTarget.ES2023,
      module: ts.ModuleKind.NodeNext,
      moduleResolution: ts.ModuleResolutionKind.NodeNext,
      jsx: ts.JsxEmit.ReactJSX,
    },
  )
  const checker = program.getTypeChecker()
  const api: Record<string, SymbolInfo> = {}
  for (const { entry, file } of entries) {
    const source = program.getSourceFile(file)
    const module = source && checker.getSymbolAtLocation(source)
    if (!module) throw new Error('Giriş okunamadı: ' + entry)
    for (const symbol of checker.getExportsOfModule(module)) {
      const def = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol
      const declaration = def.valueDeclaration ?? def.declarations?.[0]
      if (!declaration) continue
      const name = symbol.getName()
      const isValue = !!(def.flags & ts.SymbolFlags.Value)
      const type = isValue
        ? checker.getTypeOfSymbolAtLocation(def, declaration)
        : checker.getDeclaredTypeOfSymbol(def)
      const call = type.getCallSignatures()[0]
      const component = isValue && call && ts.isFunctionDeclaration(declaration) && /^[A-Z]/.test(name)
      const param = call?.parameters[0]
      const propsType =
        component && param ? checker.getTypeOfSymbolAtLocation(param, declaration) : undefined
      const props: Prop[] = []
      if (propsType)
        for (const field of propsType.getProperties()) {
          const prop = field.valueDeclaration ?? field.declarations?.[0]
          const key = field.getName()
          const required = !(field.flags & ts.SymbolFlags.Optional)
          if (
            !required &&
            (!prop || prop.getSourceFile().fileName.includes('/node_modules/')) &&
            !/^(name|type|ref|disabled|required|readOnly|children|onChange|onClick|value|defaultValue|id|placeholder|className|checked|aria-label)$/.test(
              key,
            )
          )
            continue
          const fieldType = checker.getTypeOfSymbolAtLocation(field, prop ?? declaration)
          const formatted = checker.typeToString(
            fieldType,
            prop,
            ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope,
          )
          props.push({
            name: key,
            type: formatted.replace(/ \| undefined$/, '').slice(0, 420),
            required,
          })
        }
      const path = declaration.getSourceFile()
      const line = path.getLineAndCharacterOfPosition(declaration.getStart()).line + 1
      api[name] = {
        entry,
        kind: component ? 'component' : isValue ? 'value' : 'type',
        signature: call
          ? checker.signatureToString(
              call,
              declaration,
              ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope,
            )
          : checker.typeToString(type, declaration),
        source: 'packages/ui/' + relative(root, path.fileName) + '#L' + line,
        props: props.sort(
          (a, b) => Number(b.required) - Number(a.required) || a.name.localeCompare(b.name),
        ),
      }
    }
  }
  const json = JSON.stringify({
    api,
    version: manifest.version,
    publicPackage: manifest.private === false,
  })
  if (json.includes(root) || json.includes(dirname(root) + '/') || json.includes('/home/'))
    throw new Error('API tablosunda yerel yol var')
  return json
}
export function documentation(): Plugin {
  const root = resolve(import.meta.dirname, '../../packages/ui')
  const module = 'virtual:defter-api'
  const require = createRequire(import.meta.url)
  const dom = createRequire(require.resolve('react-dom/package.json'))
  function notices() {
    const notices = readFileSync(resolve(root, 'THIRD-PARTY-NOTICES.txt'), 'utf8')
    const dependencies = ['react', 'react-dom', 'scheduler'].map((name) => {
      const path = dirname(dom.resolve(name + '/package.json'))
      return name + '\n' + readFileSync(resolve(path, 'LICENSE'), 'utf8')
    })
    return [notices, ...dependencies].join('\n\n')
  }
  return {
    name: 'defter-public-api',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'NOTICES.txt', source: notices() })
    },
    configureServer(server) {
      server.middlewares.use('/NOTICES.txt', (_, res) => {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8')
        res.end(notices())
      })
    },
    resolveId(id) {
      if (id === module) return '\0' + module
    },
    load(id) {
      if (id !== '\0' + module) return
      this.addWatchFile(resolve(root, 'package.json'))
      this.addWatchFile(resolve(root, 'src/index.ts'))
      this.addWatchFile(resolve(root, 'src/shell.ts'))
      this.addWatchFile(resolve(root, 'src/utils.ts'))
      return 'export default ' + inspect(root)
    },
  }
}
