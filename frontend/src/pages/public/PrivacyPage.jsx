import { useStore } from '../../hooks/useStore.js'

function PrivacyPage() {
  const { store } = useStore()

  return (
    <article className="text-page">
      <h1>Política de privacidade</h1>
      <p className="field__hint">Atualizada em 15 de dezembro de 2026.</p>

      <p>
        Esta página explica quais dados a Tutookie Cookies (CNPJ
        63.162.562/0001-51) recebe quando você usa este site, para que eles
        servem e quais são os seus direitos, de acordo com a Lei Geral de
        Proteção de Dados (Lei nº 13.709/2018).
      </p>

      <h2>Quais dados recebemos</h2>
      <ul>
        <li>
          <strong>Ao fazer um pedido:</strong> nome, telefone, itens, forma de
          pagamento, observações e, na entrega, o endereço com ponto de
          referência.
        </li>
        <li>
          <strong>Ao criar uma conta (opcional):</strong> nome, e-mail e senha. A
          senha é guardada embaralhada: nem nós conseguimos ver qual é.
        </li>
        <li>
          <strong>Ao usar o site:</strong> o endereço de internet (IP) do seu
          aparelho, usado para proteger o site contra abusos.
        </li>
      </ul>
      <p>
        O site não pede nem guarda dados de cartão. O pagamento é combinado pelo
        WhatsApp ou feito na entrega ou retirada.
      </p>

      <h2>Para que usamos</h2>
      <ul>
        <li>preparar, entregar e cobrar o seu pedido;</li>
        <li>falar com você sobre o pedido;</li>
        <li>mostrar o histórico de pedidos na sua conta;</li>
        <li>organizar as vendas e cumprir obrigações legais;</li>
        <li>proteger o site contra fraudes e abusos.</li>
      </ul>
      <p>Não vendemos seus dados nem os usamos para propaganda de outras empresas.</p>

      <h2>Com quem compartilhamos</h2>
      <p>Só com quem é necessário para o site e o pedido funcionarem:</p>
      <ul>
        <li>quem faz a entrega, que recebe o nome, o telefone e o endereço;</li>
        <li>
          as empresas que hospedam o site e o banco de dados (Hostinger e MongoDB),
          cujos servidores podem ficar fora do Brasil;
        </li>
        <li>
          o WhatsApp, quando você escolhe enviar o pedido ou conversar por lá;
        </li>
        <li>autoridades, quando a lei exigir.</li>
      </ul>

      <h2>Por quanto tempo guardamos</h2>
      <p>
        Guardamos os dados da conta enquanto ela existir, e os dos pedidos pelo
        tempo necessário para atender você e cumprir obrigações legais. Também
        fazemos cópias de segurança, que são substituídas por cópias mais novas
        com o passar do tempo.
      </p>

      <h2>O que fica no seu aparelho</h2>
      <p>
        O site guarda no seu navegador o carrinho, o login e os dados do último
        pedido, para você não precisar preencher tudo de novo. Não usamos
        cookies de propaganda nem de rastreamento. Para apagar, limpe os dados do
        site no navegador.
      </p>

      <h2>Seus direitos</h2>
      <p>
        Você pode pedir para ver, corrigir ou apagar os seus dados, saber com quem
        foram compartilhados e tirar dúvidas. Alguns dados de pedidos podem
        precisar ser mantidos quando a lei exigir. Se achar que não foi atendido,
        você também pode procurar a Autoridade Nacional de Proteção de Dados
        (ANPD).
      </p>

      <h2>Fale com a gente</h2>
      <p>
        {store?.whatsapp ? (
          <>
            Para qualquer pedido sobre os seus dados, fale{' '}
            <a
              href={`https://wa.me/${store.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              pelo WhatsApp da loja
            </a>
            .
          </>
        ) : (
          'Para qualquer pedido sobre os seus dados, fale pelo WhatsApp da loja.'
        )}{' '}
        Para sua segurança, podemos pedir uma confirmação de que os dados são
        seus.
      </p>
    </article>
  )
}

export default PrivacyPage
