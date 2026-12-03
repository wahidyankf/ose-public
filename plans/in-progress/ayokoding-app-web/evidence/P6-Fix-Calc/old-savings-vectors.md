# Old savings vectors (D30)

The expected values for `PercentOfNet`, `AnnualGross`, and `TotalComp` come from running the old functions, not from
hand arithmetic. The command runs from the worktree root and loads the old TypeScript modules unchanged: `calc.ts`,
`role-lookup.ts`, and the `data/` modules, transpiled in memory with the repository's `typescript` package. The percent
function is private to the old savings tab, so its source (`shell/savings.tsx`, the `pct` function) is read and evaluated
as written. The old sources are not edited.

Command (exit code 0):

```bash
node plans/in-progress/ayokoding-app-web/evidence/P6-Fix-Calc/old-savings-vectors.mjs
```

The script is kept beside this file as `old-savings-vectors.mjs`. The raw output is in `old-savings-vectors.raw.txt`.

Coverage of the six required inputs: a negative part (`-1` over `40`, and `-30` over `1000`), a zero whole (`10` over `0`),
a negative whole (`-5` over `-100`, the em dash), and a half value (`1` over `40`, which is 2.5 percent and rounds to 3,
and `-1` over `40`, which is -2.5 and rounds to -2 under JavaScript's `Math.round`). The savings rows cover three gross
salaries, including a negative essential saving, so the percent of a negative part is recorded too.

Two checks follow from the output. The savings-tab total comp equals the annual gross plus the non-salary comp, and it
equals the old `totalCompAnnual` helper in every row.

## Output

## Old savings vectors (raw output)

## Percent of net (old pct)

| part | whole | old pct |
| ---- | ----- | ------- |
| 1    | 40    | "3%"    |
| -1   | 40    | "-2%"   |
| -30  | 1000  | "-3%"   |
| 10   | 0     | "—"     |
| -5   | -100  | "—"     |
| 50   | 200   | "25%"   |
| 2    | 3     | "67%"   |

## Annual gross (old grossMonthlyToAnnual)

| monthly | annual |
| ------- | ------ |
| 0       | 0      |
| 1       | 12     |
| 1234.5  | 14814  |
| 5000    | 60000  |
| -250    | -3000  |

## Savings, annual gross, and total comp (old savings tab computations, city at index 0 to 3)

| city         | gross  | net USD  | essential savings USD | essential savings pct | annual gross | non-salary USD | total comp USD | totalCompAnnual check |
| ------------ | ------ | -------- | --------------------- | --------------------- | ------------ | -------------- | -------------- | --------------------- |
| singapore    | 500    | 480      | -3173.6192            | "-661%"               | 6000         | 34848          | 40848          | 40848                 |
| bangkok      | 500    | 460      | -666.5156             | "-145%"               | 6000         | 1192.08        | 7192.08        | 7192.08               |
| jakarta      | 500    | 465      | -210.1358             | "-45%"                | 6000         | 996.102        | 6996.102       | 6996.102              |
| kuala-lumpur | 500    | 475      | -498.0702             | "-105%"               | 6000         | 3667.35        | 9667.35        | 9667.35               |
| singapore    | 3000   | 2880     | -773.6192             | "-27%"                | 36000        | 34848          | 70848          | 70848                 |
| bangkok      | 3000   | 2460     | 1333.4844             | "54%"                 | 36000        | 1192.08        | 37192.08       | 37192.08              |
| jakarta      | 3000   | 2490     | 1814.8642             | "73%"                 | 36000        | 996.102        | 36996.102      | 36996.102             |
| kuala-lumpur | 3000   | 2490     | 1516.9298             | "61%"                 | 36000        | 3667.35        | 39667.35       | 39667.35              |
| singapore    | 6500.5 | 5850.45  | 2196.8308             | "38%"                 | 78006        | 34848          | 112854         | 112854                |
| bangkok      | 6500.5 | 4485.345 | 3358.8294             | "75%"                 | 78006        | 1192.08        | 79198.08       | 79198.08              |
| jakarta      | 6500.5 | 4550.35  | 3875.2142             | "85%"                 | 78006        | 996.102        | 79002.102      | 79002.102             |
| kuala-lumpur | 6500.5 | 4615.355 | 3642.2848             | "79%"                 | 78006        | 3667.35        | 81673.35       | 81673.35              |

## Savings-tab vector strings (gross 5000, singapore row, old formatters)

| key                       | old display string    |
| ------------------------- | --------------------- |
| annual gross line         | 60,000 USD            |
| total comp cell           | SGD 122,479 / $94,848 |
| essential savings percent | (19%)                 |
| non-salary cell           | SGD 45,000 / $34,848  |

## Full-precision values for the Go vector table (String(value), JavaScript shortest round-trip)

- singapore gross 5000: annual 60000; nonSalaryUSD 34848; totalCompUSD 94848; net 4500; essentialSavingsUSD 846.3807999999999; essentialSavingsPct 19%
- bangkok gross 5000: annual 60000; nonSalaryUSD 1192.08; totalCompUSD 61192.08; net 4100; essentialSavingsUSD 2973.4844000000003; essentialSavingsPct 73%
