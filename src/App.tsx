import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuthStore } from "./store/auth.store";
import { FeatureGuard } from "./components/FeatureGuard";
import { SubscriptionBlockedScreen } from "./components/SubscriptionBlockedScreen";
import Login from "./pages/Login";
import Register from "./pages/Register";
import BillingPage from "./pages/Billing";
import Dashboard from "./pages/Dashboard";
import Products from "./pages/Products";
import ProductForm from "./pages/ProductForm";
import PriceListPrint from "./pages/PriceListPrint";
import PriceDocumentList from "./pages/PriceDocuments";
import PriceDocumentEditor from "./pages/PriceDocuments/PriceDocumentEditor";
import ClientPriceDocumentsList from "./pages/ClientPriceDocuments/ClientPriceDocumentsList";
import ClientPriceDocumentEditor from "./pages/ClientPriceDocuments/ClientPriceDocumentEditor";
import Layout from "./components/Layout";

import { ThemeProvider } from "./context/ThemeContext";
import Settings from "./pages/Settings";
import PriceTypes from "./pages/PriceTypes";
import Counterparties from "./pages/Counterparties";
import OrganizationSettings from "./pages/OrganizationSettings";
import UsersList from "./pages/OrganizationSettings/UsersList";
import Orders from "./pages/Orders";
import RealizationList from "./pages/Realizations";
import RealizationDetails from "./pages/Realizations/RealizationDetails";
import RealizationEdit from "./pages/Realizations/RealizationEdit";
import RealizationCreate from "./pages/Realizations/RealizationCreate";
import OfficialInvoicePrint from "./pages/Realizations/OfficialInvoicePrint";
import RealizationTtnPrint from "./pages/Realizations/RealizationTtnPrint";
import RouteSheetList from "./pages/RouteSheets";
import RouteSheetPrint from "./pages/RouteSheets/RouteSheetPrint";
import BuyerReturnList from "./pages/BuyerReturns";
import BuyerReturnDetails from "./pages/BuyerReturns/BuyerReturnDetails";
import BuyerReturnEdit from "./pages/BuyerReturns/BuyerReturnEdit";
import BuyerReturnCreate from "./pages/BuyerReturns/BuyerReturnCreate";
import SupplierReturnList from "./pages/SupplierReturns";
import SupplierReturnDetails from "./pages/SupplierReturns/SupplierReturnDetails";
import SupplierReturnEdit from "./pages/SupplierReturns/SupplierReturnEdit";
import SupplierReturnCreate from "./pages/SupplierReturns/SupplierReturnCreate";
import OrderDetails from "./pages/Orders/OrderDetails";
import OrderEdit from "./pages/Orders/OrderEdit";
import OrderCreate from "./pages/Orders/OrderCreate";
import OrdersArchive from "./pages/Orders/OrdersArchive";
import RealizationsArchive from "./pages/Archive/RealizationsArchive";
import GoodsReceiptList from "./pages/GoodsReceipt";
import GoodsReceiptEdit from "./pages/GoodsReceipt/Edit";
import InventoryCountList from "./pages/InventoryCount";
import StockTransferList from "./pages/StockTransfer";
import StockBalancesReport from "./pages/Reports/StockBalances";
import SalesReport from "./pages/Reports/SalesReport";
import ReconciliationReport from "./pages/Reports/ReconciliationReport";
import CashFlowReport from "./pages/Reports/CashFlowReport";
import InventoryReport from "./pages/Reports/InventoryReport";
import FinanceSettings from "./pages/Finance/Cashboxes";
import CashTransactions from "./pages/Finance/CashTransactions";
import { RepostDocuments } from "./pages/Admin/RepostDocuments";
import DatabaseBackup from "./pages/Admin/DatabaseBackup";
import UserSessions from "./pages/Service/UserSessions";
import SuperAdminPanel from "./pages/SuperAdmin";
import "./i18n";

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const subscriptionBlock = useAuthStore((state) => state.subscriptionBlock);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (subscriptionBlock && user?.role !== "super_admin") {
    return <SubscriptionBlockedScreen />;
  }

  return <>{children}</>;
};

