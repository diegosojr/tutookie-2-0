import { useCallback, useEffect, useMemo, useState } from 'react'
import { StoreContext } from './StoreContext.js'
import { getStore } from '../services/orderService.js'
import {
  defaultImages,
  getImages,
  readCachedImages,
  cacheImages,
} from '../services/settingsService.js'
import { getStoreStatus } from '../utils/schedule.js'

const REFRESH_STORE_MS = 5 * 60 * 1000
const TICK_MS = 30 * 1000

// Guarda o horário de funcionamento e as imagens da loja para o site todo.
export function StoreProvider({ children }) {
  const [store, setStore] = useState(null)
  // Imagens enviadas pelo painel (null = ainda não sabemos)
  const [customImages, setCustomImages] = useState(() => readCachedImages())
  const [now, setNow] = useState(() => Date.now())

  const refreshStore = useCallback(
    () =>
      getStore()
        .then(setStore)
        .catch(() => {}), // sem a API, o aviso de horário não aparece
    [],
  )

  const updateImages = useCallback((images) => {
    setCustomImages(images)
    cacheImages(images)
  }, [])

  useEffect(() => {
    refreshStore()
    const timer = setInterval(refreshStore, REFRESH_STORE_MS)
    return () => clearInterval(timer)
  }, [refreshStore])

  useEffect(() => {
    getImages()
      .then(updateImages)
      .catch(() => setCustomImages((current) => current ?? {}))
  }, [updateImages])

  // Atualiza "aberta/fechada" sozinho, sem recarregar a página
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(timer)
  }, [])

  const value = useMemo(() => {
    const pick = (key) => customImages?.[key] || defaultImages[key]
    return {
      store,
      status: store ? getStoreStatus(store, now) : null,
      refreshStore,
      setStore,
      imagesReady: customImages !== null,
      images: {
        logo: pick('logo'),
        banner: pick('banner'),
        favicon: pick('favicon'),
      },
      customImages: customImages ?? {},
      updateImages,
    }
  }, [store, now, customImages, refreshStore, updateImages])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
