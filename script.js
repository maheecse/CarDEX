const carGrid = document.getElementById("carGrid");
const searchInput = document.getElementById("searchInput");
const brandSelect = document.getElementById("brandSelect");
const yearSelect = document.getElementById("yearSelect");
const bodySelect = document.getElementById("bodySelect");
const sortSelect = document.getElementById("sortSelect");

const loadingMessage = document.getElementById("loadingMessage");
const errorMessage = document.getElementById("errorMessage");
const emptyMessage = document.getElementById("emptyMessage");
const resultCount = document.getElementById("resultCount");
const pageTitle = document.getElementById("pageTitle");

const allButton = document.getElementById("allButton");
const favoritesButton = document.getElementById("favoritesButton");
const favoriteCount = document.getElementById("favoriteCount");

const resetButton = document.getElementById("resetButton");
const gridButton = document.getElementById("gridButton");
const listButton = document.getElementById("listButton");

const detailsModal = document.getElementById("detailsModal");
const modalContent = document.getElementById("modalContent");
const closeModal = document.getElementById("closeModal");

const brandList = [
  "Toyota",
  "Honda",
  "BMW",
  "Mercedes-Benz",
  "Ford",
  "Tesla",
  "Audi",
  "Nissan",
  "Hyundai",
  "Kia",
];

const yearList = [
  2025, 2024, 2023, 2022, 2021, 2020, 2019, 2018, 2017, 2016, 2015,
];

let allCars = [];
let favoriteCars = [];
let showOnlyFavorites = false;
let currentView = "grid";
let requestNumber = 0;

// BODY TYPE KEYWORDS

const bodyKeywords = {
  SUV: [
    "suv",
    "rav4",
    "cr-v",
    "highlander",
    "tucson",
    "sorento",
    "pilot",
    "explorer",
    "escape",
    "rogue",
    "x3",
    "x5",
    "q5",
    "q7",
    "model y",
    "model x",
  ],

  Sedan: [
    "camry",
    "corolla",
    "accord",
    "civic",
    "3 series",
    "5 series",
    "a4",
    "a6",
    "e-class",
    "c-class",
    "sonata",
    "elantra",
    "altima",
    "sentra",
    "model 3",
    "model s",
  ],

  Coupe: [
    "coupe",
    "mustang",
    "challenger",
    "camaro",
    "supra",
    "brz",
    "86",
    "m4",
    "rc",
  ],

  Hatchback: ["hatchback", "golf", "focus", "fit", "yaris", "veloster", "mini"],

  Pickup: [
    "pickup",
    "f-150",
    "ranger",
    "tacoma",
    "tundra",
    "frontier",
    "silverado",
    "maverick",
  ],

  Van: [
    "van",
    "minivan",
    "sienna",
    "odyssey",
    "carnival",
    "transit",
    "sprinter",
  ],

  Convertible: [
    "convertible",
    "roadster",
    "miata",
    "z4",
    "mustang convertible",
  ],
};

// LOAD FAVORITES

function loadFavorites() {
  try {
    const savedText = localStorage.getItem("cardexFavorites");

    if (savedText !== null) {
      const savedCars = JSON.parse(savedText);

      if (Array.isArray(savedCars)) {
        favoriteCars = savedCars;
      }
    }
  } catch (error) {
    favoriteCars = [];
    console.log("Could not load favorites:", error);
  }
}

function saveFavorites() {
  localStorage.setItem("cardexFavorites", JSON.stringify(favoriteCars));

  favoriteCount.textContent = favoriteCars.length;
}

function isFavorite(carId) {
  return favoriteCars.some(function (car) {
    return car.id === carId;
  });
}

// DROPDOWN OPTIONS

function addOptions(select, list) {
  select.innerHTML = "";

  for (let i = 0; i < list.length; i++) {
    const option = document.createElement("option");

    option.value = list[i];
    option.textContent = list[i];

    select.appendChild(option);
  }
}

// LOAD CARS FROM NHTSA API

