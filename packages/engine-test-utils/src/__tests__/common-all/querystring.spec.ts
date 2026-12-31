import { stringifyQuery } from "@dendronhq/common-all";

describe("stringifyQuery", () => {
  test("encodes values with URLSearchParams semantics", () => {
    expect(
      stringifyQuery({
        search: "hello world",
        redirect: "/docs?a=1&b=2",
      }),
    ).toBe("search=hello+world&redirect=%2Fdocs%3Fa%3D1%26b%3D2");
  });

  test("repeats array values and preserves empty values", () => {
    expect(
      stringifyQuery({
        tag: ["one", "two"],
        empty: null,
        missing: undefined,
      }),
    ).toBe("tag=one&tag=two&empty=&missing=");
  });
});
