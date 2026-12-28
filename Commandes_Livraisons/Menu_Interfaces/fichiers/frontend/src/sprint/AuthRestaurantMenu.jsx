import { useState } from "react";
import { api } from "./api";
import { Field, Select, State, useLoad, money } from "./shared";

const registrationFields = [
  ["prenom", "Prénom"], ["nom", "Nom"], ["email", "Email"],
  ["adresse", "Adresse"], ["ville", "Ville"], ["etat", "État / gouvernorat"],
  ["password", "Mot de passe"], ["confirmPassword", "Confirmer le mot de passe"]
];

const emptyRegistration = {};
for (const [key] of registrationFields) {
  emptyRegistration[key] = "";
}

// Image commune aux deux interfaces
function PizzaImage() {
  return <img
    src="https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=700&auto=format&fit=crop"
    alt="Pizza artisanale"
    onError={e => {
      if (!e.currentTarget.src.endsWith("/pizza-placeholder.svg"))
        e.currentTarget.src = "/pizza-placeholder.svg";
    }}
  />;
}

// Inscription et connexion
export function Auth({onLogin, run, busy}) {
  const [register, setRegister] = useState(false);
  const [form, setForm] = useState(emptyRegistration);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fields = register ? registrationFields
    : [["email", "Email"], ["password", "Mot de passe"]];

  function update(key, value) {
    setForm(old => ({...old, [key]: value}));
    setError("");
    setSuccess("");
  }

  function validate() {
    for (const [key, label] of fields)
      if (!form[key].trim()) return label + " obligatoire.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
      return "Adresse email invalide.";
    if (register) {
      if ([...form.password].length < 8 ||
          new TextEncoder().encode(form.password).length > 72)
        return "Mot de passe : minimum 8 caractères et maximum 72 octets.";
      if (form.password !== form.confirmPassword)
        return "Les mots de passe ne correspondent pas.";
    }
    return "";
  }

  function submit(e) {
    e.preventDefault();
    const issue = validate();
    setError(issue);
    setSuccess("");
    if (issue) return;
    run(async () => {
      try {
        if (register) {
          await api("/auth/register", "POST", {...form, role: "USER"});
          setRegister(false);
          setForm({...emptyRegistration, email: form.email});
          setSuccess("Votre compte a été créé. Vous pouvez maintenant vous connecter.");
          return "Compte enregistré avec succès.";
        }
        const session = await api("/auth/login", "POST", {
          email: form.email, password: form.password
        });
        onLogin(session);
        return "Bienvenue !";
      } catch (e) {
        setError(e.message);
        throw e;
      }
    });
  }

  function switchForm() {
    setRegister(!register);
    setError("");
    setSuccess("");
    setForm(old => ({...old, password: "", confirmPassword: ""}));
  }

  function renderField([key, label]) {
    let type = "text";
    let autoComplete;
    if (key === "email") {
      type = "email";
      autoComplete = "email";
    } else if (key.toLowerCase().includes("password")) {
      type = "password";
      autoComplete = register ? "new-password" : "current-password";
    }
    return (
      <label key={key} className={["email", "adresse"].includes(key) ? "full" : ""}>
        {label}
        <input required
          type={type}
          autoComplete={autoComplete}
          value={form[key]}
          onChange={e => update(key, e.target.value)}
        />
      </label>
    );
  }
  return (
    <section className="auth-layout">
      <aside className="auth-side">
        <span className="eyebrow">PIZZA PETE’S</span>
        <h2>Bienvenue chez Pizza Pete’s !</h2>
        <p>Créez votre compte et retrouvez vos pizzas préférées.</p>
        <PizzaImage/>
      </aside>
      <div className="auth-content">
        <span className="eyebrow">MON ESPACE</span>
        <h2>{register ? "Créer un compte" : "Connexion"}</h2>
        <p className="muted">
          {register ? "Renseignez vos informations pour commander."
            : "Connectez-vous avec votre email et votre mot de passe."}
        </p>
        <form className={register ? "auth-form register-form" : "auth-form"}
          noValidate onSubmit={submit}>
          <div className="form-grid">{fields.map(renderField)}</div>
          {error && <p role="alert" className="error-message">{error}</p>}
          {success && <p role="status" className="success-message">{success}</p>}
          <button className="green wide" disabled={busy}>
            {busy ? "Traitement…" : register ? "Créer mon compte" : "Se connecter"}
          </button>
        </form>
        <p>{register ? "Déjà inscrit ?" : "Pas encore de compte ?"}{" "}
          <button className="text-button" onClick={switchForm} disabled={busy}>
            {register ? "Se connecter" : "Créer un compte"}
          </button>
        </p>
      </div>
    </section>
  );
}

