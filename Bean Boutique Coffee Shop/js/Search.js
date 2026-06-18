document.addEventListener("DOMContentLoaded", function () {
  const searchBox = document.getElementById("searchBox");
  const coffeeList = document.getElementById("coffeeList");
  const cards = Array.from(document.querySelectorAll("#coffeeList .card"));

  if (!searchBox || !coffeeList || cards.length === 0) {
    return;
  }

  const emptyState = document.createElement("p");
  emptyState.className = "coffee-search-empty is-hidden";
  emptyState.id = "coffeeSearchEmpty";
  emptyState.setAttribute("role", "status");
  emptyState.setAttribute("aria-live", "polite");
  emptyState.textContent = "No coffee blends match your search.";
  coffeeList.insertAdjacentElement("afterend", emptyState);

  const normalize = (value) => value.trim().toLowerCase();

  const getSearchableText = (card) => {
    const name = card.dataset.name || "";
    const title = card.querySelector("h3")?.textContent || "";
    const tastingNote = card.querySelector("p")?.textContent || "";

    return `${name} ${title} ${tastingNote}`.toLowerCase();
  };

  const filterCoffeeCards = () => {
    const searchTerm = normalize(searchBox.value);
    let visibleCount = 0;

    cards.forEach((card) => {
      const isMatch = getSearchableText(card).includes(searchTerm);
      card.classList.toggle("is-hidden", !isMatch);

      if (isMatch) {
        visibleCount += 1;
      }
    });

    emptyState.classList.toggle("is-hidden", visibleCount > 0);
  };

  searchBox.addEventListener("input", filterCoffeeCards);
  searchBox.addEventListener("search", filterCoffeeCards);
  filterCoffeeCards();
});
