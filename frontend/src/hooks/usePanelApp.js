import { useEffect } from 'react'

const TAGS = [
  ['link', { rel: 'manifest', href: '/painel.webmanifest' }],
  ['link', { rel: 'apple-touch-icon', href: '/images/painel-180.png' }],
  ['meta', { name: 'apple-mobile-web-app-title', content: 'Painel Tutookie' }],
  ['meta', { name: 'apple-mobile-web-app-capable', content: 'yes' }],
  ['meta', { name: 'mobile-web-app-capable', content: 'yes' }],
  ['meta', { name: 'theme-color', content: '#48301c' }],
]

// Com o painel aberto, "Adicionar à Tela de Início" cria um ícone que abre em
// tela cheia, como um aplicativo. As páginas da loja não recebem estas marcas.
export function usePanelApp() {
  useEffect(() => {
    const elements = TAGS.map(([tag, attributes]) =>
      Object.assign(document.createElement(tag), attributes),
    )
    document.head.append(...elements)
    return () => elements.forEach((element) => element.remove())
  }, [])
}
