import vm from "node:vm";

// ruleid: js-vm-nonliteral
vm.runInNewContext(code, sandbox);

// ruleid: js-vm-nonliteral
vm.runInThisContext(code);

// ok: js-vm-nonliteral
vm.runInNewContext("1 + 1", sandbox);

// ok: js-vm-nonliteral
JSON.stringify(sandbox);
