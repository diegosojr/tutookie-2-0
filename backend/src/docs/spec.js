import base from './swagger.js'
import extra from './swaggerLoja.js'

// Documentação completa = a principal + bairros, pedidos, cupons e loja.
const spec = {
  ...base,
  tags: [...base.tags, ...extra.tags],
  components: {
    ...base.components,
    schemas: { ...base.components.schemas, ...extra.schemas },
  },
  paths: { ...base.paths, ...extra.paths },
}

export default spec