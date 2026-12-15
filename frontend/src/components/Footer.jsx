import { useState } from 'react'
import { Link } from 'react-router'
import { useStore } from '../hooks/useStore.js'
import { listPeriods, WEEKDAYS, WEEK_ORDER } from '../utils/schedule.js'

function Footer() {
  const { images, store } = useStore()
  const { logo } = images
  const [failedLogo, setFailedLogo] = useState('')

  return (
    <footer className="site-footer">
      <div className="container site-footer__grid">
        <div>
          {logo && failedLogo !== logo ? (
            <div className="site-footer__logo">
              <img
                src={logo}
                alt="Tutookie Cookies"
                onError={() => setFailedLogo(logo)}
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

        {store && (
          <div>
            <p className="site-footer__title">Horário de funcionamento</p>
            <dl className="hours-list">
              {WEEK_ORDER.map((weekday) => {
                const periods = listPeriods(store.horarios[weekday])
                return (
                  <div key={weekday}>
                    <dt>{WEEKDAYS[weekday].replace('-feira', '')}</dt>
                    <dd>
                      {periods.length === 0 && 'Fechada'}
                      {periods.map((period) => (
                        <span key={period} className="hours-list__period">
                          {period}
                        </span>
                      ))}
                    </dd>
                  </div>
                )
              })}
            </dl>
          </div>
        )}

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
          <p>
            <Link to="/privacidade">Política de privacidade</Link>
          </p>
          <p>Tutookie Cookies · CNPJ 63.162.562/0001-51</p>
        </div>
      </div>
    </footer>
  )
}

export default Footer