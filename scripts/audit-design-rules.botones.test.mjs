import { describe, expect, it } from 'vitest'
import { auditCssFile, auditTsxFile } from './audit-design-rules.mjs'

describe('Candados anti-regresión Bloque 3 en audit-design-rules.mjs (R12, R48–R51)', () => {
  it('R12: detecta .currencyToggle y .currencyBtn fuera de SegmentedControl y BalanceCard', () => {
    const r12Bad = auditCssFile(
      'src/pages/app/demo/Demo.module.css',
      'pages/app/demo/Demo.module.css',
      '.currencyToggle { display: flex; } .currencyBtn { padding: 4px; }'
    )
    expect(r12Bad.R12).toBe(2)

    const r12ExemptBalance = auditCssFile(
      'src/components/dashboard/BalanceCard/BalanceCard.module.css',
      'components/dashboard/BalanceCard/BalanceCard.module.css',
      '.currencyToggle { display: flex; } .currencyBtn { padding: 4px; }'
    )
    expect(r12ExemptBalance.R12).toBe(0)
  })

  it('R48: detecta <div/span/li onClick> sin role válido, tabIndex y onKeyDown', () => {
    const r48Bad = auditTsxFile(
      'src/pages/app/demo/Demo.tsx',
      'pages/app/demo/Demo.tsx',
      'export function Demo() { return <div onClick={() => console.log(1)}>Click</div> }'
    )
    expect(r48Bad.R48).toBe(1)

    const r48Good = auditTsxFile(
      'src/pages/app/demo/Demo.tsx',
      'pages/app/demo/Demo.tsx',
      'export function Demo() { return <div role="button" tabIndex={0} onClick={() => {}} onKeyDown={() => {}}>Click</div> }'
    )
    expect(r48Good.R48).toBe(0)
  })

  it('R49: prohíbe tercer botón hermano de <ModalFooter> en pie de modal', () => {
    const r49Bad = auditTsxFile(
      'src/components/demo/DemoModal.tsx',
      'components/demo/DemoModal.tsx',
      'export function DemoModal() { return <Modal footer={<><ModalFooter primary={<Button>Ok</Button>} /><Button>Extra</Button></>}><div /></Modal> }'
    )
    expect(r49Bad.R49).toBe(1)
  })

  it('R50: prohíbe bordes visibles en selectores de categorías y subcategorías', () => {
    const r50Bad = auditCssFile(
      'src/components/ui/CategoriaSelector/CategoriaSelector.module.css',
      'components/ui/CategoriaSelector/CategoriaSelector.module.css',
      '.catBtn { border: 1px solid var(--border); } .subcatChip:hover { border-color: var(--primary); }'
    )
    expect(r50Bad.R50).toBe(2)
  })

  it('R51: blinda 0 shape="rounded", --btn-radius en footer de Modal y cero .hasLeftIcon/.hasRightIcon en Button', () => {
    const r51BadTsx = auditTsxFile(
      'src/pages/app/demo/Demo.tsx',
      'pages/app/demo/Demo.tsx',
      'export function Demo() { return <Button shape="rounded">Hola</Button> }'
    )
    expect(r51BadTsx.R51).toBe(1)

    const r51BadModal = auditCssFile(
      'src/components/ui/Modal/Modal.module.css',
      'components/ui/Modal/Modal.module.css',
      '.footerPrimary > * { border-radius: var(--control-radius); }'
    )
    expect(r51BadModal.R51).toBe(1)

    const r51BadBtn = auditCssFile(
      'src/components/ui/Button/Button.module.css',
      'components/ui/Button/Button.module.css',
      '.hasLeftIcon { padding-left: 10px; }'
    )
    expect(r51BadBtn.R51).toBe(1)
  })
})
