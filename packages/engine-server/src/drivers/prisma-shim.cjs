const { Prisma, PrismaClient } = require("./generated-prisma-client");

async function loadPrisma() {
  return {
    Prisma,
    PrismaClient,
  };
}

module.exports = {
  loadPrisma,
};