async function loadCars() {
  const currentRequest = ++requestNumber;

  const selectedBrand = brandSelect.value;
  const selectedYear = yearSelect.value;

  loadingMessage.classList.remove("hidden");
  errorMessage.classList.add("hidden");
  emptyMessage.classList.add("hidden");

  carGrid.innerHTML = "";
  resultCount.textContent = "Loading...";

  const url =
    "https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/" +
    encodeURIComponent(selectedBrand) +
    "/modelyear/" +
    selectedYear +
    "?format=json";

  try {
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("API error: " + response.status);
    }

    const data = await response.json();

    if (currentRequest !== requestNumber) {
      return;
    }

    const uniqueModels = [];
    const usedNames = [];

    for (let i = 0; i < data.Results.length; i++) {
      const model = data.Results[i];

      if (
        model.Model_Name &&
        usedNames.includes(model.Model_Name.toLowerCase()) === false
      ) {
        usedNames.push(model.Model_Name.toLowerCase());

        uniqueModels.push({
          id: model.Model_ID + "-" + selectedYear,
          name: model.Model_Name,
          brand: model.Make_Name,
          year: Number(selectedYear),
          image: "",
          imageTried: false,
        });
      }
    }

    allCars = uniqueModels;
  } catch (error) {
    if (currentRequest !== requestNumber) {
      return;
    }

    console.log(error);

    allCars = [];

    errorMessage.textContent =
      "Unable to load cars. Please check your internet connection.";

    errorMessage.classList.remove("hidden");
  } finally {
    if (currentRequest === requestNumber) {
      loadingMessage.classList.add("hidden");
      showCars();
    }
  }
}

// BODY TYPE DETECTION

function getBodyType(car) {
  const name = car.name.toLowerCase();

  for (const type in bodyKeywords) {
    const keywords = bodyKeywords[type];

    for (let i = 0; i < keywords.length; i++) {
      if (name.includes(keywords[i])) {
        return type;
      }
    }
  }

  return "Other / Unknown";
}

function matchesBodyType(car) {
  const selectedType = bodySelect.value;

  if (selectedType === "All") {
    return true;
  }

  return getBodyType(car) === selectedType;
}

// IMAGE PLACEHOLDER

function makePlaceholder(car) {
  const wrapper = document.createElement("div");
  wrapper.className = "image-fallback";

  const symbol = document.createElement("span");
  symbol.textContent = "✦";
  symbol.style.fontSize = "30px";

  const name = document.createElement("strong");
  name.textContent = car.brand + " " + car.name;

  const year = document.createElement("span");
  year.textContent = car.year;
  year.style.fontSize = "11px";

  wrapper.appendChild(symbol);
  wrapper.appendChild(name);
  wrapper.appendChild(year);

  return wrapper;
}

// LOAD CAR IMAGES

async function loadCarImage(car, imageElement, fallback) {
  car.imageTried = true;

  const url =
    "https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrlimit=5" +
    "&gsrsearch=" +
    encodeURIComponent(car.brand + " " + car.name + " car") +
    "&prop=pageimages&piprop=thumbnail&pithumbsize=600&format=json&origin=*";

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (data.query === undefined) {
      return;
    }

    for (const pageId in data.query.pages) {
      const page = data.query.pages[pageId];

      if (page.thumbnail !== undefined) {
        car.image = page.thumbnail.source;

        imageElement.src = car.image;
        imageElement.classList.remove("hidden");
        fallback.classList.add("hidden");

        return;
      }
    }
  } catch (error) {
    console.log("Image loading failed:", error);
  }
}

// FAVORITE FUNCTION

function toggleFavorite(car) {
  if (isFavorite(car.id)) {
    favoriteCars = favoriteCars.filter(function (item) {
      return item.id !== car.id;
    });
  } else {
    favoriteCars.push(car);
  }

  saveFavorites();
  showCars();
}

// FILTER AND SORT

