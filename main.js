// elements
let wordGridDiv = document.getElementById("wordGridDiv");
let targetWordDiv = document.getElementById("targetWordDiv");
let feedbackPar = document.getElementById("feedbackPar");
let solutionBtn = document.getElementById("solutionBtn");
let hintBtn = document.getElementById("hintBtn");
let newGameBtn = document.getElementById("newGameBtn");

// global info variables
let gameOver;
let gameOverDupe;
let feedbackTimeout;
let solutionDisplayed;
let attemptedWord;
let startingWord;
let targetWord;
let difficulty;
let targetWordArray;
let guessedWords;
let guessedWordsDupe;
let idleCountdown;
let flashInterval;
let wordConnections = {};

// start the game
createWordConnections();
newGameHandler();

// keydown letter typer
document.addEventListener("keydown", keydownHandler);

function keydownHandler(event) {
  if (gameOver) {
    return;
  }

  // console.log(event);
  let key = event.key.toUpperCase();

  // if its an actual letter
  if (
    /^Key[A-Z]$/.test(event.code) &&
    getNextEmptyIndex(guessedWords.length - 1) !==
      guessedWords[guessedWords.length - 1].length
  ) {
    guessedWords[guessedWords.length - 1][
      getNextEmptyIndex(guessedWords.length - 1)
    ] = key;
  }

  let errorKeyDown = false;

  // if they press 'enter'
  if (key == "ENTER") {
    // if its a valid guess
    if (
      validAdvancedWords.includes(attemptedWord.toUpperCase()) &&
      checkOneLetterDifferent()
    ) {
      // if its the target word
      if (attemptedWord == targetWord) {
        renderFeedbackBox("You won!", "correctFeedbackClass", 60000);
        gameOver = true;
        idleCountdownReset();
      } else {
        guessedWords.push(["", "", "", ""]);
        idleCountdownReset();
      }
    } else if (!validAdvancedWords.includes(attemptedWord.toUpperCase())) {
      renderFeedbackBox(
        "I don't recognize that word!",
        "errorFeedbackClass",
        2000,
      );
      errorKeyDown = true;
    } else {
      renderFeedbackBox(
        "Not one letter different!",
        "errorFeedbackClass",
        2000,
      );
      errorKeyDown = true;
    }
  }

  if (key == "BACKSPACE") {
    // if they press 'backspace'
    // and if the first tile isnt blank, delete previous letter
    if (getNextEmptyIndex(guessedWords.length - 1) != 0) {
      guessedWords[guessedWords.length - 1][
        getNextEmptyIndex(guessedWords.length - 1) - 1
      ] = "";
    } else if (guessedWords.length > 2) {
      // if the first tile IS empty, then just delete recent word (if its not the very first word)
      guessedWords.pop();
    }
  }
  attemptedWord = joinLettersIntoWord(guessedWords[guessedWords.length - 1]);
  updateWordGrid();
  renderTargetWordDiv();
  if (!errorKeyDown) scrollToBottom();
}

// checks to see what spot the next letter should go to
function getNextEmptyIndex(latestWord) {
  for (let i = 0; i < guessedWords[latestWord].length; i++) {
    if (guessedWords[latestWord][i] == "") {
      return i;
    }
  }
  return guessedWords[latestWord].length;
}

function updateWordGrid() {
  wordGridDiv.innerHTML = "";

  // for every word
  for (let wordI = 0; wordI < guessedWords.length; wordI++) {
    let isSubmitted = wordI < guessedWords.length - 1 || gameOver;

    wordGridDiv.innerHTML += `<p id="word${wordI}"></p>`;

    // for every letter in each word
    for (let letterI = 0; letterI < guessedWords[wordI].length; letterI++) {
      if (
        // if the letter matches the target letter
        guessedWords[wordI][letterI] == targetWordArray[letterI] &&
        isSubmitted
      ) {
        // make that tile colored
        document.getElementById(`word${wordI}`).innerHTML +=
          `<span class="highlightedLetterTile">${guessedWords[wordI][letterI]}</span>`;
      } else {
        document.getElementById(`word${wordI}`).innerHTML +=
          `<span class="letterTile">${guessedWords[wordI][letterI]}</span>`;
      }
    }
  }
}

