// ruleid: js-new-function-nonliteral
const body = new Function(source);

// ruleid: js-new-function-nonliteral
const pair = new Function("a", source);

// ok: js-new-function-nonliteral
const literal = new Function("a", "return a");

// ok: js-new-function-nonliteral
const plain = () => 1;
