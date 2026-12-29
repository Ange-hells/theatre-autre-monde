
document.addEventListener("DOMContentLoaded", () => {

    const form = document.getElementById("contact-form");
    const status = document.getElementById("form-status");
    const button = form.querySelector(".btn-submit");

    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        // Vérification des champs obligatoires
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        // Désactivation du bouton pendant l'envoi
        button.disabled = true;
        button.textContent = "Envoi en cours...";

        status.textContent = "";
        status.style.color = "#ffffff";

        // Récupération des données
        const formData = new FormData(form);

        try {

            const response = await fetch("contact.php", {
                method: "POST",
                body: formData
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Une erreur est survenue."
                );
            }

            // Message de confirmation
            status.textContent =
                "Votre demande a bien été envoyée ! Nous vous répondrons rapidement.";

            status.style.color = "#70d69b";

            // Réinitialisation du formulaire
            form.reset();

        } catch (error) {

            status.textContent =
                "Impossible d'envoyer votre demande. Veuillez réessayer ou nous contacter par e-mail.";

            status.style.color = "#ff7777";

            console.error("Erreur d'envoi :", error);

        } finally {

            button.disabled = false;
            button.textContent = "Envoyer";

        }

    });

});