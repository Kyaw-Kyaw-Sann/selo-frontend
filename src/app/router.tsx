import DashboardPage from '../features/dashboard/pages/dashboard-page'
import { Link, Navigate, Route, Routes } from "react-router-dom";
import AdminLayout from "../layouts/admin-layout";
import ProductsPage from "../features/products/pages/products-page";
import LoginPage from "../features/auth/pages/login-page";
import AuthGuard from "../features/auth/auth-guard.tsx";
import UnitsPage from "../features/units/pages/units-page.tsx";
import CategoriesPage from "../features/categories/pages/categories-page";
import CreateProductPage from "../features/products/pages/create-product-page";
import EditProductPage from "../features/products/pages/edit-product-page";
import ProductDetailPage from "../features/products/pages/product-detail-page";
import OwnerGuard from "../features/auth/owner-guard";
import SuppliersPage from "../features/suppliers/pages/suppliers-page";
import InventoryPage from "../features/inventory/pages/inventory-page";
import StockMovementsPage from "../features/inventory/pages/stock-movements-page";
import PurchasesPage from "../features/purchases/pages/purchases-page";
import PurchaseDetailPage from "../features/purchases/pages/purchase-detail-page";
import NewPurchasePage from "../features/purchases/pages/new-purchase-page";
import SalesPage from "../features/sales/pages/sales-page";
import SaleDetailPage from "../features/sales/pages/sale-detail-page";
import PosPage from "../features/sales/pages/pos-page";
import StaffPage from "../features/users/pages/staff-page";
import CustomersPage from "../features/customers/pages/customers-page";
import CustomerDetailPage from "../features/customers/pages/customer-detail-page";

import NewReturnPage from "../features/returns/pages/new-return-page";

import ReturnsPage from "../features/returns/pages/returns-page";

import ReturnDetailPage from "../features/returns/pages/return-detail-page";
import SalesReportPage from "../features/reports/pages/sales-report-page.tsx";

import ProductReportPage from "../features/reports/pages/product-report-page";

import PaymentReportPage from "../features/reports/pages/payment-report-page";

import InventoryReportPage from "../features/reports/pages/inventory-report-page";

import CashierReportPage from "../features/reports/pages/cashier-report-page";

export default function AppRouter() {
  return (
    <Routes>
      <Route path="login" element={<LoginPage />} />
      <Route element={<AuthGuard />}>
        <Route path="pos" element={<PosPage />} />
        <Route element={<AdminLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="products/:id" element={<ProductDetailPage />} />
          <Route path="inventory" element={<InventoryPage />} />
          <Route path="sales" element={<SalesPage />} />
          <Route path="returns" element={<ReturnsPage />} />
          <Route path="returns/:id" element={<ReturnDetailPage />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="customers/:id" element={<CustomerDetailPage />} />
          <Route path="sales/:id" element={<SaleDetailPage />} />
          <Route path="sales/:id/return" element={<NewReturnPage />} />
          <Route element={<OwnerGuard />}>
            <Route path="staff" element={<StaffPage />} />
            <Route path="purchases" element={<PurchasesPage />} />
            <Route path="purchases/new" element={<NewPurchasePage />} />
            <Route path="purchases/:id" element={<PurchaseDetailPage />} />
            <Route path="inventory/movements" element={<StockMovementsPage />} />
            <Route path="suppliers" element={<SuppliersPage />} />
            <Route path="products/new" element={<CreateProductPage />} />
            <Route path="products/:id/edit" element={<EditProductPage />} />
            {/* <Route path="reports" element={<SalesReportPage />} /> */}
            <Route path="reports" element={<SalesReportPage />} />
            <Route path="reports/products" element={<ProductReportPage />} />
            <Route path="reports/payments" element={<PaymentReportPage />} />
            <Route path="reports/inventory" element={<InventoryReportPage />} />
            <Route path="reports/cashiers" element={<CashierReportPage />} />
           </Route>
          <Route path="units" element={<UnitsPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route
            path="*"
            element={
              <div className="space-y-3">
                <h1 className="text-2xl font-semibold text-heading">
                  Page not found
                </h1>
                <p className="text-muted">
                  The page you requested does not exist
                </p>
                <Link
                  to="/products"
                  className="inline-block font-medium text-primary underline underline-offset-4"
                >
                  Back to Products
                </Link>
              </div>
            }
          />
        </Route>
      </Route>
    </Routes>
  );
}
