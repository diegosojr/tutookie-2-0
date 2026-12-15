import { useEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router'

// Abre cada página no topo. No botão "voltar", o navegador devolve a pessoa
// ao ponto em que ela estava.
export function useScrollToTop() {
  const { pathname } = useLocation()
  const navigationType = useNavigationType()

  useEffect(() => {
    if (navigationType !== 'POP') window.scrollTo(0, 0)
  }, [pathname, navigationType])
}
