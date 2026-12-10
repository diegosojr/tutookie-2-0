import { Router } from 'express'
import asyncHandler from '../utils/asyncHandler.js'
import authenticate from '../middlewares/authenticate.js'
import authorize from '../middlewares/authorize.js'
import {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/productController.js'

const router = Router()

router.get('/', asyncHandler(listProducts))
router.get('/:id', asyncHandler(getProduct))

router.post('/', authenticate, authorize('admin'), asyncHandler(createProduct))
router.put('/:id', authenticate, authorize('admin'), asyncHandler(updateProduct))
router.delete('/:id', authenticate, authorize('admin'), asyncHandler(deleteProduct))

export default router