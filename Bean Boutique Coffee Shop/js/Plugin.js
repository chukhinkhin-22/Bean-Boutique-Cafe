window.onload = function () {
  if (!localStorage.getItem("visited")) {
    document.getElementById("discountModal").style.display = "block";
    localStorage.setItem("visited", "true");
  }
};

function closeModal() {
  document.getElementById("discountModal").style.display = "none";
}
