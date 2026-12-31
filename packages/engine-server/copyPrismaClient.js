import fs from "fs-extra";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function main() {
	const srcPath = path.join(__dirname, "src", "drivers", "generated-prisma-client");
	const libPath = path.join(__dirname, "lib", "drivers", "generated-prisma-client");
	fs.copySync(srcPath, libPath, { overwrite: true });

	const shimPathSrc = path.join(__dirname, "src", "drivers", "prisma-shim.cjs");
	const shimPathDst = path.join(__dirname, "lib", "drivers", "prisma-shim.cjs");
	fs.copySync(shimPathSrc, shimPathDst, { overwrite: true });

	console.log("done");
}

main();