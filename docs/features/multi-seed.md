<img src="https://github.com/user-attachments/assets/655a0ba9-f1a6-4b44-a815-fa381a20cf62" width="60">

# SML Multi-Seed

## Overview

**SML Multi-Seed** extends SML-Seed by allowing multiple deterministic seed phrases to be generated from the same memory-derived cryptographic basis.

Instead of storing multiple seed phrases, the user can use different human-readable **contexts** to deterministically reproduce different seeds.

The basic principle is:

```text
Memory
   ↓
Memory Key
   ↓
Context
   ↓
Deterministic Entropy
   ↓
Seed
```

The same memory and the same context produce the same seed.

Changing the context produces a different deterministic result.

---

## Context as Entropy

In Multi-Seed, the context is not merely a label or description. It participates directly in the entropy derivation.

For example:

```text
Memory Key
    +
"wallet for RVN"
    ↓
Entropy A
    ↓
Seed A
```

and:

```text
Memory Key
    +
"wallet for BTC"
    ↓
Entropy B
    ↓
Seed B
```

Therefore, each context can act as a human-recoverable identifier for a separate deterministic seed.

The context should be something the user can reliably reconstruct from memory.

---

## Context and Hints

Multi-Seed separates the **context used for entropy derivation** from optional **hints** used to help the user remember that context.

The context affects the generated entropy.

A hint does not.

For example:

```text
Context:
wallet for RVN

Hint:
Main long-term wallet created in 2026.
Use for cold storage only.
```

The hint may contain information of any length and can include recommendations, descriptions, reminders, or other recovery information.

Changing the hint does not change the generated seed.

This distinction allows additional information to be stored without making it part of the cryptographic input.

---

## PassEcho Integration

When PassEcho is enabled, a context used with Multi-Seed can be automatically registered as a PassEcho resource.

The resource may contain:

* the context;
* usage information;
* an optional user-defined hint;
* metadata describing its use.

For example:

```text
wallet for RVN
    └── SML-Seed entropy used
```

The resource can then be selected again through the PassEcho resource list.

PassEcho does not need to store the generated seed phrase. It provides a way to recover the context that can be used to reproduce it.

---

## No Seed Storage

Multi-Seed is based on deterministic reconstruction rather than seed storage.

The generated seed phrase is not stored by Multi-Seed.

Instead, the system relies on the combination of:

```text
Memory-derived key
        +
Recoverable context
        ↓
Same deterministic entropy
        ↓
Same seed
```

This means that losing the seed phrase itself does not necessarily mean losing the ability to reproduce it, provided that the required memory-derived material and context can be reconstructed.

---

## Recovery with SML Capsules

For situations where relying entirely on human memory is undesirable, the context can be accompanied by an encrypted SML recovery capsule containing memory-stimulating hints.

The recovery process can therefore be:

```text
SML Recovery Capsule
        ↓
Memory reconstruction
        ↓
Cryptographic key reconstruction
        ↓
Access to PassEcho
        ↓
Recoverable context
        ↓
Multi-Seed
        ↓
Seed reconstruction
```

The capsule is intended to assist memory reconstruction rather than serve as a conventional seed backup.

---

## Deterministic Reproducibility

Multi-Seed is deterministic.

Given the same cryptographic memory basis and exactly the same context, the resulting seed is reproduced deterministically.

Therefore:

```text
Same Memory + Same Context = Same Seed
```

while:

```text
Same Memory + Different Context = Different Seed
```

This makes the context an important part of the recovery process.

Users should therefore choose contexts that are meaningful and reproducible.

---

## What Multi-Seed Stores

Multi-Seed itself does not need to store:

* generated seed phrases;
* private keys;
* wallet addresses as recovery secrets.

When PassEcho is enabled, the existing PassEcho resource model can store the human-readable context and optional hints.

The cryptographic result remains reproducible rather than stored.

---

## Design Principle

Multi-Seed follows the broader SML principle of **reconstructing deterministic cryptographic material instead of storing the material itself**.

The seed is treated as a derived result.

The recoverable information is the memory and context required to reproduce that result.

> **Store the path to the secret, not the secret itself.**

---

## Summary

SML Multi-Seed turns one memory-derived cryptographic basis into multiple deterministic seeds through human-recoverable contexts.

```text
One Memory
    ↓
Multiple Contexts
    ↓
Multiple Deterministic Entropies
    ↓
Multiple Seed Phrases
```

The seed phrases do not need to be separately remembered or stored.

The user only needs a reliable way to reconstruct the underlying memory and the context associated with each seed.
