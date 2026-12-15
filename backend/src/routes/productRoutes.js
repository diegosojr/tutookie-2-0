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
  reorderProducts,
} from '../controllers/productController.js'

const router = Router()

router.get('/', asyncHandler(listProducts))
router.get('/:id', asyncHandler(getProduct))

router.post('/', authenticate, authorize('admin'), asyncHandler(createProduct))
// "/ordem" antes de "/:id", para não ser lido como um id
router.put('/ordem', authenticate, authorize('admin'), asyncHandler(reorderProducts))
router.put('/:id', authenticate, authorize('admin'), asyncHandler(updateProduct))
router.delete('/:id', authenticate, authorize('admin'), asyncHandler(deleteProduct))

export default router