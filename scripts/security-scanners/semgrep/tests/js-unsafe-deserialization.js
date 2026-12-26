import serialize from "node-serialize";
import yaml from "js-yaml";

// ruleid: js-unsafe-deserialization
const payload = serialize.unserialize(body);

// ruleid: js-unsafe-deserialization
const doc = yaml.load(text, { schema: yaml.DEFAULT_FULL_SCHEMA });

// ok: js-unsafe-deserialization
const data = yaml.load(text, { schema: yaml.JSON_SCHEMA });

// ok: js-unsafe-deserialization
const parsed = JSON.parse(body);
