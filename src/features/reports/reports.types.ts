export type SalesReportParams = {
  from: string
  to: string
}

export type SalesReportMetrics = {
  saleCount: number
  returnCount: number
  salesValue: string
  loyaltyRedeemedValue: string
  amountPayable: string
  returnedGoodsValue: string
  refundedAmount: string
  netMoney: string
}

export type SalesReport = {
  from: string
  to: string
  currency: 'MMK'
  summary: SalesReportMetrics
  daily: (SalesReportMetrics & {
    date: string
  })[]
}
export type ProductReportParams = SalesReportParams & {
  search: string
  page: number
  limit: number
}

export type ProductReportItem = {
  productId: string
  sku: string
  productName: string
  baseUnitId: string
  baseUnitName: string
  baseUnitCode: string
  isActive: boolean
  soldBaseQuantity: string
  returnedBaseQuantity: string
  netBaseQuantity: string
  salesValue: string
  returnedGoodsValue: string
  netGoodsValue: string
}

export type PaymentReportMetrics = {
  paymentCount: number
  refundCount: number
  collectedAmount: string
  refundedAmount: string
  netMoney: string
}
export type PaymentReport = SalesReportParams & {
  currency: 'MMK'
  summary: PaymentReportMetrics
  methods: (PaymentReportMetrics & { method: 'CASH' | 'QR' })[]
}

export type InventoryReportParams = {
  search: string
  productStatus: 'ALL' | 'ACTIVE' | 'INACTIVE'
  stockStatus: 'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'
  page: number
  limit: number
}
export type InventoryReport = {
  summary: { totalProducts: number; inStock: number; lowStock: number; outOfStock: number }
  products: import('../inventory/inventory.types').InventoryItem[]
  pagination: import('../../types/api').Pagination
}

export type CashierReport = SalesReportParams & {
  currency: 'MMK'
  summary: SalesReportMetrics
  cashiers: (SalesReportMetrics & { cashierId: string; name: string; role: 'OWNER' | 'CASHIER'; isActive: boolean })[]
}
