type OverviewBase = {
  date: string
  timezone: 'UTC'
  currency: 'MMK'
  summary: {
    saleCount: number
    returnCount: number
    salesValue: string
    loyaltyRedeemedValue: string
    amountPayable: string
    returnedGoodsValue: string
    refundedAmount: string
    netMoney: string
  }
  recentSales: {
    id: string
    saleNo: string
    cashierId: string
    cashierName: string
    totalPayable: string
    paymentMethod: 'CASH' | 'QR' | null
    completedAt: string
  }[]
}

export type DashboardOverview = OverviewBase & (
  | { scope: 'MY_SALES' }
  | {
      scope: 'STORE'
      totalCustomers: number
      stock: { totalProducts: number; inStock: number; lowStock: number; outOfStock: number }
      stockAlerts: {
        productId: string
        sku: string
        productName: string
        baseUnitId: string
        baseUnitName: string
        stockQuantity: number
        minStockLevel: number
        stockStatus: 'OUT_OF_STOCK' | 'LOW_STOCK'
      }[]
    }
)
