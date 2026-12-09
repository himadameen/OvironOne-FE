import { Navigate, createBrowserRouter } from 'react-router-dom'
import { ShopAdminLayout } from '@/layouts/ShopAdminLayout'
import { SuperAdminLayout } from '@/layouts/SuperAdminLayout'
import { LoginPage } from '@/pages/auth/LoginPage'
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage'
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage'
import { OtpPage } from '@/pages/auth/OtpPage'
import { SplashPage } from '@/pages/auth/SplashPage'
import { ShopDashboardPage } from '@/pages/admin/ShopDashboardPage'
import { ShopProfilePage } from '@/pages/admin/ShopProfilePage'
import { PlaceholderModulePage } from '@/pages/admin/PlaceholderModulePage'
import { InventoryModuleLayout } from '@/pages/admin/inventory/InventoryModuleLayout'
import { InventoryStocksPage } from '@/pages/admin/inventory/InventoryStocksPage'
import { InventoryBrandsPage } from '@/pages/admin/inventory/InventoryBrandsPage'
import { InventoryCategoriesPage } from '@/pages/admin/inventory/InventoryCategoriesPage'
import { InventoryVariantsPage } from '@/pages/admin/inventory/InventoryVariantsPage'
import { InventoryVariantDetailPage } from '@/pages/admin/inventory/InventoryVariantDetailPage'
import { InventoryBatchesPage } from '@/pages/admin/inventory/InventoryBatchesPage'
import { InventoryMovementsPage } from '@/pages/admin/inventory/InventoryMovementsPage'
import { InventoryAdjustmentPage } from '@/pages/admin/inventory/InventoryAdjustmentPage'
import { InventoryBranchTransferPage } from '@/pages/admin/inventory/InventoryBranchTransferPage'
import { InventoryScanReceivePage } from '@/pages/admin/inventory/InventoryScanReceivePage'
import { PosModuleLayout } from '@/pages/admin/pos/PosModuleLayout'
import { PosBillingPage } from '@/pages/admin/pos/PosBillingPage'
import { PosPaintersPage } from '@/pages/admin/pos/PosPaintersPage'
import { PosWholesalersPage } from '@/pages/admin/pos/PosWholesalersPage'
import { PosContractorsPage } from '@/pages/admin/pos/PosContractorsPage'
import { PosDiscountsPage } from '@/pages/admin/pos/PosDiscountsPage'
import { PosSalesHistoryPage } from '@/pages/admin/sales/PosSalesHistoryPage'
import { SuperDashboardPage } from '@/pages/super/SuperDashboardPage'
import { SuperShopsPage } from '@/pages/super/SuperShopsPage'
import { SuperUsersPage } from '@/pages/super/SuperUsersPage'
import { AuthGuard } from '@/router/AuthGuard'

const module = (title: string, description: string) => (
  <PlaceholderModulePage title={title} description={description} />
)

export const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/auth/login" replace /> },
  { path: '/auth/login', element: <LoginPage /> },
  { path: '/auth/forgot', element: <ForgotPasswordPage /> },
  { path: '/auth/reset', element: <ResetPasswordPage /> },
  { path: '/auth/otp', element: <OtpPage /> },
  { path: '/auth/splash', element: <SplashPage /> },
  {
    path: '/admin',
    element: <AuthGuard role="shop_admin" />,
    children: [
      {
        element: <ShopAdminLayout />,
        children: [
          { index: true, element: <ShopDashboardPage /> },
          { path: 'profile', element: <ShopProfilePage /> },
          {
            path: 'inventory',
            element: <InventoryModuleLayout />,
            children: [
              { index: true, element: <InventoryStocksPage /> },
              { path: 'brands', element: <InventoryBrandsPage /> },
              { path: 'categories', element: <InventoryCategoriesPage /> },
              { path: 'variants', element: <InventoryVariantsPage /> },
              { path: 'variants/:variantId', element: <InventoryVariantDetailPage /> },
              { path: 'batches', element: <InventoryBatchesPage /> },
              { path: 'scan-receive', element: <InventoryScanReceivePage /> },
              { path: 'movements', element: <InventoryMovementsPage /> },
              { path: 'adjustments', element: <InventoryAdjustmentPage /> },
              { path: 'adjustments/new', element: <Navigate to="/admin/inventory/adjustments" replace /> },
              { path: 'branch-transfers', element: <InventoryBranchTransferPage /> },
              { path: 'shop-transfers', element: <Navigate to="/admin/inventory/branch-transfers" replace /> },
            ],
          },
          { path: 'sales', element: <PosSalesHistoryPage /> },
          {
            path: 'pos',
            element: <PosModuleLayout />,
            children: [
              { index: true, element: <PosBillingPage /> },
              { path: 'painters', element: <PosPaintersPage /> },
              { path: 'wholesalers', element: <PosWholesalersPage /> },
              { path: 'contractors', element: <PosContractorsPage /> },
              { path: 'discounts', element: <PosDiscountsPage /> },
              { path: 'people', element: <Navigate to="/admin/pos/painters" replace /> },
            ],
          },
          {
            path: 'suppliers',
            element: module('Suppliers', 'Berger, Asian Paints, and local hardware distributors.'),
          },
          {
            path: 'rentals',
            element: module(
              'Equipment rental',
              'Scaffolding, mixers, and tools — out / return tracking.'
            ),
          },
          {
            path: 'projects',
            element: module('Site projects', 'Painting and construction job tracking.'),
          },
          {
            path: 'reports',
            element: module('Reports', 'Sales, rental utilisation, and stock ageing.'),
          },
          {
            path: 'staff',
            element: module('Staff', 'Roles for counter, yard, and site teams.'),
          },
        ],
      },
    ],
  },
  {
    path: '/super',
    element: <AuthGuard role="super_admin" />,
    children: [
      {
        element: <SuperAdminLayout />,
        children: [
          { index: true, element: <SuperDashboardPage /> },
          { path: 'shops', element: <SuperShopsPage /> },
          { path: 'users', element: <SuperUsersPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/auth/login" replace /> },
])