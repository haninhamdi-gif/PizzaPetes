import { useState } from 'react';
import { api } from './api';
import { Field, State, useLoad, lineInput, money, findById, describeItems } from './shared';
import { quoteFavorite } from './cart';

const quote = input => api('/quote', 'POST', input);

function description(order) {
  return describeItems(order.items);
}

async function addOrder(order, add, onCart) {
  const requests = [];
  for (const item of order.items) {
    requests.push(quoteFavorite(item, quote, order.mode));
  }
  const lines = await Promise.all(requests);
  for (const line of lines) {
    add(line);
  }
  onCart();
}

// Favoris
export function Favorites({ token, run, add, busy, onCart }) {
  const favorites = useLoad(
    () => api('/favorites', 'GET', undefined, token), [token]
  );

  const pizzas = useLoad(() => api('/pizzas'));

  const whole = useLoad(
    () => api('/order-favorites', 'GET', undefined, token), [token]
  );

  function reorder(f) {
    run(async () => {
      add(await quoteFavorite(f, quote));
      onCart();
      return 'Pizza favorite ajoutée au panier au tarif actuel.';
    });
  }

  function reorderOrder(order) {
    run(async () => {
      await addOrder(order, add, onCart);
      return 'Commande favorite ajoutée.';
    });
  }

  function remove(path, id, resource, message) {
    run(async () => {
      await api(path + '/' + id, 'DELETE', undefined, token);
      await resource.refresh();
      return message;
    });
  }
  return <section>
    <h2>Mes favoris</h2>
    <h3>Commandes favorites</h3>
    <State resource={whole}/>
    {whole.data.map(f =>
      <article key={f.id}>
        <strong>Commande #{f.order.id}</strong>
        <p>{description(f.order)}</p>
        <button disabled={busy} onClick={() => reorderOrder(f.order)}>
          Re-order my fave
        </button>
        <button disabled={busy}
          onClick={() => remove('/order-favorites', f.id, whole)}>
          Supprimer
        </button>
      </article>
    )}
    <h3>Pizzas favorites</h3>
    <State resource={favorites}/>
    <State resource={pizzas}/>
    {!favorites.loading && !favorites.error && !favorites.data.length &&
      <p>Aucun favori. Enregistrez une composition depuis le menu ou votre historique.</p>}
    {favorites.data.map(f => {
      const p = findById(pizzas.data, f.pizzaId);
      return <article key={f.id}>
        <h3>{p?.name || 'Pizza #' + f.pizzaId}</h3>
        <p>{f.taille} · {f.pate} · {f.sauce} · {f.garnitures || 'Sans supplément'}</p>
        <p>Quantité : {f.quantite}</p>
        <button disabled={busy} onClick={() => reorder(f)}>
          Re-order my fave
        </button>
        <button disabled={busy}
          onClick={() => remove('/favorites', f.id, favorites, 'Favori supprimé.')}>
          Supprimer
        </button>
      </article>;
    })}
  </section>;
}

// Historique
export function History({ token, run, add, busy, onCart }) {
  const orders = useLoad(
    () => api('/orders', 'GET', undefined, token), [token], 10000
  );

  const reports = useLoad(
    () => api('/reports', 'GET', undefined, token), [token]
  );

  const [msg, setMsg] = useState({});

  function reorder(order) {
    run(async () => {
      await addOrder(order, add, onCart);
      return 'Commande ajoutée au panier au tarif actuel.';
    });
  }

  function cancel(id) {
    if (!window.confirm('Annuler cette commande ?')) return;
    run(async () => {
      await api('/orders/' + id + '/cancel', 'PUT', {}, token);
      await orders.refresh();
      return 'Commande annulée.';
    });
  }

  function saveFavorite(path, data, message) {
    run(async () => {
      await api(path, 'POST', data, token);
      return message;
    });
  }

  function report(id) {
    run(async () => {
      await api('/reports', 'POST', {
        orderId: id,
        message: msg[id]
      }, token);
      await reports.refresh();
      return 'Signalement envoyé.';
    });
  }
  return <section>
    <h2>Historique des commandes et signalements</h2>
    <button onClick={() => {
      orders.refresh();
      reports.refresh();
    }}>Actualiser</button>
    <State resource={orders}/>
    {!orders.loading && !orders.error && !orders.data.length &&
      <p>Aucune commande.</p>}
    {orders.data.map(o =>
      <article key={o.id}>
        <strong>Commande #{o.id} — {o.status}</strong>
        <p>{money(o.total)} · {o.createdAt}</p>
        {o.estimatedMinutes != null && o.status !== 'LIVREE' &&
          <p>Arrivée estimée :
            {' '}{new Date(o.estimatedArrival).toLocaleTimeString()}
            {' '}(délai annoncé : {o.estimatedMinutes} min)
          </p>}
        <p>{description(o)}</p>
        {o.motifRefus && <p>Motif du refus : {o.motifRefus}</p>}
        {o.consignes && <p>Consignes : {o.consignes}</p>}
        {o.heureSouhaitee && <p>Heure souhaitée : {o.heureSouhaitee}</p>}
        {['EN_ATTENTE', 'ACCEPTEE'].includes(o.status) &&
          <button disabled={busy} onClick={() => cancel(o.id)}>
            Annuler commande
          </button>}
        <button disabled={busy} onClick={() =>
          saveFavorite('/order-favorites', { orderId: o.id },
            'Commande entière ajoutée aux favoris.')}>
          Commande favorite
        </button>
        <button disabled={busy} onClick={() => reorder(o)}>
          Recommander
        </button>
        {o.items.map((l, i) =>
          <button key={i} disabled={busy} onClick={() =>
            saveFavorite('/favorites', lineInput(l),
              'Pizza ajoutée aux favoris.')}>
            Favori : {l.name}
          </button>
        )}
        <Field label="Problème" value={msg[o.id]}
          onChange={v => setMsg({ ...msg, [o.id]: v })}/>
        <button disabled={busy} onClick={() => report(o.id)}>
          Signaler
        </button>
      </article>
    )}
    <h3>Mes signalements</h3>
    <State resource={reports}/>
    {reports.data.map(r =>
      <article key={r.id}>
        Commande #{r.orderId} · {r.status}
        <p>{r.message}</p>
        <p>Réponse : {r.reponse || 'En attente'}</p>
      </article>
    )}
  </section>;
}
