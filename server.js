const express = require("express");
const cors = require("cors");
const session = require("express-session");
const { Web3 } = require("web3");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: "secret_admin_diplome",
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false }
  })
);

app.use(express.static(path.join(__dirname, "public")));

const web3 = new Web3("http://127.0.0.1:7545");

const contractJson = require("./build/contracts/AjoutDiplome.json");

//  Remplace par la DERNIÈRE adresse affichée après truffle migrate --reset
const contractAddress = "0x319dBe54333c8173c28d39e6a1f58E392e22F655";

const contrat = new web3.eth.Contract(contractJson.abi, contractAddress);

const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "admin123";

function verifierAdmin(req, res, next) {
  if (req.session && req.session.adminConnecte) {
    return next();
  }

  return res.status(401).json({
    succes: false,
    message: "Accès refusé. Admin non connecté."
  });
}

// Connexion admin
app.post("/admin/login", (req, res) => {
  const { username, password } = req.body;

  if (username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
    req.session.adminConnecte = true;
    return res.json({
      succes: true,
      message: "Connexion admin réussie."
    });
  }

  return res.status(401).json({
    succes: false,
    message: "Identifiant ou mot de passe incorrect."
  });
});

// Déconnexion admin
app.post("/admin/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({
      succes: true,
      message: "Déconnexion réussie."
    });
  });
});

// Vérifier session admin
app.get("/admin/session", (req, res) => {
  if (req.session && req.session.adminConnecte) {
    return res.json({
      succes: true,
      connecte: true
    });
  }

  return res.json({
    succes: true,
    connecte: false
  });
});

// Ajouter diplôme : admin seul
app.post("/ajouter-diplome", verifierAdmin, async (req, res) => {
  try {
    const {
      cni,
      cne,
      dateNaissance,
      nom,
      prenom,
      filiere,
      mention,
      sessionUniversitaire,
      universite
    } = req.body;

    if (
      !cni || !cne || !dateNaissance || !nom || !prenom ||
      !filiere || !mention || !sessionUniversitaire || !universite
    ) {
      return res.status(400).json({
        succes: false,
        message: "Tous les champs sont obligatoires."
      });
    }

    const comptes = await web3.eth.getAccounts();
    const admin = comptes[0];

    const resultat = await contrat.methods
      .ajouterDiplome(
        cni,
        cne,
        dateNaissance,
        nom,
        prenom,
        filiere,
        mention,
        sessionUniversitaire,
        universite
      )
      .send({
        from: admin,
        gas: 3000000
      });

    let adresseEtudiant = null;
    let hashDiplome = null;

    if (resultat.events && resultat.events.DiplomeAjoute) {
      adresseEtudiant =
        resultat.events.DiplomeAjoute.returnValues.adresseEtudiant;
      hashDiplome =
        resultat.events.DiplomeAjoute.returnValues.hashDiplome;
    }

    return res.json({
      succes: true,
      message: "Diplôme ajouté avec succès.",
      nom,
      prenom,
      cni,
      cne,
      dateNaissance,
      filiere,
      mention,
      sessionUniversitaire,
      universite,
      adresseEtudiant,
      hashDiplome
    });
  } catch (erreur) {
    return res.status(500).json({
      succes: false,
      message: erreur.message
    });
  }
});

// Consulter diplôme : public
app.get("/consulter-diplome/:adresse", async (req, res) => {
  try {
    const adresse = req.params.adresse;
    const diplome = await contrat.methods.consulterDiplome(adresse).call();

    if (!diplome[10]) {
      return res.status(404).json({
        succes: false,
        message: "Aucun diplôme trouvé pour cette adresse."
      });
    }

    return res.json({
      succes: true,
      cni: diplome[0],
      cne: diplome[1],
      dateNaissance: diplome[2],
      nom: diplome[3],
      prenom: diplome[4],
      filiere: diplome[5],
      mention: diplome[6],
      sessionUniversitaire: diplome[7],
      universite: diplome[8],
      hashDiplome: diplome[9]
    });
  } catch (erreur) {
    return res.status(500).json({
      succes: false,
      message: erreur.message
    });
  }
});

// Pages
app.get("/", (req, res) => {
  res.redirect("/index.html");
});

app.get("/admin-login", (req, res) => {
  res.redirect("/admin-login.html");
});

app.get("/admin-dashboard", (req, res) => {
  res.redirect("/admin.html");
});
app.listen(3000, () => {
  console.log("Serveur lancé sur http://localhost:3000");
});