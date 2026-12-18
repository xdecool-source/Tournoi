
// Vérifie les données (joueur, email, sélection)
// Envoie l'inscription au serveur (création ou modification)
// Gère les erreurs et tableaux pleins
// Récupère le lien HelloAsso
// Puis affiche le récapitulatif.

import {
    currentPlayer,
    emailVerified,
    places,
    isAdmin
} from "./state.js";

import { showRecap } from "./recap.js";
import { openModal, closeModal } from "./modal.js";


console.log("INSCRIPTION.JS BIEN CHARGE");


// Send Inscription
window.sendInscription = sendInscription;

export async function sendInscription() {

    console.log("INSCRIPTION : début");

    // 1 - Vérifications joueur
    if (!currentPlayer) {
        alert("Licence non chargée");
        return;
    }

    if (!currentPlayer.fftt) {
        return;
    }

    if (!emailVerified && !isAdmin) {
        alert("Veuillez vérifier votre email avant de continuer");
        return;
    }

    // 2 - Vérification email
    const email = document.getElementById("email").value.trim();
    const error = document.getElementById("emailError");

    if (error) {
        error.innerText = "";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
        if (error) {
            error.innerText = "Email invalide";
        }
        return;
    }

    // 3 - Récupération des tableaux
    const selection = Array.from(
        document.querySelectorAll(
            "#tableauxContainer input:checked"
        )
    ).map(cb => cb.value);

    if (selection.length === 0 && !isAdmin) {
        alert("Veuillez sélectionner au moins un tableau");
        return;
    }

    // 4 - Vérification tableaux complets
    let blocked = false;

    for (const t of selection) {

        const p = places[t];

        if (!p) continue;

        const ok = Number(p.ok || 0);
        const capacite = Number(p.capacite || 0);
        const attente = Number(p.attente || 0);
        const attenteMax = Number(p.attente_max || 0);

        if (
            ok >= capacite &&
            attente >= attenteMax
        ) {
            openModal(
                `Le tableau ${t} est complet en inscription et en attente`
            );

            blocked = true;
            break;
        }
    }

    if (blocked) {
        return;
    }

    // 5 - Préparation des données
    const payload = {
        licence: currentPlayer.licence,
        nom: currentPlayer.nom,
        prenom: currentPlayer.prenom,
        club: currentPlayer.club,
        points: currentPlayer.points,
        mail: email,
        tableaux: selection
    };

    const isModification =
        currentPlayer.already_inscrit === true;

    const method = isModification ? "PUT" : "POST";

    const url = isModification
        ? `/inscription/${currentPlayer.licence}`
        : "/inscription";

    console.log("INSCRIPTION : méthode =", method);
    console.log("INSCRIPTION : URL =", url);

    // 6 - Blocage double clic
    const btn = document.querySelector(
        "button[onclick='sendInscription()']"
    );

    const ancienTexte = btn?.innerText;

    if (btn) {
        btn.disabled = true;
        btn.innerText = "Enregistrement...";
    }

    let data;

    try {

        // 7 - Appel serveur
        const res = await fetch(url, {
            method,
            credentials: "include",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        console.log("INSCRIPTION : statut HTTP =", res.status);

        if (res.status === 401) {
            openModal(
                "Session admin expirée voir variable TIME_ADMIN_SESSION"
            );
            return;
        }

        data = await res.json();

        console.log("INSCRIPTION : réponse serveur =", data);

        // 8 - Vérification réponse backend
        if (!res.ok || data.success === false) {
            openModal(data.error || "Erreur serveur");
            return;
        }

        // 9 - Récupération du lien HelloAsso
        if (data.payment_url) {

            window.helloassoPaymentUrl = data.payment_url;
            window.helloassoMontant = data.montant;

            console.log(
                "HELLOASSO : URL récupérée =",
                window.helloassoPaymentUrl
            );

            console.log(
                "HELLOASSO : montant =",
                window.helloassoMontant
            );

        } else {

            window.helloassoPaymentUrl = null;
            window.helloassoMontant = null;

            console.warn(
                "HELLOASSO : aucune URL de paiement reçue"
            );
        }

        // 10 - Tableaux refusés
        if (data.refused && data.refused.length) {

            openModal(
                "Inscription validée mais tableaux pleins : " +
                data.refused.join(", ")
            );
        }

        // 11 - Filtrage tableaux refusés
        const validSelection = data.refused?.length
            ? selection.filter(
                t => !data.refused.includes(t)
            )
            : selection;

        // 12 - Affichage récapitulatif
        closeModal();

        console.log("INSCRIPTION : affichage récapitulatif");

        await showRecap(
            currentPlayer,
            email,
            validSelection,
            isModification ? "modification" : "creation"
        );

        console.log("INSCRIPTION : récapitulatif affiché");

    } catch (err) {

        console.error(
            "ERREUR INSCRIPTION :",
            err
        );

        openModal("Erreur de communication avec le serveur");

    } finally {

        // 13 - Réactivation bouton
        if (btn) {
            btn.disabled = false;
            btn.innerText = ancienTexte || "Valider";
        }
    }
}
