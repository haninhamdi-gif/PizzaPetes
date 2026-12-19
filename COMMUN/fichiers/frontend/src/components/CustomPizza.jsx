import { useState } from "react";

const SIZES = [
  { label: "Small (26cm)", price: 10 },
  { label: "Medium (32cm)", price: 14 },
  { label: "Large (40cm)", price: 18 },
];

const CRUSTS = [
  { label: "Pâte Classique", price: 0 },
  { label: "Pâte Fine", price: 0 },
  { label: "Cheesy Crust", price: 5 },
];

const SAUCES = [
  { label: "Sauce Tomate", price: 0 },
  { label: "Crème Fraîche", price: 1.5 },
  { label: "Sauce BBQ", price: 1.5 },
  { label: "Pesto Basilic", price: 2 },
  { label: "Sauce Harissa", price: 1 },
];

const CHEESES = [
  { label: "Mozzarella", price: 2.5 },
  { label: "Chèvre", price: 3.5 },
  { label: "Gorgonzola", price: 4 },
  { label: "Cheddar", price: 3 },
  { label: "Parmesan", price: 3 },
];

const PROTEINS = [
  { label: "Poulet Grillé", price: 4.5 },
  { label: "Merguez", price: 4 },
  { label: "Pepperoni", price: 4.5 },
  { label: "Thon", price: 4 },
  { label: "Bœuf Haché", price: 5 },
  { label: "Crevettes", price: 6 },
];

const VEGGIES = [
  { label: "Champignons", price: 2 },
  { label: "Olives Noires", price: 1.5 },
  { label: "Poivrons", price: 1.5 },
  { label: "Oignons Rouges", price: 1 },
  { label: "Maïs", price: 1.5 },
  { label: "Roquette", price: 2 },
  { label: "Œuf", price: 1.5 },
  { label: "Miel", price: 2 },
];

export default function CustomPizza({ onAddToCart = () => {} } = {}) {
  const [size, setSize] = useState(SIZES[1]);
  const [crust, setCrust] = useState(CRUSTS[0]);
  const [sauce, setSauce] = useState(SAUCES[0]);
  const [selectedExtras, setSelectedExtras] = useState([CHEESES[0]]);

  const toggleExtra = (item) => {
    setSelectedExtras((prev) =>
      prev.some((x) => x.label === item.label)
        ? prev.filter((x) => x.label !== item.label)
        : [...prev, item]
    );
  };

  const extrasTotal = selectedExtras.reduce((sum, item) => sum + item.price, 0);
  const totalPrice = size.price + crust.price + sauce.price + extrasTotal;

  const handleAdd = () => {
    onAddToCart({
      name: "Pizza Personnalisée",
      category: "Pizzas",
      size: size.label,
      crust: crust.label,
      sauce: sauce.label,
      toppings: selectedExtras.map((item) => item.label),
      totalPrice,
    });
    // Reset les ingrédients après ajout
    setSelectedExtras([CHEESES[0]]);
  };

  const renderCheckboxes = (title, list) => (
    <div style={{ marginBottom: "16px" }}>
      <h4>{title}</h4>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: "8px" }}>
        {list.map((item) => {
          const checked = selectedExtras.some((x) => x.label === item.label);
          return (
            <label
              key={item.label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 10px",
                border: checked ? "2px solid #d32f2f" : "1px solid #ddd",
                borderRadius: "8px",
                cursor: "pointer",
                background: checked ? "#fff5f5" : "#fff",
                fontSize: "14px",
              }}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggleExtra(item)}
              />
              <span>
                {item.label} <strong>(+{item.price} DT)</strong>
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );

  return (
    <div style={{ border: "1px solid #eee", borderRadius: "12px", padding: "20px", background: "#fff", marginBottom: "24px" }}>
      <h2>🛠️ Créez Votre Pizza Personnalisée</h2>
      <p style={{ color: "#555", marginBottom: "16px" }}>
        Choisissez votre taille, pâte, sauce et tous les ingrédients que vous aimez.
      </p>

      {/* 1. Taille */}
      <div style={{ marginBottom: "16px" }}>
        <h4>1. Taille</h4>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          {SIZES.map((s) => (
            <button
              key={s.label}
              onClick={() => setSize(s)}
              style={{
                padding: "8px 14px",
                borderRadius: "8px",
                cursor: "pointer",
                border: size.label === s.label ? "2px solid #d32f2f" : "1px solid #ccc",
                background: size.label === s.label ? "#d32f2f" : "#fff",
                color: size.label === s.label ? "#fff" : "#333",
                fontWeight: "bold",
              }}
            >
              {s.label} ({s.price} DT)
            </button>
          ))}
        </div>
      </div>

      {/* 2. Pâte */}
      <div style={{ marginBottom: "16px" }}>
        <h4>2. Type de Pâte</h4>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          {CRUSTS.map((c) => (
            <button
              key={c.label}
              onClick={() => setCrust(c)}
              style={{
                padding: "8px 14px",
                borderRadius: "8px",
                cursor: "pointer",
                border: crust.label === c.label ? "2px solid #d32f2f" : "1px solid #ccc",
                background: crust.label === c.label ? "#d32f2f" : "#fff",
                color: crust.label === c.label ? "#fff" : "#333",
                fontWeight: "bold",
              }}
            >
              {c.label} {c.price > 0 ? `(+${c.price} DT)` : "(Gratuit)"}
            </button>
          ))}
        </div>
      </div>

      {/* 3. Sauce */}
      <div style={{ marginBottom: "16px" }}>
        <h4>3. Base / Sauce</h4>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          {SAUCES.map((s) => (
            <button
              key={s.label}
              onClick={() => setSauce(s)}
              style={{
                padding: "8px 14px",
                borderRadius: "8px",
                cursor: "pointer",
                border: sauce.label === s.label ? "2px solid #d32f2f" : "1px solid #ccc",
                background: sauce.label === s.label ? "#d32f2f" : "#fff",
                color: sauce.label === s.label ? "#fff" : "#333",
                fontWeight: "bold",
              }}
            >
              {s.label} {s.price > 0 ? `(+${s.price} DT)` : "(Gratuit)"}
            </button>
          ))}
        </div>
      </div>

      {/* 4. Ingrédients */}
      {renderCheckboxes("4. Fromages", CHEESES)}
      {renderCheckboxes("5. Viandes & Fruits de Mer", PROTEINS)}
      {renderCheckboxes("6. Légumes & Extras", VEGGIES)}

      {/* Résumé + Bouton Ajouter */}
      <div style={{ borderTop: "1px solid #eee", paddingTop: "16px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <strong style={{ fontSize: "18px" }}>Total : {totalPrice.toFixed(2)} DT</strong>
          <div style={{ fontSize: "12px", color: "#666" }}>
            {size.label} • {crust.label} • {sauce.label} • {selectedExtras.length} ingrédient(s)
          </div>
        </div>
        <button
          onClick={handleAdd}
          style={{
            background: "#2e7d32",
            color: "#fff",
            border: "none",
            padding: "12px 20px",
            borderRadius: "8px",
            fontSize: "15px",
            fontWeight: "bold",
            cursor: "pointer",
          }}
        >
          Ajouter ma pizza au panier +
        </button>
      </div>
    </div>
  );
}