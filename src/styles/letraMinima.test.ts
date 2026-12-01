import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC_DIR = path.resolve(__dirname, '..');

type CategoriaChica =
  | 'grafico'
  | 'chip-badge'
  | 'eyebrow'
  | 'nombre-en-grilla-de-opciones'
  | 'excepcion-balance-card';

const EXCEPCIONES: ReadonlyArray<readonly [string, string, CategoriaChica]> = [
  ['components/billeteras/ActualizarSaldoModal.module.css', '.billeteraBadge', 'chip-badge'],
  ['components/billeteras/ActualizarSaldoModal.module.css', '.monedaBadge', 'chip-badge'],
  ['components/billeteras/ActualizarSaldoModal.module.css', '.diffStatusLabel', 'chip-badge'],
  ['components/billeteras/BankPickerModal.parte1.css', '.sectionLabel', 'eyebrow'],
  ['components/billeteras/BankPickerModal.parte1.css', '.bankPreviewTipo', 'chip-badge'],
  ['components/billeteras/BankPickerModal.parte2.css', '.badgePillGold', 'chip-badge'],
  ['components/billeteras/BankPickerModal.parte2.css', '.badgePillGreen', 'chip-badge'],
  ['components/billeteras/BankPickerModal.parte2.css', '.bankInitialText', 'chip-badge'],
  [
    'components/billeteras/BankPickerModal.parte2.css',
    '.pickerCardTitle',
    'nombre-en-grilla-de-opciones',
  ],
  ['components/billeteras/BilleteraCard.module.css', '.chip', 'chip-badge'],
  ['components/billeteras/BilleteraCard.module.css', '.wcBalLbl', 'chip-badge'],
  ['components/billeteras/BilleteraCard.module.css', '.selectLogoFallback', 'chip-badge'],
  ['components/billeteras/BilleteraCard.module.css', '.selectMetaRow', 'chip-badge'],
  ['components/billeteras/BilleteraCard.module.css', '.selectTipo', 'chip-badge'],
  ['components/billeteras/BilleteraCard.module.css', '.selectMonedaBadge', 'chip-badge'],
  ['components/billeteras/CambiarFechaSaldoModal.module.css', '.billeteraBadge', 'chip-badge'],
  ['components/billeteras/EditBilleteraModal.module.css', '.badgePillGold', 'chip-badge'],
  ['components/billeteras/EditBilleteraModal.module.css', '.badgePillGreen', 'chip-badge'],
  ['components/ciclo/CicloFinancieroSelector.module.css', '.previewAdjustBadge', 'chip-badge'],
  [
    'components/dashboard/BalanceCard/BalanceCard.module.css',
    '.currencyBtn',
    'excepcion-balance-card',
  ],
  [
    'components/dashboard/BalanceCard/BalanceCard.module.css',
    '.saldoLabel',
    'excepcion-balance-card',
  ],
  [
    'components/dashboard/BalanceCard/BalanceCard.module.css',
    '.lineaSaldo',
    'excepcion-balance-card',
  ],
  [
    'components/dashboard/BalanceCard/BalanceCard.module.css',
    '.dropdownBadge',
    'excepcion-balance-card',
  ],
  [
    'components/dashboard/BalanceCard/BalanceCard.module.css',
    '.compromisoDetalle',
    'excepcion-balance-card',
  ],
  [
    'components/dashboard/BalanceCard/BalanceCard.module.css',
    '.compromisoAmount',
    'excepcion-balance-card',
  ],
  [
    'components/dashboard/BalanceCard/BalanceCard.module.css',
    '.triggerContent',
    'excepcion-balance-card',
  ],
  [
    'components/dashboard/BalanceCard/BalanceCard.module.css',
    '.dropdownTitle',
    'excepcion-balance-card',
  ],
  [
    'components/dashboard/BalanceCard/BalanceCard.module.css',
    '.resetBtn',
    'excepcion-balance-card',
  ],
  [
    'components/dashboard/BalanceCard/BalanceCard.module.css',
    '.zeroAccountsToggleBtn',
    'excepcion-balance-card',
  ],
  [
    'components/dashboard/BalanceCard/BalanceCard.module.css',
    '.accountName',
    'excepcion-balance-card',
  ],
  [
    'components/dashboard/BalanceCard/BalanceCard.module.css',
    '.accountAmount',
    'excepcion-balance-card',
  ],
  [
    'components/dashboard/ExplicativoFinancieroModal/ExplicativoFinancieroModal.module.css',
    '.sectionTitle',
    'eyebrow',
  ],
  [
    'components/dashboard/ExplicativoFinancieroModal/ExplicativoFinancieroModal.module.css',
    '.kpiBadge',
    'chip-badge',
  ],
  ['components/facturas/FacturaPanel.module.css', '.pagadaBadge', 'chip-badge'],
  ['components/goals/GoalCard.module.css', '.currencyTag', 'chip-badge'],
  ['components/goals/GoalCard.module.css', '.statusPillPaused', 'chip-badge'],
  ['components/goals/GoalCard.module.css', '.statusPillCompleted', 'chip-badge'],
  ['components/goals/GoalCard.module.css', '.metricsLabel', 'eyebrow'],
  ['components/goals/GoalContributionModal.module.css', '.fieldLabel', 'eyebrow'],
  ['components/goals/GoalContributionModal.module.css', '.summaryBadge', 'chip-badge'],
  ['components/goals/GoalContributionModal.module.css', '.summaryStatLabel', 'eyebrow'],
  ['components/goals/GoalContributionModal.module.css', '.exchangeHeader', 'eyebrow'],
  ['components/goals/GoalDetailModal.module.css', '.currencyPill', 'chip-badge'],
  ['components/goals/GoalDetailModal.module.css', '.statusPillPaused', 'chip-badge'],
  ['components/goals/GoalDetailModal.module.css', '.statusPillCompleted', 'chip-badge'],
  ['components/goals/GoalDetailModal.module.css', '.amountLabel', 'eyebrow'],
  ['components/goals/GoalDetailModal.module.css', '.countBadge', 'chip-badge'],
  ['components/goals/GoalModal.module.css', '.fieldLabel', 'eyebrow'],
  ['components/layout/AppLayout/AppLayout.module.css', '.topBarUserEmail', 'chip-badge'],
  ['components/layout/AppLayout/SearchModal.module.css', '.shortcutBadge', 'chip-badge'],
  ['components/layout/AppLayout/SearchModal.module.css', '.groupTitle', 'eyebrow'],
  ['components/layout/MobileBottomNav/MobileMoreSheet.module.css', '.sheetTitle', 'eyebrow'],
  ['components/mock/DashboardMockup/DashboardMockup.module.css', '.balanceLabel', 'eyebrow'],
  ['components/mock/WppChatMockup/WppChatMockup.module.css', '.waStatus', 'chip-badge'],
  ['components/notificaciones/NotificacionesDrawer.module.css', '.unreadBadge', 'chip-badge'],
  ['components/notificaciones/NotificacionesDrawer.module.css', '.groupTitle', 'eyebrow'],
  ['components/notificaciones/NotificacionesDrawer.module.css', '.mobileMenuLabel', 'eyebrow'],
  ['components/notificaciones/NotificacionesDrawer.module.css', '.mobilePillBtn', 'chip-badge'],
  ['components/perfil/FotoCropModal.module.css', '.zoomLabel', 'eyebrow'],
  ['components/perfil/FotoCropModal.module.css', '.zoomValue', 'eyebrow'],
  ['components/presupuestos/AlertasPorcentajeCampo.module.css', '.fieldLabel', 'eyebrow'],
  [
    'components/presupuestos/PresupuestoDetailModal.module.css',
    '.currencyPill, .periodPill',
    'chip-badge',
  ],
  ['components/presupuestos/PresupuestoDetailModal.module.css', '.statusPillPaused', 'chip-badge'],
  [
    'components/presupuestos/PresupuestoDetailModal.module.css',
    '.statusPillSuperado',
    'chip-badge',
  ],
  ['components/presupuestos/PresupuestoDetailModal.module.css', '.statusPillAlerta', 'chip-badge'],
  ['components/presupuestos/PresupuestoDetailModal.module.css', '.sectionMiniLabel', 'eyebrow'],
  ['components/presupuestos/PresupuestoDetailModal.module.css', '.amountLabel', 'eyebrow'],
  [
    'components/presupuestos/PresupuestoDetailModal.module.css',
    '.historyStatusBadge',
    'chip-badge',
  ],
  ['components/presupuestos/PresupuestoModal.module.css', '.fieldLabel', 'eyebrow'],
  ['components/presupuestos/PresupuestoModal.module.css', '.subcatTrayTitle', 'eyebrow'],
  ['components/suscripciones/SuscripcionCard.module.css', '.estadoBadge', 'chip-badge'],
  ['components/suscripciones/SuscripcionCard.module.css', '.frecuencia', 'eyebrow'],
  ['components/suscripciones/SuscripcionCard.module.css', '.chipUrgencia', 'chip-badge'],
  ['components/suscripciones/SuscripcionModal.module.css', '.sectionLabel', 'eyebrow'],
  ['components/suscripciones/SuscripcionModal.module.css', '.equivalenteLabel', 'eyebrow'],
  [
    'components/suscripciones/SuscripcionModal.module.css',
    '.pickerCardTitle',
    'nombre-en-grilla-de-opciones',
  ],
  ['components/tarjetas/PagarResumenModal.module.css', '.tarjetaBadge', 'chip-badge'],
  ['components/tarjetas/PagarResumenModal.module.css', '.monedaBadge', 'chip-badge'],
  ['components/tarjetas/PagarResumenModal.module.css', '.fieldLabel', 'eyebrow'],
  ['components/tarjetas/PagarResumenModal.module.css', '.montoHeroLabel', 'eyebrow'],
  ['components/tarjetas/PagarResumenModal.module.css', '.breakdownTitle', 'eyebrow'],
  ['components/tarjetas/PagarResumenModal.module.css', '.pesificacionTitle', 'eyebrow'],
  ['components/tarjetas/PagarResumenModal.module.css', '.minimoBadge', 'chip-badge'],
  ['components/tarjetas/PresionFuturaCard.module.css', '.mesesTag', 'eyebrow'],
  ['components/tarjetas/PresionFuturaCard.module.css', '.totalLabel', 'eyebrow'],
  ['components/tarjetas/TarjetaCard.module.css', '.cvvLabel', 'chip-badge'],
  ['components/tarjetas/TarjetaCard.module.css', '.cvvCode', 'chip-badge'],
  ['components/tarjetas/TarjetaModal.module.css', '.fieldLabel', 'eyebrow'],
  ['components/tarjetas/TarjetaModal.module.css', '.redTileLabel', 'chip-badge'],
  ['components/tarjetas/TarjetaModal.module.css', '.cycleColLabel', 'eyebrow'],
  ['components/tarjetas/TarjetaModal.module.css', '.subFieldLabel', 'eyebrow'],
  ['components/tarjetas/TarjetaModal.module.css', '.cardInfoLabel', 'eyebrow'],
  ['components/tarjetas/TarjetaModal.module.css', '.colorSwatchLabel', 'chip-badge'],
  ['components/tarjetas/TarjetaSummary.module.css', '.itemsHeaderTitle', 'eyebrow'],
  ['components/tarjetas/TarjetaSummary.module.css', '.itemsCountBadge', 'chip-badge'],
  ['components/tarjetas/TarjetaSummary.module.css', '.badgeFinanciado', 'chip-badge'],
  ['components/tarjetas/TarjetaSummary.module.css', '.heroTotalLabel', 'eyebrow'],
  ['components/tarjetas/TarjetaSummary.module.css', '.minimoLabel', 'eyebrow'],
  ['components/tarjetas/TarjetaSummary.module.css', '.minimoTag', 'chip-badge'],
  ['components/tarjetas/TarjetaSummary.module.css', '.monedaBadge', 'chip-badge'],
  ['components/tarjetas/TarjetaSummary.module.css', '.monedaEstimacionRow', 'chip-badge'],
  ['components/tarjetas/TarjetaSummary.module.css', '.monedaEstimacionVal', 'chip-badge'],
  ['components/tarjetas/TarjetaSummary.module.css', '.monedaEstimacionTag', 'chip-badge'],
  ['components/tarjetas/TarjetaSummary.module.css', '.vencimientoLabel', 'eyebrow'],
  ['components/tarjetas/TarjetaSummary.module.css', '.urgentBadge', 'chip-badge'],
  ['components/tools/ConvenienciaForm.module.css', '.stepperCircle', 'chip-badge'],
  ['components/tools/ConvenienciaForm.module.css', '.stepperLabel', 'eyebrow'],
  [
    'components/tools/importacion/ImportacionResumenSection.module.css',
    '.adminBadge',
    'chip-badge',
  ],
  ['components/tools/importacion/ModalesImportacion.module.css', '.label', 'eyebrow'],
  ['components/tools/importacion/TablaPreviewImportacion.module.css', '.titularLabel', 'eyebrow'],
  ['components/tools/importacion/TablaPreviewImportacion.module.css', '.tagBadge', 'chip-badge'],
  ['components/tools/ToolsComponents.parte1.css', '.stepSeparator', 'chip-badge'],
  ['components/tools/ToolsComponents.parte1.css', '.liveSummaryTitle', 'eyebrow'],
  ['components/tools/ToolsComponents.parte1.css', '.liveSummaryLabel', 'eyebrow'],
  ['components/tools/ToolsComponents.parte1.css', '.comparisonLabel', 'eyebrow'],
  ['components/tools/ToolsComponents.parte1.css', '.summaryPillLabel', 'chip-badge'],
  ['components/tools/ToolsComponents.parte2.css', '.semLabel', 'eyebrow'],
  ['components/tools/ToolsComponents.parte2.css', '.metricLabel', 'eyebrow'],
  ['components/tools/ToolsComponents.parte2.css', '.contextTitle', 'eyebrow'],
  ['components/tools/ToolsComponents.parte2.css', '.contextStatLabel', 'eyebrow'],
  ['components/tools/ToolsComponents.parte3.css', '.distLegendLabel', 'grafico'],
  ['components/tools/ToolsComponents.parte3.css', '.distLegendPct', 'grafico'],
  ['components/tools/ToolsComponents.parte3.css', '.tooltipLabel', 'grafico'],
  ['components/tools/ToolsComponents.parte3.css', '.badge', 'chip-badge'],
  ['components/tools/ToolsComponents.parte3.css', '.fwDot', 'chip-badge'],
  ['components/tools/ToolsComponents.parte3.css', '.fwDotLabel', 'chip-badge'],
  ['components/tools/ToolsComponents.parte3.css', '.fwEyebrow', 'eyebrow'],
  ['components/tools/ToolsComponents.parte3.css', '.fwRecapLabel', 'eyebrow'],
  ['components/tools/ToolsComponents.parte4.css', '.fwCompareColLabel', 'eyebrow'],
  ['components/tools/ToolsComponents.parte4.css', '.fwCompareDiffLabel', 'eyebrow'],
  ['components/tools/ToolsComponents.parte4.css', '.fwMetricLabel', 'eyebrow'],
  ['components/tools/ToolsComponents.parte4.css', '.fwMetricSub', 'eyebrow'],
  ['components/tools/ToolsComponents.parte4.css', '.wbStepDot', 'chip-badge'],
  ['components/tools/ToolsComponents.parte4.css', '.wbInitialEyebrow', 'chip-badge'],
  ['components/tools/ToolsComponents.parte4.css', '.wbSectionBadge', 'chip-badge'],
  ['components/tools/ToolsComponents.parte5.css', '.wbLiveBadge', 'chip-badge'],
  ['components/tools/ToolsComponents.parte5.css', '.wbMetricLabel', 'eyebrow'],
  ['components/tools/ToolsComponents.parte5.css', '.wbCompareTitle', 'eyebrow'],
  ['components/tools/ToolsComponents.parte5.css', '.wbRightEyebrow', 'eyebrow'],
  ['components/tools/ToolsComponents.parte5.css', '.wbIpcSourceTag', 'chip-badge'],
  ['components/transacciones/DebitoEnDolares.module.css', '.fieldLabel', 'eyebrow'],
  ['components/transacciones/DebitoEnDolares.module.css', '.badgeSugerido', 'chip-badge'],
  ['components/transacciones/DebitoEnDolares.module.css', '.badgeModificado', 'chip-badge'],
  ['components/transacciones/DebitoEnDolares.module.css', '.formulaTag', 'chip-badge'],
  ['components/transacciones/FilterBar.parte2.css', '.catGroupHeader', 'eyebrow'],
  ['components/transacciones/FilterBar.parte2.css', '.catGroupCount', 'chip-badge'],
  ['components/transacciones/FilterBar.parte2.css', '.dropdownTitle', 'eyebrow'],
  ['components/transacciones/FilterBar.parte2.css', '.catGroupHeaderMobile', 'eyebrow'],
  ['components/transacciones/GruposCuotasTab.parte1.css', '.cardTag', 'chip-badge'],
  ['components/transacciones/GruposCuotasTab.parte1.css', '.badgeCompleted', 'chip-badge'],
  ['components/transacciones/GruposCuotasTab.parte1.css', '.badgeCancelled', 'chip-badge'],
  ['components/transacciones/GruposCuotasTab.parte1.css', '.rowPerMonth', 'eyebrow'],
  ['components/transacciones/GruposCuotasTab.parte2.css', '.metaPill', 'chip-badge'],
  ['components/transacciones/GruposCuotasTab.parte2.css', '.statusPillPending', 'chip-badge'],
  ['components/transacciones/GruposCuotasTab.parte2.css', '.statusPillPaid', 'chip-badge'],
  ['components/transacciones/GruposCuotasTab.parte2.css', '.statusPillMuted', 'chip-badge'],
  ['components/transacciones/GruposCuotasTab.parte2.css', '.amountLabel', 'eyebrow'],
  ['components/transacciones/GruposCuotasTab.parte2.css', '.prepayHeroLabel', 'eyebrow'],
  ['components/transacciones/GruposCuotasTab.parte3.css', '.fieldLabel', 'eyebrow'],
  ['components/transacciones/MemoriaComercioDialog.module.css', '.catLabel', 'eyebrow'],
  ['components/transacciones/ReintegroBloque.module.css', '.badgePillGreen', 'chip-badge'],
  ['components/transacciones/TransaccionModal.parte1.css', '.fieldLabel', 'eyebrow'],
  ['components/transacciones/TransaccionModal.parte1.css', '.monedaChipLabel', 'chip-badge'],
  ['components/transacciones/TransaccionModal.parte2.css', '.cuentaEnPesosChip', 'chip-badge'],
  ['components/transacciones/TransaccionModal.parte3.css', '.planCuotasLbl', 'eyebrow'],
  ['components/transacciones/TransaccionModal.parte3.css', '.planCustomBtnLabel', 'eyebrow'],
  ['components/transacciones/TransaccionModal.parte3.css', '.advLabel', 'eyebrow'],
  ['components/transacciones/TransaccionModal.parte3.css', '.summaryLbl', 'eyebrow'],
  ['components/transacciones/TransaccionRow.module.css', '.badge', 'chip-badge'],
  ['components/transacciones/TransaccionRow.module.css', '.walletChip', 'chip-badge'],
  ['components/transacciones/TransaccionRow.module.css', '.mobilePendingBadge', 'chip-badge'],
  ['components/transacciones/TransaccionRow.module.css', '.paymentMethod', 'eyebrow'],
  ['components/transacciones/TransaccionRow.module.css', '.mobileWalletName', 'chip-badge'],
  ['components/transferencias/TransferenciaModal.module.css', '.fieldLabel', 'eyebrow'],
  ['components/transferencias/TransferenciaModal.module.css', '.summaryHeader', 'eyebrow'],
  ['components/transferencias/TransferenciaRow.module.css', '.currencyMeta', 'chip-badge'],
  ['components/transferencias/TransferenciaRow.module.css', '.exchangeBadge', 'chip-badge'],
  ['components/transferencias/TransferenciaRow.module.css', '.comisionBadge', 'chip-badge'],
  ['components/transferencias/TransferenciasFilterBar.module.css', '.dropdownTitle', 'eyebrow'],
  ['components/ui/AyudaBoton/AyudaBoton.module.css', '.ejemploEyebrow', 'eyebrow'],
  ['components/ui/CategoriaIcon.module.css', '.size16 .fallbackText', 'chip-badge'],
  ['components/ui/CategoriaIcon.module.css', '.size28 .fallbackText', 'chip-badge'],
  ['components/ui/CategoriaSelector/CategoriaSelector.module.css', '.fieldLabel', 'eyebrow'],
  ['components/ui/CategoriaSelector/CategoriaSelector.module.css', '.catName', 'chip-badge'],
  ['components/ui/CategoriaSelector/CategoriaSelector.module.css', '.selectedCatLabel', 'eyebrow'],
  ['components/ui/CollapseToggle/CollapseToggle.module.css', '.comerciosBadge', 'chip-badge'],
  ['components/ui/DateInput/DateInput.module.css', '.wheelHeaderLabel', 'eyebrow'],
  ['components/ui/DebitoAutomaticoBadge/DebitoAutomaticoBadge.module.css', '.badge', 'chip-badge'],
  ['components/ui/MontoInput/MontoInput.module.css', '.label', 'eyebrow'],
  [
    'components/ui/MontoInput/MontoInput.module.css',
    '.montoHeroCompact .monedaChipCode',
    'chip-badge',
  ],
  [
    'components/ui/MontoInput/MontoInput.module.css',
    '.montoHeroCompact .monedaChipLabel',
    'chip-badge',
  ],
  ['components/ui/PageSummaryBar/PageSummaryBar.module.css', '.label', 'eyebrow'],
  ['components/ui/PageSummaryBar/PageSummaryBar.module.css', '.stripLabel', 'eyebrow'],
  ['components/ui/SegmentedControl.module.css', '.badge', 'chip-badge'],
  ['components/ui/TimeInput/TimeInput.module.css', '.wheelHeaderLabel', 'eyebrow'],
  ['pages/admin/AnimacionPreviewPage.module.css', '.adminBadge', 'chip-badge'],
  ['pages/admin/AnimacionPreviewPage.module.css', '.celestialBadge', 'chip-badge'],
  ['pages/admin/AnimacionPreviewPage.module.css', '.phaseBadge', 'chip-badge'],
  ['pages/admin/AnimacionPreviewPage.module.css', '.controlLabel', 'eyebrow'],
  ['pages/app/analisis/ComparativaCiclosCard.module.css', '.barTag', 'grafico'],
  ['pages/app/analisis/ComparativaCiclosCard.module.css', '.selectLabel', 'grafico'],
  ['pages/app/analisis/ComparativaCiclosCard.module.css', '.vsBadge', 'grafico'],
  ['pages/app/analisis/EditorSeriesEvolucionModal.module.css', '.chipSubType', 'grafico'],
  ['pages/app/analisis/EvolucionCiclosCard.module.css', '.legendItemStatic', 'grafico'],
  ['pages/app/analisis/EvolucionCiclosCard.module.css', '.legendChip', 'grafico'],
  ['pages/app/analisis/FiltrosAnalisis.module.css', '.sideBlockTitle', 'eyebrow'],
  ['pages/app/analisis/MisInformesTab.module.css', '.blockChipsLabel', 'grafico'],
  ['pages/app/analisis/MisInformesTab.module.css', '.blockMiniChip', 'grafico'],
  ['pages/app/analisis/MisInformesTab.module.css', '.statusBadge', 'grafico'],
  ['pages/app/analisis/MisInformesTab.module.css', '.sectionHeaderTitle', 'eyebrow'],
  ['pages/app/analisis/MisInformesTab.module.css', '.fieldLabel', 'grafico'],
  ['pages/app/analisis/MisInformesTab.module.css', '.labelSub', 'grafico'],
  ['pages/app/analisis/MisInformesTab.module.css', '.blocksCounterBadge', 'grafico'],
  ['pages/app/billeteras/BilleteraDetallePage.module.css', '.principal', 'eyebrow'],
  ['pages/app/billeteras/BilleteraDetallePage.module.css', '.headerSaldoLabel', 'eyebrow'],
  ['pages/app/billeteras/BilleteraDetallePage.module.css', '.ghostInner span', 'eyebrow'],
  ['pages/app/billeteras/BilleteraDetallePage.module.css', '.rendimientoTitle', 'eyebrow'],
  ['pages/app/billeteras/BilleteraDetallePage.module.css', '.rendimientoTnaTag', 'chip-badge'],
  ['pages/app/billeteras/BilleterasPage.module.css', '.cardLabel', 'eyebrow'],
  ['pages/app/billeteras/BilleterasPage.module.css', '.cardBadge', 'chip-badge'],
  ['pages/app/dashboard/DashboardPage.parte2.css', '.proyBadge', 'chip-badge'],
  ['pages/app/dashboard/DashboardPage.parte2.css', '.appleCalendarMonth', 'eyebrow'],
  ['pages/app/dashboard/DashboardPage.parte2.css', '.pendingBadge', 'chip-badge'],
  ['pages/app/dashboard/DashboardPage.parte2.css', '.urgentBadge', 'chip-badge'],
  ['pages/app/dashboard/DashboardPage.parte2.css', '.vencidoBadge', 'chip-badge'],
  ['pages/app/dashboard/DashboardPage.parte3.css', '.itemTypeBadge', 'chip-badge'],
  ['pages/app/dashboard/DashboardPage.parte3.css', '.disponibleRealLabel', 'eyebrow'],
  ['pages/app/dashboard/DashboardPage.parte3.css', '.whatsappBannerBadge', 'chip-badge'],
  ['pages/app/metas/GoalsBarChart.module.css', '.chartSubtitle', 'chip-badge'],
  ['pages/app/metas/GoalsBarChart.module.css', '.sheetBadge', 'grafico'],
  ['pages/app/perfil/components/TabFinanzas.module.css', '.comerciosBadge', 'chip-badge'],
  ['pages/app/perfil/components/TabFinanzas.module.css', '.cicloAdjustBadge', 'chip-badge'],
  ['pages/app/perfil/components/TabNotificaciones.module.css', '.badgeHighlight', 'chip-badge'],
  ['pages/app/perfil/components/TabSeguridad.module.css', '.badgeVerified', 'chip-badge'],
  ['pages/app/perfil/components/TabSeguridad.module.css', '.badgePending', 'chip-badge'],
  ['pages/app/perfil/components/TabSeguridad.module.css', '.badgeNeutral', 'chip-badge'],
  ['pages/app/perfil/components/TabSeguridad.module.css', '.fieldLabel', 'eyebrow'],
  ['pages/app/perfil/components/TabSeguridad.module.css', '.reqTitle', 'eyebrow'],
  ['pages/app/perfil/PerfilPage.parte1.css', '.statusChip', 'chip-badge'],
  ['pages/app/perfil/PerfilPage.parte1.css', '.chipSub', 'chip-badge'],
  ['pages/app/perfil/PerfilPage.parte1.css', '.glanceItem', 'chip-badge'],
  ['pages/app/perfil/PerfilPage.parte1.css', '.glanceValue', 'chip-badge'],
  ['pages/app/perfil/PerfilPage.parte1.css', '.glanceSep', 'chip-badge'],
  ['pages/app/perfil/PerfilPage.parte1.css', '.glancePill', 'chip-badge'],
  ['pages/app/perfil/PerfilPage.parte1.css', '.verifiedBadge', 'chip-badge'],
  ['pages/app/perfil/PerfilPage.parte2.css', '.unverifiedBadge', 'chip-badge'],
  ['pages/app/perfil/PerfilPage.parte2.css', '.lockedTag', 'chip-badge'],
  ['pages/app/perfil/PerfilPage.parte2.css', '.rateLabel', 'eyebrow'],
  ['pages/app/perfil/PerfilPage.parte2.css', '.pwChecklistTitle', 'eyebrow'],
  ['pages/app/perfil/PerfilPage.parte3.css', '.currentSessionTag', 'chip-badge'],
  ['pages/app/perfil/PerfilPage.parte3.css', '.channelPill', 'chip-badge'],
  ['pages/app/perfil/PerfilPage.parte3.css', '.fieldLabel', 'eyebrow'],
  ['pages/app/presupuestos/BudgetBarChart.module.css', '.chartSubtitle', 'chip-badge'],
  ['pages/app/presupuestos/BudgetBarChart.module.css', '.sheetBadge', 'grafico'],
  ['pages/app/presupuestos/BudgetCard.module.css', '.currencyTag, .periodTag', 'chip-badge'],
  ['pages/app/presupuestos/BudgetCard.module.css', '.statusPillPaused', 'chip-badge'],
  ['pages/app/presupuestos/BudgetCard.module.css', '.statusPillSuperado', 'chip-badge'],
  ['pages/app/presupuestos/BudgetCard.module.css', '.statusPillAlerta', 'chip-badge'],
  ['pages/app/presupuestos/BudgetCard.module.css', '.chip', 'chip-badge'],
  ['pages/app/presupuestos/BudgetCard.module.css', '.chipMore', 'chip-badge'],
  ['pages/app/presupuestos/BudgetCard.module.css', '.metricsLabel', 'eyebrow'],
  ['pages/app/presupuestos/BudgetHistoryModal.module.css', '.statusBadge', 'chip-badge'],
  ['pages/app/suscripciones/SuscripcionesPage.module.css', '.cardLabel', 'eyebrow'],
  ['pages/app/suscripciones/SuscripcionesPage.module.css', '.cardBadge', 'chip-badge'],
  ['pages/app/transacciones/TransaccionesPage.module.css', '.heroLabel', 'eyebrow'],
];

