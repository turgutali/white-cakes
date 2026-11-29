(function () {
  const viewer = document.querySelector(".gallery-viewer");
  const photos = [...document.querySelectorAll(".gallery-list figure")];
  if (!viewer || !viewer.showModal || !photos.length) return;

  const viewerImage = viewer.querySelector(".viewer-image");
  const viewerCaption = viewer.querySelector(".viewer-caption");
  let current = 0;

  function showPhoto(index) {
    current = (index + photos.length) % photos.length;
    const photo = photos[current];
    const image = photo.querySelector("img");
    viewerImage.src = image.currentSrc || image.src;
    viewerImage.alt = image.alt;
    viewerCaption.textContent = photo.querySelector("figcaption").textContent;
  }

  photos.forEach(function (photo, index) {
    const image = photo.querySelector("img");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "gallery-open";
    button.setAttribute("aria-label", "Enlarge photo: " + photo.querySelector("figcaption").textContent);
    button.setAttribute("aria-haspopup", "dialog");
    image.before(button);
    button.appendChild(image);
    button.addEventListener("click", function () {
      showPhoto(index);
      viewer.showModal();
    });
  });

  viewer.querySelectorAll("[data-gallery-move]").forEach(function (button) {
    button.addEventListener("click", function () {
      showPhoto(current + Number(button.dataset.galleryMove));
    });
  });

  viewer.addEventListener("keydown", function (event) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    showPhoto(current + (event.key === "ArrowRight" ? 1 : -1));
  });
})();
