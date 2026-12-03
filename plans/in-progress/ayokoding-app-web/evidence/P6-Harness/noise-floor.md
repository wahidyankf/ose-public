# Design-parity noise floor

Each sample captured the old site twice at one width and theme. `maxDelta` is the largest per-channel difference
between the two captures of that page. The floor is the largest `maxDelta` over every sample whose two captures have
the same height. Samples whose heights differ are listed as not measured: 0 of 144.

Largest per-channel difference observed (noise floor): 1

| Class              | Locale | Route                                                          | Width | Theme | Heights | Ratio at tolerance 0 | Max per-channel delta |
| ------------------ | ------ | -------------------------------------------------------------- | ----: | ----- | ------- | -------------------: | --------------------: |
| landing            | en     | /en                                                            |   375 | light | same    |             0.000000 |                     0 |
| landing            | en     | /en                                                            |   375 | dark  | same    |             0.000000 |                     0 |
| landing            | en     | /en                                                            |   768 | light | same    |             0.000000 |                     0 |
| landing            | en     | /en                                                            |   768 | dark  | same    |             0.000000 |                     0 |
| landing            | en     | /en                                                            |  1280 | light | same    |             0.000000 |                     0 |
| landing            | en     | /en                                                            |  1280 | dark  | same    |             0.000000 |                     0 |
| landing            | id     | /id                                                            |   375 | light | same    |             0.000000 |                     0 |
| landing            | id     | /id                                                            |   375 | dark  | same    |             0.000000 |                     0 |
| landing            | id     | /id                                                            |   768 | light | same    |             0.000000 |                     0 |
| landing            | id     | /id                                                            |   768 | dark  | same    |             0.000000 |                     0 |
| landing            | id     | /id                                                            |  1280 | light | same    |             0.000000 |                     0 |
| landing            | id     | /id                                                            |  1280 | dark  | same    |             0.000000 |                     0 |
| browse             | en     | /en/browse                                                     |   375 | light | same    |             0.000000 |                     0 |
| browse             | en     | /en/browse                                                     |   375 | dark  | same    |             0.000000 |                     0 |
| browse             | en     | /en/browse                                                     |   768 | light | same    |             0.000000 |                     0 |
| browse             | en     | /en/browse                                                     |   768 | dark  | same    |             0.000000 |                     0 |
| browse             | en     | /en/browse                                                     |  1280 | light | same    |             0.000000 |                     0 |
| browse             | en     | /en/browse                                                     |  1280 | dark  | same    |             0.000000 |                     0 |
| browse             | id     | /id/browse                                                     |   375 | light | same    |             0.000000 |                     0 |
| browse             | id     | /id/browse                                                     |   375 | dark  | same    |             0.000000 |                     0 |
| browse             | id     | /id/browse                                                     |   768 | light | same    |             0.000000 |                     0 |
| browse             | id     | /id/browse                                                     |   768 | dark  | same    |             0.000000 |                     0 |
| browse             | id     | /id/browse                                                     |  1280 | light | same    |             0.000000 |                     0 |
| browse             | id     | /id/browse                                                     |  1280 | dark  | same    |             0.000000 |                     0 |
| tools index        | en     | /en/tools                                                      |   375 | light | same    |             0.000000 |                     0 |
| tools index        | en     | /en/tools                                                      |   375 | dark  | same    |             0.000000 |                     0 |
| tools index        | en     | /en/tools                                                      |   768 | light | same    |             0.000000 |                     0 |
| tools index        | en     | /en/tools                                                      |   768 | dark  | same    |             0.000000 |                     0 |
| tools index        | en     | /en/tools                                                      |  1280 | light | same    |             0.000000 |                     0 |
| tools index        | en     | /en/tools                                                      |  1280 | dark  | same    |             0.000000 |                     0 |
| tools index        | id     | /id/tools                                                      |   375 | light | same    |             0.000000 |                     0 |
| tools index        | id     | /id/tools                                                      |   375 | dark  | same    |             0.000000 |                     0 |
| tools index        | id     | /id/tools                                                      |   768 | light | same    |             0.000000 |                     0 |
| tools index        | id     | /id/tools                                                      |   768 | dark  | same    |             0.000018 |                     1 |
| tools index        | id     | /id/tools                                                      |  1280 | light | same    |             0.000000 |                     0 |
| tools index        | id     | /id/tools                                                      |  1280 | dark  | same    |             0.000000 |                     0 |
| AI benchmark       | en     | /en/tools/ai-benchmark                                         |   375 | light | same    |             0.000000 |                     0 |
| AI benchmark       | en     | /en/tools/ai-benchmark                                         |   375 | dark  | same    |             0.000000 |                     0 |
| AI benchmark       | en     | /en/tools/ai-benchmark                                         |   768 | light | same    |             0.000000 |                     0 |
| AI benchmark       | en     | /en/tools/ai-benchmark                                         |   768 | dark  | same    |             0.000000 |                     0 |
| AI benchmark       | en     | /en/tools/ai-benchmark                                         |  1280 | light | same    |             0.000000 |                     0 |
| AI benchmark       | en     | /en/tools/ai-benchmark                                         |  1280 | dark  | same    |             0.000000 |                     0 |
| AI benchmark       | id     | /id/tools/ai-benchmark                                         |   375 | light | same    |             0.000000 |                     0 |
| AI benchmark       | id     | /id/tools/ai-benchmark                                         |   375 | dark  | same    |             0.000000 |                     0 |
| AI benchmark       | id     | /id/tools/ai-benchmark                                         |   768 | light | same    |             0.000000 |                     0 |
| AI benchmark       | id     | /id/tools/ai-benchmark                                         |   768 | dark  | same    |             0.000000 |                     0 |
| AI benchmark       | id     | /id/tools/ai-benchmark                                         |  1280 | light | same    |             0.000000 |                     0 |
| AI benchmark       | id     | /id/tools/ai-benchmark                                         |  1280 | dark  | same    |             0.000000 |                     0 |
| calculator         | en     | /en/tools/cost-of-living-calculator                            |   375 | light | same    |             0.000000 |                     0 |
| calculator         | en     | /en/tools/cost-of-living-calculator                            |   375 | dark  | same    |             0.000000 |                     0 |
| calculator         | en     | /en/tools/cost-of-living-calculator                            |   768 | light | same    |             0.000000 |                     0 |
| calculator         | en     | /en/tools/cost-of-living-calculator                            |   768 | dark  | same    |             0.000000 |                     0 |
| calculator         | en     | /en/tools/cost-of-living-calculator                            |  1280 | light | same    |             0.000000 |                     0 |
| calculator         | en     | /en/tools/cost-of-living-calculator                            |  1280 | dark  | same    |             0.000000 |                     0 |
| calculator         | id     | /id/tools/cost-of-living-calculator                            |   375 | light | same    |             0.000000 |                     0 |
| calculator         | id     | /id/tools/cost-of-living-calculator                            |   375 | dark  | same    |             0.000000 |                     0 |
| calculator         | id     | /id/tools/cost-of-living-calculator                            |   768 | light | same    |             0.000000 |                     0 |
| calculator         | id     | /id/tools/cost-of-living-calculator                            |   768 | dark  | same    |             0.000000 |                     0 |
| calculator         | id     | /id/tools/cost-of-living-calculator                            |  1280 | light | same    |             0.000000 |                     0 |
| calculator         | id     | /id/tools/cost-of-living-calculator                            |  1280 | dark  | same    |             0.000000 |                     0 |
| Learn home         | en     | /en/learn                                                      |   375 | light | same    |             0.000000 |                     0 |
| Learn home         | en     | /en/learn                                                      |   375 | dark  | same    |             0.000000 |                     0 |
| Learn home         | en     | /en/learn                                                      |   768 | light | same    |             0.000000 |                     0 |
| Learn home         | en     | /en/learn                                                      |   768 | dark  | same    |             0.000000 |                     0 |
| Learn home         | en     | /en/learn                                                      |  1280 | light | same    |             0.000000 |                     0 |
| Learn home         | en     | /en/learn                                                      |  1280 | dark  | same    |             0.000000 |                     0 |
| course catalog     | en     | /en/learn/courses                                              |   375 | light | same    |             0.000000 |                     0 |
| course catalog     | en     | /en/learn/courses                                              |   375 | dark  | same    |             0.000000 |                     0 |
| course catalog     | en     | /en/learn/courses                                              |   768 | light | same    |             0.000000 |                     0 |
| course catalog     | en     | /en/learn/courses                                              |   768 | dark  | same    |             0.000000 |                     0 |
| course catalog     | en     | /en/learn/courses                                              |  1280 | light | same    |             0.000000 |                     0 |
| course catalog     | en     | /en/learn/courses                                              |  1280 | dark  | same    |             0.000000 |                     0 |
| course landing     | en     | /en/learn/courses/accounting-foundations                       |   375 | light | same    |             0.000000 |                     0 |
| course landing     | en     | /en/learn/courses/accounting-foundations                       |   375 | dark  | same    |             0.000000 |                     0 |
| course landing     | en     | /en/learn/courses/accounting-foundations                       |   768 | light | same    |             0.000000 |                     0 |
| course landing     | en     | /en/learn/courses/accounting-foundations                       |   768 | dark  | same    |             0.000000 |                     0 |
| course landing     | en     | /en/learn/courses/accounting-foundations                       |  1280 | light | same    |             0.000000 |                     0 |
| course landing     | en     | /en/learn/courses/accounting-foundations                       |  1280 | dark  | same    |             0.000000 |                     0 |
| paths hub          | en     | /en/learn/paths                                                |   375 | light | same    |             0.000000 |                     0 |
| paths hub          | en     | /en/learn/paths                                                |   375 | dark  | same    |             0.000000 |                     0 |
| paths hub          | en     | /en/learn/paths                                                |   768 | light | same    |             0.000000 |                     0 |
| paths hub          | en     | /en/learn/paths                                                |   768 | dark  | same    |             0.000000 |                     0 |
| paths hub          | en     | /en/learn/paths                                                |  1280 | light | same    |             0.000000 |                     0 |
| paths hub          | en     | /en/learn/paths                                                |  1280 | dark  | same    |             0.000000 |                     0 |
| path category      | en     | /en/learn/paths/careers                                        |   375 | light | same    |             0.000000 |                     0 |
| path category      | en     | /en/learn/paths/careers                                        |   375 | dark  | same    |             0.000000 |                     0 |
| path category      | en     | /en/learn/paths/careers                                        |   768 | light | same    |             0.000000 |                     0 |
| path category      | en     | /en/learn/paths/careers                                        |   768 | dark  | same    |             0.000000 |                     0 |
| path category      | en     | /en/learn/paths/careers                                        |  1280 | light | same    |             0.000000 |                     0 |
| path category      | en     | /en/learn/paths/careers                                        |  1280 | dark  | same    |             0.000000 |                     0 |
| arc landing        | en     | /en/learn/paths/careers/fundamentally-strong                   |   375 | light | same    |             0.000000 |                     0 |
| arc landing        | en     | /en/learn/paths/careers/fundamentally-strong                   |   375 | dark  | same    |             0.000000 |                     0 |
| arc landing        | en     | /en/learn/paths/careers/fundamentally-strong                   |   768 | light | same    |             0.000000 |                     0 |
| arc landing        | en     | /en/learn/paths/careers/fundamentally-strong                   |   768 | dark  | same    |             0.000000 |                     0 |
| arc landing        | en     | /en/learn/paths/careers/fundamentally-strong                   |  1280 | light | same    |             0.000000 |                     0 |
| arc landing        | en     | /en/learn/paths/careers/fundamentally-strong                   |  1280 | dark  | same    |             0.000000 |                     0 |
| path landing       | en     | /en/learn/paths/careers/fundamentally-strong/software-engineer |   375 | light | same    |             0.000000 |                     0 |
| path landing       | en     | /en/learn/paths/careers/fundamentally-strong/software-engineer |   375 | dark  | same    |             0.000000 |                     0 |
| path landing       | en     | /en/learn/paths/careers/fundamentally-strong/software-engineer |   768 | light | same    |             0.000000 |                     0 |
| path landing       | en     | /en/learn/paths/careers/fundamentally-strong/software-engineer |   768 | dark  | same    |             0.000000 |                     0 |
| path landing       | en     | /en/learn/paths/careers/fundamentally-strong/software-engineer |  1280 | light | same    |             0.000000 |                     0 |
| path landing       | en     | /en/learn/paths/careers/fundamentally-strong/software-engineer |  1280 | dark  | same    |             0.000000 |                     0 |
| section index      | en     | /en/learn/courses/accounting-foundations/drilling              |   375 | light | same    |             0.000000 |                     0 |
| section index      | en     | /en/learn/courses/accounting-foundations/drilling              |   375 | dark  | same    |             0.000000 |                     0 |
| section index      | en     | /en/learn/courses/accounting-foundations/drilling              |   768 | light | same    |             0.000000 |                     0 |
| section index      | en     | /en/learn/courses/accounting-foundations/drilling              |   768 | dark  | same    |             0.000000 |                     0 |
| section index      | en     | /en/learn/courses/accounting-foundations/drilling              |  1280 | light | same    |             0.000000 |                     0 |
| section index      | en     | /en/learn/courses/accounting-foundations/drilling              |  1280 | dark  | same    |             0.000000 |                     0 |
| lesson             | en     | /en/learn/courses/accounting-foundations/drilling/overview     |   375 | light | same    |             0.000000 |                     0 |
| lesson             | en     | /en/learn/courses/accounting-foundations/drilling/overview     |   375 | dark  | same    |             0.000000 |                     0 |
| lesson             | en     | /en/learn/courses/accounting-foundations/drilling/overview     |   768 | light | same    |             0.000000 |                     0 |
| lesson             | en     | /en/learn/courses/accounting-foundations/drilling/overview     |   768 | dark  | same    |             0.000000 |                     0 |
| lesson             | en     | /en/learn/courses/accounting-foundations/drilling/overview     |  1280 | light | same    |             0.000000 |                     0 |
| lesson             | en     | /en/learn/courses/accounting-foundations/drilling/overview     |  1280 | dark  | same    |             0.000000 |                     0 |
| legacy page        | en     | /en/learn/legacy                                               |   375 | light | same    |             0.000000 |                     0 |
| legacy page        | en     | /en/learn/legacy                                               |   375 | dark  | same    |             0.000000 |                     0 |
| legacy page        | en     | /en/learn/legacy                                               |   768 | light | same    |             0.000000 |                     0 |
| legacy page        | en     | /en/learn/legacy                                               |   768 | dark  | same    |             0.000000 |                     0 |
| legacy page        | en     | /en/learn/legacy                                               |  1280 | light | same    |             0.000000 |                     0 |
| legacy page        | en     | /en/learn/legacy                                               |  1280 | dark  | same    |             0.000000 |                     0 |
| plain content page | en     | /en/about-ayokoding                                            |   375 | light | same    |             0.000000 |                     0 |
| plain content page | en     | /en/about-ayokoding                                            |   375 | dark  | same    |             0.000000 |                     0 |
| plain content page | en     | /en/about-ayokoding                                            |   768 | light | same    |             0.000000 |                     0 |
| plain content page | en     | /en/about-ayokoding                                            |   768 | dark  | same    |             0.000000 |                     0 |
| plain content page | en     | /en/about-ayokoding                                            |  1280 | light | same    |             0.000000 |                     0 |
| plain content page | en     | /en/about-ayokoding                                            |  1280 | dark  | same    |             0.000000 |                     0 |
| plain content page | id     | /id/belajar                                                    |   375 | light | same    |             0.000000 |                     0 |
| plain content page | id     | /id/belajar                                                    |   375 | dark  | same    |             0.000000 |                     0 |
| plain content page | id     | /id/belajar                                                    |   768 | light | same    |             0.000000 |                     0 |
| plain content page | id     | /id/belajar                                                    |   768 | dark  | same    |             0.000000 |                     0 |
| plain content page | id     | /id/belajar                                                    |  1280 | light | same    |             0.000000 |                     0 |
| plain content page | id     | /id/belajar                                                    |  1280 | dark  | same    |             0.000000 |                     0 |
| not found          | en     | /en/learn/courses/not-a-real-parity-page                       |   375 | light | same    |             0.000000 |                     0 |
| not found          | en     | /en/learn/courses/not-a-real-parity-page                       |   375 | dark  | same    |             0.000000 |                     0 |
| not found          | en     | /en/learn/courses/not-a-real-parity-page                       |   768 | light | same    |             0.000000 |                     0 |
| not found          | en     | /en/learn/courses/not-a-real-parity-page                       |   768 | dark  | same    |             0.000000 |                     0 |
| not found          | en     | /en/learn/courses/not-a-real-parity-page                       |  1280 | light | same    |             0.000000 |                     0 |
| not found          | en     | /en/learn/courses/not-a-real-parity-page                       |  1280 | dark  | same    |             0.000000 |                     0 |
| not found          | id     | /id/learn/courses/not-a-real-parity-page                       |   375 | light | same    |             0.000000 |                     0 |
| not found          | id     | /id/learn/courses/not-a-real-parity-page                       |   375 | dark  | same    |             0.000000 |                     0 |
| not found          | id     | /id/learn/courses/not-a-real-parity-page                       |   768 | light | same    |             0.000000 |                     0 |
| not found          | id     | /id/learn/courses/not-a-real-parity-page                       |   768 | dark  | same    |             0.000000 |                     0 |
| not found          | id     | /id/learn/courses/not-a-real-parity-page                       |  1280 | light | same    |             0.000000 |                     0 |
| not found          | id     | /id/learn/courses/not-a-real-parity-page                       |  1280 | dark  | same    |             0.000000 |                     0 |
