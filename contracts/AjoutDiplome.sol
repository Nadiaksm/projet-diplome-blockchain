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
        bytes32 hashDiplome;
        address adresseEtudiant;
    }

    mapping(address => Diplome) public diplomes;

    // IMPORTANT : déclaration de l'événement
    event DiplomeAjoute(
        address adresseEtudiant,
        bytes32 hashDiplome,
        string nom,
        string prenom
    );

    constructor() {
        admin = msg.sender;
    }

    function ajouterDiplome(
        string memory _cni,
        string memory _cne,
        string memory _dateNaissance,
        string memory _nom,
        string memory _prenom,
        string memory _filiere,
        string memory _mention
    ) public {

        address adresseEtudiant = address(uint160(uint(
            keccak256(abi.encodePacked(_cni, block.timestamp, compteur))
        )));

        bytes32 hashDiplome = keccak256(
            abi.encodePacked(
                _cni,
                _cne,
                _dateNaissance,
                _nom,
                _prenom,
                _filiere,
                _mention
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
            hashDiplome,
            adresseEtudiant
        );

        // émission de l'événement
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
            bytes32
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
            d.hashDiplome
        );
    }
}