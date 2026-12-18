// Tipos dos CSS Modules para `tsconfig.types.json`, que gera as declarações lidas pelo design-sync.
// No app, quem declara isso é o `next-env.d.ts`, que não entra nessa compilação.
declare module "*.module.css" {
  const classes: { readonly [key: string]: string };
  export default classes;
}
