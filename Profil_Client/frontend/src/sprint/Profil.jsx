import { useState } from 'react';
import { api } from './api';
import { Field, State, useLoad, findById } from './shared';

// Profil
const PROFILE_LABELS = {
  prenom: 'Prénom',
  nom: 'Nom',
  telephone: 'Téléphone',
  adresse: 'Adresse',
  ville: 'Ville',
  etat: 'État / gouvernorat'
};

// Vérification côté client (PP-52)
function validateProfile(form) {
  const errors = {};
  for (const k of Object.keys(PROFILE_LABELS)) {
    if ((form[k] || '').trim().length > 100) {
      errors[k] = 'Maximum 100 caractères.';
    }
  }
  if (!(form.nom || '').trim()) {
    errors.nom = 'Le nom est obligatoire.';
  }
  const tel = (form.telephone || '').trim();
  if (tel && !/^\+?[0-9 ]{8,15}$/.test(tel)) {
    errors.telephone = 'Numéro invalide (8 à 15 chiffres).';
  }
  return errors;
}

export function Profile({ user, token, run, onUser }) {
  const [form, setForm] = useState({
    prenom: user.prenom ?? '',
    nom: user.nom ?? '',
    telephone: user.telephone ?? '',
    adresse: user.adresse ?? '',
    ville: user.ville ?? '',
    etat: user.etat ?? ''
  });
  const [errors, setErrors] = useState({});

  function save(e) {
    e.preventDefault();
    const found = validateProfile(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const clean = {};
    for (const k of Object.keys(form)) clean[k] = form[k].trim();

    run(async () => {
      onUser(await api('/me', 'PUT', clean, token));
      return 'Profil enregistré';
    });
  }
  return <section>
    <h2>Mon profil</h2>
    <p>{user.email} · {user.role}</p>
    <form onSubmit={save}>
      {Object.keys(PROFILE_LABELS).map(k =>
        <div key={k}>
          <Field label={PROFILE_LABELS[k]} value={form[k]}
            onChange={v => setForm({ ...form, [k]: v })}/>
          {errors[k] && <small role="alert">{errors[k]}</small>}
        </div>
      )}
      <button>Enregistrer</button>
    </form>
  </section>;
}

// Suivi des livraisons
const labels = {
  PROPOSEE: "En attente d'un livreur",
  AFFECTEE: "Livraison proposée",
  ACCEPTEE: "Acceptée",
  REFUSEE: "Refusée",
  EN_ROUTE: "En livraison",
  LIVREE: "Livrée"
};

export function DeliveryAdmin({ token }) {
  const d = useLoad(
    () => api('/admin/deliveries', 'GET', undefined, token),
    [token], 10000
  );

  const u = useLoad(
    () => api('/admin/users', 'GET', undefined, token),
    [token], 10000
  );

  const drivers = [];
  for (const user of u.data) {
    if (user.role === 'LIVREUR' && user.active && user.disponible) {
      drivers.push(user);
    }
  }
  const sortedDeliveries = [...d.data];
  sortedDeliveries.sort((a, b) => b.orderId - a.orderId);

  function refresh() {
    d.refresh();
    u.refresh();
  }
  return <section className="delivery-admin">
    <div className="delivery-header">
      <h2>Suivi des livraisons</h2>
      <p>{drivers.length} livreur(s) disponible(s)</p>
      <button onClick={refresh}>Actualiser</button>
    </div>
    <State resource={d}/>
    <State resource={u}/>
    <div className="delivery-grid">
      {sortedDeliveries.map(x => {
        const driver = findById(u.data, x.livreurId);
        return <article className="delivery-card" key={x.id}>
          <h3>Commande #{x.orderId}</h3>
          <span className={`delivery-badge ${x.status}`}>
            {labels[x.status] || x.status}
          </span>
          <p>
            <strong>Livreur : </strong>
            {driver
              ? `${driver.prenom || ''} ${driver.nom || ''}`
              : "En attente d'acceptation"}
          </p>
          {x.status === 'PROPOSEE' && <>
            <p>Offre proposée aux livreurs disponibles.</p>
            {x.refusedBy?.length > 0 &&
              <p>Refus enregistrés : {x.refusedBy.length}</p>}
          </>}
          {x.estimatedMinutes != null &&
            <p><strong>Délai estimé : </strong>
              {x.estimatedMinutes} minutes</p>}
          {x.estimatedArrival &&
            <p><strong>Arrivée estimée : </strong>
              {new Date(x.estimatedArrival).toLocaleTimeString('fr-FR', {
                timeZone: 'Africa/Tunis'
              })}
            </p>}
        </article>;
      })}
    </div>
    {!d.loading && !d.error && !d.data.length &&
      <p>Aucune livraison disponible.</p>}
  </section>;
}

// Gestion des signalements
export function ReportsAdmin({ token, run }) {
  const r = useLoad(
    () => api('/admin/reports', 'GET', undefined, token),
    [token]
  );

  const [draft, setDraft] = useState({});

  function saveReport(x, status) {
    run(async () => {
      await api('/admin/reports/' + x.id, 'PUT', {
        status,
        reponse: draft[x.id] ?? x.reponse
      }, token);
      await r.refresh();
      return 'Signalement mis à jour.';
    });
  }
  return <section>
    <h2>Signalements administrateur</h2>
    <State resource={r}/>
    {r.data.map(x =>
      <article key={x.id}>
        #{x.id} · Commande #{x.orderId} · {x.status}
        <p>{x.message}</p>
        <Field label="Réponse"
          value={draft[x.id] ?? x.reponse}
          onChange={v => setDraft({ ...draft, [x.id]: v })}/>
        {['EN_COURS', 'CLOTURE'].map(status =>
          <button key={status} onClick={() => saveReport(x, status)}>
            {status}
          </button>
        )}
      </article>
    )}
  </section>;
}
