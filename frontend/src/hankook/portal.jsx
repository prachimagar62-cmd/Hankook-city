import { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "../../../hankook-city/menu-data.js";
import "./portal.css";

const TOKEN_KEY = "hankook-city-token";
const ORDER_STATUSES = ["Pending", "Confirmed", "Preparing", "Ready for pickup", "Completed", "Cancelled"];

async function apiRequest(path, { token, ...options } = {}) {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`/api/hankook${path}`, { ...options, headers });
  let data;
  try {
    data = await response.json();
  } catch {
    data = {};
  }
  if (!response.ok) {
    throw new Error(data.message || `Request failed (${response.status}).`);
  }
  return data;
}

function formatMoney(value) {
  return `$${Number(value || 0).toFixed(2)}`;
}

function formatDate(value) {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function BrandMark() {
  return (
    <a className="portal-brand" href="./index.html" aria-label="Hankook City home">
      <span className="portal-brand-korean" lang="ko">한국의 맛</span>
      <span>HANKOOK <i>CITY</i></span>
    </a>
  );
}

function BrandPanel({ admin = false }) {
  return (
    <aside className={`portal-visual${admin ? " portal-visual-admin" : ""}`}>
      <BrandMark />
      <div className="portal-visual-copy">
        <p className="portal-kicker">{admin ? "A little Seoul, well looked after" : "A taste of Korea, close to home"}</p>
        <h1>{admin ? <>Good food.<br /><em>Good people.</em></> : <>Come hungry.<br /><em>Feel at home.</em></>}</h1>
        <p>
          {admin
            ? "Keep the kitchen moving and every guest feeling welcome."
            : "Your favorite bowls, shared-table moments, and comforting Korean flavors are waiting."}
        </p>
      </div>
      <span className="portal-visual-note">SEOUL SOUL · EVERYDAY COMFORT · GOOD COMPANY</span>
    </aside>
  );
}

function AuthScreen({ admin = false, onAuthenticated, initialError = "" }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const path = mode === "register" ? "/auth/register" : "/auth/login";
      const result = await apiRequest(path, {
        method: "POST",
        body: JSON.stringify({ ...(mode === "register" ? { name } : {}), email, password }),
      });

      if (admin && result.user.role !== "admin") {
        throw new Error("This account is not an administrator. Sign in with an admin account.");
      }

      sessionStorage.setItem(TOKEN_KEY, result.token);
      if (!admin && result.user.role === "admin") {
        window.location.assign("./admin.html");
        return;
      }
      onAuthenticated(result);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="portal-layout">
      <BrandPanel admin={admin} />
      <section className="portal-form-side">
        <div className="portal-form-top"><BrandMark /><a href="./index.html">Back to the store <span aria-hidden="true">↗</span></a></div>
        <div className="portal-form-wrap">
          <p className="portal-kicker">{admin ? "Hankook City team" : mode === "register" ? "Join us at the table" : "Welcome back"}</p>
          <h2>{admin ? "Admin sign in" : mode === "register" ? "Create your account" : "Sign in to Hankook City"}</h2>
          <p className="portal-form-intro">
            {admin
              ? "Sign in with an administrator account to manage orders and customers."
              : mode === "register"
                ? "Save your order history and make checkout a little easier."
                : "Your next favorite Korean meal is just around the corner."}
          </p>
          <form className="portal-form" onSubmit={submit}>
            {mode === "register" && !admin && (
              <label>
                Your name
                <input autoComplete="name" required minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} />
              </label>
            )}
            <label>
              Email address
              <input type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            <label>
              Password
              <input
                type="password"
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                required
                minLength={mode === "register" ? 8 : undefined}
                maxLength={72}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            {error && <p className="portal-alert" role="alert">{error}</p>}
            <button className="portal-submit" type="submit" disabled={busy}>
              {busy ? "One moment…" : admin ? "Sign in to admin" : mode === "register" ? "Create account" : "Sign in"}
              <span aria-hidden="true">↗</span>
            </button>
          </form>
          {!admin && (
            <p className="portal-switch">
              {mode === "register" ? "Already have an account?" : "New to Hankook City?"}{" "}
              <button type="button" onClick={() => { setError(""); setMode(mode === "register" ? "login" : "register"); }}>
                {mode === "register" ? "Sign in" : "Create an account"}
              </button>
            </p>
          )}
          <div className="portal-divider"><span>made with care</span></div>
          <p className="portal-form-foot">
            {admin ? <>Customer? <a href="./account.html">Go to customer sign in</a></> : <>Are you part of the team? <a href="./admin.html">Admin sign in</a></>}
          </p>
        </div>
      </section>
    </main>
  );
}

