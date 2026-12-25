---
title: "TypeScript Functional Programming"
description: Functional programming patterns and practices in TypeScript
category: explanation
subcategory: prog-lang
tags:
  - typescript
  - functional-programming
  - pure-functions
  - immutability
  - composition
related:
  - ./best-practices.md
  - ./idioms.md
  - https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/pattern/functional-programming.md
principles:
  - immutability
  - pure-functions
---

# TypeScript Functional Programming

**Quick Reference**: [Overview](#overview) | [Pure Functions](#pure-functions-and-immutability) | [Higher-Order Functions](#higher-order-functions) | [Composition](#function-composition) | [Currying](#currying-and-partial-application) | [Functors](#functors-and-monads) | [Related Documentation](#related-documentation)

## Overview

Functional programming in TypeScript emphasizes pure functions, immutability, and composition. These principles create predictable, testable code—critical for financial systems.

## Pure Functions and Immutability

```typescript
// Pure function - same input always produces same output
function calculateZakat(wealth: number): number {
  return wealth * 0.025;
}

// Immutable data structures
interface Money {
  readonly amount: number;
  readonly currency: string;
}

function addMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new Error("Currency mismatch");
  }
  return Object.freeze({
    amount: a.amount + b.amount,
    currency: a.currency,
  });
}
```

## Higher-Order Functions

```typescript
// Function that returns a function
function createMultiplier(factor: number): (value: number) => number {
  return (value: number) => value * factor;
}

const double = createMultiplier(2);
const triple = createMultiplier(3);

// Financial example
function createZakatCalculator(rate: number): (wealth: number) => number {
  return (wealth: number) => wealth * rate;
}

const standardZakat = createZakatCalculator(0.025);
const agricultureZakat = createZakatCalculator(0.1);
```

## Function Composition

### Data Transformation Pipeline

```mermaid
%% Color Palette: Blue #0173B2, Orange #DE8F05, Teal #029E73, Purple #CC78BC, Brown #CA9161
graph TD
    accTitle: Data Transformation Pipeline
    accDescr: Input Data Donations Array leads to map Transform each; map Transform each leads to filter Select subset; filter Select subset leads to reduce Aggregate result; reduce Aggregate result leads to Output Total amount.
    Input["Input Data<br/>Donations Array"]:::blue
    Map["map#40;#41;<br/>Transform each"]:::orange
    Filter["filter#40;#41;<br/>Select subset"]:::orange
    Reduce["reduce#40;#41;<br/>Aggregate result"]:::teal
    Output["Output<br/>Total amount"]:::blue

    Input --> Map
    Map --> Filter
    Filter --> Reduce
    Reduce --> Output

    Note1["map: donations -><br/>amounts<br/>filter: amounts >=<br/>1000<br/>reduce: sum all<br/>amounts"]

    classDef blue fill:#0173B2,stroke:#000000,color:#FFFFFF,stroke-width:2px
    classDef orange fill:#DE8F05,stroke:#000000,color:#000000,stroke-width:2px
    classDef teal fill:#029E73,stroke:#000000,color:#000000,stroke-width:2px
    classDef default fill:#FFFFFF,stroke:#000000,color:#000000
```

```typescript
// Compose functions right-to-left
function compose<A, B, C>(f: (b: B) => C, g: (a: A) => B): (a: A) => C {
  return (a: A) => f(g(a));
}

// Pipe functions left-to-right
function pipe<A, B, C>(f: (a: A) => B, g: (b: B) => C): (a: A) => C {
  return (a: A) => g(f(a));
}

// Financial example
const validateAmount = (amount: number): number => {
  if (amount < 0) throw new Error("Amount must be positive");
  return amount;
};

const applyFee = (amount: number): number => amount * 0.97;

const calculateNet = (amount: number): number => amount - 100;

const processDonation = pipe(validateAmount, applyFee, calculateNet);
```

### Functional Core / Imperative Shell

```mermaid
%% Color Palette: Blue #0173B2, Orange #DE8F05, Teal #029E73, Purple #CC78BC, Brown #CA9161
graph TD
    accTitle: Functional Core / Imperative Shell
    accDescr: HTTP Handler leads to Validate & Parse via Raw input; Validate & Parse leads to Pure Business Logic via Clean data; Pure Business Logic leads to Transform for output via Business result; and 1 more links.
    subgraph ImperativeShell["Imperative Shell<br/>side effects"]
        Shell1["HTTP Handler"]:::orange
        Validation["Validate &<br/>Parse"]:::blue
        Transform["Transform<br/>for output"]:::blue
        Shell2["Database Access"]:::orange
    end
    subgraph FunctionalCore["Functional Core<br/>pure logic"]
        Core["Pure Business Logic"]:::teal
    end

    Shell1 -->|Raw input| Validation
    Validation -->|Clean data| Core
    Core -->|Business result| Transform
    Transform -->|Persist| Shell2

    classDef blue fill:#0173B2,stroke:#000000,color:#FFFFFF,stroke-width:2px
    classDef orange fill:#DE8F05,stroke:#000000,color:#000000,stroke-width:2px
    classDef teal fill:#029E73,stroke:#000000,color:#000000,stroke-width:2px
    classDef default fill:#FFFFFF,stroke:#000000,color:#000000
```

**Functional Core**: pure functions, no side effects, easy to test. **Imperative Shell**: I/O operations, side effects, thin layer around the core.

### Compose and Pipe Functions

```mermaid
%% Color Palette: Blue #0173B2, Orange #DE8F05, Teal #029E73, Purple #CC78BC, Brown #CA9161
graph TD
    accTitle: Compose and Pipe Functions
    accDescr: Input x leads to gx; gx leads to fgx; fgx leads to Result; Input x leads to fx; fx leads to gfx; gfx leads to Result.
    subgraph Compose ["compose f, g<br/>right to left"]
        Input1["Input x"]:::blue
        G["g#40;x#41;"]:::orange
        F["f#40;g#40;x#41;#41;"]:::teal
        Output1["Result"]:::blue
        Input1 --> G --> F --> Output1
    end

    subgraph Pipe ["pipe f, g<br/>left to right"]
        Input2["Input x"]:::blue
        F2["f#40;x#41;"]:::orange
        G2["g#40;f#40;x#41;#41;"]:::teal
        Output2["Result"]:::blue
        Input2 --> F2 --> G2 --> Output2
    end

    Note1["compose:<br/>mathematical<br/>notation<br/>pipe: data flow<br/>intuition"]

    classDef blue fill:#0173B2,stroke:#000000,color:#FFFFFF,stroke-width:2px
    classDef orange fill:#DE8F05,stroke:#000000,color:#000000,stroke-width:2px
    classDef teal fill:#029E73,stroke:#000000,color:#000000,stroke-width:2px
    classDef default fill:#FFFFFF,stroke:#000000,color:#000000
```

## Currying and Partial Application

```typescript
// Curried function
function add(a: number): (b: number) => number {
  return (b: number) => a + b;
}

const add5 = add(5);
console.log(add5(10)); // 15

// Generic curry
function curry<A, B, C>(fn: (a: A, b: B) => C): (a: A) => (b: B) => C {
  return (a: A) => (b: B) => fn(a, b);
}

// Financial example
const calculateProfit = (costPrice: number, profitMargin: number): number => costPrice + profitMargin;

const curriedProfit = curry(calculateProfit);
const addMargin = curriedProfit(100000);
console.log(addMargin(15000)); // 115000
```

## Functors and Monads

```typescript
// Maybe monad
type Maybe<T> = { type: "Just"; value: T } | { type: "Nothing" };

function just<T>(value: T): Maybe<T> {
  return { type: "Just", value };
}

function nothing<T>(): Maybe<T> {
  return { type: "Nothing" };
}

function mapMaybe<T, U>(maybe: Maybe<T>, fn: (value: T) => U): Maybe<U> {
  if (maybe.type === "Just") {
    return just(fn(maybe.value));
  }
  return nothing();
}

// Either monad (from error-handling.md)
type Either<L, R> = { _tag: "Left"; left: L } | { _tag: "Right"; right: R };

function mapEither<L, R, S>(either: Either<L, R>, fn: (value: R) => S): Either<L, S> {
  if (either._tag === "Right") {
    return { _tag: "Right", right: fn(either.right) };
  }
  return either;
}
```

## Related Documentation

- **[TypeScript Best Practices](best-practices.md)** - Coding standards
- **[Functional Programming Principle](https://github.com/wahidyankf/ose-public/blob/aa28eb5284f5359b6a01de92947fadd1afc729ca/repo-governance/development/pattern/functional-programming.md)** - FP principles

---

**TypeScript Version**: 5.0+ (baseline), 5.4+ (milestone), 5.6+ (stable), 5.9.3+ (latest stable)
**Maintainers**: OSE Documentation Team
