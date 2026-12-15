import { Router } from 'express'
import asyncHandler from '../utils/asyncHandler.js'
import authenticate from '../middlewares/authenticate.js'
import authorize from '../middlewares/authorize.js'
import optionalAuth from '../middlewares/optionalAuth.js'
import {
  createOrder,
  listOrders,
  listMyOrders,
  getOrder,
  updateOrderStatus,
  exportOrders,
} from '../controllers/orderController.js'

const router = Router()

// Comprar não exige login (se estiver logado, o pedido fica na conta)
router.post('/', optionalAuth, asyncHandler(createOrder))

// "/meus" e "/exportar" precisam vir ANTES de "/:id"
router.get('/meus', authenticate, asyncHandler(listMyOrders))
router.get(
  '/exportar',
  authenticate,
  authorize('admin'),
  asyncHandler(exportOrders),
)
router.get('/', authenticate, authorize('admin'), asyncHandler(listOrders))
router.get('/:id', authenticate, asyncHandler(getOrder))
router.patch(
  '/:id/status',
  authenticate,
  authorize('admin'),
  asyncHandler(updateOrderStatus),
)

export default router