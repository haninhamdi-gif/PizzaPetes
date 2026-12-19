import { useState } from "react";
import { connecter } from "../../services/api";

function Login(props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [erreur, setErreur] = useState("");

  async function validerConnexion(e) {
    e.preventDefault();
    setErreur("");

    let data;
    try {
      // Appel au backend Spring Boot
      data = await connecter(email, password);
    } catch (err) {
      setErreur(err.message);
      return;
    }

    props.setUser({
      nom: data.nom || email.split("@")[0],
      email: data.email,
      role: data.role,
      token: data.token,
      adresse: "12 Rue de la République",
      ville: "Bizerte"
    });

    if (data.role === "ADMIN") {
      props.afficherMessage("Bienvenue dans l'espace Administrateur.");
      props.setPage("admin_dashboard");
      return;
    }

    if (props.platEnAttente) {
      props.ajouterAuPanier(props.platEnAttente);
      props.setPlatEnAttente(null);
      props.afficherMessage("Connexion réussie ! Votre plat a été ajouté au panier.");
      props.setPage("cart");
    } else {
      props.afficherMessage("Connexion réussie !");
      props.setPage("client_dashboard");
    }
  }

  return (
    <div className="card-box" style={{ maxWidth: "450px", margin: "0 auto" }}>
      <h2 style={{ marginBottom: "15px" }}>Connexion</h2>

      <form onSubmit={validerConnexion}>
        <label>Email :</label>
        <input type="email" className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} required />

        <label>Mot de passe :</label>
        <input type="password" className="input-field" value={password} onChange={(e) => setPassword(e.target.value)} required />

        {erreur && (
          <p style={{ background: "#fef2f2", color: "#b91c1c", padding: "10px", borderRadius: "8px", marginBottom: "12px", fontSize: "13px" }}>
            {erreur}
          </p>
        )}

        <button type="submit" className="btn-green" style={{ width: "100%" }}>
          Se connecter
        </button>
      </form>
    </div>
  );
}

export default Login;