import { Outlet } from 'react-router-dom'
import AppLayout from '@/components/layout/AppLayout/AppLayout'
import { RouteTransition } from '@/components/ui/RouteTransition/RouteTransition'

export default function AppWrapper() {
  return (
    <AppLayout>
      <RouteTransition>
        <Outlet />
      </RouteTransition>
    </AppLayout>
  )
}
