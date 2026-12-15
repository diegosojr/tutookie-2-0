import { Router } from 'express'
import asyncHandler from '../utils/asyncHandler.js'
import authenticate from '../middlewares/authenticate.js'
import authorize from '../middlewares/authorize.js'
import {
  listCoupons,
  getCoupon,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  checkCoupon,
} from '../controllers/couponController.js'

const router = Router()

// O cliente confere um cupom que já conhece (a lista é só do admin)
router.post('/validar', asyncHandler(checkCoupon))

// Daqui para baixo, só o administrador (sem login = 401; cliente = 403)
router.use(authenticate, authorize('admin'))
router.get('/', asyncHandler(listCoupons))
router.get('/:id', asyncHandler(getCoupon))
router.post('/', asyncHandler(createCoupon))
router.put('/:id', asyncHandler(updateCoupon))
router.delete('/:id', asyncHandler(deleteCoupon))

export default router
