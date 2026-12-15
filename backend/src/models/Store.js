import mongoose from 'mongoose'
import { defaultHours } from '../utils/schedule.js'

const daySchema = new mongoose.Schema(
  {
    aberto: Boolean,
    abre: String,
    fecha: String,
    // Outros horários do mesmo dia (depois do almoço, por exemplo)
    extras: [{ _id: false, abre: String, fecha: String }],
  },
  { _id: false },
)

// Configurações da loja: existe um único registro, com id "loja".
const storeSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'loja' },
    // WhatsApp com código do país e DDD, só números
    whatsapp: { type: String, default: '5583999597702' },
    pixChave: { type: String, default: '' },
    pixNome: { type: String, default: 'Tutookie Cookies' },
    // Horário de funcionamento: 7 dias, começando no domingo
    horarios: { type: [daySchema], default: defaultHours },
    // Fecha a loja na hora, sem mexer nos horários da semana
    fechadaTemporariamente: { type: Boolean, default: false },
    // Retirada no local: só aparece para o cliente quando está ativa
    retiradaAtiva: { type: Boolean, default: false },
    retiradaEndereco: { type: String, default: '' },
    retiradaReferencia: { type: String, default: '' },
  },
  { timestamps: true },
)

export default mongoose.model('Store', storeSchema)