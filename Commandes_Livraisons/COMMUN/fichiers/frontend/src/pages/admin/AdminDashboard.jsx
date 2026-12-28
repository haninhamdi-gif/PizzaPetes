function AdminDashboard(props) {
  const chiffreAffaires = props.commandes.reduce((s, c) => s + c.total, 0);

  return (
    <div>
      <h2 style={{ marginBottom: "20px" }}>Tableau de Bord Administrateur</h2>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "20px", marginBottom: "25px" }}>
        <div className="card-box">
          <h4>Total Commandes</h4>
          <h2 style={{ color: "#d32f2f", marginTop: "10px" }}>{props.commandes.length}</h2>
        </div>

        <div className="card-box">
          <h4>Pizzas au Menu</h4>
          <h2 style={{ color: "#17405a", marginTop: "10px" }}>{props.pizzas.length}</h2>
        </div>

        <div className="card-box">
          <h4>Chiffre d'Affaires</h4>
          <h2 style={{ color: "#2e7d32", marginTop: "10px" }}>{chiffreAffaires} DT</h2>
        </div>
      </div>

      <div style={{ display: "flex", gap: "15px" }}>
        <button className="btn-primary" onClick={() => props.setPage("manage_orders")}>Gérer les Commandes</button>
        <button className="btn-green" onClick={() => props.setPage("manage_menu")}>Gérer le Menu</button>
      </div>
    </div>
  );
}

export default AdminDashboard;