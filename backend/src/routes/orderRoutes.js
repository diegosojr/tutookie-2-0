import { Router } from 'express'
import asyncHandler from '../utils/asyncHandler.js'
import authenticate from '../middlewares/authenticate.js'
import authorize from '../middlewares/authorize.js'
import optionalAuth from '../middlewares/optionalAuth.js'
import { rateLimit } from '../middlewares/rateLimit.js'
import {
  createOrder,
  listOrders,
  listMyOrders,
  getOrder,
  updateOrderStatus,
  exportOrders,
  getAlerts,
  takeFromPrintQueue,
  updateOrderPayment,
} from '../controllers/orderController.js'
import { createManualOrder, editOrder } from '../controllers/manualOrderController.js'

const router = Router()

const orderLimit = rateLimit({
  max: 20,
  minutes: 15,
  message: 'Muitos pedidos seguidos. Aguarde alguns minutos ou fale com a loja.',
})

// Comprar não exige login (se estiver logado, o pedido fica na conta)
router.post('/', orderLimit, optionalAuth, asyncHandler(createOrder))

// Pedido lançado pela loja no painel
router.post(
  '/manual',
  authenticate,
  authorize('admin'),
  asyncHandler(createManualOrder),
)

// "/meus", "/alertas" e "/exportar" precisam vir ANTES de "/:id"
router.get('/meus', authenticate, asyncHandler(listMyOrders))
router.get(
  '/exportar',
  authenticate,
  authorize('admin'),
  asyncHandler(exportOrders),
)
router.get('/alertas', authenticate, authorize('admin'), asyncHandler(getAlerts))
router.get('/', authenticate, authorize('admin'), asyncHandler(listOrders))
router.get('/:id', authenticate, asyncHandler(getOrder))
router.put('/:id', authenticate, authorize('admin'), asyncHandler(editOrder))
router.patch(
  '/:id/status',
  authenticate,
  authorize('admin'),
  asyncHandler(updateOrderStatus),
)
router.patch(
  '/:id/pagamento',
  authenticate,
  authorize('admin'),
  asyncHandler(updateOrderPayment),
)
router.post(
  '/:id/imprimir',
  authenticate,
  authorize('admin'),
  asyncHandler(takeFromPrintQueue),
)

export default router