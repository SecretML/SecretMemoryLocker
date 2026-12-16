
"use strict";

// ======================================
// SML · MDK_V4 WORKER
// ======================================

let argonReady = false;
let isGenerating = false;

// ======================================
// ARGON2 PARAMETERS
// ======================================

const ARGON_TIME = 2;
const ARGON_MEMORY = 524288;
const ARGON_PARALLELISM = 4;
const HASH_LENGTH = 32;
const ARGON_TYPE = 2;
const ARGON_VERSION = 19;

// ======================================
// INITIAL MDK_V4 SEED
// ======================================

const INITIAL_SEED = new Uint8Array([
    0x2a, 0xf7, 0x94, 0x81,
    0x21, 0xd8, 0xaf, 0xf8,
    0xa5, 0x7f, 0x1e, 0xe2,
    0x1e, 0xf3, 0xab, 0x78,
    0xeb, 0xe2, 0x63, 0x1b,
    0x80, 0x18, 0x46, 0x66,
    0x62, 0xca, 0xff, 0x0e,
    0x2c, 0xf6, 0xe3, 0x17
]);

// ======================================
// HELPERS
// ======================================

function toHex(bytes) {
    return Array.from(bytes)
        .map(b => b.toString(16).padStart(2, "0"))
        .join("");
}

function wipeBytes(arr) {
    if (arr && typeof arr.fill === "function") {
        arr.fill(0);
    }
}

// ======================================
// MDK_V4 GENERATION
// ======================================

async function generateMemoryKey(answers) {
    if (!Array.isArray(answers) || answers.length === 0) {
        throw new Error("No memory inputs provided");
    }

    const allocated = [];
    let kMemory = INITIAL_SEED.slice();

    function alloc(size) {
        const safeSize = Math.max(1, size);
        const ptr = Module._malloc(safeSize);

        if (!ptr) {
            throw new Error("WASM memory allocation failed");
        }

        allocated.push(ptr);
        return ptr;
    }

    try {
        const saltPtr = alloc(32);
        const hashPtr = alloc(HASH_LENGTH);

        const encodedLen = Module._argon2_encodedlen(
            ARGON_TIME,
            ARGON_MEMORY,
            ARGON_PARALLELISM,
            32,
            HASH_LENGTH,
            ARGON_TYPE
        );

        const encodedPtr = alloc(encodedLen + 1);
        const encoder = new TextEncoder();

        for (let index = 0; index < answers.length; index++) {
            const rawAnswer = answers[index];

            if (typeof rawAnswer !== "string" || rawAnswer.length === 0) {
                continue;
            }

            const password = encoder.encode(rawAnswer);
            const passPtr = alloc(password.length);

            try {
                Module.HEAPU8.set(password, passPtr);
                Module.HEAPU8.set(kMemory, saltPtr);

                const status = Module._argon2_hash_ext(
                    ARGON_TIME,
                    ARGON_MEMORY,
                    ARGON_PARALLELISM,
                    passPtr,
                    password.length,
                    saltPtr,
                    32,
                    hashPtr,
                    HASH_LENGTH,
                    encodedPtr,
                    encodedLen,
                    ARGON_TYPE,
                    0, 0,
                    0, 0,
                    ARGON_VERSION
                );

                if (status !== 0) {
                    const error = Module.UTF8ToString(
                        Module._argon2_error_message(status)
                    );

                    throw new Error("Argon2 error " + status + ": " + error);
                }

                wipeBytes(kMemory);

                kMemory = Module.HEAPU8.slice(
                    hashPtr,
                    hashPtr + HASH_LENGTH
                );

            } finally {
                wipeBytes(password);
                Module._free(passPtr);

                const idx = allocated.indexOf(passPtr);

                if (idx !== -1) {
                    allocated.splice(idx, 1);
                }
            }

            self.postMessage({
                type: "progress",
                current: index + 1,
                total: answers.length
            });

            await new Promise(resolve => setTimeout(resolve, 0));
        }

        const digest = await crypto.subtle.digest(
            "SHA-256",
            kMemory
        );

        return toHex(new Uint8Array(digest));

    } finally {
        wipeBytes(kMemory);

        for (let i = allocated.length - 1; i >= 0; i--) {
            Module._free(allocated[i]);
        }
    }
}

// ======================================
// RECEIVE COMMANDS
// ======================================

self.onmessage = async function(event) {
    const data = event.data;

    if (!data || data.type !== "generate") {
        return;
    }

    if (!argonReady) {
        self.postMessage({
            type: "error",
            message: "Argon2 is not ready."
        });
        return;
    }

    if (isGenerating) {
        self.postMessage({
            type: "error",
            message: "Key generation is already in progress."
        });
        return;
    }

    isGenerating = true;

    try {
        const memoryKey = await generateMemoryKey(data.answers);

        self.postMessage({
            type: "success",
            memoryKey: memoryKey
        });

    } catch (error) {
        self.postMessage({
            type: "error",
            message: error && error.message
                ? error.message
                : String(error)
        });

    } finally {
        isGenerating = false;
    }
};

// ======================================
// ARGON2 WASM INITIALIZATION
// ======================================

var Module = {
    locateFile: function(path) {
        return "./lib/" + path;
    },

    onRuntimeInitialized: function() {
        argonReady = true;
        self.postMessage({ type: "ready" });
    },

    onAbort: function(reason) {
        argonReady = false;
        isGenerating = false;

        self.postMessage({
            type: "error",
            message: "WASM ERROR: " + reason
        });
    }
};

// Load local Argon2 library
importScripts("./lib/argon2.js");
