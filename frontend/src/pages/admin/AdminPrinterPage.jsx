import { useEffect, useState } from 'react'
import { useDeviceSettings } from '../../hooks/useDeviceSettings.js'
import { useStore } from '../../hooks/useStore.js'
import { ringBell } from '../../utils/bell.js'
import { saveDeviceSettings } from '../../utils/deviceSettings.js'
import {
  LOGO_STYLES,
  prepareLogo,
  printLogoTest,
  printOrder,
} from '../../utils/printer.js'
import { buildReceipt, SAMPLE_ORDER } from '../../utils/receipt.js'

function AdminPrinterPage() {
  const settings = useDeviceSettings()
  const { images } = useStore()
  const [logo, setLogo] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    prepareLogo(images.logo, settings.largura, settings.logomarca).then((result) => {
      if (!cancelled) setLogo(result)
    })
    return () => {
      cancelled = true
    }
  }, [images.logo, settings.largura, settings.logomarca])

  async function handleTest(print) {
    setError('')
    try {
      await print()
    } catch {
      setError('Não foi possível abrir a impressão neste navegador.')
    }
  }

  return (
    <section className="printer-page">
      <div>
        <h1>Impressora e som</h1>
        <p>
          Estas opções valem só para <strong>este aparelho</strong>. Funciona com
          qualquer impressora instalada no Windows.
        </p>

        <div className="product-form">
          <div className="field field--check">
            <input
              id="aparelho-imprimir"
              type="checkbox"
              checked={settings.imprimir}
              onChange={(event) =>
                saveDeviceSettings({ imprimir: event.target.checked })
              }
            />
            <label htmlFor="aparelho-imprimir">
              Este computador imprime os pedidos aceitos
            </label>
          </div>
          <p className="field__hint">
            Marque só no computador ligado à impressora. Você pode aceitar o
            pedido pelo celular: quem imprime é este computador, com o painel
            aberto.
          </p>

          <div className="form-row">
            <div className="field">
              <label htmlFor="aparelho-largura">Largura do papel</label>
              <select
                id="aparelho-largura"
                value={settings.largura}
                onChange={(event) =>
                  saveDeviceSettings({ largura: Number(event.target.value) })
                }
              >
                <option value={58}>58 mm (bobina fina)</option>
                <option value={80}>80 mm (bobina larga)</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="aparelho-letra">Tamanho da letra</label>
              <select
                id="aparelho-letra"
                value={settings.letra}
                onChange={(event) =>
                  saveDeviceSettings({ letra: event.target.value })
                }
              >
                <option value="minima">Muito pequena</option>
                <option value="pequena">Pequena</option>
                <option value="media">Média</option>
                <option value="grande">Grande</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="aparelho-protecao">Proteção no começo do cupom</label>
            <select
              id="aparelho-protecao"
              value={settings.protecao}
              onChange={(event) =>
                saveDeviceSettings({ protecao: event.target.value })
              }
            >
              <option value="desligada">Desligada</option>
              <option value="normal">Normal (1,5 cm de papel)</option>
              <option value="reforcada">Reforçada (3 cm de papel)</option>
            </select>
            <p className="field__hint">
              Evita que saiam símbolos estranhos no lugar da logomarca. Se ainda
              saírem, use a reforçada. Se a sua impressora não tiver esse
              problema, desligue para economizar papel.
            </p>
          </div>

          <div className="field">
            <label htmlFor="aparelho-logomarca">Logomarca no cupom</label>
            <select
              id="aparelho-logomarca"
              value={settings.logomarca}
              onChange={(event) =>
                saveDeviceSettings({ logomarca: event.target.value })
              }
            >
              {LOGO_STYLES.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
              <option value="sem">Sem logomarca</option>
            </select>
            <p className="field__hint">
              &quot;Testar logomarcas&quot; imprime todas, para você comparar.
            </p>
          </div>

          <div className="field field--check">
            <input
              id="aparelho-som"
              type="checkbox"
              checked={settings.som}
              onChange={(event) =>
                saveDeviceSettings({ som: event.target.checked })
              }
            />
            <label htmlFor="aparelho-som">
              Tocar neste aparelho quando chegar pedido
            </label>
          </div>

          {error && (
            <p className="form-alert" role="alert">
              {error}
            </p>
          )}

          <div className="form-actions">
            <button
              type="button"
              className="btn"
              onClick={() => handleTest(() => printOrder(SAMPLE_ORDER, images.logo))}
            >
              Imprimir teste
            </button>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => handleTest(() => printLogoTest(images.logo))}
            >
              Testar logomarcas
            </button>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => ringBell()}
            >
              Testar som
            </button>
          </div>
        </div>

        <div className="detail-card">
          <h2>Como trocar de impressora</h2>
          <ol>
            <li>Instale a impressora nova no Windows.</li>
            <li>
              No Windows, abra Configurações → Bluetooth e dispositivos →
              Impressoras e scanners, escolha a impressora e clique em
              &quot;Definir como padrão&quot;.
            </li>
            <li>Volte aqui, escolha a largura do papel e imprima um teste.</li>
          </ol>
          <p className="field__hint">
            Para imprimir sem abrir a janela de impressão, use o atalho
            &quot;Painel Tutookie&quot; da área de trabalho. Sem o atalho,
            desmarque &quot;Cabeçalhos e rodapés&quot; na janela de impressão:
            eles fazem a impressora gastar papel em branco.
          </p>
        </div>
      </div>

      <div className="printer-page__preview">
        <h2>Prévia do cupom</h2>
        <iframe
          title="Prévia do cupom impresso"
          style={{ width: `${settings.largura}mm` }}
          srcDoc={buildReceipt(SAMPLE_ORDER, { ...settings, logo })}
        />
      </div>
    </section>
  )
}

export default AdminPrinterPage
