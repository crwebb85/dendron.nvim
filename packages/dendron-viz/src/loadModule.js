const loadModule = (id) => import(/*webpackIgnore: true*/ id);
export { loadModule };
export default loadModule;
