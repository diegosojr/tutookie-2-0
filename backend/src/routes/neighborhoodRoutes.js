import { Router } from 'express'
import asyncHandler from '../utils/asyncHandler.js'
import authenticate from '../middlewares/authenticate.js'
import authorize from '../middlewares/authorize.js'
import {
  listNeighborhoods,
  createNeighborhood,
  updateNeighborhood,
  deleteNeighborhood,
} from '../controllers/neighborhoodController.js'

const router = Router()

// Qualquer pessoa pode consultar (o cliente escolhe o bairro na compra)
router.get('/', asyncHandler(listNeighborhoods))

// Só o administrador altera (sem login = 401; cliente = 403)
router.post('/', authenticate, authorize('admin'), asyncHandler(createNeighborhood))
router.put('/:id', authenticate, authorize('admin'), asyncHandler(updateNeighborhood))
router.delete('/:id', authenticate, authorize('admin'), asyncHandler(deleteNeighborhood))

export default router