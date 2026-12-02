import { buildProductDetailRows, mergeProductDetailsIntoRows } from './excelImportService';

test('builds wb_lv0007 detail rows from product import rows using SKU', () => {
  expect(buildProductDetailRows([
    {
      lv002: 'SP001',
      __excelRow: 8,
      detail_lv003: 'Topic',
      detail_lv004: '<p>Short info</p>',
      detail_lv098: 'Technical specs',
      detail_lv100: 'https://video.example/sp001',
    },
    { lv002: 'SP002' },
  ])).toEqual([
    {
      __excelRow: 8,
      productCode: 'SP001',
      lv003: 'Topic',
      lv004: '<p>Short info</p>',
      lv098: 'Technical specs',
      lv100: 'https://video.example/sp001',
    },
  ]);
});

test('merges wb_lv0007 details into exported product rows by internal product id', () => {
  const result = mergeProductDetailsIntoRows(
    [{ lv001: '705', lv002: 'SP001', lv005: 'Product 1' }],
    [{ lv002: '705', lv003: 'Topic', lv098: 'Technical specs' }],
  );

  expect(result[0]).toMatchObject({
    lv001: '705',
    lv002: 'SP001',
    detail_lv003: 'Topic',
    detail_lv098: 'Technical specs',
  });
  expect(result[0]).toHaveProperty('detail_lv100', '');
});
