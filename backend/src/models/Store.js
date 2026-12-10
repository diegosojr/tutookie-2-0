import mongoose from 'mongoose'

// Configurações da loja: existe um único registro, com id "loja".
const storeSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'loja' },
    // WhatsApp com código do país e DDD, só números
    whatsapp: { type: String, default: '5583999597702' },
    pixChave: { type: String, default: '' },
    pixNome: { type: String, default: 'Tutookie Cookies' },
  },
  { timestamps: true },
)

export default mongoose.model('Store', storeSchema)