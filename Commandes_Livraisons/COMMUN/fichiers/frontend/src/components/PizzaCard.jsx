import { useState } from "react";

function PizzaCard(props) {
  const [afficher, setAfficher] = useState(false);

  function generateDetail() {
    setAfficher(!afficher);
  }

  return (
    <div className="card-box">
      <div style={{ position: "relative" }}>
        <img
          src={props.image}
          alt={props.nom}
          style={{ width: "100%", height: "190px", objectFit: "cover", borderRadius: "12px" }}
        />
        <span style={{ position: "absolute", top: "10px", right: "10px", background: "rgba(0,0,0,0.7)", color: "white", padding: "4px 10px", borderRadius: "20px", fontSize: "12px", fontWeight: "bold" }}>
          🌍 {props.pays}
        </span>
      </div>

      <div style={{ marginTop: "12px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ fontWeight: "bold", fontSize: "17px", color: "#111" }}>
            {props.nom}
          </h2>
          <span style={{ fontWeight: "800", color: "#f97316", fontSize: "17px" }}>
            {props.prix} DT
          </span>
        </div>

        {afficher && (
          <div style={{ marginTop: "10px", padding: "10px", background: "#f8fafc", borderRadius: "8px", fontSize: "13px", color: "#475569" }}>
            <p>{props.description}</p>
            <p style={{ marginTop: "6px", fontWeight: "bold", color: "#1e293b" }}>
              Base : {props.ingredients}
            </p>
          </div>
        )}

        <div style={{ display: "flex", gap: "8px", marginTop: "15px" }}>
          <button onClick={generateDetail} className="btn-primary" style={{ flex: 1 }}>
            {afficher ? "Masquer" : "Détails"}
          </button>

          <button onClick={() => props.onOuvrirStudio(props.pizzaObj)} className="btn-green" style={{ flex: 1.3 }}>
            Commander
          </button>
        </div>
      </div>
    </div>
  );
}

export default PizzaCard;