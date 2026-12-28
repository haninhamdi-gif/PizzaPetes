import { useState, useRef } from 'react';
import { api } from './api';
import { Auth, Restaurant, MenuAdmin } from './AuthRestaurantMenu';
import { PizzaBuilder } from './PizzaBuilder';
import { Cart } from './CartCheckout';
import { History, Favorites } from './HistoryFavorites';
import { addToCart, countItems } from './cart';
import { Profile, DeliveryAdmin, ReportsAdmin } from './ProfileDeliveryReports';
import { AccountsAdmin, OrdersAdmin, RestaurantAdmin } from './AccountsOrdersRestaurantAdmin';
import { Driver } from './Driver';
import { Tracking } from './Tracking';
import './sprint.css';

export default function SprintApp() {
  const [session, setSession] = useState(null);
  const [page, setPage] = useState('menu');
  const [cart, setCart] = useState([]);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const running = useRef(false);

  const user = session?.user;
  const token = session?.token;

  const admin = user?.role === 'ADMIN';
  const client = user?.role === 'USER';
  const driver = user?.role === 'LIVREUR';

  function add(line) {
    setCart(old => addToCart(old, line));
  }

  function navigate(next) {
    setPage(next);
    setMessage('');
  }

  function login(s) {
    setSession(s);
    if (s.user.role === 'ADMIN')
      setPage('admin_orders');
    else if (s.user.role === 'LIVREUR')
      setPage('driver');
    else
      setPage('menu');
  }

  function logout() {
    run(async () => {
      await api('/auth/logout', 'POST', undefined, token);
      setSession(null);
      setCart([]);
      setPage('menu');
      return 'Déconnecté';
    });
  }

  function updateUser(u) {
    setSession(old => old ? { ...old, user: u } : old);
  }

  // Gestion commune des opérations et des erreurs
  async function run(fn) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setFailed(false);
    setMessage('');
    try {
      setMessage(await fn() || 'Opération réussie.');
    } catch (e) {
      setFailed(true);
      setMessage(e.message);
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  // Navigation selon le rôle
  let pages;
  if (admin) {
    pages = [
      'admin_menu', 'admin_orders', 'accounts',
      'deliveries', 'reports', 'restaurant_admin'
    ];
  } else if (driver) {
    pages = ['driver', 'profile'];
  } else {
    pages = ['menu', 'restaurant', 'cart'];
    if (client)
      pages.push('tracking', 'history', 'favorites', 'profile');
  }

  const labels = {
    menu: 'Menu',
    restaurant: 'Restaurant',
    cart: `Panier (${countItems(cart)})`,
    tracking: 'Suivi de commande',
    history: 'Historique',
    favorites: 'Mes favoris',
    profile: 'Mon compte',
    admin_menu: 'Menu admin',
    admin_orders: 'Commandes',
    accounts: 'Comptes',
    deliveries: 'Livraisons',
    reports: 'Signalements',
    restaurant_admin: 'Restaurant admin',
    driver: 'Mes livraisons'
  };

  const props = { token, user, run, add, busy };
  return <main className="sprint">
    <header className="site-header">
      <div className="brand">
        <span className="brand-icon">🍕</span>
        <div>
          <h1>PIZZA PETE’S</h1>
          <small>CREATE · ORDER · ENJOY</small>
        </div>
      </div>
      <nav>
        {pages.map(k =>
          <button key={k}
            className={page === k ? 'selected' : ''}
            onClick={() => navigate(k)}>
            {labels[k]}
          </button>
        )}
        {user
          ? <button className="outline" disabled={busy}
              onClick={logout}>Déconnexion</button>
          : <button className={page === 'login' ? 'selected' : ''}
              onClick={() => navigate('login')}>Connexion</button>
        }
      </nav>
    </header>
    <div className="page-content">
      {message &&
        <p role={failed ? 'alert' : 'status'}
          className={failed ? 'error-message' : 'success-message'}>
          {message}
        </p>
      }
      {busy && <p className="muted">Traitement en cours…</p>}
      {page === 'login' && !user &&
        <Auth run={run} busy={busy} onLogin={login}/>}
      {page === 'menu' && !admin && !driver &&
        <PizzaBuilder {...props}
          onCart={() => navigate('cart')}
          onHistory={() => navigate('favorites')}
          onTracking={() => navigate('tracking')}/>}
      {page === 'restaurant' && <Restaurant/>}
      {page === 'cart' && !admin && !driver &&
        <Cart {...props} cart={cart} setCart={setCart}
          onLogin={() => navigate('login')}
          onOrdered={() => navigate('menu')}/>}
      {page === 'tracking' && client &&
        <Tracking token={token} onMenu={() => navigate('menu')}/>}
      {page === 'history' && client &&
        <History {...props} onCart={() => navigate('cart')}/>}
      {page === 'favorites' && client &&
        <Favorites {...props} onCart={() => navigate('cart')}/>}
      {page === 'profile' && (client || driver) &&
        <Profile {...props} onUser={updateUser}/>}
      {page === 'admin_menu' && admin &&
        <MenuAdmin {...props}/>}
      {page === 'admin_orders' && admin &&
        <OrdersAdmin {...props}/>}
      {page === 'accounts' && admin &&
        <AccountsAdmin {...props}/>}
      {page === 'deliveries' && admin &&
        <DeliveryAdmin {...props}/>}
      {page === 'reports' && admin &&
        <ReportsAdmin {...props}/>}
      {page === 'restaurant_admin' && admin &&
        <RestaurantAdmin {...props}/>}
      {page === 'driver' && driver &&
        <Driver {...props} onUser={updateUser}/>}
    </div>
    <footer className="site-footer">
      Pizza Pete’s · Des pizzas à votre goût.
    </footer>
  </main>;
}
