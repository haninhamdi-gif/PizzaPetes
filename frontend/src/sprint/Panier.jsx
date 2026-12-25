import { useState, useRef, useEffect } from 'react';
import { api } from './api';
import { Field, Select, lineInput, money, useLoad, State } from './shared';
import { validCart, changeQuantity, removeItem, changeGarnitures } from './cart';

export function Cart({
  cart, setCart, user, token, run, onLogin, busy, onOrdered
}) {
  const [mode, setMode] = useState(cart[0]?.mode || 'LIVRAISON');
  const [adresse, setAdresse] = useState(user?.adresse || '');
  const [telephone, setTelephone] = useState(user?.telephone || '');
  const [paiement, setPaiement] = useState('ESPECES');
  const [consignes, setConsignes] = useState('');
  const [heureSouhaitee, setHeure] = useState('');
  const [edit, setEdit] = useState(null);
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState('');

  const request = useRef(null);
  const restaurant = useLoad(() => api('/restaurant'), [], 10000);
  const options = useLoad(() => api('/options'));

  function names(type) {
    const result = [];
    for (const option of options.data) {
      if (option.type === type) {
        result.push(option.name);
      }
    }
    return result;
  }

  function cartItems() {
    const items = [];
    for (const line of cart) {
      items.push(lineInput(line));
    }
    return items;
  }

  // Récupération du total depuis le backend
  useEffect(() => {
    setQuote(null);
    setError('');
    if (!cart.length) return;
    let active = true;
    async function loadTotal() {
      try {
        const data = await api('/cart/quote', 'POST', cartItems());
        if (active) {
          setQuote(data);
        }
      } catch (e) {
        if (active) {
          setError(e.message);
        }
      }
    }
    loadTotal();
    return () => { active = false; };
  }, [cart]);

  function quantity(id, value) {
    setCart(old => changeQuantity(old, id, value));
  }

  function updateEdit(key, value) {
    setEdit(old => ({ ...old, [key]: value }));
  }

  function toggleGarniture(name, checked) {
    const garnitures = changeGarnitures(edit.garnitures, name, checked);
    updateEdit('garnitures', garnitures);
  }

  function saveEdit() {
    run(async () => {
      const line = await api('/quote', 'POST', lineInput(edit));
      setCart(old => {
        const result = [];
        for (const item of old) {
          if (item.cartId === edit.cartId) {
            result.push({ ...line, cartId: item.cartId, mode: item.mode });
          } else {
            result.push(item);
          }
        }
        return result;
      });
      setEdit(null);
      return 'Pizza modifiée.';
    });
  }

  function checkout(e) {
    e.preventDefault();
    run(async () => {
      if (!user || user.role !== 'USER')
        throw Error('Connectez-vous comme client.');
      if (!validCart(cart))
        throw Error('Panier ou quantité invalide.');
      const payload = {
        items: cartItems(),
        mode, adresse, telephone, paiement,
        consignes, heureSouhaitee
      };

      // Éviter les commandes en double
      const signature = JSON.stringify(payload);
      if (request.current?.signature !== signature) {
        request.current = {
          signature,
          key: globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random()
        };
      }
      const order = await api('/orders', 'POST', {
        ...payload,
        requestKey: request.current.key
      }, token);
      request.current = null;
      setCart([]);
      setEdit(null);
      onOrdered?.();
      return 'Commande #' + order.id + ' validée : ' +
        money(order.total) + ' — cliquez sur Suivi de commande.';
    });
  }
  return <section>
    <h2>Panier</h2>
    <State resource={restaurant}/>
    <p>
      {restaurant.data.ouvert === true ? 'Restaurant ouvert' :
       restaurant.data.ouvert === false ? 'Restaurant fermé' : ''}
    </p>
    {!cart.length && <p>Votre panier est vide.</p>}
    {cart.map((l, i) =>
      <article key={l.cartId}>
        <h3>{l.name}</h3>
        <p>{l.taille} · {l.pate} · {l.sauce} ·
          {' '}{l.garnitures || 'Sans supplément'}</p>
        <p>Prix unitaire : {
          quote ? money(quote.items[i].unitPrice) : money(l.unitPrice)
        }</p>
        <div className="quantity-control">
          <button type="button" aria-label="Diminuer la quantité"
            disabled={busy || !!edit || l.quantite <= 1}
            onClick={() => quantity(l.cartId, l.quantite - 1)}>
            −
          </button>
          <label>Quantité
            <select value={l.quantite} disabled={busy || !!edit}
              onChange={e => quantity(l.cartId, e.target.value)}>
              {Array.from({ length: 20 }, (_, i) =>
                <option key={i + 1} value={i + 1}>{i + 1}</option>
              )}
            </select>
          </label>
          <button type="button" aria-label="Augmenter la quantité"
            disabled={busy || !!edit || l.quantite >= 20}
            onClick={() => quantity(l.cartId, l.quantite + 1)}>
            +
          </button>
        </div>
        <p>Sous-total :
          <strong> {quote?.items[i] ? money(quote.items[i].total) : '—'}</strong>
        </p>
        <button disabled={busy || !!edit}
          onClick={() => setEdit({ ...l })}>
          Modifier options
        </button>
        <button disabled={busy || !!edit}
          onClick={() => setCart(old => removeItem(old, l.cartId))}>
          Supprimer
        </button>
      </article>
    )}
    {edit && <div>
      <State resource={options}/>
      {[['TAILLE','taille'], ['PATE','pate'], ['SAUCE','sauce']]
        .map(([t, k]) =>
          <Select key={k} label={t} value={edit[k]}
            onChange={v => updateEdit(k, v)}
            options={names(t)}/>
        )}
      {names('GARNITURE').map(g =>
        <label key={g}>
          <input type="checkbox"
            checked={(edit.garnitures || '').split(',').includes(g)}
            onChange={e => toggleGarniture(g, e.target.checked)}/>
          {g}
        </label>
      )}
      <button disabled={busy || options.loading || !!options.error}
        onClick={saveEdit}>
        Enregistrer modifications
      </button>
      <button disabled={busy} onClick={() => setEdit(null)}>
        Annuler
      </button>
    </div>}
    {error && <p role="alert" className="error-message">{error}</p>}
    <h3>Total estimé : {
      !cart.length ? money(0) : quote ? money(quote.total) : '—'
    }</h3>
    <button disabled={busy || !cart.length}
      onClick={() => { setCart([]); setEdit(null); }}>
      Start Over
    </button>
    <form onSubmit={checkout}>
      <Select label="Méthode" value={mode} onChange={setMode}
        options={[{value:'LIVRAISON',label:'Livraison'},{value:'EMPORTER',label:'Importer'}]}/>
      {mode === 'LIVRAISON' && <>
        <Field label="Adresse" value={adresse}
          onChange={setAdresse} required/>
        <Field label="Consignes (facultatif)" value={consignes}
          onChange={setConsignes}/>
        <Field label="Date et heure souhaitées (Tunis, facultatif)"
          type="datetime-local" value={heureSouhaitee}
          onChange={setHeure}/>
      </>}
      <Field label="Téléphone" value={telephone}
        onChange={setTelephone} required/>
      <Select label="Paiement à réception"
        value={paiement} onChange={setPaiement}
        options={['ESPECES', 'CARTE_A_RECEPTION']}/>
      {!user
        ? <button type="button" onClick={onLogin}>
            Se connecter pour commander
          </button>
        : <button disabled={busy || !!edit || !cart.length ||
            restaurant.data.ouvert !== true}>
            Valider la commande
          </button>
      }
    </form>
  </section>;
}
