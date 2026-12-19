import { useState } from "react";
import { ajouterPizza as appelerAjoutPizza, modifierPizza, supprimerPizza as appelerSuppressionPizza } from "../../services/api";

function ManageMenu(props) {
  const [nom, setNom] = useState("");
  const [pays, setPays] = useState("Italie");
  const [prix, setPrix] = useState("");
  const [description, setDescription] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [pizzaEnEdition, setPizzaEnEdition] = useState(null);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState("");

  async function enregistrerPizza(e) {
    e.preventDefault();
    const donneesPizza = {
      nom: nom,
      pays: pays,
      prix: Number(prix),
      image: "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=500",
      description: description,
      ingredients: ingredients
    };

    setEnCours(true);
    setErreur("");
    try {
      if (pizzaEnEdition) {
        const pizzaModifiee = await modifierPizza(pizzaEnEdition.id, donneesPizza, props.token);
        props.setPizzas((pizzas) => pizzas.map((pizza) =>
          pizza.id === pizzaEnEdition.id ? { ...pizza, ...donneesPizza, ...pizzaModifiee } : pizza
        ));
        props.afficherMessage("Pizza modifiée dans le menu.");
      } else {
        const nouvellePizza = await appelerAjoutPizza(donneesPizza, props.token);
        props.setPizzas((pizzas) => [...pizzas, { ...donneesPizza, ...nouvellePizza }]);
        props.afficherMessage("Nouvelle pizza ajoutée au menu !");
      }
      reinitialiserFormulaire();
    } catch (error) {
      setErreur(error.message);
    } finally {
      setEnCours(false);
    }
  }

  function reinitialiserFormulaire() {
    setNom("");
    setPays("Italie");
    setPrix("");
    setDescription("");
    setIngredients("");
    setPizzaEnEdition(null);
  }

  function commencerEdition(pizza) {
    setPizzaEnEdition(pizza);
    setNom(pizza.nom);
    setPays(pizza.pays);
    setPrix(String(pizza.prix));
    setDescription(pizza.description || "");
    setIngredients(pizza.ingredients || "");
    setErreur("");
  }

  async function supprimerPizza(id) {
    setEnCours(true);
    setErreur("");
    try {
      await appelerSuppressionPizza(id, props.token);
      props.setPizzas((pizzas) => pizzas.filter((pizza) => pizza.id !== id));
      if (pizzaEnEdition && pizzaEnEdition.id === id) reinitialiserFormulaire();
      props.afficherMessage("Pizza supprimée du menu.");
    } catch (error) {
      setErreur(error.message);
    } finally {
      setEnCours(false);
    }
  }

  return (
    <div>
      <div className="card-box" style={{ marginBottom: "25px" }}>
        <h3 style={{ marginBottom: "15px" }}>{pizzaEnEdition ? "Modifier une Pizza" : "Ajouter une Pizza au Menu"}</h3>
        <form onSubmit={enregistrerPizza}>
          <label>Nom de la pizza :</label>
          <input type="text" className="input-field" value={nom} onChange={(e) => setNom(e.target.value)} required />

          <label>Pays :</label>
          <select className="input-field" value={pays} onChange={(e) => setPays(e.target.value)}>
            <option value="Italie">Italie</option>
            <option value="Tunisie">Tunisie</option>
            <option value="USA">USA</option>
            <option value="France">France</option>
          </select>

          <label>Prix (DT) :</label>
          <input type="number" className="input-field" value={prix} onChange={(e) => setPrix(e.target.value)} required />

          <label>Description :</label>
          <input type="text" className="input-field" value={description} onChange={(e) => setDescription(e.target.value)} required />

          <label>Ingrédients :</label>
          <input type="text" className="input-field" value={ingredients} onChange={(e) => setIngredients(e.target.value)} required />

          {erreur && <p role="alert" style={{ color: "#b91c1c", marginBottom: "12px" }}>{erreur}</p>}
          <button type="submit" className="btn-green" disabled={enCours}>
            {enCours ? "Enregistrement..." : pizzaEnEdition ? "Enregistrer" : "Ajouter"}
          </button>
          {pizzaEnEdition && (
            <button type="button" className="btn-primary" onClick={reinitialiserFormulaire} disabled={enCours} style={{ marginLeft: "8px" }}>
              Annuler
            </button>
          )}
        </form>
      </div>

      <div className="card-box">
        <h3 style={{ marginBottom: "15px" }}>Liste des Pizzas</h3>
        {props.pizzas.map((p) => (
          <div key={p.id} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #eee" }}>
            <span><strong>{p.nom}</strong> ({p.pays}) - {p.prix} DT</span>
            <div style={{ display: "flex", gap: "8px" }}>
              <button className="btn-primary" onClick={() => commencerEdition(p)} disabled={enCours}>Modifier</button>
              <button className="btn-red" onClick={() => supprimerPizza(p.id)} disabled={enCours}>Supprimer</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default ManageMenu;