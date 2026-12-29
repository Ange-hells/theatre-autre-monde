
<?php

header('Content-Type: application/json; charset=utf-8');

function respond($success, $message, $code = 200)
{
    http_response_code($code);

    echo json_encode([
        'success' => $success,
        'message' => $message
    ]);

    exit;
}

// Vérification de la méthode
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(false, 'Méthode non autorisée.', 405);
}

// Récupération et nettoyage des données
$nom       = trim($_POST['nom'] ?? '');
$structure = trim($_POST['structure'] ?? '');
$email     = trim($_POST['email'] ?? '');
$spectacle = trim($_POST['spectacle'] ?? '');
$date      = trim($_POST['date'] ?? '');
$commune   = trim($_POST['commune'] ?? '');
$tel       = trim($_POST['tel'] ?? '');
$lieu      = trim($_POST['lieu'] ?? '');
$message   = trim($_POST['message'] ?? '');

// Vérification des champs obligatoires
if (
    $nom === '' ||
    $structure === '' ||
    $email === '' ||
    $spectacle === '' ||
    $date === '' ||
    $commune === ''
) {
    respond(false, 'Veuillez remplir tous les champs obligatoires.', 400);
}

// Vérification de l'adresse e-mail
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(false, 'Adresse e-mail invalide.', 400);
}

// Vérification de la date
$dateObject = DateTime::createFromFormat('Y-m-d', $date);

if (!$dateObject || $dateObject->format('Y-m-d') !== $date) {
    respond(false, 'Date invalide.', 400);
}

// Adresse de réception
// $destinataire = 'contact@theatreautremonde.fr';
$destinataire = 'nathan.thomasset2@gmail.com';

// Sujet du mail
$sujet = '=?UTF-8?B?' .
    base64_encode('Nouvelle demande de devis - Théâtre de l\'Autre Monde') .
    '?=';

// Corps du mail
$contenu = "
========================================
NOUVELLE DEMANDE DE CONTACT
THEATRE DE L'AUTRE MONDE
========================================

IDENTITE

Nom et prénom : $nom
Structure : $structure
E-mail : $email
Téléphone : $tel

SPECTACLE

Spectacle demandé : $spectacle
Date envisagée : $date
Commune : $commune
Lieu : $lieu

PROJET

$message

========================================
Message envoyé depuis le formulaire du site.
========================================
";

// En-têtes du mail
$headers = [];

$headers[] = 'MIME-Version: 1.0';
$headers[] = 'Content-Type: text/plain; charset=UTF-8';
$headers[] = 'From: Théâtre de l\'Autre Monde <contact@theatreautremonde.fr>';
$headers[] = 'Reply-To: ' . $email;
$headers[] = 'X-Mailer: PHP/' . phpversion();

// Envoi
$resultat = mail(
    $destinataire,
    $sujet,
    $contenu,
    implode("\r\n", $headers)
);

if ($resultat) {

    respond(true, 'Votre demande a bien été envoyée.');
} else {

    respond(
        false,
        'Le serveur n\'a pas pu envoyer votre demande. Réessayez ultérieurement.',
        500
    );
}

?>