import { useState } from "react";

function Register(props) {
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [adresse, setAdresse] = useState("");
  const [ville, setVille] = useState("");
  const [password, setPassword] = useState("");

  function validerInscription(e) {
    e.preventDefault();

    const nouveauClient = {
      nom: nom,
      email: email,
      adresse: adresse,
      ville: ville,
      role: "CLIENT"
    };
    props.setUser(nouveauClient);

    if (props.platEnAttente) {
      props.ajouterAuPanier(props.platEnAttente);
      props.setPlatEnAttente(null);
      props.afficherMessage("Compte créé ! Votre commande est prête dans le panier.");
      props.setPage("cart");
    } else {
      props.afficherMessage("Inscription réussie ! Bienvenue chez Pizza Pete's.");
      props.setPage("client_dashboard");
    }
  }

  return (
    <div className="card-box" style={{ maxWidth: "480px", margin: "0 auto" }}>
      <h2 style={{ marginBottom: "15px" }}>Créer un compte Client</h2>

      {props.platEnAttente && (
        <p style={{ background: "#fef3c7", padding: "10px", borderRadius: "8px", marginBottom: "15px", fontSize: "13px" }}>
          Créez votre compte pour finaliser la commande de : <strong>{props.platEnAttente.nom}</strong>
        </p>
      )}

      <form onSubmit={validerInscription}>
        <label>Nom complet :</label>
        <input type="text" className="input-field" value={nom} onChange={(e) => setNom(e.target.value)} required />

        <label>Email :</label>
        <input type="email" className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} required />

        <label>Adresse :</label>
        <input type="text" className="input-field" value={adresse} onChange={(e) => setAdresse(e.target.value)} required />

        <label>Ville :</label>
        <input type="text" className="input-field" value={ville} onChange={(e) => setVille(e.target.value)} required />

        <label>Mot de passe :</label>
        <input type="password" className="input-field" value={password} onChange={(e) => setPassword(e.target.value)} required />

        <button type="submit" className="btn-green" style={{ width: "100%" }}>
          S'inscrire
        </button>
      </form>
    </div>
  );
}

export default Register;