interface HallazgoFont {
  archivo: string;
  selector: string;
  px: number;
  raw: string;
}

function listarCss(dir: string, acc: string[] = []): string[] {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    const norm = full.replace(/\\/g, '/');
    if (norm.includes('/pages/admin/diseno/')) continue;
    if (ent.isDirectory()) {
      listarCss(full, acc);
    } else if (ent.name.endsWith('.css') && !ent.name.includes('.test.')) {
      acc.push(full);
    }
  }
  return acc;
}

function parsearPx(val: string): number | null {
  const v = val.trim();
  const pxM = v.match(/^(\d+(?:\.\d+)?)px$/);
  if (pxM) return Number(pxM[1]);
  const remM = v.match(/^(\d+(?:\.\d+)?)rem$/);
  if (remM) return Number((Number(remM[1]) * 16).toFixed(2));
  const clampM = v.match(/^clamp\(\s*(\d+(?:\.\d+)?)px/);
  if (clampM) return Number(clampM[1]);
  return null;
}

function escanearMenoresA12(): HallazgoFont[] {
  const res: HallazgoFont[] = [];
  for (const file of listarCss(SRC_DIR)) {
    const rel = path.relative(SRC_DIR, file).replace(/\\/g, '/');
    const clean = fs
      .readFileSync(file, 'utf-8')
      .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
    let i = 0;
    const stack: string[] = [];
    while (i < clean.length) {
      const ch = clean[i];
      if (ch === '{') {
        let s = i - 1;
        while (s >= 0 && !'{};'.includes(clean[s])) s--;
        stack.push(clean.slice(s + 1, i).trim());
        i++;
      } else if (ch === '}') {
        stack.pop();
        i++;
      } else if (clean.slice(i, i + 10).toLowerCase() === 'font-size:') {
        const semi = clean.indexOf(';', i);
        const close = clean.indexOf('}', i);
        const end =
          semi !== -1 && (close === -1 || semi < close) ? semi : close;
        const fin = end === -1 ? clean.length : end;
        const val = clean
          .slice(i + 10, fin)
          .replace(/!important/gi, '')
          .trim();
        const px = parsearPx(val);
        if (px !== null && px > 0 && px < 12) {
          const sel =
            stack
              .filter((x) => !x.startsWith('@'))
              .join(' ')
              .replace(/\s+/g, ' ')
              .trim() || '(root)';
          res.push({ archivo: rel, selector: sel, px, raw: val });
        }
        i = fin > i ? fin : i + 10;
      } else {
        i++;
      }
    }
  }
  return res;
}

describe('Letra mínima (fase_k2_noche — Parte F)', () => {
  const hallazgos = escanearMenoresA12();

  it('LM.1: ningún .css de src (sin admin/diseno) tiene font-size < 11px', () => {
    const menores11 = hallazgos
      .filter((h) => h.px < 11)
      .map((h) => `${h.archivo} ${h.selector} -> ${h.raw} (${h.px}px)`);
    expect(menores11).toEqual([]);
  });

  it('LM.2: cada font-size < 12px está en EXCEPCIONES (archivo + selector + categoría)', () => {
    const permitidas = new Set(EXCEPCIONES.map(([a, s]) => `${a}::${s}`));
    const noListadas = hallazgos
      .filter((h) => !permitidas.has(`${h.archivo}::${h.selector}`))
      .map((h) => `${h.archivo}::${h.selector} (${h.raw})`);
    expect(noListadas).toEqual([]);
  });

  it('LM.3: EXCEPCIONES no tiene entradas huérfanas que ya no existen', () => {
    const existentes = new Set(hallazgos.map((h) => `${h.archivo}::${h.selector}`));
    const huerfanas = EXCEPCIONES
      .filter(([a, s]) => !existentes.has(`${a}::${s}`))
      .map(([a, s]) => `${a}::${s}`);
    expect(huerfanas).toEqual([]);
  });
});
