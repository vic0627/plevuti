import { hello } from "../lib/hello.js";

const name = process.argv[2] ?? "world";
console.log(hello(name));