// Informations du restaurant
export function Restaurant() {
  const r = useLoad(() => api("/restaurant"), [], 10000);
  const info = r.data;
  return (
    <section className="restaurant-page">
      <div className="menu-hero restaurant-hero">
        <div>
          <span className="eyebrow">NOTRE RESTAURANT</span>
          <h2>{info.name || "Pizza Pete’s"}</h2>
          <p>Des pizzas à votre goût, à récupérer sur place ou livrées chez vous.</p>
          {typeof info.ouvert === "boolean" &&
            <span className={"restaurant-status " + (info.ouvert ? "is-open" : "is-closed")}>
              {info.ouvert ? "● Ouvert actuellement" : "● Fermé actuellement"}
            </span>}
        </div>
        <PizzaImage/>
      </div>
      <State resource={r}/>
      <div className="restaurant-grid">
        <article>
          <span className="eyebrow">01 / NOUS TROUVER</span>
          <h3>Adresse</h3>
          <p>{info.adresse || "Adresse à renseigner"}</p>
        </article>
        <article>
          <span className="eyebrow">02 / NOS HORAIRES</span>
          <h3>Heures d’ouverture</h3>
          <p className="restaurant-hours">{info.horaires || "Horaires à renseigner"}</p>
          <p className="muted">
            Heure de Tunis · {info.ferme ? "Fermeture exceptionnelle" : "12 heures d’ouverture"}
          </p>
        </article>
        <article>
          <span className="eyebrow">03 / CONTACT</span>
          <h3>Téléphone</h3>
          <p>{info.telephone || "Téléphone à renseigner"}</p>
        </article>
      </div>
    </section>
  );
}

// Valeurs initiales des formulaires administrateur
const emptyPizza = {
  name: "", category: "", description: "", basePrice: "0",
  imageUrl: "", ingredientsStock: "Farine,Mozzarella de base",
  available: true, customizable: true
};

const emptyOption = {
  type: "GARNITURE", name: "", price: "0",
  stockQuantity: 100, available: true
};

// Gestion du catalogue
export function MenuAdmin({token, run}) {
  const p = useLoad(
    () => api("/admin/pizzas", "GET", undefined, token), [token]
  );

  const o = useLoad(
    () => api("/admin/options", "GET", undefined, token), [token]
  );

  const [pizza, setPizza] = useState(emptyPizza);
  const [opt, setOpt] = useState(emptyOption);

  // Champs communs aux formulaires
  function form(obj, set, keys) {
    return keys.map(k =>
      <Field key={k} label={k}
        type={["basePrice", "price", "stockQuantity"].includes(k) ? "number" : "text"}
        value={obj[k]} onChange={v => set({...obj, [k]: v})}
        required={["name", "category", "basePrice", "price"].includes(k)}
      />
    );
  }

  // Cases à cocher réutilisables
  function checkbox(obj, set, key, label) {
    return <label>
      <input type="checkbox" checked={obj[key]}
        onChange={e => set({...obj, [key]: e.target.checked})}/>
      {label}
    </label>;
  }

  // Enregistrer une pizza ou une option
  function save(e, path, item, reset, resource, message) {
    e.preventDefault();
    run(async () => {
      const url = path + (item.id ? "/" + item.id : "");
      const method = item.id ? "PUT" : "POST";
      await api(url, method, item, token);
      reset();
      await resource.refresh();
      return message;
    });
  }

  function retirerPizza(id) {
    run(async () => {
      await api("/admin/pizzas/" + id, "DELETE", undefined, token);
      await p.refresh();
    });
  }
  return (
    <section>
      <h2>Menu et matières premières</h2>
      <State resource={p}/>
      <form onSubmit={e => save(
        e, "/admin/pizzas", pizza, () => setPizza(emptyPizza), p, "Pizza enregistrée"
      )}>
        {form(pizza, setPizza, [
          "name", "category", "description", "basePrice", "imageUrl", "ingredientsStock"
        ])}
        <p>Recette : noms des matières séparés par des virgules (une portion chacune).</p>
        {checkbox(pizza, setPizza, "available", "Disponible")}
        {checkbox(pizza, setPizza, "customizable", "Personnalisable")}
        <button>Enregistrer pizza</button>
        <button type="button" onClick={() => setPizza(emptyPizza)}>Nouveau</button>
      </form>
      {p.data.map(x => (
        <article key={x.id}>
          {x.name} · {money(x.basePrice)}
          <button onClick={() => setPizza(x)}>Modifier</button>
          <button onClick={() => retirerPizza(x.id)}>Retirer</button>
        </article>
      ))}
      <State resource={o}/>
      <form onSubmit={e => save(
        e, "/admin/options", opt, () => setOpt(emptyOption), o, "Option enregistrée"
      )}>
        <Select label="Type" value={opt.type}
          onChange={v => setOpt({...opt, type: v})}
          options={["TAILLE", "PATE", "SAUCE", "GARNITURE", "MATIERE"]}/>
        {form(opt, setOpt, ["name", "price"])}
        {opt.type !== "TAILLE" &&
          form(opt, setOpt, ["stockQuantity"])}
        <p>Quantité en portions (matières et options).</p>
        {checkbox(opt, setOpt, "available", "Disponible")}
        <button>Enregistrer option</button>
        <button type="button" onClick={() => setOpt(emptyOption)}>Nouvelle</button>
      </form>
      {o.data.map(x => (
        <article key={x.id}>
          {x.type} · {x.name} · {money(x.price)} ·
          Stock : {x.stockQuantity ?? "non suivi"}
          <button onClick={() => setOpt(x)}>Modifier</button>
        </article>
      ))}
    </section>
  );
}
