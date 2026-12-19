function Navbar(props) {
  function allerAccueil() {
    if (props.user && props.user.role === "ADMIN") {
      props.setPage("admin_dashboard");
    } else {
      props.setPage("menu");
    }
  }

  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "white", padding: "15px 20px", borderRadius: "12px", marginBottom: "20px", boxShadow: "0 2px 6px rgba(0,0,0,0.08)" }}>
      <h2 onClick={allerAccueil} style={{ color: "#d32f2f", cursor: "pointer" }}>
        🍕 PIZZA PETE'S
      </h2>

      <div style={{ display: "flex", gap: "10px" }}>
        {!props.user && (
          <>
            <button className="btn-primary" onClick={() => props.setPage("menu")}>Menu</button>
            <button className="btn-primary" onClick={() => props.setPage("custom_pizza")}>Créer une pizza</button>
            <button className="btn-primary" onClick={() => props.setPage("login")}>Connexion</button>
            <button className="btn-green" onClick={() => props.setPage("register")}>Inscription</button>
          </>
        )}

        {props.user && props.user.role === "CLIENT" && (
          <>
            <button className="btn-primary" onClick={() => props.setPage("menu")}>Menu</button>
            <button className="btn-primary" onClick={() => props.setPage("custom_pizza")}>Créer une pizza</button>
            <button className="btn-primary" onClick={() => props.setPage("client_dashboard")}>Espace Client</button>
            <button className="btn-primary" onClick={() => props.setPage("cart")}>Panier ({props.nbPanier})</button>
            <button className="btn-primary" onClick={() => props.setPage("account")}>Mon Compte</button>
            <button className="btn-red" onClick={props.seDeconnecter}>Déconnexion</button>
          </>
        )}

        {props.user && props.user.role === "ADMIN" && (
          <>
            <button className="btn-primary" onClick={() => props.setPage("admin_dashboard")}>Dashboard Admin</button>
            <button className="btn-primary" onClick={() => props.setPage("manage_menu")}>Gérer Menu</button>
            <button className="btn-primary" onClick={() => props.setPage("manage_orders")}>Commandes Clients</button>
            <button className="btn-red" onClick={props.seDeconnecter}>Déconnexion</button>
          </>
        )}
      </div>
    </div>
  );
}

export default Navbar;