function getFilteredCars() {
  let carsToShow = showOnlyFavorites ? favoriteCars : allCars;

  const searchText = searchInput.value.toLowerCase().trim();

  carsToShow = carsToShow.filter(function (car) {
    const fullName = (car.brand + " " + car.name).toLowerCase();

    return fullName.includes(searchText) && matchesBodyType(car);
  });

  const sortType = sortSelect.value;

  carsToShow.sort(function (a, b) {
    if (sortType === "az") {
      return a.name.localeCompare(b.name);
    }

    if (sortType === "za") {
      return b.name.localeCompare(a.name);
    }

    if (sortType === "newest") {
      return b.year - a.year;
    }

    if (sortType === "oldest") {
      return a.year - b.year;
    }

    return 0;
  });

  return carsToShow;
}

// CREATE CAR CARD

function createCarCard(car) {
  const card = document.createElement("article");
  card.className = "car-card";

  const imageArea = document.createElement("div");
  imageArea.className = "card-image";

  const image = document.createElement("img");
  image.alt = car.brand + " " + car.name;
  image.loading = "lazy";

  if (car.image !== "") {
    image.src = car.image;
  } else {
    image.classList.add("hidden");
  }

  const fallback = makePlaceholder(car);

  if (car.image !== "") {
    fallback.classList.add("hidden");
  }

  imageArea.appendChild(image);
  imageArea.appendChild(fallback);

  const yearBadge = document.createElement("span");
  yearBadge.className = "year-badge";
  yearBadge.textContent = car.year;

  imageArea.appendChild(yearBadge);

  const heartButton = document.createElement("button");
  heartButton.className = "favorite-button";
  heartButton.textContent = "♥";
  heartButton.setAttribute("aria-label", "Toggle favorite");

  if (isFavorite(car.id)) {
    heartButton.classList.add("is-favorite");
  }

  imageArea.appendChild(heartButton);

  const info = document.createElement("div");
  info.className = "card-info";

  const brand = document.createElement("p");
  brand.className = "card-brand";
  brand.textContent = car.brand;

  const name = document.createElement("h3");
  name.textContent = car.name;

  const type = document.createElement("p");
  type.className = "card-type";
  type.textContent = getBodyType(car);

  const actions = document.createElement("div");
  actions.className = "card-actions";

  const detailsButton = document.createElement("button");
  detailsButton.className = "details-button";
  detailsButton.textContent = "View Details ↗";

  const saveButton = document.createElement("button");
  saveButton.className = "save-button";
  saveButton.textContent = isFavorite(car.id) ? "♥ Saved" : "♡ Save Car";

  if (isFavorite(car.id)) {
    saveButton.style.color = "#ff7da9";
  }

  actions.appendChild(detailsButton);
  actions.appendChild(saveButton);

  info.appendChild(brand);
  info.appendChild(name);
  info.appendChild(type);
  info.appendChild(actions);

  card.appendChild(imageArea);
  card.appendChild(info);

  image.addEventListener("error", function () {
    image.classList.add("hidden");
    fallback.classList.remove("hidden");
  });

  heartButton.addEventListener("click", function () {
    toggleFavorite(car);
  });

  saveButton.addEventListener("click", function () {
    toggleFavorite(car);
  });

  detailsButton.addEventListener("click", function () {
    showDetails(car);
  });

  if (car.imageTried === false && car.image === "") {
    loadCarImage(car, image, fallback);
  }

  return card;
}

// SHOW CARS

function showCars() {
  carGrid.innerHTML = "";

  carGrid.classList.toggle("list-view", currentView === "list");

  if (!showOnlyFavorites) {
    const stillLoading = loadingMessage.classList.contains("hidden") === false;

    const hasError = errorMessage.classList.contains("hidden") === false;

    if (stillLoading || hasError) {
      resultCount.textContent = "Discovering cars...";
      return;
    }
  }

  const carsToShow = getFilteredCars();

  resultCount.textContent = "Showing " + carsToShow.length + " car(s)";

  if (carsToShow.length === 0) {
    emptyMessage.textContent = showOnlyFavorites
      ? "No matching favorites found. Start saving your favorite cars!"
      : "No cars found. Try changing your search or filters.";

    emptyMessage.classList.remove("hidden");
    return;
  }

  emptyMessage.classList.add("hidden");

  carsToShow.forEach(function (car) {
    carGrid.appendChild(createCarCard(car));
  });
}

// DETAILS MODAL