function renderTargetWordDiv() {
  targetWordDiv.innerHTML = "";
  targetWordArray = targetWord.toUpperCase().split("");

  // for every letter in the target word
  for (let i = 0; i < targetWordArray.length; i++) {
    if (
      targetWordArray[i] == guessedWords[guessedWords.length - 2][i] ||
      gameOver
    ) {
      targetWordDiv.innerHTML += `<span class="highlightedLetterTile">${targetWordArray[i]}</span>`;
    } else {
      targetWordDiv.innerHTML += `<span class="letterTile">${targetWordArray[i]}</span>`;
    }
  }
}

function joinLettersIntoWord(letters) {
  let word = "";
  for (let i = 0; i < letters.length; i++) {
    word += letters[i];
  }
  return word;
}

// check if attempted word is 1 letter different than the previous
function checkOneLetterDifferent() {
  let beforeWord = guessedWords[guessedWords.length - 2];
  let afterWord = guessedWords[guessedWords.length - 1];
  let numDifLetters = 0;

  for (let i = 0; i < afterWord.length; i++) {
    if (afterWord[i] != beforeWord[i]) {
      numDifLetters++;
    }
  }

  // make sure its only 1 dif letter, return true
  if (numDifLetters == 1) {
    return true;
  } else {
    return false;
  }
}

// show feedback box for 2000 ms
function renderFeedbackBox(message, classStyle, delay) {
  clearTimeout(feedbackTimeout);

  feedbackPar.className = classStyle;
  feedbackPar.innerHTML = message;

  scrollToFeedback();

  feedbackTimeout = setTimeout(() => {
    feedbackPar.className = "";
    feedbackPar.innerHTML = "";
  }, delay);
}

// BEST SOLUTION ALGORITHM
solutionBtn.addEventListener("click", () => {
  findSolution(startingWord, targetWord, "solution");
  solutionBtn.blur(); // removes focus from the button
});

hintBtn.addEventListener("click", () => {
  findSolution(
    joinLettersIntoWord(guessedWords[guessedWords.length - 2]),
    targetWord,
    "hint",
  );
  hintBtn.blur(); // removes focus from the button
});

function findSolution(word1, word2, button) {
  let exploredPaths = [[word1]];

  // store already used words to prevent infinite looping
  let visited = [word1];
  let currentIndex = 0;

  while (currentIndex < exploredPaths.length) {
    let currentPath = exploredPaths[currentIndex];
    currentIndex++;
    let currentWord = currentPath[currentPath.length - 1];

    // toggles show solution button on and off
    if (currentWord == word2 && button == "solution") {
      if (solutionDisplayed) {
        guessedWords = guessedWordsDupe;
        gameOver = gameOverDupe;
        idleCountdownReset();
        updateWordGrid();
        renderTargetWordDiv();
        scrollToBottom();
        solutionDisplayed = false;
        solutionBtn.innerHTML = "Optimal Solution";
        solutionBtn.style.backgroundColor = "rgb(28, 100, 255)";
        return;
      } else {
        guessedWordsDupe = guessedWords;
        gameOverDupe = gameOver;
        console.log("Best path found:", currentPath);
        guessedWords = currentPath;
        gameOver = true;
        idleCountdownReset();
        updateWordGrid();
        renderTargetWordDiv();
        scrollToBottom();
        solutionDisplayed = true;
        solutionBtn.innerHTML = "Your solution";
        solutionBtn.style.backgroundColor = "rgba(0, 221, 255, 0.399)";
        return currentPath;
      }
    } else if (currentWord == word2 && button == "hint") {
      console.log("Next best word:", currentPath[1]);
      renderFeedbackBox(
        `Try doing ${currentPath[1]} next.`,
        "hintFeedbackClass",
        2000,
      );
      idleCountdownReset();
      return currentPath[1];
    } else if (currentWord == word2) {
      // console.log(exploredPaths);
      return currentPath.length - 1;
    }

    let nextWords = wordConnections[currentWord];

    for (let i = 0; i < nextWords.length; i++) {
      if (!visited.includes(nextWords[i])) {
        visited.push(nextWords[i]);

        let newPath = currentPath.slice();
        newPath.push(nextWords[i]);
        exploredPaths.push(newPath);
      }
    }
  }

  console.log("No solution found.");
  return false;
}

