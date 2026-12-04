export type Customer = {
  id: string
  memberNo: string
  name: string
  phone: string | null
  pointsBalance: number
  isActive: boolean
}

export type CustomerDetail = Customer & {
  notes: string | null
  createdAt: string
  updatedAt: string
}

export type CustomersListParams = {
  search: string
  page: number
  limit: number
}

export type CreateCustomerInput = {
  name: string
  phone: string | null
  notes: string | null
}

export type UpdateCustomerInput = Partial<CreateCustomerInput>

export type LoyaltyTransactionType = 'EARN' | 'REDEEM' | 'RESTORE' | 'REVERSE'

export type CustomerLoyalty = {
  customerId: string
  pointsBalance: number
  totals: {
    earnedPoints: string
    redeemedPoints: string
    restoredPoints: string
    reversedPoints: string
  }
}

export type LoyaltyTransaction = {
  id: string
  type: LoyaltyTransactionType
  pointsChange: number
  balanceAfter: number
  saleId: string | null
  saleNo: string | null
  saleReturnId: string | null
  returnNo: string | null
  referenceTransactionId: string | null
  performedBy: string
  performedByName: string
  createdAt: string
}

export type LoyaltyTransactionsParams = {
  type: 'ALL' | LoyaltyTransactionType
  from?: string
  to?: string
  page: number
  limit: number
}
