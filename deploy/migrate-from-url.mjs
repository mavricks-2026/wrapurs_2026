import { promises as fs } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

const sourceUrl = process.env.SOURCE_DATABASE_URL?.trim();
if (!sourceUrl) {
  console.error("Missing SOURCE_DATABASE_URL environment variable.");
  process.exit(1);
}

const uploadDir = process.env.UPLOAD_DIR?.trim() || "/var/www/wrapurs-uploads";

const source = new PrismaClient({ datasources: { db: { url: sourceUrl } } });
const target = new PrismaClient();

async function copyTable(name, rows, fn) {
  if (!rows.length) {
    console.log(`- ${name}: 0 rows`);
    return;
  }
  await fn(rows);
  console.log(`- ${name}: ${rows.length} rows`);
}

async function main() {
  console.log("Migrating data from SOURCE_DATABASE_URL -> local DATABASE_URL...");

  await copyTable("User", await source.user.findMany(), (data) =>
    target.user.createMany({ data, skipDuplicates: true }),
  );
  await copyTable("Address", await source.address.findMany(), (data) =>
    target.address.createMany({ data, skipDuplicates: true }),
  );

  // Categories may reference parentId; insert parents first, then children
  const categories = await source.category.findMany();
  const topCats = categories.filter((c) => !c.parentId);
  const subCats = categories.filter((c) => c.parentId);
  await copyTable("Category (root)", topCats, (data) =>
    target.category.createMany({ data, skipDuplicates: true }),
  );
  await copyTable("Category (sub)", subCats, (data) =>
    target.category.createMany({ data, skipDuplicates: true }),
  );

  await copyTable("Product", await source.product.findMany(), (data) =>
    target.product.createMany({ data, skipDuplicates: true }),
  );
  await copyTable("ProductImage", await source.productImage.findMany(), (data) =>
    target.productImage.createMany({ data, skipDuplicates: true }),
  );
  await copyTable("ProductCategory", await source.productCategory.findMany(), (data) =>
    target.productCategory.createMany({ data, skipDuplicates: true }),
  );
  await copyTable("OptionGroup", await source.optionGroup.findMany(), (data) =>
    target.optionGroup.createMany({ data, skipDuplicates: true }),
  );
  await copyTable("Option", await source.option.findMany(), (data) =>
    target.option.createMany({ data, skipDuplicates: true }),
  );
  await copyTable("Inventory", await source.inventory.findMany(), (data) =>
    target.inventory.createMany({ data, skipDuplicates: true }),
  );
  await copyTable("InventoryMovement", await source.inventoryMovement.findMany(), (data) =>
    target.inventoryMovement.createMany({ data, skipDuplicates: true }),
  );
  await copyTable("Order", await source.order.findMany(), (data) =>
    target.order.createMany({ data, skipDuplicates: true }),
  );
  await copyTable("OrderItem", await source.orderItem.findMany(), (data) =>
    target.orderItem.createMany({ data, skipDuplicates: true }),
  );

  const settings = await source.setting.findMany();
  for (const s of settings) {
    await target.setting.upsert({
      where: { key: s.key },
      update: { value: s.value },
      create: { key: s.key, value: s.value },
    });
  }
  console.log(`- Setting: ${settings.length} rows`);

  await copyTable("ProductSpec", await source.productSpec.findMany(), (data) =>
    target.productSpec.createMany({ data, skipDuplicates: true }),
  );
  await copyTable("ProductReview", await source.productReview.findMany(), (data) =>
    target.productReview.createMany({ data, skipDuplicates: true }),
  );
  await copyTable("Coupon", await source.coupon.findMany(), (data) =>
    target.coupon.createMany({ data, skipDuplicates: true }),
  );
  await copyTable("CustomizationTemplate", await source.customizationTemplate.findMany(), (data) =>
    target.customizationTemplate.createMany({ data, skipDuplicates: true }),
  );
  await copyTable("ActivityLog", await source.activityLog.findMany(), (data) =>
    target.activityLog.createMany({ data, skipDuplicates: true }),
  );

  // Extract binary uploads directly onto the Oracle SSD instead of bloating local DB
  const uploads = await source.uploadedFile.findMany();
  await fs.mkdir(uploadDir, { recursive: true });
  for (const file of uploads) {
    await fs.writeFile(path.join(uploadDir, file.filename), Buffer.from(file.data));
  }
  console.log(`- UploadedFile -> ${uploadDir}: ${uploads.length} files`);

  console.log("Migration complete!");
}

main()
  .catch((err) => {
    console.error("Migration error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await source.$disconnect();
    await target.$disconnect();
  });
