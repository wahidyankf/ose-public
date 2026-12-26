// ruleid: js-eval-nonliteral
eval(userInput);

// ok: js-eval-nonliteral
eval("1 + 1");

// ok: js-eval-nonliteral
JSON.parse(userInput);
