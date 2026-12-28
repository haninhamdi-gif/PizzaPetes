import { useState } from "react";
import { modifierCommande, supprimerCommande } from "../../services/api";

function ManageOrders(props) {
  const [erreur, setErreur] = useState("");
  const [commandeEnCours, setCommandeEnCours] = useState(null);

  async function changerStatut(commande, nouveauStatut) {
    setCommandeEnCours(commande.id);
    setErreur("");
    try {
      const commandeModifiee = await modifierCommande(
        commande.id,
        { ...commande, statut: nouveauStatut },
        props.token
      );
      props.setCommandes((commandes) => commandes.map((item) =>
        item.id === commande.id ? { ...item, ...commandeModifiee, statut: commandeModifiee?.statut || nouveauStatut } : item
      ));
      props.afficherMessage("Statut de la commande mis à jour.");
    } catch (error) {
      setErreur(error.message);
    } finally {
      setCommandeEnCours(null);
    }
  }

  async function supprimerUneCommande(id) {
    setCommandeEnCours(id);
    setErreur("");
    try {
      await supprimerCommande(id, props.token);
      props.setCommandes((commandes) => commandes.filter((commande) => commande.id !== id));
      props.afficherMessage("Commande supprimée.");
    } catch (error) {
      setErreur(error.message);
    } finally {
      setCommandeEnCours(null);
    }
  }

  return (
    <div className="card-box">
      <h2 style={{ marginBottom: "15px" }}>Commandes des Clients</h2>
      {erreur && <p role="alert" style={{ color: "#b91c1c", marginBottom: "12px" }}>{erreur}</p>}

      {props.commandes.map((cmd) => (
        <div key={cmd.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: "1px solid #eee" }}>
          <div>
            <strong>#{cmd.id} - {cmd.clientNom}</strong> ({cmd.clientEmail})
            <p style={{ fontSize: "14px" }}>{cmd.details} | Horaire : {cmd.quand}</p>
            <p style={{ fontWeight: "bold", color: "#2e7d32" }}>Total : {cmd.total} DT</p>
          </div>

          <select
            value={cmd.statut || "En préparation"}
            onChange={(e) => changerStatut(cmd, e.target.value)}
            disabled={commandeEnCours === cmd.id}
            style={{ padding: "8px", borderRadius: "6px" }}
          >
            <option value="En préparation">En préparation</option>
            <option value="En livraison">En livraison</option>
            <option value="Terminée">Terminée</option>
          </select>
          <button className="btn-red" onClick={() => supprimerUneCommande(cmd.id)} disabled={commandeEnCours === cmd.id}>
            Supprimer
          </button>
        </div>
      ))}
    </div>
  );
}

export default ManageOrders;