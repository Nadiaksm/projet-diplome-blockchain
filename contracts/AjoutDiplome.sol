// SPDX-License-Identifier: MIT
pragma solidity 0.8.19;

contract AjoutDiplome {

    address public admin;
    uint public compteur = 0;

    struct Diplome {
        string cni;
        string cne;
        string dateNaissance;
        string nom;
        string prenom;
        string filiere;
        string mention;
        string session;
        string universite;
        bytes32 hashDiplome;
        address adresseEtudiant;
        bool existe;
    }

    mapping(address => Diplome) public diplomes;
    mapping(bytes32 => bool) public hashExiste;

    event DiplomeAjoute(
        address adresseEtudiant,
        bytes32 hashDiplome,
        string nom,
        string prenom
    );

    constructor() {
        admin = msg.sender;
    }

    modifier seulementAdmin() {
        require(msg.sender == admin, "Seul l'admin peut ajouter un diplome");
        _;
    }

    function ajouterDiplome(
        string memory _cni,
        string memory _cne,
        string memory _dateNaissance,
        string memory _nom,
        string memory _prenom,
        string memory _filiere,
        string memory _mention,
        string memory _session,
        string memory _universite
    ) public seulementAdmin {

        require(bytes(_cni).length > 0, "Le champ CNI est vide");
        require(bytes(_cne).length > 0, "Le champ CNE est vide");
        require(bytes(_dateNaissance).length > 0, "Le champ date de naissance est vide");
        require(bytes(_nom).length > 0, "Le champ nom est vide");
        require(bytes(_prenom).length > 0, "Le champ prenom est vide");
        require(bytes(_filiere).length > 0, "Le champ filiere est vide");
        require(bytes(_mention).length > 0, "Le champ mention est vide");
        require(bytes(_session).length > 0, "Le champ session est vide");
        require(bytes(_universite).length > 0, "Le champ universite est vide");

        bytes32 hashDiplome = keccak256(
            abi.encodePacked(
                _cni,
                _cne,
                _dateNaissance,
                _nom,
                _prenom,
                _filiere,
                _mention,
                _session,
                _universite
            )
        );

        require(!hashExiste[hashDiplome], "Ce diplome existe deja");

        address adresseEtudiant = address(
            uint160(
                uint(
                    keccak256(
                        abi.encodePacked(_cni, _cne, block.timestamp, compteur)
                    )
                )
            )
        );

        diplomes[adresseEtudiant] = Diplome(
            _cni,
            _cne,
            _dateNaissance,
            _nom,
            _prenom,
            _filiere,
            _mention,
            _session,
            _universite,
            hashDiplome,
            adresseEtudiant,
            true
        );

        hashExiste[hashDiplome] = true;

        emit DiplomeAjoute(adresseEtudiant, hashDiplome, _nom, _prenom);

        compteur++;
    }

    function consulterDiplome(address _adresse)
        public
        view
        returns (
            string memory,
            string memory,
            string memory,
            string memory,
            string memory,
            string memory,
            string memory,
            string memory,
            string memory,
            bytes32,
            bool
        )
    {
        Diplome memory d = diplomes[_adresse];

        return (
            d.cni,
            d.cne,
            d.dateNaissance,
            d.nom,
            d.prenom,
            d.filiere,
            d.mention,
            d.session,
            d.universite,
            d.hashDiplome,
            d.existe
        );
    }

    function estAdmin(address _adresse) public view returns (bool) {
        return _adresse == admin;
    }
}