function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem("hankook-city-bag") || "[]");
    if (!Array.isArray(saved)) return [];
    return globalThis.normalizeHankookCart(saved).filter((item) =>
      item &&
      typeof item.id === "string" &&
      Number.isInteger(item.quantity) &&
      item.quantity > 0
    );
  } catch {
    return [];
  }
}

function CustomerDashboard({ user, token, onSignOut }) {
  const [orders, setOrders] = useState([]);
  const [cart, setCart] = useState(readCart);
  const [checkout, setCheckout] = useState(new URLSearchParams(window.location.search).get("checkout") === "1");
  const [deliveryType, setDeliveryType] = useState("Delivery");
  const [phone, setPhone] = useState("");
  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function loadOrders() {
    setError("");
    try {
      const result = await apiRequest("/orders/mine", { token });
      setOrders(result.orders);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadOrders(); }, [token]);

  const cartTotal = useMemo(
    () => cart.reduce((total, item) => total + Number(item.price || 0) * item.quantity, 0),
    [cart]
  );

  async function placeOrder(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await apiRequest("/orders", {
        token,
        method: "POST",
        body: JSON.stringify({
          items: cart.map((item) => ({ dishId: item.id, quantity: item.quantity })),
          deliveryType,
          phone,
          deliveryAddress: { street, city, postalCode },
        }),
      });
      localStorage.removeItem("hankook-city-bag");
      setCart([]);
      setOrders((current) => [result.order, ...current]);
      setCheckout(false);
      setNotice(`Order ${result.order.orderNumber} is in. Thank you!`);
      window.history.replaceState({}, "", window.location.pathname);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  function signOut() {
    sessionStorage.removeItem(TOKEN_KEY);
    onSignOut();
  }

  return (
    <main className="account-shell">
      <header className="portal-dashboard-header">
        <BrandMark />
        <nav className="portal-header-actions" aria-label="Account navigation">
          <a href="./index.html#menu">Explore menu <span aria-hidden="true">↗</span></a>
          <button type="button" onClick={signOut}>Sign out</button>
        </nav>
      </header>
      <section className="account-welcome">
        <div>
          <p className="portal-kicker">Your Hankook City table</p>
          <h1>Welcome back, <em>{user.name.split(" ")[0]}.</em></h1>
          <p>Signed in as {user.email}</p>
        </div>
        <div className="welcome-stamp" aria-hidden="true"><span>맛있게</span><small>eat well</small></div>
      </section>

      {notice && <p className="portal-success" role="status">{notice}</p>}
      {error && <p className="portal-alert account-alert" role="alert">{error}</p>}

      {checkout ? (
        <section className="portal-panel checkout-panel">
          <div className="panel-heading">
            <div><p className="portal-kicker">Fresh from the kitchen</p><h2>Complete your order</h2></div>
            <button type="button" className="text-button" onClick={() => setCheckout(false)}>Back to account</button>
          </div>
          {cart.length === 0 ? (
            <div className="empty-orders"><p>Your bag is empty. Pick something lovely from the menu first.</p><a className="portal-submit inline-submit" href="./index.html#menu">Explore the menu <span>↗</span></a></div>
          ) : (
            <div className="checkout-grid">
              <form className="portal-form checkout-form" onSubmit={placeOrder}>
                <label>
                  Phone number
                  <input type="tel" autoComplete="tel" required minLength={7} maxLength={30} value={phone} onChange={(event) => setPhone(event.target.value)} />
                </label>
                <label>
                  How would you like your order?
                  <select value={deliveryType} onChange={(event) => setDeliveryType(event.target.value)}>
                    <option value="Delivery">Delivery</option>
                    <option value="Pickup">Pickup</option>
                  </select>
                </label>
                {deliveryType === "Delivery" && (
                  <>
                    <label>Street address<input required maxLength={160} value={street} onChange={(event) => setStreet(event.target.value)} /></label>
                    <div className="address-row">
                      <label>City<input required maxLength={80} value={city} onChange={(event) => setCity(event.target.value)} /></label>
                      <label>Postal code<input required maxLength={20} value={postalCode} onChange={(event) => setPostalCode(event.target.value)} /></label>
                    </div>
                  </>
                )}
                <p className="checkout-payment">Payment: {deliveryType === "Delivery" ? "Cash on delivery" : "Pay at pickup"}</p>
                <button className="portal-submit" type="submit" disabled={busy}>
                  {busy ? "Placing order…" : "Place order"} <span aria-hidden="true">↗</span>
                </button>
              </form>
              <aside className="order-summary">
                <h3>Your bag <span>{cart.reduce((total, item) => total + item.quantity, 0)} items</span></h3>
                {cart.map((item) => (
                  <div className="summary-line" key={item.id}>
                    <span>{item.name} <small>× {item.quantity}</small></span>
                    <strong>{formatMoney(Number(item.price || 0) * item.quantity)}</strong>
                  </div>
                ))}
                <div className="summary-total"><span>Estimated total</span><strong>{formatMoney(cartTotal)}</strong></div>
                <p>Final prices are confirmed by Hankook City when your order is placed.</p>
              </aside>
            </div>
          )}
        </section>
      ) : (
        <section className="account-content-grid">
          <div className="portal-panel order-history">
            <div className="panel-heading">
              <div><p className="portal-kicker">A little comfort, again</p><h2>Your orders</h2></div>
              <span className="count-pill">{orders.length}</span>
            </div>
            {loading ? <p className="muted-copy">Loading your order history…</p> : orders.length === 0 ? (
              <div className="empty-orders"><span aria-hidden="true">✳</span><h3>No orders just yet</h3><p>Your next favorite Korean meal is waiting.</p><a href="./index.html#menu">Browse the menu <span>↗</span></a></div>
            ) : (
              <div className="customer-order-list">
                {orders.map((order) => (
                  <article className="customer-order" key={order._id}>
                    <div className="customer-order-heading">
                      <div><strong>{order.orderNumber}</strong><span>{formatDate(order.createdAt)}</span></div>
                      <span className={`status-pill status-${order.status.toLowerCase().replaceAll(" ", "-")}`}>{order.status}</span>
                    </div>
                    <p>{order.items.map((item) => `${item.name} × ${item.quantity}`).join(" · ")}</p>
                    <div className="customer-order-footer"><span>{order.deliveryType} · {order.paymentMethod}</span><strong>{formatMoney(order.totalAmount)}</strong></div>
                  </article>
                ))}
              </div>
            )}
          </div>
          <aside className="portal-panel account-side-panel">
            <p className="portal-kicker">Something delicious?</p>
            <h2>Let’s fill your bag.</h2>
            <p>Explore comforting classics, street-food favorites, and drinks made to share.</p>
            <a className="portal-submit inline-submit" href="./index.html#menu">Explore menu <span aria-hidden="true">↗</span></a>
            {cart.length > 0 && (
              <button type="button" className="continue-checkout" onClick={() => setCheckout(true)}>
                Continue your bag <span>{cart.reduce((total, item) => total + item.quantity, 0)} items · {formatMoney(cartTotal)}</span>
              </button>
            )}
          </aside>
        </section>
      )}
      <footer className="portal-footer">Hankook City · Authentic Korean food, made with heart.</footer>
    </main>
  );
}

function AccountPortal() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(sessionStorage.getItem(TOKEN_KEY));
  const [checking, setChecking] = useState(Boolean(token));
  const [initialError, setInitialError] = useState("");

  useEffect(() => {
    if (!token) return;
    let active = true;
    apiRequest("/auth/me", { token })
      .then(({ user: currentUser }) => {
        if (!active) return;
        if (currentUser.role === "admin") {
          window.location.replace("./admin.html");
          return;
        }
        setUser(currentUser);
      })
      .catch((requestError) => {
        if (!active) return;
        sessionStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setInitialError(requestError.message);
      })
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, []);

  if (checking) return <main className="portal-loading">Opening your Hankook City account…</main>;
  if (!user || !token) {
    return <AuthScreen initialError={initialError} onAuthenticated={({ user: nextUser, token: nextToken }) => {
      if (nextUser.role === "admin") return window.location.assign("./admin.html");
      setUser(nextUser);
      setToken(nextToken);
    }} />;
  }
  return <CustomerDashboard user={user} token={token} onSignOut={() => { setUser(null); setToken(null); }} />;
}

function AdminDashboard({ user, token, onSignOut }) {
  const [tab, setTab] = useState("overview");
  const [summary, setSummary] = useState(null);
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [updating, setUpdating] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");
    try {
      const [nextSummary, nextOrders, nextCustomers] = await Promise.all([
        apiRequest("/orders/admin/summary", { token }),
        apiRequest(`/orders/admin/orders${statusFilter ? `?status=${encodeURIComponent(statusFilter)}` : ""}`, { token }),
        apiRequest("/orders/admin/customers", { token }),
      ]);
      setSummary(nextSummary);
      setOrders(nextOrders.orders);
      setCustomers(nextCustomers.customers);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
    const interval = window.setInterval(loadDashboard, 15_000);
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") loadDashboard();
    };
    window.addEventListener("focus", refreshWhenVisible);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshWhenVisible);
    };
  }, [token, statusFilter]);

  async function changeStatus(orderId, status) {
    setUpdating(orderId);
    setError("");
    setSuccess("");
    try {
      const result = await apiRequest(`/orders/admin/orders/${orderId}/status`, {
        token,
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setOrders((current) => current.map((order) => order._id === orderId ? result.order : order));
      setSuccess(`${result.order.orderNumber} updated to ${status}.`);
      const nextSummary = await apiRequest("/orders/admin/summary", { token });
      setSummary(nextSummary);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUpdating("");
    }
  }

  function signOut() {
    sessionStorage.removeItem(TOKEN_KEY);
    onSignOut();
  }

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <BrandMark />
        <p className="admin-sidebar-label">Workspace</p>
        <nav aria-label="Admin sections" className="admin-nav">
          {[
            ["overview", "Overview", "◫"],
            ["orders", "Customer orders", "↗"],
            ["customers", "Customers", "◎"],
          ].map(([id, label, icon]) => (
            <button key={id} type="button" className={tab === id ? "is-selected" : ""} onClick={() => setTab(id)}>
              <span aria-hidden="true">{icon}</span>{label}
              {id === "orders" && summary?.openOrderCount > 0 && <small>{summary.openOrderCount}</small>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div><span className="admin-avatar">{user.name.slice(0, 1).toUpperCase()}</span><div><strong>{user.name}</strong><small>Administrator</small></div></div>
          <button type="button" onClick={signOut}>Sign out</button>
          <a href="./index.html">Visit the storefront ↗</a>
        </div>
      </aside>

      <section className="admin-main">
        <header className="admin-topbar">
          <div><p className="portal-kicker">Hankook City team</p><h1>{tab === "overview" ? "Good morning." : tab === "orders" ? "Customer orders." : "Your customers."}</h1></div>
          <button type="button" className="refresh-button" onClick={loadDashboard} disabled={loading}>↻ <span>Refresh</span></button>
        </header>
        {error && <p className="portal-alert" role="alert">{error}</p>}
        {success && <p className="portal-success" role="status">{success}</p>}
        {loading && !summary ? <p className="muted-copy">Loading your dashboard…</p> : (
          <>
            {(tab === "overview" || tab === "orders") && (
              <div className="admin-stat-grid">
                <article className="admin-stat"><span>Total orders</span><strong>{summary?.orderCount ?? "—"}</strong><small>All customer orders</small></article>
                <article className="admin-stat"><span>Needs attention</span><strong>{summary?.openOrderCount ?? "—"}</strong><small>Not completed or cancelled</small></article>
                <article className="admin-stat"><span>Customers</span><strong>{summary?.customerCount ?? "—"}</strong><small>Registered accounts</small></article>
                <article className="admin-stat admin-stat-accent"><span>Order revenue</span><strong>{formatMoney(summary?.revenue)}</strong><small>Excludes cancelled orders</small></article>
              </div>
            )}
            {tab === "overview" && (
              <section className="admin-card">
                <div className="admin-card-heading"><div><p className="portal-kicker">Fresh from the pass</p><h2>Recent orders</h2></div><button type="button" className="text-button" onClick={() => setTab("orders")}>All orders <span>↗</span></button></div>
                <OrderTable orders={orders.slice(0, 6)} onStatusChange={changeStatus} updating={updating} compact />
                {orders.length === 0 && !loading && <p className="empty-table">New customer orders will show up here.</p>}
              </section>
            )}
            {tab === "orders" && (
              <section className="admin-card">
                <div className="admin-card-heading"><div><p className="portal-kicker">Every meal matters</p><h2>Manage orders</h2></div>
                  <label className="filter-select">Show
                    <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                      <option value="">All statuses</option>
                      {ORDER_STATUSES.map((status) => <option value={status} key={status}>{status}</option>)}
                    </select>
                  </label>
                </div>
                <OrderTable orders={orders} onStatusChange={changeStatus} updating={updating} />
                {orders.length === 0 && !loading && <p className="empty-table">No orders match this view.</p>}
              </section>
            )}
            {tab === "customers" && (
              <section className="admin-card">
                <div className="admin-card-heading"><div><p className="portal-kicker">Our table keeps growing</p><h2>Customer directory</h2></div><span className="count-pill">{customers.length}</span></div>
                <div className="table-scroll">
                  <table className="admin-table">
                    <thead><tr><th>Customer</th><th>Joined</th><th>Orders</th><th>Total spent</th></tr></thead>
                    <tbody>
                      {customers.map((customer) => (
                        <tr key={customer.id}>
                          <td><strong>{customer.name}</strong><small>{customer.email}</small></td>
                          <td>{formatDate(customer.createdAt)}</td>
                          <td>{customer.orderCount}</td>
                          <td><strong>{formatMoney(customer.totalSpent)}</strong></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {customers.length === 0 && !loading && <p className="empty-table">Customer accounts will appear here after they sign up.</p>}
                </div>
              </section>
            )}
          </>
        )}
        <footer className="portal-footer">Hankook City · Serve with care.</footer>
      </section>
    </main>
  );
}

function OrderTable({ orders, onStatusChange, updating, compact = false }) {
  return (
    <div className="table-scroll">
      <table className="admin-table">
        <thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order._id}>
              <td><strong>{order.orderNumber}</strong><small>{formatDate(order.createdAt)}</small></td>
              <td><strong>{order.customerName}</strong><small>{order.customerEmail}</small></td>
              <td><span className="order-item-summary">{order.items.map((item) => `${item.name} ×${item.quantity}`).join(", ")}</span></td>
              <td><strong>{formatMoney(order.totalAmount)}</strong><small>{order.deliveryType}</small></td>
              <td>
                <select
                  aria-label={`Update status for ${order.orderNumber}`}
                  className={`status-select status-${order.status.toLowerCase().replaceAll(" ", "-")}`}
                  value={order.status}
                  disabled={updating === order._id}
                  onChange={(event) => onStatusChange(order._id, event.target.value)}
                >
                  {ORDER_STATUSES.map((status) => <option value={status} key={status}>{status}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {compact && orders.length === 0 && null}
    </div>
  );
}

function AdminPortal() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(sessionStorage.getItem(TOKEN_KEY));
  const [checking, setChecking] = useState(Boolean(token));
  const [initialError, setInitialError] = useState("");

  useEffect(() => {
    if (!token) return;
    let active = true;
    apiRequest("/auth/me", { token })
      .then(({ user: currentUser }) => {
        if (!active) return;
        if (currentUser.role !== "admin") {
          sessionStorage.removeItem(TOKEN_KEY);
          setToken(null);
          setInitialError("Admin access is restricted to Hankook City administrators.");
          return;
        }
        setUser(currentUser);
      })
      .catch((requestError) => {
        if (!active) return;
        sessionStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setInitialError(requestError.message);
      })
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, []);

  if (checking) return <main className="portal-loading">Opening the Hankook City workspace…</main>;
  if (!user || !token) {
    return <AuthScreen admin initialError={initialError} onAuthenticated={({ user: nextUser, token: nextToken }) => {
      setUser(nextUser);
      setToken(nextToken);
    }} />;
  }
  return <AdminDashboard user={user} token={token} onSignOut={() => { setUser(null); setToken(null); }} />;
}

const root = createRoot(document.getElementById("portal-root"));
root.render(window.location.pathname.endsWith("/admin.html") ? <AdminPortal /> : <AccountPortal />);
