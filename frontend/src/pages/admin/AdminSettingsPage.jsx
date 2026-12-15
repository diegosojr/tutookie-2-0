import { useState } from 'react'
import { processImageFile, MAX_FILE_SIZE_MB } from '../../utils/image.js'
import {
  saveImages,
  readLegacyImages,
  clearLegacyImages,
} from '../../services/settingsService.js'
import { useStore } from '../../hooks/useStore.js'

// Cartão para enviar, ver e restaurar uma imagem das configurações.
function ImageSetting({
  id,
  title,
  description,
  value,
  isCustom,
  processOptions,
  previewClass,
  onChange,
}) {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)
  const [failedSrc, setFailedSrc] = useState('')

  async function handleFile(event) {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return

    setBusy(true)
    setMessage(null)

    try {
      const dataUrl = await processImageFile(file, processOptions)
      await onChange(dataUrl)
      setMessage({ type: 'success', text: 'Imagem salva com sucesso.' })
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    } finally {
      setBusy(false)
      input.value = '' // permite escolher o mesmo arquivo de novo
    }
  }

  async function handleRestore() {
    setBusy(true)
    setMessage(null)

    try {
      await onChange('')
      setMessage({ type: 'success', text: 'Voltou para a imagem padrão.' })
    } catch (error) {
      setMessage({ type: 'error', text: error.message })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="image-setting" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{title}</h2>
      <p className="field__hint">{description}</p>

      <div className={`image-setting__preview ${previewClass}`}>
        {value && failedSrc !== value ? (
          <img
            src={value}
            alt={`Imagem atual: ${title}`}
            onError={() => setFailedSrc(value)}
          />
        ) : (
          <p>Nenhuma imagem disponível.</p>
        )}
      </div>

      <p className="field__hint">
        {isCustom
          ? 'Imagem enviada pelo painel (aparece para todos os clientes).'
          : 'Imagem padrão do projeto (pasta public/images).'}
      </p>

      <div className="field">
        <label htmlFor={`${id}-file`}>Escolher nova imagem</label>
        <input
          id={`${id}-file`}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFile}
          disabled={busy}
          aria-describedby={`${id}-hint`}
        />
        <p className="field__hint" id={`${id}-hint`}>
          JPG, PNG ou WebP, de até {MAX_FILE_SIZE_MB} MB.
        </p>
      </div>

      {busy && (
        <p className="field__hint" role="status">
          Processando...
        </p>
      )}

      {message && (
        <p
          className={`form-alert${message.type === 'success' ? ' form-alert--success' : ''}`}
          role={message.type === 'success' ? 'status' : 'alert'}
        >
          {message.text}
        </p>
      )}

      {isCustom && (
        <button
          type="button"
          className="btn btn--secondary btn--small"
          onClick={handleRestore}
          disabled={busy}
        >
          Voltar à imagem padrão
        </button>
      )}
    </section>
  )
}

function AdminSettingsPage() {
  const { images, customImages, updateImages } = useStore()
  // Imagens enviadas na versão antiga, que ficaram só neste navegador
  const [legacy, setLegacy] = useState(() => readLegacyImages())
  const [legacyBusy, setLegacyBusy] = useState(false)
  const [legacyError, setLegacyError] = useState('')

  async function update(key, value) {
    updateImages(await saveImages({ [key]: value }))
  }

  async function publishLegacy() {
    setLegacyBusy(true)
    setLegacyError('')
    try {
      updateImages(await saveImages(legacy))
      discardLegacy()
    } catch (error) {
      setLegacyError(error.message)
    } finally {
      setLegacyBusy(false)
    }
  }

  function discardLegacy() {
    clearLegacyImages()
    setLegacy(null)
  }

  return (
    <section className="settings-page">
      <h1>Imagens da loja</h1>
      <p>
        Envie a logomarca, o banner e o ícone da aba. As imagens enviadas são
        reduzidas automaticamente e aparecem para todos os clientes. Sem envio, o
        site usa as imagens padrão da pasta <code>public/images</code>.
      </p>

      {legacy && (
        <section className="image-setting" aria-labelledby="legacy-title">
          <h2 id="legacy-title">Imagens salvas só neste navegador</h2>
          <p className="field__hint">
            Você enviou imagens em uma versão anterior do site, e os clientes
            nunca viram. Quer publicar para todos?
          </p>
          <div className="legacy-images">
            {Object.entries(legacy).map(([key, src]) => (
              <img key={key} src={src} alt={`Imagem antiga: ${key}`} />
            ))}
          </div>
          {legacyError && (
            <p className="form-alert" role="alert">
              {legacyError}
            </p>
          )}
          <div className="admin-table__actions">
            <button
              type="button"
              className="btn btn--small"
              onClick={publishLegacy}
              disabled={legacyBusy}
            >
              {legacyBusy ? 'Publicando...' : 'Publicar para todos'}
            </button>
            <button
              type="button"
              className="btn btn--secondary btn--small"
              onClick={discardLegacy}
              disabled={legacyBusy}
            >
              Descartar
            </button>
          </div>
        </section>
      )}

      <ImageSetting
        id="logo"
        title="Logomarca"
        description="Aparece no rodapé no lugar do texto. Prefira PNG com fundo transparente."
        value={images.logo}
        isCustom={Boolean(customImages.logo)}
        processOptions={{ maxSize: 600, format: 'png' }}
        previewClass="image-setting__preview--logo"
        onChange={(value) => update('logo', value)}
      />

      <ImageSetting
        id="banner"
        title="Banner da página inicial"
        description="Tamanho recomendado: 1600 × 640 px (proporção 5:2)."
        value={images.banner}
        isCustom={Boolean(customImages.banner)}
        processOptions={{ maxSize: 1600, format: 'jpeg', quality: 0.8 }}
        previewClass="image-setting__preview--banner"
        onChange={(value) => update('banner', value)}
      />

      <ImageSetting
        id="favicon"
        title="Ícone da aba do navegador"
        description="Use uma imagem quadrada, como o mascote. O centro da imagem é recortado em formato quadrado."
        value={images.favicon}
        isCustom={Boolean(customImages.favicon)}
        processOptions={{ maxSize: 128, format: 'png', square: true }}
        previewClass="image-setting__preview--icon"
        onChange={(value) => update('favicon', value)}
      />
    </section>
  )
}

export default AdminSettingsPage