import { useNavigate } from 'react-router-dom'
import { Home, ArrowLeft, AlertCircle } from '@/components/ui/icons'
import { useAuth } from '@/hooks/useAuth'
import { AtmosphericBackground, AtmosphericCard, Button, ButtonLink } from '@/components/ui'
import styles from './NotFoundPage.module.css'
import { useTituloPagina } from '@/hooks/useTituloPagina'

export default function NotFoundPage() {
  useTituloPagina('Página no encontrada')
  const { isAuthenticated, isLoading } = useAuth()
  const navigate = useNavigate()

  const destination = (!isLoading && !isAuthenticated) ? '/login' : '/app/dashboard'

  return (
    <AtmosphericBackground role="main">
      <AtmosphericCard className={styles.cardEnter}>
        <div className={styles.iconWrapper} aria-hidden="true">
          <AlertCircle size={32} />
        </div>
        <h1 className={styles.title}>404</h1>
        <h2 className={styles.subtitle}>Esta página no existe</h2>
        <p className={styles.text}>
          La dirección a la que querés entrar no está disponible, se movió o nunca existió.
        </p>
        <div className={styles.actions}>
          <ButtonLink to={destination} variant="primary" shape="pill" fullWidth leftIcon={<Home size={16} />}>
            Volver al inicio
          </ButtonLink>
          <Button variant="secondary" shape="pill" fullWidth leftIcon={<ArrowLeft size={16} />} onClick={() => navigate(-1)}>
            Volver atrás
          </Button>
        </div>
      </AtmosphericCard>
    </AtmosphericBackground>
  )
}
