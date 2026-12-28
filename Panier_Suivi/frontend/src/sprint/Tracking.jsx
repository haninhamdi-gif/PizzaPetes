import { api } from './api';
import { State, useLoad, money, describeItems } from './shared';

const finalStates = ['LIVREE', 'ANNULEE', 'REFUSEE'];

function getSteps(delivery) {
  const steps = [
    ['EN_ATTENTE', 'Commande reçue'],
    ['ACCEPTEE', 'Commande acceptée'],
    ['EN_PREPARATION', 'En préparation'],
    ['PRETE', 'Commande prête']
  ];
  if (delivery)
    steps.push(['EN_LIVRAISON', 'En cours de livraison']);
  steps.push([
    'LIVREE',
    delivery ? 'Commande livrée' : 'Commande récupérée'
  ]);
  return steps;
}

export function Tracking({ token, onMenu }) {
  const orders = useLoad(
    () => api('/orders', 'GET', undefined, token),
    [token], 3000
  );
  return <section className="tracking-page">
    <div className="section-title">
      <div>
        <span className="eyebrow">MON ESPACE CLIENT</span>
        <h2>Suivi de mes commandes</h2>
      </div>
      <button className="outline" onClick={orders.refresh}>
        Actualiser
      </button>
    </div>
    <p className="muted">
      Votre commande est mise à jour automatiquement toutes les 3 secondes.
    </p>
    <State resource={orders}/>
    {!orders.loading && !orders.error && !orders.data.length &&
      <article>
        <p>Aucune commande pour le moment.</p>
        <button className="green" onClick={onMenu}>
          Découvrir le menu
        </button>
      </article>
    }
    {orders.data.map(o => {
      const delivery = o.mode === 'LIVRAISON';
      const steps = getSteps(delivery);
      let index = -1;
      for (let i = 0; i < steps.length; i++) {
        if (steps[i][0] === o.status) {
          index = i;
          break;
        }
      }
      const stopped = ['ANNULEE', 'REFUSEE'].includes(o.status);
      const finished = o.status === 'LIVREE';
      const refused = o.status === 'REFUSEE';
      let label = o.status;
      let statusClass = '';
      if (stopped) {
        label = 'Annulée';
        if (refused) label = 'Refusée';
        statusClass = 'is-closed';
      } else {
        if (index >= 0) label = steps[index][1] || o.status;
        if (finished) statusClass = 'is-open';
      }
      return <article className="tracking-card" key={o.id}>
        <div className="section-title">
          <div>
            <h3>Commande #{o.id}</h3>
            <p className="muted">
              {delivery ? 'Livraison' : 'Importer'} · {money(o.total)}
            </p>
          </div>
          <span className={'tracking-status ' + statusClass}>
            {label}
          </span>
        </div>
        <p>{describeItems(o.items || [], ' · ')}</p>
        {stopped
          ? <p className="error-message">
              {refused ? 'Commande refusée' : 'Commande annulée'}
              {o.motifRefus ? ' : ' + o.motifRefus : ''}
            </p>
          : <ol className="tracking-steps">
              {steps.map(([status, name], i) =>
                <li key={status}
                  className={i <= index ? 'reached' : ''}
                  aria-current={i === index ? 'step' : undefined}>
                  <span>{i < index || finished ? '✓' : i + 1}</span>
                  <div>
                    {name}
                    {i === index && <small>Étape actuelle</small>}
                  </div>
                </li>
              )}
            </ol>
        }
        {delivery && !finalStates.includes(o.status) &&
          o.estimatedMinutes != null &&
          <div className="tracking-eta">
            <strong>Délai annoncé : {o.estimatedMinutes} min</strong>
            {o.estimatedArrival &&
              <p>Arrivée estimée à {
                new Date(o.estimatedArrival).toLocaleTimeString('fr-FR', {
                  hour: '2-digit',
                  minute: '2-digit',
                  timeZone: 'Africa/Tunis'
                })
              } (Tunis)</p>}
          </div>
        }
        {delivery && o.status === 'PRETE' && o.estimatedMinutes != null &&
          <p className="muted">Un livreur a accepté votre livraison.</p>
        }
      </article>;
    })}
  </section>;
}
