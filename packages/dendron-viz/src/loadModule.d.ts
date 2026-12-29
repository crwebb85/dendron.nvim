declare const loadModule: (id: string) => Promise<typeof import("d3")>;

export { loadModule };
export default loadModule;
