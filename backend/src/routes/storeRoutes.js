import { Router } from 'express'
import asyncHandler from '../utils/asyncHandler.js'
import authenticate from '../middlewares/authenticate.js'
import authorize from '../middlewares/authorize.js'
import {
  getStore,
  updateStore,
  getStoreImages,
  updateStoreImages,
} from '../controllers/storeController.js'

const router = Router()

router.get('/', asyncHandler(getStore))
router.put('/', authenticate, authorize('admin'), asyncHandler(updateStore))

router.get('/imagens', asyncHandler(getStoreImages))
router.put(
  '/imagens',
  authenticate,
  authorize('admin'),
  asyncHandler(updateStoreImages),
)

export default router