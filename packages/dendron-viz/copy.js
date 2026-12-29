import fs from "fs";
import path from "path";

const modulePath = path.join("src", "loadModule.js");
fs.copyFile(modulePath, path.join("lib", "loadModule.js"), (error) => {
	if (error) {
		throw error
	}
})
