import { useEffect, useState } from 'react';

// Chargement des données
export function useLoad(fn, deps = [], interval = 0) {
  const [data, setData] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function refresh() {
    setLoading(true);
    try {
      setData(await fn());
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    refresh();
    if (interval) {
      const timer = setInterval(refresh, interval);
      return () => clearInterval(timer);
    }
  }, deps);
  return { data, error, loading, refresh, setData };
}

// Affichage du chargement et des erreurs
export function State({ resource }) {
  return <>
    {resource.loading && <p>Chargement…</p>}
    {resource.error && <p role="alert">{resource.error}</p>}
  </>;
}

// Champ de saisie réutilisable
export function Field({
  label, value, onChange, type = 'text', required = false
}) {
  return <label>
    {label}
    <input
      type={type}
      step={type === 'number' ? 'any' : undefined}
      required={required}
      value={value ?? ''}
      onChange={e => onChange(e.target.value)}
    />
  </label>;
}

// Liste déroulante réutilisable
export function Select({ label, value, onChange, options }) {
  return <label>
    {label}
    <select value={value} onChange={e => onChange(e.target.value)}>
      {options.map(x =>
        <option key={x.value ?? x} value={x.value ?? x}>
          {x.label ?? x}
        </option>
      )}
    </select>
  </label>;
}

// Préparation des données envoyées au backend
export function lineInput(l) {
  return {
    pizzaId: l.pizzaId,
    taille: l.taille,
    pate: l.pate,
    sauce: l.sauce,
    garnitures: l.garnitures || '',
    quantite: Number(l.quantite)
  };
}

// Formatage du prix
export function money(x) {
  return Number(x || 0).toFixed(2) + ' DT';
}

// Rechercher une ligne par son identifiant.
export function findById(list, id) {
  for (const item of list) {
    if (item.id === id) return item;
  }
  return undefined;
}

// Afficher le nom et la quantité de chaque article.
export function describeItems(items, separator = ', ') {
  const names = [];
  for (const item of items) {
    names.push(item.name + ' × ' + item.quantite);
  }
  return names.join(separator);
}
