import { Router } from 'express'
import asyncHandler from '../utils/asyncHandler.js'
import authenticate from '../middlewares/authenticate.js'
import authorize from '../middlewares/authorize.js'
import { getStore, updateStore } from '../controllers/storeController.js'

const router = Router()

router.get('/', asyncHandler(getStore))
router.put('/', authenticate, authorize('admin'), asyncHandler(updateStore))

export default router