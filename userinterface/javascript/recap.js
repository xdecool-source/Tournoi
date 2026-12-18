
// Construit et affiche un résumé final de l’inscription
// (joueur, email, tableaux, places restantes).

function escapeHTML(str) {
    return String(str ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

export async function showRecap(
    player,
    email,
    tableauxSel,
    typeMail = "creation"
) {

    // 0 - Sécurité
    if (!player) return;

    // 1 - Cacher les autres cartes
    document.getElementById("licenceCard")?.classList.add("hidden");
    document.getElementById("inscriptionCard")?.classList.add("hidden");

    const row = document.getElementById("inscriptionRow");

    if (row) {
        row.style.display = "block";
    }

    // 2 - Recharger configuration et places
    const conf = await fetch("/tableaux").then(r => r.json());

    const {
        helloasso_carte: helloassoCarte,
        INSCRIT_PASS: inscritPass
    } = await fetch("/config").then(r => r.json());

    const placesNow = await fetch("/places").then(r => r.json());

    let tableauxHTML = "";
    let total = 0;

    tableauxSel.forEach(t => {

        const c = conf[t];

        if (!c) return;

        const p = placesNow[t] || {};

        const jourTxt = c.jour?.label || "Jour inconnu";
        const heureTxt = c.jour?.hour || "";

        const prix = Number(c.prix ?? 0);

        total += prix;

        const restantes = Math.max(
            0,
            (p.capacite || 0) - (p.ok || 0)
        );

        const range = (c.min != null && c.max != null)
            ? ` (${c.min}-${c.max} pts)`
            : "";

        let txt = "";
        let color = "green";

        if (
            p.ok >= p.capacite &&
            p.attente >= p.attente_max
        ) {
            txt = `${p.capacite}/${p.capacite} et vous êtes le dernier en liste d'attente de ${p.attente_max}`;
            color = "red";
        }
        else if (p.ok >= p.capacite) {
            txt = `${p.capacite}/${p.capacite} et vous êtes le (${p.attente}/${p.attente_max}) en liste d'attente`;
            color = "orange";
        }
        else {
            txt = `${restantes} places restantes`;
        }

        tableauxHTML += `
            <div style="margin-bottom:18px;padding:10px;background:#f8f8f8;border-radius:8px;">

                <div style="margin-bottom:4px;">
                    <b>${escapeHTML(t)}</b>
                    ${escapeHTML(range)}
                    ${escapeHTML(jourTxt)} à ${escapeHTML(heureTxt)}
                    - 💰 <b>${prix}€</b>
                </div>

                <div style="color:${color};font-weight:bold;">
                    ${escapeHTML(txt)}
                </div>

            </div>
        `;
    });

    // 3 - Contenu du récapitulatif
    const recapContent = document.getElementById("recapContent");

    if (recapContent) {

        recapContent.classList.remove("hidden");
        recapContent.style.display = "block";

        if (total === 0) {

            recapContent.innerHTML = `
                <b style="color:red;font-size:20px;">
                    ❌ Annulation Inscription
                </b>

                <br><br>

                <b>Pongiste ${escapeHTML(player.prenom)} ${escapeHTML(player.nom)}</b><br><br>

                N° de Licence : <b>${escapeHTML(player.licence)}</b><br>
                Licencié au Club : ${escapeHTML(player.club)}<br>
                Ayant ${escapeHTML(player.points)} Points dans cette Phase<br>
                E-mail : ${escapeHTML(email)}<br><br>

                A votre demande nous avons supprimé tous vos tableaux.

                <br><br>

                <b style="color:#007bff;">
                    Un e-mail de confirmation d'annulation vient de vous être envoyé.
                </b>
            `;

        } else {

            let messageFinal = "";

            if (typeMail === "creation") {

                messageFinal = `
                    <b style="color:#28a745;">
                        Votre inscription est enregistrée.<br>
                        Un e-mail de confirmation vous sera envoyé après règlement.<br>

                        <span style="color:#007bff;">
                            Liste des inscrits
                        </span>
                        : Mot de passe <b>${escapeHTML(inscritPass || "")}</b>.<br>
                    </b>
                `;

            } else if (typeMail === "modification") {

                messageFinal = `
                    <b style="color:#28a745;">
                        Votre inscription a bien été modifiée.<br>
                        Un e-mail de confirmation vient de vous être envoyé.<br>

                        <span style="color:#007bff;">
                            Liste des inscrits
                        </span>
                        : Mot de passe <b>${escapeHTML(inscritPass || "")}</b>.<br>
                    </b>
                `;

            } else if (typeMail === "annulation") {

                messageFinal = `
                    <b style="color:#28a745;">
                        Votre inscription a bien été annulée.<br>
                        Un e-mail de confirmation vient de vous être envoyé.
                    </b>
                `;

            } else {

                messageFinal = `
                    <b style="color:#28a745;">
                        Votre inscription a été traitée.<br>
                        Un e-mail de confirmation vient de vous être envoyé.
                    </b>
                `;
            }

            recapContent.innerHTML = `

                <b>
                    ${escapeHTML(player.prenom)}
                    ${escapeHTML(player.nom)}
                </b><br>

                N° de Licence : <b>${escapeHTML(player.licence)}</b><br>
                Licencié au Club : ${escapeHTML(player.club)}<br>
                Ayant ${escapeHTML(player.points)} Points dans cette Phase<br>
                E-mail : ${escapeHTML(email)}<br><br>

                <b>Liste des tableaux validés</b><br><br>

                ${tableauxHTML}

                <b style="font-size:18px;color:#28a745;">
                    Total : ${total}€
                </b>

                <br><br>

                ${helloassoCarte && typeMail === "creation" ? `

                    <b
                        id="messageHelloAsso"
                        style="color:#007bff;"
                    >
                        Pour finaliser votre inscription et confirmer votre participation au tournoi,
                        cliquez sur le bouton jaune « Payer » pour régler votre inscription via HelloAsso.
                        À très bientôt !
                    </b>

                    <br><br>

                    <button
                        id="btnHelloAsso"
                        type="button"
                        style="
                            background:#ffcc00;
                            color:black;
                            border:none;
                            padding:8px 16px;
                            border-radius:5px;
                            cursor:pointer;
                            font-weight:bold;
                            font-size:14px;
                        "
                    >
                        💳 Payer
                    </button>

                ` : messageFinal}

            `;

            // 4 - Gestion du bouton HelloAsso
            if (helloassoCarte && typeMail === "creation") {

                const btnHelloAsso =
                    document.getElementById("btnHelloAsso");

                console.log("HELLOASSO : bouton =", btnHelloAsso);
                console.log("HELLOASSO : URL =", window.helloassoPaymentUrl);

                if (btnHelloAsso) {

                    btnHelloAsso.addEventListener("click", () => {

                        console.log("HELLOASSO : CLIC SUR PAYER");

                        const url = window.helloassoPaymentUrl;

                        if (!url) {

                            console.error("HELLOASSO : URL DE PAIEMENT ABSENTE");

                            alert(
                                "Le lien de paiement HelloAsso est indisponible. Merci de contacter l'organisateur."
                            );

                            return;
                        }

                        // Ouvrir HelloAsso directement au clic
                        window.open(url, "_blank");

                        // Supprimer le message bleu
                        document.getElementById("messageHelloAsso")?.remove();

                        // Modifier le bouton et afficher le message
                        btnHelloAsso.outerHTML = `
                            <b style="color:#28a745;">
                                Votre inscription ne sera confirmée qu'après règlement.<br>
                                Un e-mail de confirmation vous sera envoyé ultérieurement.<br>

                                <span style="color:#007bff;">
                                    Liste des inscrits
                                </span>
                                : Mot de passe <b>${escapeHTML(inscritPass || "")}</b>.
                            </b>
                        `;

                    });
                }
            }
        }
    }

    // 5 - Afficher le récapitulatif
    const recapCard = document.getElementById("recapCard");

    if (recapCard) {

        recapCard.classList.remove("hidden");
        recapCard.style.display = "block";
        recapCard.style.width = "100%";
        recapCard.style.height = "auto";
        recapCard.style.overflow = "visible";

        recapCard.scrollIntoView({
            behavior: "smooth"
        });
    }
}
