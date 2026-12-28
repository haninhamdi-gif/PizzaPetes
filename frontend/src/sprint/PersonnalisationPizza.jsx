import { useState, useEffect } from 'react';
import { api } from './api';
import { State, useLoad, lineInput, money } from './shared';
import { splitGarnitures, changeGarnitures, validQuantity, quoteFavorite } from './cart';

const photos = [
  'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=650&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=650&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=650&auto=format&fit=crop'
];

const groups = [
  ['TAILLE', 'taille', 'Taille'],
  ['PATE', 'pate', 'Pâte'],
  ['SAUCE', 'sauce', 'Sauce']
];

function fallback(e) {
  if (!e.currentTarget.src.endsWith('/pizza-placeholder.svg'))
    e.currentTarget.src = '/pizza-placeholder.svg';
}

function PizzaPhoto({ pizza }) {
  return <img
    src={pizza.imageUrl || photos[Number(pizza.id) % photos.length]}
    alt={'Pizza ' + pizza.name}
    onError={fallback}
  />;
}

function random(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export function PersonnalisationPizza({
  add, token, user, run, onCart, onTracking, busy
}) {
  const pizzas = useLoad(() => api('/pizzas'));
  const restaurant = useLoad(() => api('/restaurant'), [], 10000);
  const options = useLoad(() => api('/options'));

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Tous');
  const [selected, setSelected] = useState(null);
  const [draft, setDraft] = useState(null);
  const [favorite, setFavorite] = useState(false);
  const [mode, setMode] = useState('EMPORTER');
  const [error, setError] = useState('');
  const [total, setTotal] = useState(null);

  const client = user?.role === 'USER';
  function list(type) {
    const result = [];
    for (const option of options.data) {
      if (option.type === type) {
        result.push(option);
      }
    }
    return result;
  }
  let ready = !options.error;
  for (const [type] of groups) {
    if (list(type).length === 0) {
      ready = false;
      break;
    }
  }

  const customizable = [];
  const visible = [];
  const categoryList = [];

  // Préparer les listes affichées à partir des pizzas reçues du backend.
  for (const pizza of pizzas.data) {
    if (pizza.customizable) {
      customizable.push(pizza);
    }
    if (pizza.category && !categoryList.includes(pizza.category)) {
      categoryList.push(pizza.category);
    }
    const matchesCategory = category === 'Tous' || pizza.category === category;
    const matchesSearch = (pizza.name + ' ' + pizza.category)
      .toLowerCase().includes(search.toLowerCase());
    if (matchesCategory && matchesSearch) {
      visible.push(pizza);
    }
  }

  const categories = ['Tous', ...categoryList];

  const quantity = Number(draft?.quantite);
  const valid = validQuantity(quantity);

  // Récupérer le prix total calculé par le backend
  useEffect(() => {
    setTotal(null);
    if (!selected || !draft || !valid) return;
    let active = true;
    async function loadPrice() {
      try {
        const input = lineInput({ ...draft, pizzaId: selected.id });
        const line = await api('/quote', 'POST', input);
        if (active) {
          setTotal(line.total);
        }
      } catch (e) {
        if (active) {
          setError(e.message);
        }
      }
    }
    loadPrice();
    return () => { active = false; };
  }, [selected, draft, valid]);

  function openPizza(pizza, surprise = false) {
    if (!ready) return;
    function pick(type) {
      const items = list(type);
      if (items.length === 0) {
        return '';
      }
      let option = items[0];
      if (surprise) {
        option = random(items);
      }
      return option?.name || '';
    }
    // Surprise me : 2 à 4 garnitures différentes au hasard (RG-06)
    function pickGarnitures() {
      const names = list('GARNITURE').map(o => o.name);
      const count = 2 + Math.floor(Math.random() * 3);
      const chosen = [];
      while (names.length && chosen.length < count) {
        const index = Math.floor(Math.random() * names.length);
        chosen.push(names.splice(index, 1)[0]);
      }
      return chosen.join(',');
    }
    setSelected(pizza);
    setDraft({
      taille: pick('TAILLE'),
      pate: pick('PATE'),
      sauce: pick('SAUCE'),
      quantite: 1,
      garnitures: surprise && pizza.customizable ? pickGarnitures() : ''
    });
    setMode('EMPORTER');
    setFavorite(false);
    setError('');
  }

  function surprise() {
    if (customizable.length)
      openPizza(random(customizable), true);
  }

  // Recommander la dernière commande favorite au tarif actuel
  function reorder() {
    run(async () => {
      const whole = await api('/order-favorites', 'GET', undefined, token);
      if (whole.length) {
        const order = whole[whole.length - 1].order;
        const requests = [];
        for (const item of order.items) {
          requests.push(quoteFavorite(item,
            input => api('/quote', 'POST', input), order.mode));
        }
        const lines = await Promise.all(requests);
        for (const line of lines) {
          add(line);
        }
      } else {
        const favorites = await api('/favorites', 'GET', undefined, token);
        if (!favorites.length)
          throw Error('Vous n’avez pas encore de favori.');
        add(await quoteFavorite(favorites[favorites.length - 1],
          input => api('/quote', 'POST', input)));
      }
      onCart();
      return 'Favori ajouté au panier au tarif actuel.';
    });
  }

  function update(key, value) {
    setDraft(old => ({ ...old, [key]: value }));
    setError('');
  }

  const toppings = splitGarnitures(draft?.garnitures);

  function toggle(name) {
    const checked = !toppings.includes(name);
    update('garnitures', changeGarnitures(draft.garnitures, name, checked));
  }

  function submit(e) {
    e.preventDefault();
    if (!valid) {
      setError('Choisissez une quantité entre 1 et 20.');
      return;
    }
    run(async () => {
      const input = lineInput({ ...draft, pizzaId: selected.id });
      try {
        const line = await api('/quote', 'POST', input);
        if (favorite && client)
          await api('/favorites', 'POST', input, token);
        add({ ...line, mode });
        setSelected(null);
        return 'Pizza ajoutée au panier.';
      } catch (e) {
        setError(e.message);
        throw e;
      }
    });
  }
  return <section className="menu-page">
    <div className="menu-hero">
      <div>
        <span className="eyebrow">PIZZA PETE’S · FAITES À VOTRE GOÛT</span>
        <h2>Une pizza, mille possibilités.</h2>
        <p>Choisissez votre recette, composez-la et régalez-vous !</p>
        <p>
          {restaurant.data.ouvert === true ? 'Restaurant ouvert' :
           restaurant.data.ouvert === false ? 'Restaurant fermé' : ''}
          {' · '}{restaurant.data.horaires}
        </p>
        <button disabled={!ready || !customizable.length}
          onClick={() => openPizza(customizable[0])}>
          New Order
        </button>
        <button disabled={!ready} onClick={surprise}>
          Surprise me
        </button>
        {client && <>
          <button className="outline" disabled={busy} onClick={reorder}>
            Re-order my fave
          </button>
          <button className="green" onClick={onTracking}>
            Suivre ma commande →
          </button>
        </>}
      </div>
      <img src={photos[0]} alt="Pizza artisanale" onError={fallback}/>
    </div>
    <div className="section-title">
      <div>
        <span className="eyebrow">NOTRE CARTE</span>
        <h2>Découvrez nos pizzas</h2>
      </div>
      <button className="outline" onClick={onCart}>Voir le panier</button>
    </div>
    <State resource={pizzas}/>
    <State resource={options}/>
    <div className="menu-tools">
      <div className="categories">
        {categories.map(c =>
          <button key={c} className={category === c ? 'active' : ''}
            onClick={() => setCategory(c)}>{c}</button>
        )}
      </div>
      <input aria-label="Rechercher une pizza"
        placeholder="Rechercher une pizza…"
        value={search}
        onChange={e => setSearch(e.target.value)}/>
    </div>
    <details className="price-list">
      <summary>Consulter les tailles, pâtes, sauces et garnitures</summary>
      <div className="price-grid">
        {[['TAILLE','Tailles'], ['PATE','Pâtes'],
          ['SAUCE','Sauces'], ['GARNITURE','Garnitures']].map(([t, label]) =>
          <div key={t}>
            <h3>{label}</h3>
            {list(t).map(o =>
              <p key={o.id}>{o.name}<strong>+{money(o.price)}</strong></p>
            )}
          </div>
        )}
      </div>
    </details>
    {!pizzas.loading && !pizzas.error && !visible.length &&
      <p>Aucune pizza trouvée.</p>}
    <div className="pizza-grid">
      {visible.map(pizza =>
        <article className="pizza-card" key={pizza.id}>
          <div className="pizza-image">
            <PizzaPhoto pizza={pizza}/>
            <span>{pizza.category}</span>
          </div>
          <div className="pizza-body">
            <h3>{pizza.name}</h3>
            <p>{pizza.description}</p>
            <div className="pizza-footer">
              <strong>{money(pizza.basePrice)}</strong>
              <button disabled={!ready} onClick={() => openPizza(pizza)}>
                {pizza.customizable ? 'Personnaliser' : 'Choisir'}
              </button>
            </div>
          </div>
        </article>
      )}
    </div>
    {selected && draft &&
      <div className="modal-backdrop" onClick={() => {
        if (!busy) setSelected(null);
      }}>
        <div className="pizza-modal"
          role="dialog" aria-modal="true"
          aria-label="Personnaliser votre pizza"
          onClick={e => e.stopPropagation()}>
          <aside className="pizza-preview">
            <PizzaPhoto pizza={selected}/>
            <h2>{selected.name}</h2>
            <p>{selected.description}</p>
            <div className="live-summary">
              <small>RÉSUMÉ EN DIRECT</small>
              <p>{draft.taille} · {draft.pate} · {draft.sauce}</p>
              <p>{draft.garnitures || 'Sans supplément'}</p>
              <p>
                {mode === 'LIVRAISON' ? 'Livraison' : 'Importer'}
                {' · Quantité : '}{draft.quantite}
              </p>
              <h3>
                Total estimé : {!valid ? money(0) :
                  total === null ? '—' : money(total)}
              </h3>
            </div>
          </aside>
          <form className="pizza-config" onSubmit={submit}>
            <div className="section-title">
              <h2>Personnalisez votre pizza</h2>
              <button type="button" className="outline"
                disabled={busy} onClick={() => setSelected(null)}>
                Fermer ×
              </button>
            </div>
            <div className="form-grid">
              {groups.map(([t, k, label]) =>
                <label key={k}>{label}
                  <select value={draft[k]}
                    onChange={e => update(k, e.target.value)}>
                    {list(t).map(o =>
                      <option key={o.id} value={o.name}>
                        {o.name} (+{money(o.price)})
                      </option>
                    )}
                  </select>
                </label>
              )}
            </div>
            {selected.customizable && <>
              <h3>Choisissez vos garnitures</h3>
              <div className="toppings-grid">
                {list('GARNITURE').map(o =>
                  <label key={o.id}>
                    <input type="checkbox"
                      checked={toppings.includes(o.name)}
                      onChange={() => toggle(o.name)}/>
                    <span>{o.name}<small>+{money(o.price)}</small></span>
                  </label>
                )}
              </div>
            </>}
            <div className="form-grid">
              <label>Réception
                <select value={mode}
                  onChange={e => setMode(e.target.value)}>
                  <option value="EMPORTER">Importer</option>
                  <option value="LIVRAISON">Livraison</option>
                </select>
              </label>
              <label>Quantité
                <input type="number" min="1" max="20"
                  value={draft.quantite}
                  onChange={e => update('quantite', e.target.value)}/>
              </label>
            </div>
            {client &&
              <label className="check">
                <input type="checkbox" checked={favorite}
                  onChange={e => setFavorite(e.target.checked)}/>
                Enregistrer dans mes favoris
              </label>
            }
            {error && <p role="alert" className="error-message">{error}</p>}
            <button className="green wide" disabled={busy || !valid}>
              Valider et ajouter au panier →
            </button>
            <small className="muted">
              Le tarif définitif est vérifié par le serveur.
            </small>
          </form>
        </div>
      </div>
    }
  </section>;
}
