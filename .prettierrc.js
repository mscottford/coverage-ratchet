const config = {
  trailingComma: 'es5',
  singleQuote: true,
  proseWrap: 'preserve',
  importOrder: ['<THIRD_PARTY_MODULES>', '^@jupiterone/(.*)$', '^~(.*)$', '^[./]'],
  importOrderSortSpecifiers: false,
  importOrderGroupNamespaceSpecifiers: true,
  plugins: ['@trivago/prettier-plugin-sort-imports'],
};

export default config;
