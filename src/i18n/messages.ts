/**
 * The messages of the Admin API that hold a value or a rule, most precise first, and how to say them to a
 * person. The groups of the expression are the parameters of the text.
 */
const MESSAGES: [RegExp, string][] = [
  [
    /^The control plane answered with status (?<status>\d+)\.$/,
    "The control plane answered with status {status}.",
  ],
  [/^The workspace "(?<name>.*)" does not exist\.$/, "The workspace {name} does not exist."],
  [/^(?<kind>\w+) "(?<name>.*)" does not exist$/, "The {kind} {name} does not exist."],
  [
    /is not a valid name|does not match pattern '\^\[A-Za-z0-9\]\[A-Za-z0-9\._-\]/,
    "A name has letters, digits, dots, dashes and underscores, and starts with a letter or a digit.",
  ],
  [
    /^'(?<value>.*)' does not match pattern '.*\[a-z0-9\]\(\[a-z0-9-\]\*\[a-z0-9\]\)\?/,
    "{value} is not a host name. Write it in lower case, without http://, port or path.",
  ],
  [
    /^'(?<value>.*)' does not match pattern '\^https\?:/,
    "{value} is not a web address. It starts with http:// or https://.",
  ],
  [
    /^'(?<value>.*)' does not match pattern '\^\//,
    "{value} is not a path. It starts with / and has no space.",
  ],
  [/^'(?<value>.*)' does not match pattern '\^\[A-Z\][^[]+$/, "Write {value} in capital letters."],
  [/^'(?<value>.*)' does not match pattern /, "{value} does not have the expected format."],
  [/^'(?<value>.*)' is not valid cidr: /, "{value} is not an IP address, nor a range such as 10.0.0.0/8."],
  [/^unknown plugin "(?<name>.*)"$/, "The plugin {name} does not exist."],
  [
    /^the workspace "(?<name>.*)" may not use the plugin (?<plugin>\S+)$/,
    "The workspace {name} may not use the plugin {plugin}.",
  ],
  [/^(?<name>\S+) is already in the list$/, "{name} is there twice."],
  [
    /^must have between (?<least>\d+) and (?<most>\d+) characters$/,
    "Between {least} and {most} characters are needed.",
  ],
  [/^must have (?<count>\d+) characters at most/, "Characters allowed, at most: {count}."],
  [/^minProperties: /, "Fill in at least one of these fields."],
  [/^minItems: got \d+, want (?<count>\d+)$/, "Items needed, at least: {count}."],
  [/^maxItems: got \d+, want (?<count>\d+)$/, "Items allowed, at most: {count}."],
  [/^minLength: got \d+, want (?<count>\d+)$/, "Characters needed, at least: {count}."],
  [/^maxLength: got \d+, want (?<count>\d+)$/, "Characters allowed, at most: {count}."],
  [/^minimum: got .+, want (?<limit>.+)$/, "The minimum is {limit}."],
  [/^maximum: got .+, want (?<limit>.+)$/, "The maximum is {limit}."],
  [/^missing propert(y|ies) (?<names>.+)$/, "Missing: {names}."],
  [/^additional properties (?<names>.+) not allowed$/, "Unknown: {names}."],
  [/^value must be one of (?<values>.+)$/, "Choose one of {values}."],
  [/^got (?<got>\w+), want (?<want>.+)$/, "The type {want} is expected, not {got}."],
  [/^items at \d+ and \d+ are equal$/, "The same item is there twice."],
  [
    /^(?<other>\S+) already runs plugin (?<plugin>\S+) in the same scope$/,
    "{other} already runs the plugin {plugin} at the same place.",
  ],
  [
    /^the workspace "(?<name>.*)" may not serve (?<host>\S+), which is reserved$/,
    "The domain {host} is reserved: the workspace {name} may not serve it.",
  ],
  [
    /^the workspace "(?<name>.*)" may not serve (?<host>\S+)$/,
    "The workspace {name} may not serve the domain {host}.",
  ],
];

/** The texts that explain() may give, for the test of the translations. */
export const EXPLANATIONS = MESSAGES.map(([, text]) => text);

/** Finds the text to translate and its parameters, or keeps a message that is already clear. */
export function explain(message: string): [text: string, params?: Record<string, string>] {
  for (const [pattern, text] of MESSAGES) {
    const match = pattern.exec(message);
    if (match) return [text, match.groups];
  }
  return [message];
}