function showDetails(car) {
  modalContent.innerHTML = "";

  const title = document.createElement("h2");
  title.textContent = car.brand + " " + car.name;

  const brand = document.createElement("p");
  brand.className = "card-brand";
  brand.textContent = "AUTOMOTIVE PROFILE";

  const image = document.createElement("img");
  image.className = "modal-image";
  image.alt = car.name;

  if (car.image !== "") {
    image.src = car.image;
  } else {
    image.src = makePlaceholderData(car);
  }

  const description = document.createElement("p");
  description.className = "modal-description";
  description.textContent =
    "Explore the " +
    car.year +
    " " +
    car.brand +
    " " +
    car.name +
    ". This model is listed in the CarDEX automotive collection.";

  const details = [
    ["Brand", car.brand],
    ["Model", car.name],
    ["Model Year", car.year],
    ["Body Type", getBodyType(car)],
    ["Collection", isFavorite(car.id) ? "Favorite" : "Explore"],
  ];

  modalContent.appendChild(brand);
  modalContent.appendChild(image);
  modalContent.appendChild(title);
  modalContent.appendChild(description);

  details.forEach(function (item) {
    const row = document.createElement("div");
    row.className = "detail-row";

    const label = document.createElement("span");
    label.textContent = item[0];

    const value = document.createElement("strong");
    value.textContent = item[1];

    row.appendChild(label);
    row.appendChild(value);

    modalContent.appendChild(row);
  });

  detailsModal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function makePlaceholderData(car) {
  const svg =
    "<svg xmlns='http://www.w3.org/2000/svg' width='600' height='300'>" +
    "<rect width='100%' height='100%' fill='#211a30'/>" +
    "<text x='50%' y='50%' text-anchor='middle' fill='#c5aaff' " +
    "font-size='26' font-family='Arial'>" +
    car.brand +
    " " +
    car.name +
    "</text></svg>";

  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}

function hideModal() {
  detailsModal.classList.add("hidden");
  document.body.style.overflow = "";
}

closeModal.addEventListener("click", hideModal);

detailsModal
  .querySelector(".modal-backdrop")
  .addEventListener("click", hideModal);

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    hideModal();
  }
});

// CHANGE PAGE

function changeViewPage(favoritesOnly) {
  showOnlyFavorites = favoritesOnly;

  if (favoritesOnly) {
    pageTitle.textContent = "My Favorite Cars";
    favoritesButton.classList.add("active");
    allButton.classList.remove("active");

    loadingMessage.classList.add("hidden");
    errorMessage.classList.add("hidden");
  } else {
    pageTitle.textContent = "Explore Cars";
    allButton.classList.add("active");
    favoritesButton.classList.remove("active");
  }

  showCars();
}

// GRID AND LIST VIEW

gridButton.addEventListener("click", function () {
  currentView = "grid";

  gridButton.classList.add("active");
  listButton.classList.remove("active");

  showCars();
});

listButton.addEventListener("click", function () {
  currentView = "list";

  listButton.classList.add("active");
  gridButton.classList.remove("active");

  showCars();
});

// RESET FILTERS

resetButton.addEventListener("click", function () {
  searchInput.value = "";
  brandSelect.value = "Toyota";
  yearSelect.value = "2025";
  bodySelect.value = "All";
  sortSelect.value = "az";

  if (showOnlyFavorites) {
    showCars();
  } else {
    loadCars();
  }
});

// EVENT LISTENERS

searchInput.addEventListener("input", showCars);
bodySelect.addEventListener("change", showCars);
sortSelect.addEventListener("change", showCars);

brandSelect.addEventListener("change", function () {
  if (!showOnlyFavorites) {
    loadCars();
  }
});

yearSelect.addEventListener("change", function () {
  if (!showOnlyFavorites) {
    loadCars();
  }
});

allButton.addEventListener("click", function () {
  changeViewPage(false);
});

favoritesButton.addEventListener("click", function () {
  changeViewPage(true);
});

// INITIALIZE

addOptions(brandSelect, brandList);
addOptions(yearSelect, yearList);

loadFavorites();
favoriteCount.textContent = favoriteCars.length;

loadCars();
