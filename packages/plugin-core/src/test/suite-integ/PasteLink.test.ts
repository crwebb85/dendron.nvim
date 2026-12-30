import { ENGINE_HOOKS } from "@dendronhq/engine-test-utils";
import sinon from "sinon";
import { PasteLinkCommand } from "../../commands/PasteLink.js";
import { ExtensionProvider } from "../../ExtensionProvider.js";
import * as utils from "../../utils.js";
import { WSUtils } from "../../WSUtils.js";
import { expect } from "../testUtilsv2.js";
import { describeMultiWS, setupBeforeAfter } from "../testUtilsV3.js";
import type { OpenGraphMetadataResult } from "../../utils.js";

// Avoid https://minaluke.medium.com/how-to-stub-spy-a-default-exported-function-a2dc1b580a6b
// function fakeDefaultExport(moduleRelativePath: string, stubs: any) {
//   if (require.cache[require.resolve(moduleRelativePath)]) {
//     delete require.cache[require.resolve(moduleRelativePath)];
//   }
//   Object.keys(stubs).forEach(dependencyRelativePath => {
//     require.cache[require.resolve(dependencyRelativePath)] = {
//       exports: stubs[dependencyRelativePath],
//     } as any;
//   });
//   return require(moduleRelativePath);
// };

const DEFAULT_OPENGRAPH_RESPONSE_SUCCESS = {
  error: false,
  result: { ogTitle: "Dendron Home" },
} satisfies OpenGraphMetadataResult;
const DEFAULT_OPENGRAPH_RESPONSE_FAIL = {
  error: true,
} satisfies OpenGraphMetadataResult;

const OPENGRAPH_RESPONSE_SUCCESS_NOTTRIMMED = {
  error: false,
  result: { ogTitle: "\n \t Dendron Home \n \t " },
} satisfies OpenGraphMetadataResult;

// TODO: issues with stubbing proprty using sinon
suite("pasteLink", function () {
  const ctx = setupBeforeAfter(this);

  test("parses supported metadata attributes", () => {
    expect(
      utils.parseOpenGraphMetadata(`
        <meta property="og:title" content="Dendron &amp; Home">
        <meta name="twitter:title" content="Twitter title">
        <meta name="dcterms.title" content="DC title">
      `),
    ).toEqual({
      ogTitle: "Dendron & Home",
      twitterTitle: "Twitter title",
      dcTitle: "DC title",
    });
  });

  describeMultiWS(
    "WHEN pasting regular link",
    {
      preSetupHook: ENGINE_HOOKS.setupBasic,
      ctx,
    },
    () => {
      test("THEN gets link with metadata", async () => {
        // You can access the workspace inside the test like this:
        const { engine } = ExtensionProvider.getDWorkspace();
        const note = (await engine.getNoteMeta("foo")).data!;
        await WSUtils.openNote(note);
        utils.clipboard.writeText("https://dendron.so");
        sinon
          .stub(utils, "getOpenGraphMetadata")
          .returns(Promise.resolve(DEFAULT_OPENGRAPH_RESPONSE_SUCCESS));

        const formattedLink = await new PasteLinkCommand().run();
        expect(formattedLink).toEqual(`[Dendron Home](https://dendron.so)`);
      });
    },
  );

  describeMultiWS(
    "WHEN pasting link without trimmed title",
    {
      preSetupHook: ENGINE_HOOKS.setupBasic,
      ctx,
    },
    () => {
      test("THEN trims link title", async () => {
        // You can access the workspace inside the test like this:
        const { engine } = ExtensionProvider.getDWorkspace();
        const note = (await engine.getNoteMeta("foo")).data!;
        await WSUtils.openNote(note);
        utils.clipboard.writeText("https://dendron.so");
        sinon
          .stub(utils, "getOpenGraphMetadata")
          .returns(Promise.resolve(OPENGRAPH_RESPONSE_SUCCESS_NOTTRIMMED));

        const formattedLink = await new PasteLinkCommand().run();
        expect(formattedLink).toEqual(`[Dendron Home](https://dendron.so)`);
      });
    },
  );

  describeMultiWS(
    "WHEN pasting link without connection",
    {
      preSetupHook: ENGINE_HOOKS.setupBasic,
      ctx,
    },
    () => {
      test("THEN gets raw link", async () => {
        // You can access the workspace inside the test like this:
        const { engine } = ExtensionProvider.getDWorkspace();
        const note = (await engine.getNoteMeta("foo")).data!;
        await WSUtils.openNote(note);
        utils.clipboard.writeText("https://dendron.so");
        sinon
          .stub(utils, "getOpenGraphMetadata")
          .returns(Promise.resolve(DEFAULT_OPENGRAPH_RESPONSE_FAIL));
        const formattedLink = await new PasteLinkCommand().run();
        expect(formattedLink).toEqual(`<https://dendron.so>`);
      });
    },
  );
});
