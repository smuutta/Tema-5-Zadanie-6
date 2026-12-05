const albumsUrl = "https://jsonplaceholder.typicode.com/albums";
const albumsSelect = document.getElementById("album-select");
const searchInput = document.getElementById("album-search");
const loadingMessage = document.getElementById("loading-message");
const detailsLoading = document.getElementById("details-loading");
const errorMessage = document.getElementById("error-message");
const albumSummary = document.getElementById("album-summary");
const authorCard = document.getElementById("author-card");
const gallerySection = document.getElementById("gallery-section");
const photoGrid = document.getElementById("photo-grid");

let albums = [];
let requestNumber = 0;

function getData(url) {
  return fetch(url).then(function(response) {
    if (!response.ok) {
      throw new Error("Ошибка запроса: " + response.status);
    }

    return response.json();
  });
}

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.classList.remove("d-none");
}

function hideError() {
  errorMessage.textContent = "";
  errorMessage.classList.add("d-none");
}

function clearAlbumInfo(message) {
  requestNumber++;
  authorCard.classList.add("d-none");
  gallerySection.classList.add("d-none");
  photoGrid.replaceChildren();
  detailsLoading.classList.add("d-none");
  albumSummary.textContent = message || "";
  albumSummary.classList.toggle("d-none", !message);
}

function renderAlbumOptions(selectedId) {
  const searchText = searchInput.value.trim().toLowerCase();
  const filteredAlbums = albums.filter(function(album) {
    return album.title.toLowerCase().includes(searchText);
  });

  albumsSelect.replaceChildren();

  const firstOption = document.createElement("option");
  firstOption.value = "";
  firstOption.textContent = filteredAlbums.length ? "Выберите альбом" : "Альбомы не найдены";
  albumsSelect.append(firstOption);

  filteredAlbums.forEach(function(album) {
    const option = document.createElement("option");
    option.value = album.id;
    option.textContent = album.id + ". " + album.title;
    albumsSelect.append(option);
  });

  albumsSelect.disabled = filteredAlbums.length === 0;

  if (filteredAlbums.some(function(album) {
    return String(album.id) === String(selectedId);
  })) {
    albumsSelect.value = selectedId;
  } else {
    albumsSelect.value = "";
  }

  return filteredAlbums;
}

function renderPhotos(photos) {
  photoGrid.replaceChildren();

  photos.forEach(function(photo) {
    const column = document.createElement("div");
    column.className = "col";

    const card = document.createElement("article");
    card.className = "card photo-card h-100 shadow-sm";

    const link = document.createElement("a");
    link.className = "photo-link";
    link.href = photo.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", "Открыть фотографию: " + photo.title);

    const image = document.createElement("img");
    image.className = "photo-thumbnail";
    image.src = photo.thumbnailUrl;
    image.alt = photo.title;
    image.loading = "lazy";
    link.append(image);

    const cardBody = document.createElement("div");
    cardBody.className = "card-body p-2";

    const caption = document.createElement("p");
    caption.className = "card-text photo-caption mb-0";
    caption.textContent = photo.title;
    cardBody.append(caption);

    card.append(link, cardBody);
    column.append(card);
    photoGrid.append(column);
  });
}

function showAlbum(albumId) {
  const album = albums.find(function(item) {
    return String(item.id) === String(albumId);
  });

  if (!album) {
    clearAlbumInfo("Выберите альбом, чтобы посмотреть фотографии.");
    return;
  }

  const thisRequest = ++requestNumber;
  hideError();
  authorCard.classList.add("d-none");
  gallerySection.classList.add("d-none");
  photoGrid.replaceChildren();
  albumSummary.textContent = "Загружаем альбом «" + album.title + "»...";
  albumSummary.classList.remove("d-none");
  detailsLoading.classList.remove("d-none");

  const userUrl = "https://jsonplaceholder.typicode.com/users/" + album.userId;
  const photosUrl = "https://jsonplaceholder.typicode.com/photos?albumId=" + album.id;

  Promise.all([getData(userUrl), getData(photosUrl)])
    .then(function(results) {
      if (thisRequest !== requestNumber) {
        return;
      }

      const user = results[0];
      const photos = results[1];

      document.getElementById("author-name").textContent = user.name;
      document.getElementById("author-username").textContent = user.username;
      document.getElementById("author-email").textContent = user.email;
      document.getElementById("photo-count").textContent = photos.length;

      authorCard.classList.remove("d-none");
      albumSummary.textContent = "Альбом «" + album.title + "» — автор " + user.name + ", фото: " + photos.length;
      renderPhotos(photos);
      gallerySection.classList.remove("d-none");
    })
    .catch(function(error) {
      if (thisRequest !== requestNumber) {
        return;
      }

      albumSummary.classList.add("d-none");
      showError("Не удалось загрузить данные альбома. Попробуйте выбрать его ещё раз.");
      console.error(error);
    })
    .finally(function() {
      if (thisRequest === requestNumber) {
        detailsLoading.classList.add("d-none");
      }
    });
}

function loadAlbums() {
  loadingMessage.classList.remove("d-none");

  getData(albumsUrl)
    .then(function(data) {
      albums = data;
      searchInput.disabled = false;

      const savedId = localStorage.getItem("selectedAlbumId");
      const savedAlbumExists = albums.some(function(album) {
        return String(album.id) === savedId;
      });
      const selectedId = savedAlbumExists ? savedId : String(albums[0].id);

      renderAlbumOptions(selectedId);
      albumsSelect.value = selectedId;

      if (!savedAlbumExists) {
        localStorage.setItem("selectedAlbumId", selectedId);
      }

      showAlbum(selectedId);
    })
    .catch(function(error) {
      showError("Не удалось загрузить список альбомов. Проверьте подключение к интернету.");
      console.error(error);
    })
    .finally(function() {
      loadingMessage.classList.add("d-none");
    });
}

albumsSelect.addEventListener("change", function() {
  const selectedId = albumsSelect.value;

  if (!selectedId) {
    localStorage.removeItem("selectedAlbumId");
    clearAlbumInfo("Выберите альбом, чтобы посмотреть фотографии.");
    hideError();
    return;
  }

  localStorage.setItem("selectedAlbumId", selectedId);
  showAlbum(selectedId);
});

searchInput.addEventListener("input", function() {
  const selectedId = albumsSelect.value;
  const filteredAlbums = renderAlbumOptions(selectedId);
  const selectedStillVisible = filteredAlbums.some(function(album) {
    return String(album.id) === String(selectedId);
  });

  if (!selectedStillVisible) {
    localStorage.removeItem("selectedAlbumId");
    clearAlbumInfo(filteredAlbums.length ? "Выберите альбом из списка." : "Альбомы не найдены.");
  }
});

loadAlbums();
