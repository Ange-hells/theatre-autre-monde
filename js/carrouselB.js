document.addEventListener("DOMContentLoaded", function () {

    const carousel = document.querySelector("#photoCarousel");
    const track = carousel.querySelector(".carousel-track");

    const images = Array.from(track.querySelectorAll("img"));

    const positions = [
        "pos-0",
        "pos-1",
        "pos-2",
        "pos-3",
        "pos-4",
        "pos-5",
        "pos-6",
        "pos-7",
        "pos-8",
        "pos-9",
        "pos-10"
    ];

    let currentIndex = 0;

    // Attribution initiale des positions
    function updateCarousel() {

        images.forEach((image, index) => {

            const positionIndex =
                (index - currentIndex + positions.length)
                % positions.length;

            image.className = positions[positionIndex];

        });

    }

    // Passage à la photographie suivante
    function nextSlide() {

        currentIndex =
            (currentIndex + 1) % images.length;

        updateCarousel();

    }

    // Défilement automatique
    let autoplay = setInterval(nextSlide, 5000);

    // Arrêt lorsque la souris survole le carrousel
    carousel.addEventListener("mouseenter", function () {
        clearInterval(autoplay);
    });

    // Reprise lorsque la souris quitte le carrousel
    carousel.addEventListener("mouseleave", function () {
        autoplay = setInterval(nextSlide, 10000);
    });

    // Initialisation
    updateCarousel();

});