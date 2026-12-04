/* oxlint-disable react/only-export-components -- route config module, not a component file */
import { lazy } from "react";
import { createBrowserRouter } from "react-router";
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { LoginPage, RegisterPage } from "./pages/AuthPages";
import HomePage from "./pages/HomePage";
import NotFoundPage from "./pages/NotFoundPage";
import RouteErrorPage from "./pages/RouteErrorPage";
import SearchPage from "./pages/SearchPage";

// Code-split the heavier pages (charts live here) so the landing page loads fast.
const PortfolioPage = lazy(() => import("./pages/PortfolioPage"));
const CompanyPage = lazy(() => import("./pages/company/CompanyPage"));
const OverviewTab = lazy(() => import("./pages/company/OverviewTab"));
const DividendsTab = lazy(() => import("./pages/company/DividendsTab"));
const IncomeStatementTab = lazy(() => import("./pages/company/StatementTabs").then((m) => ({ default: m.IncomeStatementTab })));
const BalanceSheetTab = lazy(() => import("./pages/company/StatementTabs").then((m) => ({ default: m.BalanceSheetTab })));
const CashFlowTab = lazy(() => import("./pages/company/StatementTabs").then((m) => ({ default: m.CashFlowTab })));

export const router = createBrowserRouter([
  {
    element: <Layout />,
    // Fallback if the layout itself fails to render.
    errorElement: <RouteErrorPage />,
    children: [
      {
        // Page errors render inside the layout, so the nav and footer stay usable.
        errorElement: <RouteErrorPage />,
        children: [
          { index: true, element: <HomePage /> },
          { path: "search", element: <SearchPage /> },
          { path: "login", element: <LoginPage /> },
          { path: "register", element: <RegisterPage /> },
          {
            path: "portfolio",
            element: (
              <ProtectedRoute>
                <PortfolioPage />
              </ProtectedRoute>
            ),
          },
          {
            path: "company/:symbol",
            element: <CompanyPage />,
            children: [
              { index: true, element: <OverviewTab /> },
              { path: "income-statement", element: <IncomeStatementTab /> },
              { path: "balance-sheet", element: <BalanceSheetTab /> },
              { path: "cash-flow", element: <CashFlowTab /> },
              { path: "dividends", element: <DividendsTab /> },
            ],
          },
          { path: "*", element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
