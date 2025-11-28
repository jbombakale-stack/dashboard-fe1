import React, { useState, useEffect, useCallback } from "react";
import ErrorBoundary from "../ErrorBoundary";
import StockPurchaseForm from "../Stocks/StockPurchaseForm";
import PortfolioSummary from "../Dashboard/PortfolioSummary";
import StockList from "../Dashboard/StockList";
import PortfolioCharts from "../Dashboard/PortfolioCharts";
import SearchBar from "../Dashboard/SearchBar";
import DashboardLayout from "../Dashboard/DashboardLayout";
import ThemeToggle from "../ThemeToggle";
import LogoutButton from "../LogoutButton";
import { ThemeProvider } from "../context/ThemeContext";
import { playClickSound } from "../utils/sound";
import { MOCK_STOCKS } from "../data/mockStocks";
import { useAuth } from "../../hooks/useAuth";

const Dashboard = () => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  console.log("Dashboard Render:", { isAuthenticated, authLoading, loading, stocksLength: stocks.length });

  const [currentView, setCurrentView] = useState("dashboard");
  const [selectedStock, setSelectedStock] = useState(null);
  const [editingHolding, setEditingHolding] = useState(null);

  const API_BASE_URL = "/api/stocks";

  const getAuthHeaders = () => {
    const token = localStorage.getItem("token");
    const userId = localStorage.getItem("userId");

    if (!token || !userId) {
      console.error("Missing Auth Data:", { token: !!token, userId: !!userId });
      // Optional: Redirect to login if critical data is missing
    }

    return {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
      "X-User-Id": userId,
    };
  };

  const fetchStocks = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(API_BASE_URL, {
        method: "GET",
        headers: getAuthHeaders(),
      });

      if (!response.ok) throw new Error("Failed to fetch stocks");

      const data = await response.json();
      // Map backend response to frontend model if necessary
      // Backend: { stocks: [...], totalPortfolioValue: ... }
      // Frontend expects array of stocks with specific fields
      const mappedStocks = data.stocks.map(stock => ({
        stockId: stock.stockId,
        symbol: stock.stockSymbol, // Map stockSymbol -> symbol
        companyName: stock.companyName,
        quantity: stock.quantity,
        purchasePrice: stock.currentPrice, // Using current price as purchase price for now as backend doesn't track purchase price separately yet
        currentPrice: stock.currentPrice,
        totalValue: stock.totalValue,
        logoUrl: MOCK_STOCKS.find(s => s.symbol === stock.stockSymbol)?.logoUrl || "https://assets-netstorage.groww.in/stock-assets/logos/GSTK500470.png" // Fallback logo
      }));

      setStocks(mappedStocks);
    } catch (err) {
      console.error("Error fetching stocks:", err);
      setError("Failed to load portfolio data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      fetchStocks();
    }
  }, [isAuthenticated, fetchStocks]);

  const handleStockSelect = (stock) => {
    playClickSound();
    setSelectedStock(stock);
    setEditingHolding(null);
    setCurrentView("details");
  };

  const handleBackToDashboard = () => {
    playClickSound();
    setSelectedStock(null);
    setEditingHolding(null);
    setCurrentView("dashboard");
  };

  const handleStockFormSubmit = async (submittedData) => {
    try {
      const payload = {
        stockSymbol: submittedData.symbol,
        companyName: submittedData.companyName,
        currentPrice: parseFloat(submittedData.currentPrice),
        quantity: parseInt(submittedData.quantity),
      };

      let response;
      if (editingHolding) {
        // Update existing stock
        response = await fetch(`${API_BASE_URL}/${submittedData.stockId}`, {
          method: "PUT",
          headers: getAuthHeaders(),
          body: JSON.stringify(payload),
        });
      } else {
        // Create new stock
        response = await fetch(API_BASE_URL, {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify(payload),
        });
      }

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Operation failed");
      }

      await fetchStocks(); // Refresh list
      handleBackToDashboard();
    } catch (err) {
      console.error("Error saving stock:", err);
      console.error("Error details:", { message: err.message, stack: err.stack });
      alert(`Failed to save stock: ${err.message}`);
    }
  };

  const handleEdit = (portfolioItem) => {
    playClickSound();

    // Find static data for logo/description
    const staticData = MOCK_STOCKS.find(
      (s) => s.symbol === portfolioItem.symbol
    );

    const fullStockData =
      staticData || {
        ...portfolioItem,
        chartData: {},
        about: "Description not available",
        marketCap: "-",
        peRatio: "-",
        dividendYield: "-",
        changePercent: 0,
      };

    setSelectedStock(fullStockData);
    setEditingHolding(portfolioItem);
    setCurrentView("details");
  };

  const handleDelete = async (stockId) => {
    if (window.confirm("Delete this stock?")) {
      playClickSound();
      try {
        const response = await fetch(`${API_BASE_URL}/${stockId}`, {
          method: "DELETE",
          headers: getAuthHeaders(),
        });

        if (!response.ok) throw new Error("Failed to delete stock");

        setStocks(stocks.filter((s) => s.stockId !== stockId));
      } catch (err) {
        console.error("Error deleting stock:", err);
        alert("Failed to delete stock");
      }
    }
  };

  if (authLoading) {
    console.log("Dashboard: Auth Loading...");
    return (
      <ThemeProvider>
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '100vh',
          fontSize: '18px',
          color: '#44475b'
        }}>
          Loading Authentication...
        </div>
      </ThemeProvider>
    );
  }

  if (!isAuthenticated) {
    console.log("Dashboard: Not Authenticated, returning null (should redirect)");
    return <div style={{ padding: 20 }}>Not Authenticated. Redirecting...</div>;
  }

  console.log("Dashboard: Rendering content");
  return (
    <ThemeProvider>
      <>
        <ThemeToggle />

        {currentView === "dashboard" && (
          <DashboardLayout>
            <div
              style={{
                maxWidth: "1200px",
                margin: "0 auto",
                padding: "24px",
              }}
            >
              <header
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "32px",
                }}
              >
                <h1 style={{ fontSize: "24px", color: "#44475b", margin: 0 }}>
                  My Portfolio
                </h1>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "16px",
                  }}
                >
                  <SearchBar onSelectStock={handleStockSelect} />
                  <LogoutButton />
                </div>
              </header>

              {loading ? (
                <div>Loading portfolio...</div>
              ) : error ? (
                <div style={{ color: 'red' }}>{error}</div>
              ) : (
                <>
                  <PortfolioSummary stocks={stocks} />

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns:
                        "repeat(auto-fit, minmax(300px, 1fr))",
                      gap: "24px",
                      marginTop: "24px",
                    }}
                  >
                    <div style={{ gridColumn: "span 2" }}>
                      <StockList
                        stocks={stocks}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                      />
                    </div>

                    <div style={{ gridColumn: "span 1" }}>
                      <PortfolioCharts stocks={stocks} />
                    </div>
                  </div>
                </>
              )}
            </div>
          </DashboardLayout>
        )}

        {currentView === "details" && selectedStock && (
          <ErrorBoundary>
            <StockPurchaseForm
              stock={selectedStock}
              initialValues={editingHolding}
              onSubmit={handleStockFormSubmit}
              onBack={handleBackToDashboard}
            />
          </ErrorBoundary>
        )}
      </>
    </ThemeProvider>
  );
};

export default Dashboard;
