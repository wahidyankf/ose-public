# Page-class matrix

Each class is assigned by URL shape to the inventory of the old app (`www-url-inventory.json`). The first
class whose rule matches an inventory URL owns it. A class with no URL in a locale does not exist there.

| Class                       | Inventory URLs |
| --------------------------- | -------------: |
| landing                     |              2 |
| browse                      |              2 |
| tools index                 |              2 |
| AI benchmark                |              2 |
| calculator                  |              2 |
| calculator savings tab      |              0 |
| calculator minimum-role tab |              0 |
| calculator filters          |              0 |
| Learn home                  |              1 |
| course catalog              |              1 |
| course landing              |            182 |
| paths hub                   |              1 |
| path category               |              2 |
| arc landing                 |              3 |
| path landing                |              8 |
| section index               |            516 |
| lesson                      |           1272 |
| legacy page                 |           1150 |
| search page                 |              0 |
| plain content page          |            141 |
| not found                   |              0 |
| locale menu open            |              0 |
| mobile sheet open           |              0 |
| search dialog open          |              0 |
| search dialog results       |              0 |
| search dialog empty         |              0 |
| error page                  |              0 |

Unassigned inventory URLs (excluding non-page documents): 0

State classes (`locale menu open`, `mobile sheet open`, the three search dialog states) and the
`error page` carry no inventory URLs: they open a state on a fixed route. The error page runs only
in the error mode; every other class runs only outside it (`sampledInMode`). Added 2026-12-07 for the
P6-Fix-Misc RED box; the classes already ran in the harness before this listing.

## Samples

| Class                       | Locale | Route                                                          |
| --------------------------- | ------ | -------------------------------------------------------------- |
| landing                     | en     | /en                                                            |
| landing                     | id     | /id                                                            |
| browse                      | en     | /en/browse                                                     |
| browse                      | id     | /id/browse                                                     |
| tools index                 | en     | /en/tools                                                      |
| tools index                 | id     | /id/tools                                                      |
| AI benchmark                | en     | /en/tools/ai-benchmark                                         |
| AI benchmark                | id     | /id/tools/ai-benchmark                                         |
| calculator                  | en     | /en/tools/cost-of-living-calculator                            |
| calculator                  | id     | /id/tools/cost-of-living-calculator                            |
| calculator savings tab      | en     | /en/tools/cost-of-living-calculator?tab=savings&gross=3000     |
| calculator savings tab      | id     | /id/tools/cost-of-living-calculator?tab=savings&gross=3000     |
| calculator minimum-role tab | en     | /en/tools/cost-of-living-calculator?tab=min-role&target=3000   |
| calculator minimum-role tab | id     | /id/tools/cost-of-living-calculator?tab=min-role&target=3000   |
| calculator filters          | en     | /en/tools/cost-of-living-calculator?region=asean&country=sg    |
| calculator filters          | id     | /id/tools/cost-of-living-calculator?region=asean&country=sg    |
| Learn home                  | en     | /en/learn                                                      |
| course catalog              | en     | /en/learn/courses                                              |
| course landing              | en     | /en/learn/courses/accounting-foundations                       |
| paths hub                   | en     | /en/learn/paths                                                |
| path category               | en     | /en/learn/paths/careers                                        |
| arc landing                 | en     | /en/learn/paths/careers/fundamentally-strong                   |
| path landing                | en     | /en/learn/paths/careers/fundamentally-strong/software-engineer |
| section index               | en     | /en/learn/courses/accounting-foundations/drilling              |
| lesson                      | en     | /en/learn/courses/accounting-foundations/drilling/overview     |
| legacy page                 | en     | /en/learn/legacy                                               |
| plain content page          | en     | /en/about-ayokoding                                            |
| plain content page          | id     | /id/belajar                                                    |
| not found                   | en     | /en/learn/courses/not-a-real-parity-page                       |
| not found                   | id     | /id/learn/courses/not-a-real-parity-page                       |
| locale menu open            | en     | /en                                                            |
| locale menu open            | id     | /id                                                            |
| mobile sheet open           | en     | /en                                                            |
| mobile sheet open           | id     | /id                                                            |
| search dialog open          | en     | /en                                                            |
| search dialog open          | id     | /id                                                            |
| search dialog results       | en     | /en                                                            |
| search dialog results       | id     | /id                                                            |
| search dialog empty         | en     | /en                                                            |
| search dialog empty         | id     | /id                                                            |
| error page                  | en     | /en/learn/courses                                              |
| error page                  | id     | /id/learn/courses                                              |