const BillingRoute = ({ children }: { children: React.ReactNode }) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== "admin" && user?.role !== "super_admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

const SuperAdminRoute = ({ children }: { children: React.ReactNode }) => {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== "super_admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

function App() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const refreshSession = useAuthStore((state) => state.refreshSession);

  useEffect(() => {
    if (isAuthenticated) {
      refreshSession();
    }
  }, [isAuthenticated, refreshSession]);

  return (
    <ThemeProvider defaultTheme="system" storageKey="vite-ui-theme">
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/billing"
            element={
              <BillingRoute>
                <Layout title="Підписка та оплата">
                  <BillingPage />
                </Layout>
              </BillingRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/products"
            element={
              <ProtectedRoute>
                <Products />
              </ProtectedRoute>
            }
          />
          <Route
            path="/products/print"
            element={
              <ProtectedRoute>
                <FeatureGuard feature="price_list_export">
                  <PriceListPrint />
                </FeatureGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/products/new"
            element={
              <ProtectedRoute>
                <ProductForm />
              </ProtectedRoute>
            }
          />
          <Route
            path="/products/:id"
            element={
              <ProtectedRoute>
                <ProductForm />
              </ProtectedRoute>
            }
          />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route
            path="/price-documents"
            element={
              <ProtectedRoute>
                <Layout>
                  <PriceDocumentList />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/price-documents/client-prices"
            element={
              <ProtectedRoute>
                <Layout>
                  <FeatureGuard feature="client_pricing">
                    <ClientPriceDocumentsList />
                  </FeatureGuard>
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/price-documents/client-prices/:id"
            element={
              <ProtectedRoute>
                <Layout>
                  <FeatureGuard feature="client_pricing">
                    <ClientPriceDocumentEditor />
                  </FeatureGuard>
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/price-documents/:id"
            element={
              <ProtectedRoute>
                <Layout>
                  <PriceDocumentEditor />
                </Layout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/price-types"
            element={
              <ProtectedRoute>
                <Layout>
                  <PriceTypes />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <Layout>
                  <Settings />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports/stock-balances"
            element={
              <ProtectedRoute>
                <Layout>
                  <StockBalancesReport />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports/inventory"
            element={
              <ProtectedRoute>
                <Layout>
                  <InventoryReport />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/inventory-count"
            element={
              <ProtectedRoute>
                <Layout>
                  <FeatureGuard feature="inventory_advanced">
                    <InventoryCountList />
                  </FeatureGuard>
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/stock-transfers"
            element={
              <ProtectedRoute>
                <Layout>
                  <FeatureGuard feature="inventory_advanced">
                    <StockTransferList />
                  </FeatureGuard>
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports/sales"
            element={
              <ProtectedRoute>
                <Layout>
                  <SalesReport />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports/reconciliation"
            element={
              <ProtectedRoute>
                <Layout>
                  <FeatureGuard feature="finance">
                    <ReconciliationReport />
                  </FeatureGuard>
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/reports/cashflow"
            element={
              <ProtectedRoute>
                <Layout>
                  <FeatureGuard feature="finance">
                    <CashFlowReport />
                  </FeatureGuard>
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/finance/cashboxes"
            element={
              <ProtectedRoute>
                <Layout>
                  <FeatureGuard feature="finance">
                    <FinanceSettings />
                  </FeatureGuard>
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/finance/transactions"
            element={
              <ProtectedRoute>
                <Layout>
                  <FeatureGuard feature="finance">
                    <CashTransactions />
                  </FeatureGuard>
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/organization-settings/main"
            element={
              <ProtectedRoute>
                <Layout>
                  <OrganizationSettings />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/organization-settings/users"
            element={
              <ProtectedRoute>
                <Layout>
                  <UsersList />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/counterparties"
            element={
              <ProtectedRoute>
                <Layout>
                  <Counterparties />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders/archive"
            element={
              <ProtectedRoute>
                <Layout>
                  <OrdersArchive />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/realizations/archive"
            element={
              <ProtectedRoute>
                <Layout>
                  <RealizationsArchive />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/service/repost-documents"
            element={
              <ProtectedRoute>
                <Layout>
                  <FeatureGuard feature="inventory_advanced">
                    <RepostDocuments />
                  </FeatureGuard>
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/service/sessions"
            element={
              <ProtectedRoute>
                <Layout>
                  <UserSessions />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <ProtectedRoute>
                <Layout>
                  <Orders />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders/create"
            element={
              <ProtectedRoute>
                <Layout>
                  <OrderCreate />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders/:id"
            element={
              <ProtectedRoute>
                <Layout>
                  <OrderDetails />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders/:id/edit"
            element={
              <ProtectedRoute>
                <Layout>
                  <OrderEdit />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/realizations"
            element={
              <ProtectedRoute>
                <Layout>
                  <RealizationList />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/realizations/create"
            element={
              <ProtectedRoute>
                <Layout>
                  <RealizationCreate />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/realizations/:id"
            element={
              <ProtectedRoute>
                <Layout>
                  <RealizationDetails />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/realizations/:id/edit"
            element={
              <ProtectedRoute>
                <Layout>
                  <RealizationEdit />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/realizations/:id/print-official"
            element={
              <ProtectedRoute>
                <FeatureGuard feature="official_docs_ttn">
                  <OfficialInvoicePrint />
                </FeatureGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/realizations/:id/print-ttn"
            element={
              <ProtectedRoute>
                <FeatureGuard feature="official_docs_ttn">
                  <RealizationTtnPrint />
                </FeatureGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/route-sheets"
            element={
              <ProtectedRoute>
                <Layout>
                  <FeatureGuard feature="route_sheets">
                    <RouteSheetList />
                  </FeatureGuard>
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/route-sheets/:id/print"
            element={
              <ProtectedRoute>
                <FeatureGuard feature="route_sheets">
                  <RouteSheetPrint />
                </FeatureGuard>
              </ProtectedRoute>
            }
          />
          <Route
            path="/buyer-returns"
            element={
              <ProtectedRoute>
                <Layout>
                  <BuyerReturnList />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/buyer-returns/create"
            element={
              <ProtectedRoute>
                <Layout>
                  <BuyerReturnCreate />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/buyer-returns/:id"
            element={
              <ProtectedRoute>
                <Layout>
                  <BuyerReturnDetails />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/buyer-returns/:id/edit"
            element={
              <ProtectedRoute>
                <Layout>
                  <BuyerReturnEdit />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/supplier-returns"
            element={
              <ProtectedRoute>
                <Layout>
                  <FeatureGuard feature="inventory_advanced">
                    <SupplierReturnList />
                  </FeatureGuard>
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/supplier-returns/create"
            element={
              <ProtectedRoute>
                <Layout>
                  <FeatureGuard feature="inventory_advanced">
                    <SupplierReturnCreate />
                  </FeatureGuard>
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/supplier-returns/:id"
            element={
              <ProtectedRoute>
                <Layout>
                  <FeatureGuard feature="inventory_advanced">
                    <SupplierReturnDetails />
                  </FeatureGuard>
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/supplier-returns/:id/edit"
            element={
              <ProtectedRoute>
                <Layout>
                  <FeatureGuard feature="inventory_advanced">
                    <SupplierReturnEdit />
                  </FeatureGuard>
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/goods-receipt"
            element={
              <ProtectedRoute>
                <Layout>
                  <GoodsReceiptList />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/goods-receipt/:id"
            element={
              <ProtectedRoute>
                <Layout>
                  <GoodsReceiptEdit />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/backups"
            element={
              <ProtectedRoute>
                <Layout>
                  <FeatureGuard feature="telegram_backups">
                    <DatabaseBackup />
                  </FeatureGuard>
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/super-admin"
            element={
              <SuperAdminRoute>
                <Layout title="SuperAdmin · SaaS">
                  <SuperAdminPanel />
                </Layout>
              </SuperAdminRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
