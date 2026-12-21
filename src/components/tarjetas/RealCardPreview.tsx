import React, { useId } from 'react'
import styles from './TarjetaModal.module.css'
import { getCardLogoUrl, findCardBrandByNombre, resolveModernCardBackground } from '@/lib/utils/tarjetas.utils'

// Logos de redes
import visaLogo from '@/assets/redes/visa.png'
import mastercardLogo from '@/assets/redes/mastercard.png'
import amexLogo from '@/assets/redes/amex.png'
import cabalLogo from '@/assets/redes/cabal.png'
import naranjaLogo from '@/assets/redes/naranjax.png'

const RED_LOGOS: Record<string, string> = {
  visa: visaLogo,
  mastercard: mastercardLogo,
  amex: amexLogo,
  cabal: cabalLogo,
  naranja: naranjaLogo
}

interface RealCardPreviewProps {
  ultimos4: string
  red: string
  titular: string
  diaCierre?: number
  diaVencimiento?: number
  color: string
  billeteraNombre: string
  proximoCierre?: string
  proximoVencimiento?: string
  /** Suprime la sombra propia cuando la tarjeta vive dentro de SelectableSurface */
  flat?: boolean
  className?: string
}

export const RealCardPreview: React.FC<RealCardPreviewProps> = ({
  ultimos4,
  red,
  titular,
  diaCierre = 10,
  diaVencimiento = 3,
  color,
  billeteraNombre,
  proximoCierre,
  proximoVencimiento,
  flat = false,
  className = '',
}) => {
  const chipClipId = useId()
  const chipGradId = useId()
  const walletLabel = billeteraNombre || 'ARGENTUM'
  const formatDDMM = (isoDateStr?: string): string | null => {
    if (!isoDateStr) return null
    if (isoDateStr.includes('/') && isoDateStr.length >= 3) return isoDateStr
    const clean = isoDateStr.split('T')[0]
    const parts = clean.split('-')
    if (parts.length === 3) {
      const [, month, day] = parts
      return `${day}/${month}`
    }
    return null
  }

  const cierreTexto = proximoCierre && formatDDMM(proximoCierre) ? formatDDMM(proximoCierre) : `día ${diaCierre}`
  const vencimientoTexto = proximoVencimiento && formatDDMM(proximoVencimiento) ? formatDDMM(proximoVencimiento) : `día ${diaVencimiento}`
  let logo = RED_LOGOS[red]
  if (red === 'visa') {
    logo = getCardLogoUrl('visa_tarjeta_negro.svg') || visaLogo
  } else if (red === 'amex') {
    const colorLower = (color || '').toLowerCase()
    const nameLower = (titular || '').toLowerCase()
    const isBlack = colorLower.includes('#1a1a1b') || colorLower.includes('#000000') || nameLower.includes('black') || nameLower.includes('signature')
    
    logo = isBlack 
      ? (getCardLogoUrl('amex_tarjeta_black.svg') || amexLogo)
      : (getCardLogoUrl('amex_tarjeta.svg') || amexLogo)
  } else if (red === 'mastercard') {
    logo = getCardLogoUrl('master_tarjeta.svg') || mastercardLogo
  }
  
  // Logo del banco emisor
  const bankBrand = findCardBrandByNombre(billeteraNombre)
  const bankLogoUrl = bankBrand ? getCardLogoUrl(bankBrand.logoPath) : ''
  
  // Resolver degradé refinado con iluminación ambiental sutil
  const { background, isDarkText, isGoldOrLight } = resolveModernCardBackground(color, billeteraNombre)
  const textColor = isDarkText ? 'var(--on-light-text)' : 'var(--on-dark-text)'
  const labelColor = isDarkText ? 'var(--on-light-muted)' : 'var(--on-dark-muted)'

  // Reglas de contraste para el logo de red (placa semántica en lugar de filter: invert(1))
  let shouldUseNetworkLightPlate = false
  let shouldApplyGrayscaleFilter = false
  if (red === 'visa') {
    const colorLower = (color || '').toLowerCase()
    const nameLower = (titular || '').toLowerCase()
    const isGoldCard = colorLower.includes('#d4af37') || colorLower.includes('#c5a028') || colorLower.includes('#dfb756') || nameLower.includes('gold')
    const isSilverCard = colorLower.includes('#e5e4e2') || colorLower.includes('#b4b4b4') || colorLower.includes('#e2e8f0') || nameLower.includes('silver') || nameLower.includes('platinum') || nameLower.includes('platino')
    const isBlackCard = colorLower.includes('#1a1a1b') || colorLower.includes('#000000') || nameLower.includes('black') || nameLower.includes('signature')
    
    const isGalicia = (billeteraNombre || '').toLowerCase().includes('galicia')
    const isGaliciaNormal = isGalicia && !isGoldCard && !isSilverCard && !isBlackCard
    
    if (isGaliciaNormal) {
      shouldUseNetworkLightPlate = true
    } else if (isGoldCard || isSilverCard) {
      shouldUseNetworkLightPlate = false
    } else if (isBlackCard) {
      shouldUseNetworkLightPlate = true
    } else {
      shouldUseNetworkLightPlate = !isDarkText
    }
  } else if (red === 'mastercard') {
    const colorLower = (color || '').toLowerCase()
    const nameLower = (titular || '').toLowerCase()
    const isBlackCard = colorLower.includes('#1a1a1b') || colorLower.includes('#000000') || nameLower.includes('black') || nameLower.includes('signature')
    if (isBlackCard) {
      shouldApplyGrayscaleFilter = true
    }
  }

  // Reglas de contraste para el logo de banco sobre tarjetas claras
  let shouldDarkenBankLogo = false
  if (bankBrand?.id === 'galicia') {
    const colorLower = (color || '').toLowerCase()
    const nameLower = (titular || '').toLowerCase()
    const isGoldCard = colorLower.includes('#d4af37') || colorLower.includes('#c5a028') || colorLower.includes('#dfb756') || nameLower.includes('gold')
    const isSilverCard = colorLower.includes('#e5e4e2') || colorLower.includes('#b4b4b4') || colorLower.includes('#e2e8f0') || nameLower.includes('silver') || nameLower.includes('platinum') || nameLower.includes('platino')
    
    if (isGoldCard || isSilverCard) {
      shouldDarkenBankLogo = true
    } else {
      shouldDarkenBankLogo = false
    }
  }

  // Fondo con iluminación ambiental fina
  const compositeBackground = `radial-gradient(ellipse at 25% 0%, var(--on-dark-surface) 0%, transparent 65%), ${background}`
  
  return (
    <div 
      className={`${styles.realCard} ${flat ? styles.realCardFlat : ''} ${className}`.trim()} 
      style={{ background: compositeBackground }}
    >
      {/* ── Contenido de la Tarjeta ── */}
      <div className={styles.cardTop}>
        {bankLogoUrl ? (
          <img
            src={bankLogoUrl}
            alt={billeteraNombre}
            className={`${styles.bankLogoImg}${shouldDarkenBankLogo ? ` ${styles.bankLogoOnLight}` : ''}`}
          />
        ) : (
          <div 
            className={styles.walletNamePreview} 
            style={{ color: textColor }}
            title={walletLabel}
          >
            {walletLabel.toUpperCase()}
          </div>
        )}
      </div>
      
      <div className={styles.cardMid}>
        <div className={styles.chipContainer}>
          {/* Chip EMV limpio y fino */}
          <svg viewBox="0 0 100 74" className={styles.chipSvg} overflow="visible" aria-hidden="true">
            <defs>
              <linearGradient id={chipGradId} x1="0%" y1="0%" x2="100%" y2="100%">
                {isGoldOrLight ? (
                  <>
                    <stop offset="0%" stopColor="#F5E6A3" />
                    <stop offset="100%" stopColor="#C49E46" />
                  </>
                ) : (
                  <>
                    <stop offset="0%" stopColor="#F8FAFC" />
                    <stop offset="100%" stopColor="#CBD5E1" />
                  </>
                )}
              </linearGradient>
              <clipPath id={chipClipId}>
                <rect x="0" y="0" width="100" height="74" rx="10" />
              </clipPath>
            </defs>
            <rect x="0" y="0" width="100" height="74" rx="10" fill={`url(#${chipGradId})`} />
            
            <g stroke="rgba(0,0,0,0.35)" strokeWidth="2" strokeLinecap="butt" clipPath={`url(#${chipClipId})`}>
              <path d="M 0 25 L 34 25" />
              <path d="M 0 49 L 34 49" />
              <path d="M 66 25 L 100 25" />
              <path d="M 66 49 L 100 49" />
              <path d="M 50 10 C 33 18, 33 56, 50 64 C 67 56, 67 18, 50 10 Z" fill="none" />
              <path d="M 50 0 L 50 10" />
              <path d="M 50 64 L 50 74" />
              <circle cx="50" cy="22" r="2.5" fill="rgba(0,0,0,0.35)" />
            </g>
          </svg>
          
          {/* Ondas Contactless */}
          <div className={styles.contactless} style={{ color: textColor }}>
            <svg 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2.5" 
              strokeLinecap="round" 
              overflow="visible"
              aria-hidden="true"
              className={styles.contactlessSvg}
            >
              <path d="M 6 9 Q 8.5 12 6 15" />
              <path d="M 10 6.5 Q 13.5 12 10 17.5" />
              <path d="M 14 4 Q 18.5 12 14 20" />
              <path d="M 18 1.5 Q 23.5 12 18 22.5" />
            </svg>
          </div>
        </div>
      </div>
      
      {/* Número de tarjeta */}
      <div 
        className={styles.cardNumber}
        style={{ color: textColor }}
      >
        XXXX  XXXX  XXXX  {ultimos4 ? ultimos4.padStart(4, '•') : '••••'}
      </div>

      <div className={styles.cardBottom}>
        <div className={styles.cardInfoRow}>
          <div className={styles.cardInfoGroup}>
            <span 
              className={styles.cardInfoLabel} 
              style={{ color: labelColor }}
            >
              Cierra
            </span>
            <span 
              className={styles.cardInfoValue} 
              style={{ color: textColor }}
            >
              {cierreTexto}
            </span>
          </div>
          <div className={styles.cardInfoGroup}>
            <span 
              className={styles.cardInfoLabel} 
              style={{ color: labelColor }}
            >
              Vence
            </span>
            <span 
              className={styles.cardInfoValue} 
              style={{ color: textColor }}
            >
              {vencimientoTexto}
            </span>
          </div>
        </div>
 
        <div className={styles.networkLogoWrap}>
          {logo ? (
            <img 
              src={logo} 
              alt={red} 
              className={[
                styles.networkLogo,
                red === 'amex' ? styles.networkLogoAmex : '',
                shouldUseNetworkLightPlate ? styles.networkLogoPlate : '',
                shouldApplyGrayscaleFilter ? styles.networkLogoMono : '',
              ].filter(Boolean).join(' ')}
            />
          ) : (
            <span 
              className={styles.networkLogoFallback}
              style={{ color: textColor }}
            >
              {(red || '').toUpperCase()}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export default RealCardPreview
