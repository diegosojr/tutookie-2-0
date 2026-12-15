import mongoose from 'mongoose'

export const IMAGE_FIELDS = ['logo', 'banner', 'favicon']

// Imagens da loja enviadas pelo painel: um único registro, com id "imagens".
// Campo vazio = o site usa a imagem padrão do projeto.
const storeImagesSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'imagens' },
    logo: { type: String, default: '' },
    banner: { type: String, default: '' },
    favicon: { type: String, default: '' },
  },
  { timestamps: true },
)

export default mongoose.model('StoreImages', storeImagesSchema)
