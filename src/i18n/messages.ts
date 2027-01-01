/**
 * The messages of the Admin API that hold a value or a rule, most precise first, and how to say them to a
 * person. The groups of the expression are the parameters of the text.
 */
const MESSAGES: [RegExp, string][] = [
  [
    /^The control plane answered with status (?<status>\d+)\.$/,
    "The control plane answered with status {status}.",
  ],
  [
    /^The control plane cannot sign the certificate of a gateway: /,
    "This control plane does not hold the key that signs the certificates: use soaigctl certs.",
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
  [/^(\S+ \S+: )?it is withdrawn: (?<reason>.+)$/, "This version is withdrawn: {reason}"],
  [
    /unsupported version of Soaig: it works with (?<range>.+), not (?<version>\S+)$/,
    "This version works with Soaig {range}, and the control plane runs Soaig {version}.",
  ],
  [
    /^the package must hold one folder|^the package has a file out of the folder/,
    "The archive must hold one folder, with the name of the plugin.",
  ],
  [
    /^the package cannot be read, or is larger than (?<size>\d+ MiB)/,
    "This file is not a .tar.gz archive, or it is larger than {size}.",
  ],
  [/^the package has no (?<file>\S+)$/, "The folder of the plugin has no {file}."],
  [
    /^the package holds (?<found>\S+) \S+ instead of (?<folder>\S+)/,
    "The folder holds {found}, and is named {folder}. Give it the name of the plugin.",
  ],
  [
    /^plugin\.yaml: issues must be an address that starts with https:/,
    "In plugin.yaml, issues must be an address that starts with https://.",
  ],
  [/^logo\.svg is larger than (?<size>\d+ KiB)$/, "The file logo.svg is larger than {size}."],
  [/^logo\.svg is not an SVG image/, "The file logo.svg is not an SVG image, or lacks its xmlns attribute."],
  [
    /^the versions of Soaig that it supports are not given$/,
    "The versions of Soaig that it supports are missing: add the field soaig to plugin.yaml.",
  ],
  [/^must be in one of these domains: (?<domains>.+)$/, "Choose an address in {domains}."],
  [/^(?<name>\S+) is already in the list$/, "{name} is there twice."],
  [
    /^must have between (?<least>\d+) and (?<most>\d+) characters$/,
    "Between {least} and {most} characters are needed.",
  ],
  [/^must have (?<count>\d+) characters at most/, "Characters allowed, at most: {count}."],
  [/^must go up to the root: "(?<name>.*)" is missing$/, "must go up to the root: {name} is missing"],
  [
    /^in the workspace "(?<workspace>.*)", holds an authority of Soaig that was replaced or deleted/,
    "In the workspace {workspace}, holds an authority of Soaig that was replaced or deleted: read the current one again",
  ],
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

  // Why a domain has no automatic certificate.
  [/^The DNS does not know (?<host>\S+)\.$/, "The DNS does not know {host}."],
  [
    /^(?<host>\S+) does not lead to a gateway .* It answered (?<status>\d+)\.$/,
    "{host} does not lead to a gateway that serves this workspace in HTTPS, on the port 80. It answered {status}.",
  ],
  [/^The authority refused: (?<reason>[\s\S]+)$/, "The authority refused: {reason}"],

  // What soaig-mapper says of a filter of jq, and of the document that it reads.
  [
    /^'[\s\S]*' is not valid jq: line (?<line>\d+), column (?<column>\d+): /,
    "The filter has a mistake at line {line}, column {column}.",
  ],
  [/^expected closing brace, /, "A closing brace is missing: }"],
  [/^expected closing bracket, /, "A closing bracket is missing: ]"],
  [/^expected closing parenthesis, /, "A closing parenthesis is missing: )"],
  [/^expected closing quote, /, 'A closing quote is missing: "'],
  [/^expected .+, found the end$/, "The filter is not complete."],
  [/^expected .+, found "(?<found>.*)"$/, "{found} is not expected here."],
  [/^unknown filter (?<name>.+)$/, "The function {name} does not exist."],
  [/^unknown variable (?<name>.+)$/, "The variable {name} does not exist."],
  [/^files cannot be read$/, "A filter cannot read files."],
  [/^the filter gives no result$/, "The filter gives no result."],
  [
    /^the filter gives several results/,
    "The filter gives several results: put it between [ and ] to make a list.",
  ],
  [/^the filter takes too long or too much memory$/, "The filter takes too long, or too much memory."],
  [/^the result holds bytes/, "The result holds bytes, which JSON does not have."],
  [/^the result has a key that is not a text$/, "The result has a key that is not a text."],
  [/^cannot index (?<value>.+) with (?<key>.+)$/, "{key} cannot be read in {value}."],
  [/^cannot calculate (?<operation>.+)$/, "This cannot be calculated: {operation}."],
  [/^cannot use (?<value>.+) as (?<type>.+)$/, "{value} is not of the type {type}."],
  [/ at line (?<line>\d+) column (?<column>\d+)$/, "line {line}, column {column}"],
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
