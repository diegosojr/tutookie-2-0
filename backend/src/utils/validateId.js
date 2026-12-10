import mongoose from 'mongoose'
import { httpError } from './httpError.js'

// Se o id não tiver o formato do MongoDB (24 caracteres), devolve 404.
export function assertValidId(id, message) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw httpError(404, message)
  }
}