function getSimilarWords(word) {
  let wordLetters = word.split("");
  let similarWords = [];

  for (let wordI = 0; wordI < validAdvancedWords.length; wordI++) {
    // for every word in the advanced array
    let libraryWordLetters = validAdvancedWords[wordI].split("");
    let numDifLetters = 0;

    for (let letterI = 0; letterI < 4; letterI++) {
      // for every letter of every word in the library
      if (wordLetters[letterI] != libraryWordLetters[letterI]) {
        numDifLetters++;
      }
    }

    if (numDifLetters == 1) {
      similarWords.push(validAdvancedWords[wordI]);
    }
  }
  return similarWords;
}

// had to do some research for this
// scrolls page to the bottom
function scrollToBottom() {
  window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
}

function scrollToFeedback() {
  feedbackPar.scrollIntoView({
    behavior: "smooth",
    block: "center",
  });
}

// hint button flashes when time passes by
function idleCountdownReset() {
  hintBtn.style.scale = 1;

  clearTimeout(idleCountdown);
  clearInterval(flashInterval);

  if (gameOver) return;

  let scaleVar = 1;
  let scaleIncrement = 0.01;

  idleCountdown = setTimeout(() => {
    flashInterval = setInterval(() => {
      if (scaleVar > 1.3 || scaleVar < 1) {
        scaleIncrement *= -1;
      }
      scaleVar += scaleIncrement;
      hintBtn.style.scale = scaleVar;
    }, 16);
  }, 15000);
}

// update difficulty label
function renderDifficultyLabel() {
  let difficultyLabel = document.getElementById("difficultyLabel");
  let difficultySpan = document.getElementById("difficultySpan");

  if (difficulty == "easy") {
    difficultyLabel.style.border = "solid lime 1px";
    difficultyLabel.style.backgroundColor = "rgba(0, 255, 0, 0.15)";
  } else if (difficulty == "medium") {
    difficultyLabel.style.border = "solid yellow 1px";
    difficultyLabel.style.backgroundColor = "rgba(255, 251, 0, 0.15)";
  } else if (difficulty == "hard") {
    difficultyLabel.style.border = "solid red 1px";
    difficultyLabel.style.backgroundColor = "rgba(255, 0, 0, 0.15)";
  } else {
    difficultyLabel.style.border = "solid rgb(162, 0, 255) 1px";
    difficultyLabel.style.backgroundColor = "rgba(255, 0, 251, 0.15)";
  }
  difficultySpan.innerHTML = difficulty.toUpperCase();
}

newGameBtn.addEventListener("click", newGameHandler);

function newGameHandler() {
  let difficultyInput = document.getElementById("difficultySelect").value;

  while (true) {
    targetWord =
      validBasicWords[
        Math.floor(Math.random() * validBasicWords.length)
      ].toUpperCase();

    startingWord =
      validBasicWords[
        Math.floor(Math.random() * validBasicWords.length)
      ].toUpperCase();

    let difficultyTier = getDifficultyTier(
      findSolution(startingWord, targetWord),
    );

    if (
      targetWord != startingWord &&
      difficultyTier != "impossible" &&
      (difficultyInput == "random" || difficultyInput == difficultyTier)
    ) {
      difficulty = difficultyTier;
      break;
    }
  }

  gameOver = false;
  solutionDisplayed = false;
  attemptedWord = "";
  guessedWords = [startingWord.toUpperCase().split(""), ["", "", "", ""]];

  solutionBtn.innerHTML = "Optimal Solution";
  solutionBtn.style.backgroundColor = "rgb(28, 100, 255)";

  clearTimeout(feedbackTimeout);
  feedbackPar.className = "";
  feedbackPar.innerHTML = "";

  renderDifficultyLabel();
  idleCountdownReset();
  renderTargetWordDiv();
  updateWordGrid();

  newGameBtn.blur(); // removes focus from the button
}

function getDifficultyTier(steps) {
  if (steps == false) return "impossible";
  if (steps <= 4) return "easy";
  if (steps <= 6) return "medium";
  if (steps <= 8) return "hard";
  return "extreme";
}

function createWordConnections() {
  for (let word of validAdvancedWords) {
    wordConnections[word] = getSimilarWords(word);
  }
}
