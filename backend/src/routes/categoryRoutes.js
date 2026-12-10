import { Router } from 'express'
import asyncHandler from '../utils/asyncHandler.js'
import authenticate from '../middlewares/authenticate.js'
import authorize from '../middlewares/authorize.js'
import {
  listCategories,
  getCategory,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js'

const router = Router()

// Qualquer pessoa pode consultar
router.get('/', asyncHandler(listCategories))
router.get('/:id', asyncHandler(getCategory))

// Só o administrador altera (sem login = 401; cliente = 403)
router.post('/', authenticate, authorize('admin'), asyncHandler(createCategory))
router.put('/:id', authenticate, authorize('admin'), asyncHandler(updateCategory))
router.delete('/:id', authenticate, authorize('admin'), asyncHandler(deleteCategory))

export default router