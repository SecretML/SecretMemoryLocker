
"use strict";

const memoryInput = document.getElementById("memory-input");
const wordCount = document.getElementById("word-count");
const invokeButton = document.getElementById("invoke-button");
const result = document.getElementById("result");

let argonWorker = null;
let workerReady = false;
let processing = false;

const invokeIdleLabel = (
    invokeButton.dataset.idleLabel || invokeButton.textContent || "INVOKE"
).trim();

const invokeBusyLabel = (
    invokeButton.dataset.busyLabel || "PROCESSING..."
).trim();

// ======================================
// NORMALIZATION (Python parity: strip().lower())
// ======================================

function normalizeAnswers(rawText) {
    const trimmed = rawText.trim();

    if (!trimmed) {
        return [];
    }

    return trimmed
        .split(/\s+/)
        .map((item) => item.trim().toLowerCase())
        .filter((item) => item.length > 0);
}

// ======================================
// WORD COUNTER
// ======================================

memoryInput.addEventListener("input", () => {
    const answers = normalizeAnswers(memoryInput.value);
    wordCount.textContent = String(answers.length);
});

// ======================================
// RESULT DISPLAY
// ======================================

function showResult(message) {
    result.style.display = "block";
    result.textContent = message;
}

function resetInvokeButton() {
    processing = false;
    invokeButton.disabled = !workerReady;
    invokeButton.textContent = invokeIdleLabel;
}

// ======================================
// CREATE WORKER
// ======================================

try {
    argonWorker = new Worker("./argon-worker.js");

    argonWorker.onmessage = function(event) {
        const data = event.data;

        if (!data || typeof data !== "object") {
            return;
        }

        // Worker initialized
        if (data.type === "ready") {
            workerReady = true;
            invokeButton.disabled = false;
            invokeButton.textContent = invokeIdleLabel;
            showResult("Argon2 ready.");
            return;
        }

        // Optional debug events
        if (data.type === "debug") {
            return;
        }

        // Progress
        if (data.type === "progress") {
            showResult(
                "PROCESSING " +
                String(data.current) +
                " / " +
                String(data.total)
            );
            return;
        }

        // Successful result
        if (data.type === "success") {
            showResult(
                "MEMORY KEY\n\n" +
                String(data.memoryKey || "")
            );
            resetInvokeButton();
            return;
        }

        // Error
        if (data.type === "error") {
            showResult(
                "ERROR\n\n" +
                String(data.message || "Unknown error")
            );
            resetInvokeButton();
        }
    };

    argonWorker.onerror = function(error) {
        const message = (error && error.message)
            ? error.message
            : "Worker execution failed";

        showResult("WORKER ERROR\n\n" + message);
        resetInvokeButton();
    };

} catch (error) {
    const message = (error && error.message)
        ? error.message
        : "Failed to initialize worker";

    showResult("WORKER ERROR\n\n" + message);
}

// ======================================
// INVOKE
// ======================================

invokeButton.addEventListener("click", () => {
    if (processing) {
        return;
    }

    if (!workerReady || !argonWorker) {
        showResult("Argon2 is not ready.");
        return;
    }

    const answers = normalizeAnswers(memoryInput.value);

    if (answers.length === 0) {
        showResult("Enter memory words.");
        return;
    }

    processing = true;
    invokeButton.disabled = true;
    invokeButton.textContent = invokeBusyLabel;

    showResult("STARTING...");

    argonWorker.postMessage({
        type: "generate",
        answers: answers
    });
});

// ======================================
// INITIAL STATE
// ======================================

invokeButton.disabled = true;
invokeButton.textContent = invokeIdleLabel;

showResult("Initializing Argon2...");
