const fs = require("fs");
const path = require("path");
const os = require("os");
const https = require("https");
const AdmZip = require("./adm-zip.cjs");

const DENDRON_SYSTEM_ROOT = path.join(os.homedir(), ".dendron");

async function downloadPrisma() {
  return new Promise((resolve, reject) => {
    const url =
      "https://d2q204iup008xl.cloudfront.net/publish/generated-prisma-client.zip";
    const tmpPath = path.join(DENDRON_SYSTEM_ROOT, "tmp_client");
    if (fs.existsSync(tmpPath)) {
      fs.unlinkSync(tmpPath);
    }
    const file = fs.createWriteStream(tmpPath);
    https.get(url, (response) => {
      response.pipe(file);

      file.on("finish", () => {
        file.close();
        resolve({ prismaDownloadPath: tmpPath });
      });
      file.on("error", (err) => {
        reject(err);
      });
    });
  });
}

async function loadPrisma() {
  const prismaPath = path.join(DENDRON_SYSTEM_ROOT, "generated-prisma-client");
  if (fs.existsSync(prismaPath)) {
    const { Prisma, PrismaClient } = require(prismaPath);
    return {
      Prisma,
      PrismaClient,
    };
  }

  const { prismaDownloadPath } = await downloadPrisma();
  const zip = new AdmZip(prismaDownloadPath);
  zip.extractAllTo(prismaPath, true);
  const { Prisma, PrismaClient } = require(prismaPath);
  return {
    Prisma,
    PrismaClient,
  };
}

module.exports = {
  loadPrisma,
};
