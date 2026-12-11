import { useState } from 'react'
import { readSettings } from '../services/settingsService.js'

function Footer() {
  const [logo] = useState(() => readSettings().logo)
  const [failed, setFailed] = useState(false)

  return (
    <footer className="site-footer">
      <div className="container site-footer__grid">
        <div>
          {logo && !failed ? (
            <div className="site-footer__logo">
              <img
                src={logo}
                alt="Tutookie Cookies"
                onError={() => setFailed(true)}
              />
            </div>
          ) : (
            <p className="site-footer__brand">Tutookie Cookies</p>
          )}
          <p>Cookies artesanais de Campina Grande — Paraíba.</p>
        </div>

        <address>
          <p className="site-footer__title">Onde estamos</p>
          <p>Rua Francisco Alves, 985</p>
          <p>Presidente Médici, Campina Grande — PB</p>
          <p>CEP 58417-603</p>
        </address>

        <div>
          <p className="site-footer__title">Fale com a gente</p>
          <p>
            <a
              href="https://www.instagram.com/tutookie"
              target="_blank"
              rel="noopener noreferrer"
            >
              Instagram: @tutookie
            </a>
          </p>
          <p>Tutookie Cookies · CNPJ 63.162.562/0001-51</p>
        </div>
      </div>
    </footer>
  )
}

export default Footer