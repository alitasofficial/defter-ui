import js from '@eslint/js'
import tseslint from 'typescript-eslint'
import hooks from 'eslint-plugin-react-hooks'
import globals from 'globals'

export default [
  {
    ignores: [
      '**/dist/**',
      '**/.output/**',
      '**/.nitro/**',
      '**/.tanstack/**',
      '**/.turbo/**',
      '**/routeTree.gen.ts',
      '**/test-results/**',
      '**/playwright-report/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx,js}'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    plugins: { 'react-hooks': hooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['apps/demo/src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex:
                '(^|/)packages/ui(/|$)|^@defter/ui/(?!shell$|styles[.]css$|utils$)|^lucide-react(/|$)',
              message: 'Arayüz bileşenlerini @defter/ui paketinin dışa açık girişlerinden alın.',
            },
            {
              regex: '^(?!@defter/ui/styles[.]css$).*[.](css|scss|less)($|[?])',
              message: 'Ortak görsel kuralları packages/ui içinde tanımlayın.',
            },
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'JSXOpeningElement[name.name=/^(a|button|input|select|textarea|table|dialog|form|style)$/]',
          message: 'Karşılık gelen @defter/ui bileşenini kullanın.',
        },
        {
          selector: 'JSXAttribute[name.name="style"]',
          message: 'Görsel kurallar @defter/ui içinde tanımlanmalıdır.',
        },
      ],
    },
  },
  {
    files: ['packages/ui/src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex:
                '(^|/)(apps|demo|domain|features|routes|catalog)(/|$)|^@defter/demo(/|$)|^@tanstack/',
              message:
                'UI paketi demo verilerinden ve uygulamanın yönlendiricisinden bağımsız olmalıdır.',
            },
          ],
        },
      ],
    },
  },
]
