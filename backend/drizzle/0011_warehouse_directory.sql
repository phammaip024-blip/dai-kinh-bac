ALTER TABLE warehouses ADD COLUMN address TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE warehouses ADD COLUMN description TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE warehouses ADD COLUMN revision TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
UPDATE warehouses SET code='WH-MB', name='Kho Miền Bắc',
  address='Thửa đất số 559, Khu Công Nghiệp Tân Quang, Xã Như Quỳnh, Tỉnh Hưng Yên' WHERE code='KHO-BAC';
--> statement-breakpoint
UPDATE warehouses SET code='WH-MN', name='Kho Miền Nam',
  address='Số 106 Đường Chiêu Liêu, Khu phố Đông Chiêu, Phường Dĩ An, Thành phố Hồ Chí Minh' WHERE code='KHO-NAM';
