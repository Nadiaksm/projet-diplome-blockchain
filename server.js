const express = require("express");
const cors = require("cors");
const { Web3 } = require("web3");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

const web3 = new Web3("http://127.0.0.1:7545");

// ABI du contrat depuis Truffle
const contractJson = require("./build/contracts/AjoutDiplome.json");

// adresse du contrat déployé
const contractAddress = "0x92B9393795c50b08cF065e69281661914bfd9D1F";

// création instance contrat
const contrat = new web3.eth.Contract(contractJson.abi, contractAddress);

// route pour ajouter un diplôme
app.post("/ajouter-diplome", async (req, res) => {
  try {
    const { cni, cne, dateNaissance, nom, prenom, filiere, mention } = req.body;

    const comptes = await web3.eth.getAccounts();
    const admin = comptes[0];

    const resultat = await contrat.methods
      .ajouterDiplome(cni, cne, dateNaissance, nom, prenom, filiere, mention)
      .send({
        from: admin,
        gas: 3000000
      });

    console.log("Résultat brut :", resultat);

    let adresseEtudiant = null;
    let hashDiplome = null;
    let nomEvent = nom;
    let prenomEvent = prenom;

    if (resultat.events && resultat.events.DiplomeAjoute) {
      adresseEtudiant = resultat.events.DiplomeAjoute.returnValues.adresseEtudiant;
      hashDiplome = resultat.events.DiplomeAjoute.returnValues.hashDiplome;
      nomEvent = resultat.events.DiplomeAjoute.returnValues.nom;
      prenomEvent = resultat.events.DiplomeAjoute.returnValues.prenom;
    } else if (resultat.logs && resultat.logs.length > 0) {
      const logDiplome = resultat.logs.find(
        (log) => log.event === "DiplomeAjoute"
      );

      if (logDiplome) {
        adresseEtudiant =
          logDiplome.args?.adresseEtudiant || logDiplome.returnValues?.adresseEtudiant;
        hashDiplome =
          logDiplome.args?.hashDiplome || logDiplome.returnValues?.hashDiplome;
        nomEvent =
          logDiplome.args?.nom || logDiplome.returnValues?.nom || nom;
        prenomEvent =
          logDiplome.args?.prenom || logDiplome.returnValues?.prenom || prenom;
      }
    }

    if (!adresseEtudiant || !hashDiplome) {
      return res.status(500).json({
        succes: false,
        message: "Transaction réussie, mais événement DiplomeAjoute introuvable."
      });
    }

    res.json({
      succes: true,
      message: "Diplôme ajouté avec succès",
      adresseEtudiant,
      hashDiplome,
      nom: nomEvent,
      prenom: prenomEvent
    });
  } catch (erreur) {
    console.error("Erreur ajout diplôme :", erreur);
    res.status(500).json({
      succes: false,
      message: erreur.message
    });
  }
});

// route pour consulter un diplôme
app.get("/consulter-diplome/:adresse", async (req, res) => {
  try {
    const adresse = req.params.adresse;

    const diplome = await contrat.methods.consulterDiplome(adresse).call();

    res.json({
      succes: true,
      cni: diplome[0],
      cne: diplome[1],
      dateNaissance: diplome[2],
      nom: diplome[3],
      prenom: diplome[4],
      filiere: diplome[5],
      mention: diplome[6],
      hashDiplome: diplome[7]
    });
  } catch (erreur) {
    res.status(500).json({
      succes: false,
      message: erreur.message
    });
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Serveur lancé sur http://localhost:${PORT}`);
});