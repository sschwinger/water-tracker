const DEFAULT_GOAL = 64;
const STORAGE_KEY = "waterTrackerTotal";
const GOAL_STORAGE_KEY = "waterTrackerGoal";
const LAST_ADD_STORAGE_KEY = "waterTrackerLastAdd";
const PROFILE_STORAGE_KEY = "waterTrackerProfile";

const ouncesElement = document.querySelector("#ounces");
const remainingElement = document.querySelector("#remaining");
const goalAmountElement = document.querySelector("#goal-amount");
const progressFill = document.querySelector("#progress-fill");
const progressTrack = document.querySelector("#progress-track");
const progressText = document.querySelector("#progress-text");
const goalReachedElement = document.querySelector("#goal-reached");
const messageElement = document.querySelector("#message");
const addButtons = document.querySelectorAll("[data-amount]");
const undoButton = document.querySelector("#undo-button");
const resetButton = document.querySelector("#reset-button");
const goalSelect = document.querySelector("#goal-select");
const goalHelpButton = document.querySelector("#goal-help-button");
const goalDialog = document.querySelector("#goal-dialog");
const closeDialogButton = document.querySelector("#close-dialog");
const goalForm = document.querySelector("#goal-form");
const formResult = document.querySelector("#form-result");

// Read the saved amount. Start at zero if nothing has been saved yet.
let totalOunces = Number(localStorage.getItem(STORAGE_KEY)) || 0;
let dailyGoal = Number(localStorage.getItem(GOAL_STORAGE_KEY)) || DEFAULT_GOAL;
let lastAddedAmount = Number(localStorage.getItem(LAST_ADD_STORAGE_KEY)) || 0;

function showGoalOption(goal) {
  if (!goalSelect.querySelector(`option[value="${goal}"]`)) {
    const customOption = document.createElement("option");
    customOption.value = goal;
    customOption.textContent = `${goal} ounces (estimated)`;
    goalSelect.appendChild(customOption);
  }
  goalSelect.value = goal;
}

showGoalOption(dailyGoal);

function updateScreen(message = "") {
  const percentage = Math.round((totalOunces / dailyGoal) * 100);
  const barWidth = Math.min(percentage, 100);

  ouncesElement.textContent = totalOunces;
  remainingElement.textContent = Math.max(0, dailyGoal - totalOunces);
  goalAmountElement.textContent = dailyGoal;
  progressFill.style.width = `${barWidth}%`;
  progressTrack.setAttribute("aria-valuemax", dailyGoal);
  progressTrack.setAttribute("aria-valuenow", Math.min(totalOunces, dailyGoal));
  progressText.textContent = `${percentage}% of your goal`;
  goalReachedElement.hidden = totalOunces < dailyGoal;
  messageElement.textContent = message;
}

function saveTotal() {
  localStorage.setItem(STORAGE_KEY, totalOunces);
  localStorage.setItem(LAST_ADD_STORAGE_KEY, lastAddedAmount);
}

addButtons.forEach((button) => {
  button.addEventListener("click", () => {
    lastAddedAmount = Number(button.dataset.amount);
    totalOunces += lastAddedAmount;
    saveTotal();
    updateScreen(`Added ${lastAddedAmount} ounces.`);
  });
});

undoButton.addEventListener("click", () => {
  if (totalOunces === 0 || lastAddedAmount === 0) {
    updateScreen("There is nothing to undo.");
    return;
  }

  const amountToUndo = lastAddedAmount;
  totalOunces = Math.max(0, totalOunces - amountToUndo);
  lastAddedAmount = 0;
  saveTotal();
  updateScreen(`Removed ${amountToUndo} ounces.`);
});

resetButton.addEventListener("click", () => {
  const shouldReset = window.confirm("Reset today's water total to zero?");

  if (shouldReset) {
    totalOunces = 0;
    lastAddedAmount = 0;
    saveTotal();
    updateScreen("Today's total was reset.");
  }
});

goalSelect.addEventListener("change", () => {
  dailyGoal = Number(goalSelect.value);
  localStorage.setItem(GOAL_STORAGE_KEY, dailyGoal);
  updateScreen(`Daily goal changed to ${dailyGoal} ounces.`);
});

goalHelpButton.addEventListener("click", () => {
  const savedProfile = JSON.parse(localStorage.getItem(PROFILE_STORAGE_KEY) || "null");
  if (savedProfile) {
    goalForm.elements.age.value = savedProfile.age;
    goalForm.elements.weight.value = savedProfile.weight;
    goalForm.elements.exercise.value = savedProfile.exercise;
    goalForm.elements.hotWeather.checked = savedProfile.hotWeather;
    goalForm.elements.fluidRestriction.checked = savedProfile.fluidRestriction;
  }
  formResult.textContent = "";
  formResult.classList.remove("is-warning");
  goalDialog.showModal();
});

closeDialogButton.addEventListener("click", () => goalDialog.close());

goalForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const profile = {
    age: Number(goalForm.elements.age.value),
    weight: Number(goalForm.elements.weight.value),
    exercise: Number(goalForm.elements.exercise.value),
    hotWeather: goalForm.elements.hotWeather.checked,
    fluidRestriction: goalForm.elements.fluidRestriction.checked
  };
  localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));

  if (profile.fluidRestriction) {
    formResult.textContent = "Please use the fluid goal recommended by your clinician.";
    formResult.classList.add("is-warning");
    return;
  }

  // This is a general planning estimate, not a medical prescription.
  const exerciseWater = (profile.exercise / 30) * 12;
  const heatWater = profile.hotWeather ? 8 : 0;
  const rawEstimate = (profile.weight * 0.5) + exerciseWater + heatWater;
  dailyGoal = Math.min(128, Math.max(48, Math.round(rawEstimate / 4) * 4));

  localStorage.setItem(GOAL_STORAGE_KEY, dailyGoal);
  showGoalOption(dailyGoal);
  updateScreen(`Your estimated goal is ${dailyGoal} ounces.`);
  formResult.textContent = `Estimated goal: ${dailyGoal} oz. It has been applied to your tracker.`;
  formResult.classList.remove("is-warning");
});

updateScreen();

// The service worker lets the installed app open even without internet access.
if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
  navigator.serviceWorker.register("./service-worker.js");
}
